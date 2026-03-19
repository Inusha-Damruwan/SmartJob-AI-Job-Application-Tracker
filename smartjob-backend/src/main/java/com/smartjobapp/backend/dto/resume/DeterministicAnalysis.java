package com.smartjobapp.backend.dto.resume;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeterministicAnalysis {

    private Integer baseScore;

    @Builder.Default
    private List<String> matchedSkills = new ArrayList<>();

    @Builder.Default
    private List<String> missingSkills = new ArrayList<>();

    private String normalizedJobRequirements;
    private String normalizedResumeEvidence;
    private String baseScoreData;
    private String summary;
}