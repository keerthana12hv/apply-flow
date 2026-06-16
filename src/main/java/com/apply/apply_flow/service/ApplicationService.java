package com.apply.apply_flow.service;

import com.apply.apply_flow.dto.ApplicationExtractionDto;
import com.apply.apply_flow.dto.RawEmailDto;
import com.apply.apply_flow.model.ApplicationEntity;
import com.apply.apply_flow.model.ApplicationStatus;
import com.apply.apply_flow.repository.ApplicationRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;

    public ApplicationService(ApplicationRepository applicationRepository) {
        this.applicationRepository = applicationRepository;
    }

    public List<ApplicationEntity> findAll() {
        // Presentation Logic: Only return the "best" status for each unique company+role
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

        // Strictly upsert by Email ID - this prevents creating duplicate rows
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

        return applicationRepository.save(application);
    }

    // --- Helper Methods (Keep these exactly as they are) ---
    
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