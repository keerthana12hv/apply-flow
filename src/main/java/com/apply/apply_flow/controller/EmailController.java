package com.apply.apply_flow.controller;

import com.apply.apply_flow.dto.RawEmailDto;
import com.apply.apply_flow.service.GmailService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class EmailController {

    private final GmailService gmailService;

    public EmailController(GmailService gmailService) {
        this.gmailService = gmailService;
    }

    @GetMapping("/api/emails/raw")
    public List<RawEmailDto> getRawEmails(@AuthenticationPrincipal OAuth2User user) throws Exception {
        return gmailService.fetchPlacementEmails(user.getName());
    }

    @GetMapping("/api/emails/search")
    public List<RawEmailDto> searchEmails(
            @AuthenticationPrincipal OAuth2User user,
            @RequestParam String q
    ) throws Exception {
        return gmailService.searchEmails(user.getName(), q, 20L);
    }
}