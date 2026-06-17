package com.apply.apply_flow.controller;

import com.apply.apply_flow.dto.InterviewEventDto;
import com.apply.apply_flow.model.InterviewEvent;
import com.apply.apply_flow.repository.InterviewEventRepository;
import com.apply.apply_flow.service.InterviewCalendarService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/interview-events")
public class InterviewEventController {

    private final InterviewEventRepository repo;
    private final InterviewCalendarService calendarService;

    public InterviewEventController(InterviewEventRepository repo, InterviewCalendarService calendarService) {
        this.repo = repo;
        this.calendarService = calendarService;
    }

    @GetMapping
    public List<InterviewEvent> getAll() {
        return repo.findAll();
    }

    @GetMapping("/range")
    public List<InterviewEvent> getByRange(
            @RequestParam String start,
            @RequestParam String end) {
        return repo.findByInterviewDateBetween(LocalDate.parse(start), LocalDate.parse(end));
    }

    @GetMapping("/{id}")
    public ResponseEntity<InterviewEvent> getById(@PathVariable Long id) {
        return repo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<InterviewEvent> create(@RequestBody InterviewEventDto dto) {
        if (dto.getCompany() == null || dto.getCompany().isBlank() ||
            dto.getRole() == null || dto.getRole().isBlank() ||
            dto.getInterviewDate() == null || dto.getMode() == null) {
            return ResponseEntity.badRequest().build();
        }
        InterviewEvent event = new InterviewEvent();
        applyDto(event, dto);
        return ResponseEntity.ok(repo.save(event));
    }

    @PutMapping("/{id}")
    public ResponseEntity<InterviewEvent> update(@PathVariable Long id, @RequestBody InterviewEventDto dto) {
        return repo.findById(id).map(event -> {
            applyDto(event, dto);
            return ResponseEntity.ok(repo.save(event));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, @AuthenticationPrincipal OAuth2User user) {
        return repo.findById(id).map(event -> {
            if (event.getGoogleCalendarEventId() != null && user != null) {
                try {
                    calendarService.deleteGoogleCalendarEvent(event.getGoogleCalendarEventId(), user.getName());
                } catch (Exception ignored) {}
            }
            repo.delete(event);
            return ResponseEntity.ok().<Void>build();
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/sync-google")
    public ResponseEntity<Map<String, String>> syncToGoogle(@PathVariable Long id, Principal principal) {
        try {
            String eventId = calendarService.syncToGoogle(id, principal.getName());
            return ResponseEntity.ok(Map.of("googleCalendarEventId", eventId, "status", "synced"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}/sync-google")
    public ResponseEntity<Map<String, String>> removeFromGoogle(@PathVariable Long id, Principal principal) {
        try {
            calendarService.removeFromGoogle(id, principal.getName());
            return ResponseEntity.ok(Map.of("status", "removed"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private void applyDto(InterviewEvent event, InterviewEventDto dto) {
        if (dto.getCompany() != null) event.setCompany(dto.getCompany());
        if (dto.getRole() != null) event.setRole(dto.getRole());
        if (dto.getInterviewDate() != null) event.setInterviewDate(dto.getInterviewDate());
        if (dto.getInterviewTime() != null) event.setInterviewTime(dto.getInterviewTime());
        if (dto.getMode() != null) event.setMode(dto.getMode());
        event.setMeetingLink(dto.getMeetingLink());
        event.setLocation(dto.getLocation());
        event.setNotes(dto.getNotes());
        if (dto.getStatus() != null) event.setStatus(dto.getStatus());
        else if (event.getStatus() == null) event.setStatus("SCHEDULED");
    }
}
