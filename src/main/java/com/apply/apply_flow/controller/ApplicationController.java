package com.apply.apply_flow.controller;

import com.apply.apply_flow.model.ApplicationEntity;
import com.apply.apply_flow.service.ApplicationService;
import com.apply.apply_flow.service.CalendarService; // ADD THIS
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping; // ADD THIS
import org.springframework.web.bind.annotation.PostMapping; // ADD THIS
import org.springframework.web.bind.annotation.PathVariable; // ADD THIS
import org.springframework.http.ResponseEntity; // ADD THIS
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

    private final ApplicationService applicationService;
    private final CalendarService calendarService;

    public ApplicationController(ApplicationService applicationService, CalendarService calendarService) {
        this.applicationService = applicationService;
        this.calendarService = calendarService;
    }

    @PostMapping("/{id}/sync-calendar")
    public ResponseEntity<?> syncCalendar(@PathVariable Long id, Principal principal) {
        try {
            return ResponseEntity.ok(calendarService.syncToCalendar(id, principal.getName()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping
    public List<ApplicationEntity> getAllApplications() {
        return applicationService.findAll();
    }
}