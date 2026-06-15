package com.apply.apply_flow.controller;

import com.apply.apply_flow.dto.ApplicationExtractionDto;
import com.apply.apply_flow.dto.RawEmailDto;
import com.apply.apply_flow.service.GeminiExtractionService;
import com.apply.apply_flow.service.GmailService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
public class ExtractionController {

    private final GmailService gmailService;
    private final GeminiExtractionService geminiExtractionService;

    public ExtractionController(GmailService gmailService, GeminiExtractionService geminiExtractionService) {
        this.gmailService = gmailService;
        this.geminiExtractionService = geminiExtractionService;
    }

    @GetMapping("/api/extract/test")
    public List<ApplicationExtractionDto> testExtraction(@AuthenticationPrincipal OAuth2User user) throws Exception {
        List<RawEmailDto> emails = gmailService.fetchPlacementEmails(user.getName());

        List<ApplicationExtractionDto> results = new ArrayList<>();

        for (RawEmailDto email : emails.stream().limit(5).toList()) {
            results.add(geminiExtractionService.extract(email));
        }

        return results;
    }

    @GetMapping("/api/extract/search")
    public List<Map<String, Object>> extractBySearch(
            @AuthenticationPrincipal OAuth2User user,
            @RequestParam String q
    ) throws Exception {
        List<RawEmailDto> emails = gmailService.searchEmails(user.getName(), q, 5L);
        List<Map<String, Object>> results = new ArrayList<>();

        for (RawEmailDto email : emails) {
            ApplicationExtractionDto extraction = geminiExtractionService.extract(email);

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("emailId", email.id());
            result.put("subject", email.subject());
            result.put("from", email.from());
            result.put("emailDate", email.date());
            result.put("extraction", extraction);

            results.add(result);
        }

        return results;
    }
}