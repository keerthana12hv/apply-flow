package com.apply.apply_flow.dto;

public record RawEmailDto(
        String id,
        String subject,
        String from,
        String date,
        String body) {
}