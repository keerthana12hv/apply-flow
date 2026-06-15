package com.apply.apply_flow.service;

import com.apply.apply_flow.model.ApplicationEntity;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class CalendarService {

    private final OAuth2AuthorizedClientService authorizedClientService;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    public CalendarService(OAuth2AuthorizedClientService authorizedClientService, ObjectMapper objectMapper) {
        this.authorizedClientService = authorizedClientService;
        this.objectMapper = objectMapper;
        this.restClient = RestClient.builder()
                .baseUrl("https://www.googleapis.com/calendar/v3")
                .build();
    }

    public String createInterviewEvent(ApplicationEntity application, String principalName) throws Exception {
        if (application.getStatus() == null || 
            !application.getStatus().toString().equals("INTERVIEW") || 
            application.getApplicationDate() == null ||
            application.getCalendarEventId() != null) {
            return null;
        }

        OAuth2AuthorizedClient client = authorizedClientService.loadAuthorizedClient("google", principalName);
        if (client == null) {
            throw new Exception("No authorized Google client found for user: " + principalName);
        }

        OAuth2AccessToken accessToken = client.getAccessToken();
        String accessTokenValue = accessToken.getTokenValue();

        LocalDate date = application.getApplicationDate();
        LocalTime startTime = parseTime(application.getStartTime());
        LocalTime endTime = parseTime(application.getEndTime());

        if (startTime == null) {
            startTime = LocalTime.of(10, 0);
        }
        if (endTime == null) {
            endTime = startTime.plusHours(1);
        }

        ZonedDateTime startDateTime = ZonedDateTime.of(date, startTime, ZoneId.systemDefault());
        ZonedDateTime endDateTime = ZonedDateTime.of(date, endTime, ZoneId.systemDefault());

        Map<String, Object> event = new LinkedHashMap<>();
        event.put("summary", "Interview - " + application.getCompany() + " - " + application.getRole());
        event.put("description", "Source: " + application.getSourceSubject() + "\n" +
                "Confidence: " + (application.getConfidence() != null ? 
                String.format("%.0f%%", application.getConfidence() * 100) : "N/A"));

        Map<String, String> startDto = new LinkedHashMap<>();
        startDto.put("dateTime", startDateTime.toString());
        startDto.put("timeZone", ZoneId.systemDefault().getId());
        event.put("start", startDto);

        Map<String, String> endDto = new LinkedHashMap<>();
        endDto.put("dateTime", endDateTime.toString());
        endDto.put("timeZone", ZoneId.systemDefault().getId());
        event.put("end", endDto);

        try {
            JsonNode response = restClient.post()
                    .uri("/calendars/primary/events?access_token={token}", accessTokenValue)
                    .header("Authorization", "Bearer " + accessTokenValue)
                    .body(event)
                    .retrieve()
                    .body(JsonNode.class);

            String eventId = response.path("id").asText();
            if (eventId != null && !eventId.isEmpty()) {
                return eventId;
            }
        } catch (Exception e) {
            System.err.println("Calendar API error: " + e.getMessage());
            throw e;
        }

        return null;
    }

    private LocalTime parseTime(String timeStr) {
        if (timeStr == null || timeStr.isBlank()) {
            return null;
        }

        try {
            String[] parts = timeStr.split(":");
            if (parts.length >= 2) {
                int hours = Integer.parseInt(parts[0]);
                int minutes = Integer.parseInt(parts[1]);
                return LocalTime.of(hours, minutes);
            }
        } catch (Exception e) {
            // Invalid time format, return null
        }

        return null;
    }
}

