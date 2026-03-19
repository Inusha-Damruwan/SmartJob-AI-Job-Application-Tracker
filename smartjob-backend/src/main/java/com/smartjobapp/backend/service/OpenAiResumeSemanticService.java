package com.smartjobapp.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartjobapp.backend.dto.resume.DeterministicAnalysis;
import com.smartjobapp.backend.dto.resume.ResumeAnalysisResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class OpenAiResumeSemanticService {

    private static final int MAX_ADJUSTMENT = 8;

    private final WebClient.Builder webClientBuilder;
    private final ObjectMapper objectMapper;

    @Value("${openai.api-key:}")
    private String openAiApiKey;

    @Value("${openai.model:gpt-5-mini}")
    private String openAiModel;

    @Value("${openai.url:https://api.openai.com/v1/responses}")
    private String openAiUrl;

    public ResumeAnalysisResponse refineAnalysis(
            String jobDescription,
            String resumeText,
            DeterministicAnalysis deterministicAnalysis
    ) {
        if (openAiApiKey == null || openAiApiKey.isBlank()) {
            log.error("OpenAI API key is missing or blank.");
            throw new IllegalStateException("OpenAI API key is not configured.");
        }

        try {
            String prompt = buildPrompt(jobDescription, resumeText, deterministicAnalysis);

            log.info("Starting OpenAI semantic resume analysis. model={}, url={}", openAiModel, openAiUrl);
            log.info("Prompt length={} chars, resume length={} chars, JD length={} chars",
                    prompt.length(),
                    resumeText != null ? resumeText.length() : 0,
                    jobDescription != null ? jobDescription.length() : 0);

            String responseBody = callOpenAi(prompt);
            String jsonOutput = extractModelJson(responseBody);

            log.info("Extracted JSON from OpenAI response: {}", jsonOutput);

            ResumeAnalysisResponse parsed = objectMapper.readValue(jsonOutput, ResumeAnalysisResponse.class);
            validateResponse(parsed, deterministicAnalysis.getBaseScore());
            parsed.setUsedFallback(false);
            parsed.setSource("hybrid");

            log.info("OpenAI semantic analysis completed successfully. matchScore={}, source={}",
                    parsed.getMatchScore(), parsed.getSource());

            return parsed;
        } catch (Exception ex) {
            log.error("OpenAI semantic analysis failed. Falling back to deterministic analysis.", ex);
            throw new IllegalStateException("OpenAI semantic analysis failed.", ex);
        }
    }

    private String callOpenAi(String prompt) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", openAiModel);
        payload.put("input", prompt);

        try {
            String response = webClientBuilder
                    .build()
                    .post()
                    .uri(openAiUrl)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + openAiApiKey)
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .bodyValue(payload)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(45))
                    .block();

            log.info("Raw OpenAI response body: {}", response);
            return response;
        } catch (Exception ex) {
            log.error("OpenAI HTTP call failed. model={}, url={}", openAiModel, openAiUrl, ex);
            throw new IllegalStateException("OpenAI HTTP request failed.", ex);
        }
    }

    private String extractModelJson(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            throw new IllegalStateException("Empty OpenAI response body.");
        }

        try {
            JsonNode root = objectMapper.readTree(responseBody);
            String direct = root.path("output_text").asText("");
            if (direct != null && !direct.isBlank()) {
                return extractJsonObject(cleanMarkdownFences(direct));
            }

            JsonNode output = root.path("output");
            if (output.isArray()) {
                List<String> chunks = new ArrayList<>();
                for (JsonNode item : output) {
                    JsonNode content = item.path("content");
                    if (content.isArray()) {
                        for (JsonNode c : content) {
                            String text = c.path("text").asText("");
                            if (!text.isBlank()) {
                                chunks.add(text);
                            }
                        }
                    }
                }
                String merged = String.join("\n", chunks);
                if (!merged.isBlank()) {
                    return extractJsonObject(cleanMarkdownFences(merged));
                }
            }
        } catch (Exception ex) {
            log.error("Failed to parse OpenAI response envelope. responseBody={}", responseBody, ex);
            throw new IllegalStateException("Unable to parse OpenAI response envelope.", ex);
        }

        throw new IllegalStateException("No textual model output found.");
    }

    private String cleanMarkdownFences(String value) {
        return value
                .replace("```json", "")
                .replace("```", "")
                .trim();
    }

    private String extractJsonObject(String value) {
        int first = value.indexOf('{');
        int last = value.lastIndexOf('}');
        if (first < 0 || last < 0 || first >= last) {
            throw new IllegalStateException("Model output is not valid JSON content.");
        }
        return value.substring(first, last + 1);
    }

    private void validateResponse(ResumeAnalysisResponse response, Integer baseScore) {
        if (response == null || response.getMatchScore() == null) {
            throw new IllegalStateException("Missing required fields in AI response.");
        }

        int base = baseScore == null ? 0 : baseScore;
        int aiScore = response.getMatchScore();
        int minAllowed = Math.max(0, base - MAX_ADJUSTMENT);
        int maxAllowed = Math.min(100, base + MAX_ADJUSTMENT);

        if (aiScore < minAllowed || aiScore > maxAllowed) {
            throw new IllegalStateException("AI score adjustment exceeds allowed range.");
        }

        if (response.getAiSummary() == null || response.getAiSummary().isBlank()) {
            throw new IllegalStateException("AI summary is empty.");
        }
    }

    private String buildPrompt(String jobDescription, String resumeText, DeterministicAnalysis deterministic) {
        String normalizedJobRequirements = deterministic.getNormalizedJobRequirements();
        String normalizedResumeEvidence = deterministic.getNormalizedResumeEvidence();
        String baseScoreData = deterministic.getBaseScoreData();

        return "You are an expert AI resume analyzer acting as a senior technical recruiter and hiring manager.\n\n"
                + "Your job is to compare a candidate resume against a job description and produce a human-like, evidence-based analysis.\n\n"
                + "STRICT RULES:\n"
                + "- Do NOT give generic or repetitive advice.\n"
                + "- Detect semantic matches, not only exact keyword matches.\n"
                + "- Base all conclusions strictly on the provided data.\n"
                + "- Do not invent skills or experience not supported by the resume.\n"
                + "- Keep recommendations personalized and specific.\n"
                + "- The final score may adjust from the deterministic score by at most 8 points.\n"
                + "- Return ONLY valid JSON.\n"
                + "- Do not wrap JSON in markdown.\n\n"
                + "OUTPUT JSON:\n"
                + "{\n"
                + "  \"matchScore\": number,\n"
                + "  \"aiSummary\": string,\n"
                + "  \"strengths\": [\n"
                + "    { \"title\": string, \"evidence\": string }\n"
                + "  ],\n"
                + "  \"missingSkills\": [\n"
                + "    { \"skill\": string, \"reason\": string }\n"
                + "  ],\n"
                + "  \"recommendations\": [string],\n"
                + "  \"improvementSuggestions\": [string],\n"
                + "  \"usedFallback\": false,\n"
                + "  \"source\": \"hybrid\"\n"
                + "}\n\n"
                + "JOB REQUIREMENTS:\n"
                + normalizedJobRequirements + "\n\n"
                + "CANDIDATE EVIDENCE:\n"
                + normalizedResumeEvidence + "\n\n"
                + "DETERMINISTIC ANALYSIS:\n"
                + baseScoreData + "\n\n"
                + "ORIGINAL JOB DESCRIPTION:\n"
                + jobDescription + "\n\n"
                + "ORIGINAL RESUME TEXT:\n"
                + resumeText;
    }
}