package com.apply.apply_flow.service;

import com.apply.apply_flow.dto.RawEmailDto;
import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.http.HttpHeaders;
import com.google.api.client.http.HttpRequestInitializer;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.services.gmail.Gmail;
import com.google.api.services.gmail.model.Message;
import com.google.api.services.gmail.model.MessagePart;
import com.google.api.services.gmail.model.MessagePartHeader;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class GmailService {

    private final OAuth2AuthorizedClientService authorizedClientService;

    public GmailService(OAuth2AuthorizedClientService authorizedClientService) {
        this.authorizedClientService = authorizedClientService;
    }

   public List<RawEmailDto> fetchPlacementEmails(String principalName) throws Exception {
        Gmail gmail = buildGmailClient(principalName);

        // Expanded queries to catch missing platforms like HackerRank, HireVue, etc.
        List<String> queries = List.of(
            "\"document verification\" newer_than:365d",
            "\"verification meeting\" newer_than:365d",
            "\"online assessment\" OR \"coding assessment\" OR \"assessment\" newer_than:365d",
            "\"hackerrank\" OR \"hirevue\" OR \"glider\" OR \"mettl\" newer_than:365d",
            "\"test link\" OR \"invitation to\" newer_than:365d",
            "\"interview\" OR \"discussion\" OR \"round\" newer_than:365d",
            "\"you have been shortlisted\" OR \"you have been selected\" newer_than:365d",
            "\"offer\" OR \"regret\" OR \"rejected\" newer_than:365d",
            "(internship OR job OR career OR hiring OR recruiter OR application) newer_than:180d",
            "newer_than:14d"
        );

        Map<String, RawEmailDto> uniqueEmails = new LinkedHashMap<>();

        for (String query : queries) {
            // CHANGED from 20L to 100L. This ensures we don't drop older applications!
            List<RawEmailDto> emails = searchEmails(gmail, query, 100L); 

            for (RawEmailDto email : emails) {
                uniqueEmails.putIfAbsent(email.id(), email);
            }
        }

        return new ArrayList<>(uniqueEmails.values());
    }

    public List<RawEmailDto> searchEmails(String principalName, String query, Long maxResults) throws Exception {
        Gmail gmail = buildGmailClient(principalName);
        return searchEmails(gmail, query, maxResults);
    }

    private List<RawEmailDto> searchEmails(Gmail gmail, String query, Long maxResults) throws Exception {
        List<Message> messages = gmail.users()
                .messages()
                .list("me")
                .setQ(query)
                .setMaxResults(maxResults)
                .execute()
                .getMessages();

        List<RawEmailDto> emails = new ArrayList<>();

        if (messages == null) {
            return emails;
        }

        for (Message message : messages) {
            Message fullMessage = gmail.users()
                    .messages()
                    .get("me", message.getId())
                    .setFormat("full")
                    .execute();

            List<MessagePartHeader> headers = fullMessage.getPayload().getHeaders();

            String subject = getHeader(headers, "Subject");
            String from = getHeader(headers, "From");
            String date = getHeader(headers, "Date");
            String body = extractBody(fullMessage.getPayload());

            emails.add(new RawEmailDto(
                    fullMessage.getId(),
                    subject,
                    from,
                    date,
                    body
            ));
        }

        return emails;
    }

    private Gmail buildGmailClient(String principalName) throws Exception {
        OAuth2AuthorizedClient client = authorizedClientService.loadAuthorizedClient("google", principalName);

        if (client == null || client.getAccessToken() == null) {
            throw new IllegalStateException("Google OAuth client not found. Please login again.");
        }

        OAuth2AccessToken accessToken = client.getAccessToken();

        HttpRequestInitializer requestInitializer = request -> {
            request.getHeaders().setAuthorization("Bearer " + accessToken.getTokenValue());
            request.setHeaders(new HttpHeaders().setAuthorization("Bearer " + accessToken.getTokenValue()));
        };

        return new Gmail.Builder(
                GoogleNetHttpTransport.newTrustedTransport(),
                GsonFactory.getDefaultInstance(),
                requestInitializer
        )
                .setApplicationName("ApplyFlow")
                .build();
    }

    private String getHeader(List<MessagePartHeader> headers, String name) {
        return headers.stream()
                .filter(header -> name.equalsIgnoreCase(header.getName()))
                .map(MessagePartHeader::getValue)
                .findFirst()
                .orElse("");
    }

    private String extractBody(MessagePart payload) {
        if (payload == null) {
            return "";
        }

        if (payload.getBody() != null && payload.getBody().getData() != null) {
            return decodeBase64(payload.getBody().getData());
        }

        if (payload.getParts() != null) {
            for (MessagePart part : payload.getParts()) {
                if ("text/plain".equalsIgnoreCase(part.getMimeType())
                        && part.getBody() != null
                        && part.getBody().getData() != null) {
                    return decodeBase64(part.getBody().getData());
                }
            }

            for (MessagePart part : payload.getParts()) {
                String nestedBody = extractBody(part);
                if (!nestedBody.isBlank()) {
                    return nestedBody;
                }
            }
        }

        return "";
    }

    private String decodeBase64(String data) {
        byte[] decodedBytes = Base64.getUrlDecoder().decode(data);
        return new String(decodedBytes, StandardCharsets.UTF_8);
    }
}