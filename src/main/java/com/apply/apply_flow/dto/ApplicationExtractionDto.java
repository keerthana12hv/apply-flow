package com.apply.apply_flow.dto;

public record ApplicationExtractionDto(
        String company,
        String role,
        String status,
        String date,
        String startTime,
        String endTime,
        double confidence
) {
}