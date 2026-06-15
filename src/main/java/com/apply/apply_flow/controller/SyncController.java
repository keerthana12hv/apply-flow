package com.apply.apply_flow.controller;

import com.apply.apply_flow.dto.ApplicationExtractionDto;
import com.apply.apply_flow.dto.RawEmailDto;
import com.apply.apply_flow.model.ApplicationEntity;
import com.apply.apply_flow.service.ApplicationService;
import com.apply.apply_flow.service.GeminiExtractionService;
import com.apply.apply_flow.service.GmailService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
public class SyncController {

    private final GmailService gmailService;
    private final GeminiExtractionService geminiExtractionService;
    private final ApplicationService applicationService;

    public SyncController(
            GmailService gmailService,
            GeminiExtractionService geminiExtractionService,
            ApplicationService applicationService
    ) {
        this.gmailService = gmailService;
        this.geminiExtractionService = geminiExtractionService;
        this.applicationService = applicationService;
    }

    @GetMapping("/api/sync")
    public List<ApplicationEntity> sync(@AuthenticationPrincipal OAuth2User user) throws Exception {
        List<RawEmailDto> emails = gmailService.fetchPlacementEmails(user.getName());

        Map<Long, ApplicationEntity> savedApplications = new LinkedHashMap<>();

        for (RawEmailDto email : emails.stream().limit(15).toList()) {
            ApplicationExtractionDto extraction = geminiExtractionService.extract(email);
            ApplicationEntity saved = applicationService.saveOrUpdate(email, extraction);

            if (saved != null) {
                savedApplications.put(saved.getId(), saved);
            }
        }

        return savedApplications.values().stream().toList();
    }
}