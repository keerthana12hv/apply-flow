package com.apply.apply_flow.service;

import com.apply.apply_flow.dto.ApplicationExtractionDto;
import com.apply.apply_flow.dto.RawEmailDto;
import com.apply.apply_flow.model.ApplicationEntity;
import com.apply.apply_flow.model.ApplicationStatus;
import com.apply.apply_flow.model.InterviewEvent;
import com.apply.apply_flow.repository.ApplicationRepository;
import com.apply.apply_flow.repository.InterviewEventRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final InterviewEventRepository interviewEventRepository;

    public ApplicationService(ApplicationRepository applicationRepository,
                              InterviewEventRepository interviewEventRepository) {
        this.applicationRepository = applicationRepository;
        this.interviewEventRepository = interviewEventRepository;
    }

    public List<ApplicationEntity> findAll() {
        return applicationRepository.findAll().stream()
            .collect(Collectors.toMap(
                app -> app.getCompany().toLowerCase() + "_" + app.getRole().toLowerCase(),
                app -> app,
                (existing, replacement) -> statusPriority(existing.getStatus()) >= statusPriority(replacement.getStatus()) ? existing : replacement
            ))
            .values().stream().toList();
    }

    public ApplicationEntity saveOrUpdate(RawEmailDto email, ApplicationExtractionDto extraction) {
        if (extraction.company() == null || extraction.company().isBlank()) return null;

        ApplicationEntity application = applicationRepository.findByEmailId(email.id())
                .orElse(new ApplicationEntity());

        application.setCompany(extraction.company().trim());
        application.setRole(normalizeRole(extraction.role()));
        application.setStatus(parseStatus(extraction.status()));
        application.setApplicationDate(parseDate(extraction.date()));
        application.setEmailId(email.id());
        application.setSourceSubject(email.subject());
        application.setConfidence(extraction.confidence());

        if (extraction.startTime() != null) application.setStartTime(extraction.startTime());
        if (extraction.endTime() != null) application.setEndTime(extraction.endTime());

        ApplicationEntity saved = applicationRepository.save(application);

        // Auto-create an InterviewEvent when this application reaches INTERVIEW status.
        // Deduped by emailId so re-syncing the same email never creates duplicates.
        if (saved.getStatus() == ApplicationStatus.INTERVIEW) {
            autoCreateInterviewEvent(saved, email.id());
        }

        return saved;
    }

    // -----------------------------------------------------------------------
    // Private helpers
    // -----------------------------------------------------------------------

    private void autoCreateInterviewEvent(ApplicationEntity app, String emailId) {
        // If an event already exists for this email, update it in-place.
        InterviewEvent event = interviewEventRepository.findByEmailId(emailId)
                .orElse(null);

        boolean isNew = (event == null);
        if (isNew) event = new InterviewEvent();

        event.setCompany(app.getCompany());
        event.setRole(app.getRole());

        // Use the extracted date; fall back to today so the calendar date field is never null.
        LocalDate date = app.getApplicationDate() != null ? app.getApplicationDate() : LocalDate.now();
        event.setInterviewDate(date);

        // Use the extracted start time if present.
        if (app.getStartTime() != null && !app.getStartTime().isBlank()) {
            event.setInterviewTime(app.getStartTime());
        } else if (isNew) {
            event.setInterviewTime("10:00");
        }

        if (isNew) {
            event.setMode("Online");
            event.setStatus("SCHEDULED");
            event.setEmailId(emailId);
        }

        interviewEventRepository.save(event);
    }

    private String normalizeRole(String role) {
        return (role == null || role.isBlank()) ? "Unknown" : role.trim();
    }

    private ApplicationStatus parseStatus(String status) {
        if (status == null) return ApplicationStatus.UNKNOWN;
        return switch (status.trim().toLowerCase()) {
            case "applied" -> ApplicationStatus.APPLIED;
            case "online assessment", "oa scheduled", "oa" -> ApplicationStatus.ONLINE_ASSESSMENT;
            case "interview" -> ApplicationStatus.INTERVIEW;
            case "offer" -> ApplicationStatus.OFFER;
            case "rejected" -> ApplicationStatus.REJECTED;
            default -> ApplicationStatus.UNKNOWN;
        };
    }

    private LocalDate parseDate(String date) {
        if (date == null || date.isBlank()) return null;
        try { return LocalDate.parse(date); } catch (Exception e) { return null; }
    }

    private int statusPriority(ApplicationStatus status) {
        return switch (status) {
            case APPLIED -> 1;
            case ONLINE_ASSESSMENT -> 2;
            case INTERVIEW -> 3;
            case OFFER, REJECTED -> 4;
            default -> 0;
        };
    }
}
