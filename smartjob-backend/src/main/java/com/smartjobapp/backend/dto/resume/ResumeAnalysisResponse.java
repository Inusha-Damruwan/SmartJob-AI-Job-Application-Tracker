package com.smartjobapp.backend.dto.resume;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResumeAnalysisResponse {
    private Integer matchScore;
    private String aiSummary;
    private List<AnalysisEvidenceItem> strengths;
    private List<MissingSkillItem> missingSkills;
    private List<String> recommendations;
    private List<String> improvementSuggestions;
    private boolean usedFallback;
    private String source;
}
