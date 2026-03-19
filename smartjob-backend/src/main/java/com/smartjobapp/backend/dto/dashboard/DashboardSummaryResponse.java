package com.smartjobapp.backend.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
@AllArgsConstructor
public class DashboardSummaryResponse {
    private long totalJobs;
    private long saved;
    private long applied;
    private long interviews;
    private long rejected;
    private long offers;
    private double conversionRate;
    private long weeklyInterviews;
    private int applicationGoalTarget;
    private long applicationGoalCompleted;
    private String stageTrendText;
    private List<RecentActivityDto> recentActivities;
    private List<UpcomingInterviewDto> upcomingInterviews;
    private List<PipelineDistributionDto> pipelineDistribution;
}
