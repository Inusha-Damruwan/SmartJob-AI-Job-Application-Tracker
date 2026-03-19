package com.smartjobapp.backend.service;

import com.smartjobapp.backend.dto.resume.AnalysisEvidenceItem;
import com.smartjobapp.backend.dto.resume.DeterministicAnalysis;
import com.smartjobapp.backend.dto.resume.MissingSkillItem;
import com.smartjobapp.backend.dto.resume.ResumeAnalysisResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class ResumeAnalysisService {

    private final ResumeTextExtractorService resumeTextExtractorService;
    private final DeterministicResumeAnalyzer deterministicResumeAnalyzer;
    private final OpenAiResumeSemanticService openAiResumeSemanticService;

    public ResumeAnalysisResponse analyze(MultipartFile file, String jobDescription) {
        String resumeText = resumeTextExtractorService.extractText(file);
        DeterministicAnalysis deterministic = deterministicResumeAnalyzer.analyze(resumeText, jobDescription);

        try {
            return openAiResumeSemanticService.refineAnalysis(jobDescription, resumeText, deterministic);
        } catch (Exception ex) {
            log.warn("OpenAI semantic analysis failed, returning fallback result: {}", ex.getMessage());
            return buildEnhancedFallbackResponse(deterministic, resumeText, jobDescription);
        }
    }

    private ResumeAnalysisResponse buildEnhancedFallbackResponse(
            DeterministicAnalysis deterministic,
            String resumeText,
            String jobDescription
    ) {
        ResumeAnalysisResponse response = new ResumeAnalysisResponse();

        int score = deterministic.getBaseScore() == null ? 0 : deterministic.getBaseScore();
        List<String> matchedSkills = safeList(deterministic.getMatchedSkills());
        List<String> missingSkills = safeList(deterministic.getMissingSkills());

        response.setMatchScore(score);
        response.setAiSummary(buildHumanSummary(score, matchedSkills, missingSkills, resumeText, jobDescription));
        response.setStrengths(buildStrengths(matchedSkills, resumeText));
        response.setMissingSkills(buildMissingSkillItems(missingSkills, jobDescription));
        response.setRecommendations(buildRecommendations(matchedSkills, missingSkills, score));
        response.setImprovementSuggestions(buildImprovementSuggestions(missingSkills, score));
        response.setUsedFallback(true);
        response.setSource("fallback");

        return response;
    }

    private String buildHumanSummary(
            int score,
            List<String> matchedSkills,
            List<String> missingSkills,
            String resumeText,
            String jobDescription
    ) {
        String intro = pickIntro(score);
        String scoreLine = explainScore(score);

        String strengthPart = matchedSkills.isEmpty()
                ? "Your resume shows only limited direct overlap with the technical requirements."
                : "Your profile shows relevant alignment in " + formatSkillList(matchedSkills) + ".";

        String gapPart = missingSkills.isEmpty()
                ? "There are no major requirement gaps detected from the available text."
                : "The main gaps appear around " + formatSkillList(missingSkills)
                + ", which may reduce shortlisting confidence for this role.";

        String contextPart = buildContextPart(resumeText, jobDescription);

        return intro + " " + scoreLine + " " + strengthPart + " " + gapPart + " " + contextPart;
    }

    private List<AnalysisEvidenceItem> buildStrengths(List<String> matchedSkills, String resumeText) {
        List<AnalysisEvidenceItem> items = new ArrayList<>();
        String lowerResume = resumeText == null ? "" : resumeText.toLowerCase();

        for (String skill : matchedSkills) {
            AnalysisEvidenceItem item = new AnalysisEvidenceItem();
            item.setTitle(skill + " relevance");
            item.setEvidence(buildStrengthEvidence(skill, lowerResume));
            items.add(item);

            if (items.size() >= 5) {
                break;
            }
        }

        if (items.isEmpty()) {
            AnalysisEvidenceItem item = new AnalysisEvidenceItem();
            item.setTitle("Some transferable alignment");
            item.setEvidence("Although exact requirement coverage is limited, the resume still suggests foundational technical exposure that may be relevant to the role.");
            items.add(item);
        }

        if (lowerResume.contains("api") && items.size() < 5) {
            AnalysisEvidenceItem item = new AnalysisEvidenceItem();
            item.setTitle("Backend API delivery evidence");
            item.setEvidence("The resume contains backend or API-related signals, which suggests practical implementation experience rather than skill-list-only coverage.");
            items.add(item);
        }

        if (lowerResume.contains("project") && items.size() < 5) {
            AnalysisEvidenceItem item = new AnalysisEvidenceItem();
            item.setTitle("Project-based evidence");
            item.setEvidence("The presence of project-oriented wording suggests hands-on application of technical skills, which improves credibility during screening.");
            items.add(item);
        }

        return items;
    }

    private List<MissingSkillItem> buildMissingSkillItems(List<String> missingSkills, String jobDescription) {
        List<MissingSkillItem> items = new ArrayList<>();

        for (String skill : missingSkills) {
            MissingSkillItem item = new MissingSkillItem();
            item.setSkill(skill);
            item.setReason(buildMissingReason(skill, jobDescription));
            items.add(item);

            if (items.size() >= 5) {
                break;
            }
        }

        if (items.isEmpty()) {
            MissingSkillItem item = new MissingSkillItem();
            item.setSkill("Deeper role-specific detail");
            item.setReason("The resume could still benefit from more direct evidence around ownership, scale, and measurable outcomes for the most relevant work.");
            items.add(item);
        }

        return items;
    }

    private List<String> buildRecommendations(List<String> matchedSkills, List<String> missingSkills, int score) {
        List<String> recommendations = new ArrayList<>();

        for (String skill : missingSkills) {
            recommendations.add("Add a concrete project, responsibility, or measurable achievement that clearly demonstrates " + skill + " in a real implementation context.");
            if (recommendations.size() >= 3) {
                break;
            }
        }

        if (score < 70) {
            recommendations.add("Move the most role-relevant technical experience higher in the resume so recruiters can identify your fit within the first few seconds.");
        }

        if (!matchedSkills.isEmpty() && recommendations.size() < 4) {
            recommendations.add("Strengthen the wording around " + matchedSkills.get(0) + " by showing business impact, delivery context, or scale rather than listing the skill alone.");
        }

        if (recommendations.isEmpty()) {
            recommendations.add("Add stronger quantified achievements to your best-matching technical experience so the resume feels more convincing during screening.");
        }

        return recommendations;
    }

    private List<String> buildImprovementSuggestions(List<String> missingSkills, int score) {
        List<String> suggestions = new ArrayList<>();

        if (missingSkills.contains("Spring Boot")) {
            suggestions.add("Build or document a Spring Boot project and mention API endpoints, architecture decisions, and measurable functionality.");
        }
        if (missingSkills.contains("Microservices")) {
            suggestions.add("Include any service-to-service, modular backend, or distributed design work if you have it, even if it was done in academic or freelance projects.");
        }
        if (missingSkills.contains("AWS")) {
            suggestions.add("Add deployment or hosting experience with AWS, even at a small project level, to improve infrastructure credibility.");
        }
        if (missingSkills.contains("Docker")) {
            suggestions.add("Show containerization work explicitly by mentioning Docker setup, deployment, or environment consistency improvements.");
        }
        if (score < 60) {
            suggestions.add("Rewrite the strongest two or three bullets in your resume to align more closely with the target job’s technical stack and responsibilities.");
        }
        if (suggestions.isEmpty()) {
            suggestions.add("Add more measurable, role-specific achievements so your resume better communicates depth and practical impact.");
        }

        return suggestions;
    }

    private String buildStrengthEvidence(String skill, String lowerResume) {
        if (lowerResume.contains(skill.toLowerCase())) {
            return "The resume explicitly references " + skill + ", which gives direct evidence of relevance to the target role.";
        }

        if ("REST APIs".equalsIgnoreCase(skill) && (lowerResume.contains("api") || lowerResume.contains("backend"))) {
            return "The resume contains backend and API-related wording, which strongly supports alignment with REST API responsibilities.";
        }

        if ("SQL".equalsIgnoreCase(skill) || "MySQL".equalsIgnoreCase(skill)) {
            return "The resume shows database-related signals that support backend data handling and persistence responsibilities.";
        }

        return "The resume suggests practical exposure related to " + skill + ", which strengthens alignment with the job requirements.";
    }

    private String buildMissingReason(String skill, String jobDescription) {
        String jd = jobDescription == null ? "" : jobDescription.toLowerCase();

        if (jd.contains(skill.toLowerCase())) {
            return "The job description explicitly emphasizes " + skill + ", but the resume does not clearly show direct evidence in this area.";
        }

        return "This skill appears important for the target role, but the resume does not currently communicate enough detail to confirm experience confidently.";
    }

    private String buildContextPart(String resumeText, String jobDescription) {
        String lowerResume = resumeText == null ? "" : resumeText.toLowerCase();
        String lowerJd = jobDescription == null ? "" : jobDescription.toLowerCase();

        if (lowerResume.contains("project") && lowerJd.contains("experience")) {
            return "Because the role expects applied experience, project-based evidence in the resume helps, but clearer framework-specific depth would make the profile stronger.";
        }

        if (lowerResume.contains("backend") || lowerResume.contains("api")) {
            return "Overall, the resume gives a backend-oriented impression, which is a positive sign for technical roles that prioritize implementation ability.";
        }

        return "Overall, the profile has a useful foundation, but stronger requirement-specific proof would improve confidence in the match.";
    }

    private String explainScore(int score) {
        if (score >= 85) {
            return "This score suggests your resume is already very closely aligned with the role.";
        }
        if (score >= 70) {
            return "This score suggests a strong match with a few gaps that could still be addressed.";
        }
        if (score >= 55) {
            return "This score suggests a moderate match: there is clear potential, but some important requirements are not yet strongly evidenced.";
        }
        return "This score suggests limited direct alignment, meaning the resume likely needs stronger role-specific positioning.";
    }

    private String pickIntro(int score) {
        if (score >= 75) {
            return "Based on the available resume content, your profile appears promising for this opportunity.";
        }
        if (score >= 55) {
            return "Reviewing the resume against the target role, there is a meaningful but incomplete fit.";
        }
        return "From this analysis, your current resume shows some relevant foundations but still falls short of the role’s strongest expectations.";
    }

    private String formatSkillList(List<String> skills) {
        if (skills == null || skills.isEmpty()) {
            return "the target requirements";
        }
        if (skills.size() == 1) {
            return skills.get(0);
        }
        if (skills.size() == 2) {
            return skills.get(0) + " and " + skills.get(1);
        }

        List<String> copy = new ArrayList<>(skills);
        String last = copy.remove(copy.size() - 1);
        return String.join(", ", copy) + ", and " + last;
    }

    private List<String> safeList(List<String> values) {
        return values == null ? new ArrayList<>() : values;
    }
}