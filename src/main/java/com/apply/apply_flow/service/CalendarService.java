package com.apply.apply_flow.service;

import com.apply.apply_flow.model.ApplicationEntity;
import com.apply.apply_flow.repository.ApplicationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.*;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class CalendarService {

    private final OAuth2AuthorizedClientService authorizedClientService;
    private final ApplicationRepository applicationRepository;
    private final RestClient restClient;

    public CalendarService(OAuth2AuthorizedClientService authorizedClientService, 
                           ApplicationRepository applicationRepository) {
        this.authorizedClientService = authorizedClientService;
        this.applicationRepository = applicationRepository;
        this.restClient = RestClient.builder()
                .baseUrl("https://www.googleapis.com/calendar/v3")
                .build();
    }

    public String syncToCalendar(Long applicationId, String principalName) throws Exception {
        ApplicationEntity application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new Exception("Application not found"));

        if (!"INTERVIEW".equals(application.getStatus().toString()) || application.getApplicationDate() == null) {
            throw new Exception("Application is not an interview or date is missing.");
        }

        OAuth2AuthorizedClient client = authorizedClientService.loadAuthorizedClient("google", principalName);
        if (client == null) throw new Exception("Google account not linked.");

        OAuth2AccessToken accessToken = client.getAccessToken();
        
        // Prepare Event Data
        LocalTime startTime = parseTime(application.getStartTime() != null ? application.getStartTime() : "10:00");
        LocalTime endTime = startTime.plusHours(1);
        
        ZonedDateTime start = ZonedDateTime.of(application.getApplicationDate(), startTime, ZoneId.systemDefault());
        ZonedDateTime end = ZonedDateTime.of(application.getApplicationDate(), endTime, ZoneId.systemDefault());

        Map<String, Object> event = new LinkedHashMap<>();
        event.put("summary", "Interview: " + application.getCompany() + " (" + application.getRole() + ")");
        event.put("start", Map.of("dateTime", start.toOffsetDateTime().toString()));
        event.put("end", Map.of("dateTime", end.toOffsetDateTime().toString()));

        // POST to Google
        JsonNode response = restClient.post()
                .uri("/calendars/primary/events")
                .header("Authorization", "Bearer " + accessToken.getTokenValue())
                .body(event)
                .retrieve()
                .body(JsonNode.class);

        String eventId = response.path("id").asText();
        
        // Update DB
        application.setCalendarEventId(eventId);
        applicationRepository.save(application);
        
        return eventId;
    }

    private LocalTime parseTime(String timeStr) {
        try {
            String[] parts = timeStr.split(":");
            return LocalTime.of(Integer.parseInt(parts[0]), Integer.parseInt(parts[1]));
        } catch (Exception e) {
            return LocalTime.of(10, 0);
        }
    }
}