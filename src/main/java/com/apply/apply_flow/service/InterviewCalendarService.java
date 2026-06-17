package com.apply.apply_flow.service;

import com.apply.apply_flow.model.InterviewEvent;
import com.apply.apply_flow.repository.InterviewEventRepository;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.*;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class InterviewCalendarService {

    private final OAuth2AuthorizedClientService authorizedClientService;
    private final InterviewEventRepository repo;
    private final RestClient restClient;

    public InterviewCalendarService(OAuth2AuthorizedClientService authorizedClientService,
                                     InterviewEventRepository repo) {
        this.authorizedClientService = authorizedClientService;
        this.repo = repo;
        this.restClient = RestClient.builder()
                .baseUrl("https://www.googleapis.com/calendar/v3")
                .build();
    }

    public String syncToGoogle(Long eventId, String principalName) throws Exception {
        InterviewEvent event = repo.findById(eventId)
                .orElseThrow(() -> new Exception("Interview event not found"));

        OAuth2AuthorizedClient client = authorizedClientService.loadAuthorizedClient("google", principalName);
        if (client == null) throw new Exception("Google account not linked. Please log in again.");

        OAuth2AccessToken accessToken = client.getAccessToken();
        String token = accessToken.getTokenValue();

        LocalTime startTime = parseTime(event.getInterviewTime());
        LocalTime endTime = startTime.plusHours(1);
        ZonedDateTime start = ZonedDateTime.of(event.getInterviewDate(), startTime, ZoneId.systemDefault());
        ZonedDateTime end = ZonedDateTime.of(event.getInterviewDate(), endTime, ZoneId.systemDefault());

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("summary", "Interview: " + event.getCompany() + " — " + event.getRole());

        String description = "Role: " + event.getRole() + "\nMode: " + event.getMode();
        if (event.getMeetingLink() != null && !event.getMeetingLink().isBlank())
            description += "\nLink: " + event.getMeetingLink();
        if (event.getLocation() != null && !event.getLocation().isBlank())
            description += "\nLocation: " + event.getLocation();
        if (event.getNotes() != null && !event.getNotes().isBlank())
            description += "\nNotes: " + event.getNotes();
        body.put("description", description);
        body.put("start", Map.of("dateTime", start.toOffsetDateTime().toString(), "timeZone", ZoneId.systemDefault().getId()));
        body.put("end", Map.of("dateTime", end.toOffsetDateTime().toString(), "timeZone", ZoneId.systemDefault().getId()));

        if ("Online".equalsIgnoreCase(event.getMode()) && event.getMeetingLink() != null && !event.getMeetingLink().isBlank()) {
            body.put("location", event.getMeetingLink());
        } else if (event.getLocation() != null && !event.getLocation().isBlank()) {
            body.put("location", event.getLocation());
        }

        JsonNode response;
        if (event.getGoogleCalendarEventId() != null) {
            response = restClient.put()
                    .uri("/calendars/primary/events/" + event.getGoogleCalendarEventId())
                    .header("Authorization", "Bearer " + token)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
        } else {
            response = restClient.post()
                    .uri("/calendars/primary/events")
                    .header("Authorization", "Bearer " + token)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
        }

        String gEventId = response.path("id").asText();
        event.setGoogleCalendarEventId(gEventId);
        repo.save(event);
        return gEventId;
    }

    public void removeFromGoogle(Long eventId, String principalName) throws Exception {
        InterviewEvent event = repo.findById(eventId)
                .orElseThrow(() -> new Exception("Interview event not found"));

        if (event.getGoogleCalendarEventId() == null) throw new Exception("Not synced to Google Calendar.");

        OAuth2AuthorizedClient client = authorizedClientService.loadAuthorizedClient("google", principalName);
        if (client == null) throw new Exception("Google account not linked.");

        deleteGoogleCalendarEvent(event.getGoogleCalendarEventId(), principalName);
        event.setGoogleCalendarEventId(null);
        repo.save(event);
    }

    public void deleteGoogleCalendarEvent(String googleEventId, String principalName) throws Exception {
        OAuth2AuthorizedClient client = authorizedClientService.loadAuthorizedClient("google", principalName);
        if (client == null) return;
        String token = client.getAccessToken().getTokenValue();
        restClient.delete()
                .uri("/calendars/primary/events/" + googleEventId)
                .header("Authorization", "Bearer " + token)
                .retrieve()
                .toBodilessEntity();
    }

    private LocalTime parseTime(String timeStr) {
        try {
            if (timeStr == null || timeStr.isBlank()) return LocalTime.of(10, 0);
            String[] parts = timeStr.split(":");
            return LocalTime.of(Integer.parseInt(parts[0].trim()), Integer.parseInt(parts[1].trim()));
        } catch (Exception e) {
            return LocalTime.of(10, 0);
        }
    }
}
