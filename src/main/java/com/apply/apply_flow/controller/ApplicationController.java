package com.apply.apply_flow.controller;

import com.apply.apply_flow.model.ApplicationEntity;
import com.apply.apply_flow.service.ApplicationService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @GetMapping("/api/applications")
    public List<ApplicationEntity> getApplications() {
        return applicationService.findAll();
    }
}