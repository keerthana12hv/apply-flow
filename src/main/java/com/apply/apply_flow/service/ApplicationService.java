package com.apply.apply_flow.service;

import com.apply.apply_flow.dto.ApplicationExtractionDto;
import com.apply.apply_flow.dto.RawEmailDto;
import com.apply.apply_flow.model.ApplicationEntity;
import com.apply.apply_flow.model.ApplicationStatus;
import com.apply.apply_flow.repository.ApplicationRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;

    public ApplicationService(ApplicationRepository applicationRepository) {
        this.applicationRepository = applicationRepository;
    }

    public List<ApplicationEntity> findAll() {
        return applicationRepository.findAll();
    }

    public ApplicationEntity saveOrUpdate(RawEmailDto email, ApplicationExtractionDto extraction) {
        if (extraction.company() == null || extraction.company().isBlank()) {
            return null;
        }

        String company = extraction.company().trim();
        String role = normalizeRole(extraction.role());
        ApplicationStatus newStatus = parseStatus(extraction.status());
        LocalDate newDate = parseDate(extraction.date());

        ApplicationEntity application = applicationRepository.findByEmailId(email.id())
                .orElseGet(() -> applicationRepository
                        .findByCompanyIgnoreCaseAndRoleIgnoreCase(company, role)
                        .orElseGet(ApplicationEntity::new));

        if (extraction.startTime() != null && !extraction.startTime().isBlank()) {
            application.setStartTime(extraction.startTime());
        }

        if (extraction.endTime() != null && !extraction.endTime().isBlank()) {
            application.setEndTime(extraction.endTime());
        }

        boolean isNewRecord = application.getId() == null;
        boolean shouldUpdateStatus = shouldUpdateStatus(application.getStatus(), newStatus);

        application.setCompany(company);
        application.setRole(role);

        if (isNewRecord || shouldUpdateStatus) {
            application.setStatus(newStatus);
            application.setSourceSubject(email.subject());
            application.setEmailId(email.id());
            application.setConfidence(extraction.confidence());
        }

        if (shouldUpdateDate(application.getApplicationDate(), newDate, application.getStatus(), newStatus)) {
            application.setApplicationDate(newDate);
            application.setSourceSubject(email.subject());
            application.setEmailId(email.id());
            application.setConfidence(extraction.confidence());
        }

        if (isNewRecord && application.getStatus() == null) {
            application.setStatus(newStatus);
        }

        if (isNewRecord && application.getApplicationDate() == null) {
            application.setApplicationDate(newDate);
        }

        if (isNewRecord) {
            application.setEmailId(email.id());
            application.setSourceSubject(email.subject());
            application.setConfidence(extraction.confidence());
        }

        return applicationRepository.save(application);
    }

    private String normalizeRole(String role) {
        if (role == null || role.isBlank()) {
            return "Unknown";
        }
        return role.trim();
    }

    private ApplicationStatus parseStatus(String status) {
        if (status == null) {
            return ApplicationStatus.UNKNOWN;
        }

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
        if (date == null || date.isBlank()) {
            return null;
        }

        try {
            return LocalDate.parse(date);
        } catch (Exception e) {
            return null;
        }
    }

    private boolean shouldUpdateStatus(ApplicationStatus currentStatus, ApplicationStatus newStatus) {
        if (currentStatus == null) {
            return true;
        }

        return statusPriority(newStatus) >= statusPriority(currentStatus)
                && newStatus != ApplicationStatus.UNKNOWN;
    }

    private boolean shouldUpdateDate(
            LocalDate currentDate,
            LocalDate newDate,
            ApplicationStatus currentStatus,
            ApplicationStatus newStatus) {
        if (newDate == null) {
            return false;
        }

        if (currentDate == null) {
            return true;
        }

        if (newStatus == ApplicationStatus.INTERVIEW && currentStatus != ApplicationStatus.INTERVIEW) {
            return true;
        }

        if (newStatus == ApplicationStatus.INTERVIEW && currentStatus == ApplicationStatus.INTERVIEW) {
            return newDate.isAfter(currentDate);
        }

        return false;
    }

    private int statusPriority(ApplicationStatus status) {
        if (status == null) {
            return 0;
        }

        return switch (status) {
            case UNKNOWN -> 0;
            case APPLIED -> 1;
            case ONLINE_ASSESSMENT -> 2;
            case INTERVIEW -> 3;
            case OFFER, REJECTED -> 4;
        };
    }
}