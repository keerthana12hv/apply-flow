package com.apply.apply_flow.service;

import com.apply.apply_flow.dto.ApplicationExtractionDto;
import com.apply.apply_flow.dto.RawEmailDto;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.jsoup.Jsoup;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class GeminiExtractionService {

        private final RestClient restClient;
        private final ObjectMapper objectMapper;

        @Value("${gemini.api-key}")
        private String apiKey;

        @Value("${gemini.model}")
        private String model;

        public GeminiExtractionService(ObjectMapper objectMapper) {
                this.objectMapper = objectMapper;
                this.restClient = RestClient.builder()
                                .baseUrl("https://generativelanguage.googleapis.com")
                                .build();
        }

        public ApplicationExtractionDto extract(RawEmailDto email) throws Exception {
                String cleanBody = cleanBody(email.body());

                String prompt = """
                                You are extracting job placement application updates from emails.

                                Return JSON only. No markdown. No explanation.

                                                                                Schema:
                                                                                {
                                                                  "company": string | null,
                                                                  "role": string | null,
                                                                  "status": "Applied" | "Online Assessment" | "Interview" | "Offer" | "Rejected" | "Unknown",
                                                                  "date": string | null,
                                                                  "startTime": string | null,
                                                                  "endTime": string | null,
                                                                  "confidence": number
                                                                }

                                                                Rules:
                                - If the email mentions online test, coding test, assessment, aptitude test, technical test, or OA, use "Online Assessment".
                                - If the email mentions document verification, verification meeting, joining link, Webex, Google Meet, Zoom, meeting password, interview slot, time slot, technical round, HR round, discussion, or interview, use "Interview".
                                - For document verification or verification meeting emails, use "Interview" because it is a scheduled placement event.
                                - If it says selected, shortlisted, moved to next round, or congratulations without a final offer letter, do not use "Offer"; use "Interview" if a meeting/round/date is mentioned, otherwise use "Applied".
                                - Use "Offer" only if the email clearly mentions offer letter, compensation, joining confirmation, accepted for role, or final employment/internship offer.
                                - If it says regret, not moving forward, rejected, unfortunately, or not selected, use "Rejected".
                                - If unclear, use "Unknown".
                                - For date, prefer the event/interview/assessment/document verification date inside the email body, not the email sent date.
                                - Date must be ISO format YYYY-MM-DD if possible, otherwise null.
                                - Extract startTime and endTime only when a time range is mentioned.
                                - startTime and endTime must be 24-hour HH:mm format.
                                - If multiple time slots are mentioned, choose the first slot.
                                - If only date is found and no time is found, keep startTime and endTime null.

                                                                                Email subject:
                                                                                %s

                                                                                Email body:
                                                                                %s
                                                                                """
                                .formatted(email.subject(), cleanBody);

                Map<String, Object> requestBody = Map.of(
                                "contents", List.of(
                                                Map.of("parts", List.of(
                                                                Map.of("text", prompt)))));

                JsonNode response = restClient.post()
                                .uri("/v1beta/models/{model}:generateContent?key={apiKey}", model, apiKey)
                                .contentType(MediaType.APPLICATION_JSON)
                                .body(requestBody)
                                .retrieve()
                                .body(JsonNode.class);

                String text = response
                                .path("candidates")
                                .path(0)
                                .path("content")
                                .path("parts")
                                .path(0)
                                .path("text")
                                .asText();

                String jsonOnly = cleanJson(text);

                return objectMapper.readValue(jsonOnly, ApplicationExtractionDto.class);
        }

        private String cleanBody(String body) {
                if (body == null) {
                        return "";
                }

                String text = Jsoup.parse(body).text();

                if (text.length() > 4000) {
                        return text.substring(0, 4000);
                }

                return text;
        }

        private String cleanJson(String text) {
                return text
                                .replace("```json", "")
                                .replace("```", "")
                                .trim();
        }
}