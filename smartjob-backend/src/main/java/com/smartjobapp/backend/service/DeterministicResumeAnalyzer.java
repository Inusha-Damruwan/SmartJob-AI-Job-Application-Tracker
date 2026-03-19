package com.smartjobapp.backend.service;

import com.smartjobapp.backend.dto.resume.DeterministicAnalysis;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class DeterministicResumeAnalyzer {

    private static final Map<String, List<String>> SKILL_MAP = new LinkedHashMap<>();

    static {
        SKILL_MAP.put("Java", List.of("java"));
        SKILL_MAP.put("Spring Boot", List.of("spring boot", "springboot"));
        SKILL_MAP.put("Spring", List.of("spring", "spring mvc"));
        SKILL_MAP.put("REST APIs", List.of("rest api", "rest apis", "restful api", "api development", "backend api"));
        SKILL_MAP.put("MySQL", List.of("mysql"));
        SKILL_MAP.put("SQL", List.of("sql", "postgresql", "postgres", "mssql", "database"));
        SKILL_MAP.put("Angular", List.of("angular", "typescript", "rxjs"));
        SKILL_MAP.put("React", List.of("react", "next.js"));
        SKILL_MAP.put("Microservices", List.of("microservices", "microservice", "distributed systems"));
        SKILL_MAP.put("Docker", List.of("docker", "containerization", "containers"));
        SKILL_MAP.put("AWS", List.of("aws", "ec2", "s3", "lambda", "cloudwatch"));
        SKILL_MAP.put("MongoDB", List.of("mongodb", "mongo"));
        SKILL_MAP.put("Kubernetes", List.of("kubernetes", "k8s"));
        SKILL_MAP.put("CI/CD", List.of("ci/cd", "github actions", "gitlab ci", "pipeline", "pipelines"));
        SKILL_MAP.put("Git", List.of("git", "github", "gitlab"));
    }

    public DeterministicAnalysis analyze(String resumeText, String jobDescription) {
        String resume = normalize(resumeText);
        String jd = normalize(jobDescription);

        List<String> jobSkills = detectSkills(jd);
        List<String> resumeSkills = detectSkills(resume);

        List<String> matchedSkills = jobSkills.stream()
                .filter(resumeSkills::contains)
                .distinct()
                .collect(Collectors.toList());

        List<String> missingSkills = jobSkills.stream()
                .filter(skill -> !resumeSkills.contains(skill))
                .distinct()
                .collect(Collectors.toList());

        int baseScore = calculateScore(resume, jd, matchedSkills, missingSkills, jobSkills);

        String normalizedJobRequirements = buildNormalizedJobRequirements(jobSkills, jd);
        String normalizedResumeEvidence = buildNormalizedResumeEvidence(resumeSkills, resume);
        String baseScoreData = buildBaseScoreData(baseScore, matchedSkills, missingSkills, resume, jd);
        String summary = buildSummary(baseScore, matchedSkills, missingSkills);

        return DeterministicAnalysis.builder()
                .baseScore(baseScore)
                .matchedSkills(matchedSkills)
                .missingSkills(missingSkills)
                .normalizedJobRequirements(normalizedJobRequirements)
                .normalizedResumeEvidence(normalizedResumeEvidence)
                .baseScoreData(baseScoreData)
                .summary(summary)
                .build();
    }

    private List<String> detectSkills(String text) {
        List<String> found = new ArrayList<>();

        for (Map.Entry<String, List<String>> entry : SKILL_MAP.entrySet()) {
            boolean matched = entry.getValue().stream().anyMatch(text::contains);
            if (matched) {
                found.add(entry.getKey());
            }
        }

        return found;
    }

    private int calculateScore(String resume, String jd, List<String> matchedSkills, List<String> missingSkills, List<String> jobSkills) {
        int score = 30;

        if (!jobSkills.isEmpty()) {
            double ratio = (matchedSkills.size() * 1.0) / jobSkills.size();
            score += (int) Math.round(ratio * 40.0);
        }

        if (resume.contains("project")) score += 5;
        if (resume.contains("experience")) score += 5;
        if (resume.contains("api")) score += 5;
        if (resume.contains("backend")) score += 4;
        if (resume.contains("deploy") || resume.contains("deployment")) score += 4;
        if (resume.contains("mysql") || resume.contains("database")) score += 3;
        if (resume.contains("team") || resume.contains("collabor")) score += 2;

        if (missingSkills.contains("Spring Boot")) score -= 5;
        if (missingSkills.contains("Microservices")) score -= 4;
        if (missingSkills.contains("AWS")) score -= 3;

        return Math.max(20, Math.min(92, score));
    }

    private String buildNormalizedJobRequirements(List<String> jobSkills, String jd) {
        StringBuilder sb = new StringBuilder();
        sb.append("Detected role-related skills: ");
        sb.append(jobSkills.isEmpty() ? "No strong technical skill signals detected." : String.join(", ", jobSkills));
        sb.append("\n");
        sb.append("Job description length: ").append(jd.length()).append(" characters");
        return sb.toString();
    }

    private String buildNormalizedResumeEvidence(List<String> resumeSkills, String resume) {
        StringBuilder sb = new StringBuilder();
        sb.append("Detected candidate evidence: ");
        sb.append(resumeSkills.isEmpty() ? "No strong technical evidence detected." : String.join(", ", resumeSkills));
        sb.append("\n");
        sb.append("Resume text length: ").append(resume.length()).append(" characters");
        return sb.toString();
    }

    private String buildBaseScoreData(int baseScore,
                                      List<String> matchedSkills,
                                      List<String> missingSkills,
                                      String resume,
                                      String jd) {
        return "Base Score: " + baseScore + "\n"
                + "Matched Skills: " + (matchedSkills.isEmpty() ? "None" : String.join(", ", matchedSkills)) + "\n"
                + "Missing Skills: " + (missingSkills.isEmpty() ? "None" : String.join(", ", missingSkills)) + "\n"
                + "Resume contains backend indicators: " + (resume.contains("backend") || resume.contains("api")) + "\n"
                + "JD contains framework/platform indicators: "
                + (jd.contains("spring") || jd.contains("aws") || jd.contains("microservice"));
    }

    private String buildSummary(int baseScore, List<String> matchedSkills, List<String> missingSkills) {
        if (baseScore >= 80) {
            return "The resume shows strong alignment with the target role, with several relevant technical matches.";
        }
        if (baseScore >= 60) {
            return "The resume shows moderate alignment with the target role, but there are still some notable gaps.";
        }
        return "The resume shows limited alignment with the role and would benefit from stronger requirement coverage.";
    }

    private String normalize(String input) {
        if (input == null) {
            return "";
        }

        return input.toLowerCase(Locale.ROOT)
                .replace("\r", "\n")
                .replaceAll("[\\t ]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }
}