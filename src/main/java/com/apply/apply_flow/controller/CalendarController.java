package com.apply.apply_flow.controller;

import com.apply.apply_flow.model.ApplicationEntity;
import com.apply.apply_flow.repository.ApplicationRepository;
import com.apply.apply_flow.service.CalendarService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
public class CalendarController {

    private final CalendarService calendarService;
    private final ApplicationRepository applicationRepository;

    public CalendarController(CalendarService calendarService, ApplicationRepository applicationRepository) {
        this.calendarService = calendarService;
        this.applicationRepository = applicationRepository;
    }

    @PostMapping("/api/calendar/sync")
    public Map<String, Object> syncCalendar(@AuthenticationPrincipal OAuth2User user) throws Exception {
        Map<String, Object> response = new HashMap<>();
        int synced = 0;
        int failed = 0;

        List<ApplicationEntity> applications = applicationRepository.findAll();

        for (ApplicationEntity app : applications) {
            try {
                if (app.getCalendarEventId() == null && 
                    app.getStatus() != null && 
                    app.getStatus().toString().equals("INTERVIEW") &&
                    app.getApplicationDate() != null) {
                    
                    String eventId = calendarService.createInterviewEvent(app, user.getName());
                    if (eventId != null) {
                        app.setCalendarEventId(eventId);
                        applicationRepository.save(app);
                        synced++;
                    }
                }
            } catch (Exception e) {
                failed++;
                System.err.println("Failed to create calendar event for " + app.getCompany() + ": " + e.getMessage());
            }
        }

        response.put("synced", synced);
        response.put("failed", failed);
        response.put("message", "Calendar sync completed");

        return response;
    }
}
