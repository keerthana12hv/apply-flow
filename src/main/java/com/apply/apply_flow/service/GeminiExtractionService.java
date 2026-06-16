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
                                        - If the company name is not explicitly mentioned in the body, you MUST infer it from the sender's email address domain (e.g., extract "Amazon" from careers@amazon.com) or the Email Subject. Do not leave company null if it can be guessed.
                                        - If the email mentions document verification, profile verification, onboarding meeting, technical round, HR round, Webex, Google Meet, Zoom, interview slot, or joining link, classify the status as "Interview".
                                        - If the email mentions online test, coding test, assessment, aptitude test, technical test, OA, HackerRank, HireVue, Mettl, or Glider, use "Online Assessment".
                                        - If multiple dates or time slots are provided (e.g., connected by 'Or', 'And', or in a list), strictly extract ONLY the very first available startTime and endTime. Completely ignore all alternative slots.
                                        - startTime and endTime MUST strictly be in 24-hour HH:mm format (e.g., "11:00" and "13:00"). If you cannot confidently format the time as HH:mm, you MUST return null for the time fields to prevent system parsing crashes.
                                        - For date, you MUST format it strictly as YYYY-MM-DD (e.g., "2026-06-15"). Do not use words like "June". If you cannot convert it to exactly YYYY-MM-DD, you MUST return null.
                                        - If it says selected, shortlisted, or moved to next round without a final offer letter, use "Interview" if a meeting/round/date is mentioned, otherwise use "Applied".
                                        - Use "Offer" only if the email clearly mentions offer letter, compensation, joining confirmation, or final employment offer.
                                        - If it says regret, not moving forward, rejected, unfortunately, or not selected, use "Rejected".
                                        - If the email is a mass recruitment drive, off-campus drive, or general invitation to apply, classify the status as "Applied".
                                        - If unclear, use "Unknown".

                                Sender:
                                %s

                                Email subject:
                                %s

                                Email body:
                                %s
                                """
                                .formatted(email.from(), email.subject(), cleanBody);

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