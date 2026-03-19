package com.smartjobapp.backend.service;

import com.smartjobapp.backend.dto.dashboard.DashboardSummaryResponse;
import com.smartjobapp.backend.dto.dashboard.PipelineDistributionDto;
import com.smartjobapp.backend.dto.dashboard.RecentActivityDto;
import com.smartjobapp.backend.dto.dashboard.UpcomingInterviewDto;
import com.smartjobapp.backend.model.Job;
import com.smartjobapp.backend.model.JobStatus;
import com.smartjobapp.backend.model.User;
import com.smartjobapp.backend.repository.JobRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class DashboardService {

    private static final int DEFAULT_APPLICATION_GOAL_TARGET = 20;

    private final JobRepository jobRepository;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getMySummary() {
        User user = authService.requireCurrentUser();
        LocalDate today = LocalDate.now();
        log.info("getMySummary called by userId={}, email={}", user.getId(), user.getEmail());

        List<Job> allJobs = jobRepository.findAllByUserIdOrderByCreatedAtDesc(user.getId());

        Map<JobStatus, Long> counts = initializeCounts();
        for (Job job : allJobs) {
            counts.put(job.getStatus(), counts.get(job.getStatus()) + 1);
        }

        long totalJobs = allJobs.size();
        long saved = counts.get(JobStatus.SAVED);
        long applied = counts.get(JobStatus.APPLIED);
        long interviews = counts.get(JobStatus.INTERVIEW);
        long rejected = counts.get(JobStatus.REJECTED);
        long offers = counts.get(JobStatus.OFFER);

        double conversionRate = totalJobs == 0 ? 0 : ((double) offers / totalJobs) * 100;

        long weeklyInterviews = allJobs.stream()
                .filter(job -> job.getInterviewDate() != null)
                .filter(job -> !job.getInterviewDate().isBefore(today) && !job.getInterviewDate().isAfter(today.plusDays(6)))
                .count();

        String stageTrendText = buildStageTrendText(counts);

        List<RecentActivityDto> recentActivities = jobRepository.findTop5ByUserIdOrderByUpdatedAtDesc(user.getId())
                .stream()
                .map(job -> RecentActivityDto.builder()
                        .title(job.getCompanyName() + " - " + job.getJobTitle())
                        .subtitle("Moved to " + toDisplayStatus(job.getStatus()))
                        .date(job.getUpdatedAt().toString())
                        .status(toDisplayStatus(job.getStatus()))
                        .build())
                .toList();

        List<UpcomingInterviewDto> upcomingInterviews = jobRepository
                .findTop5ByUserIdAndInterviewDateGreaterThanEqualOrderByInterviewDateAsc(user.getId(), today)
                .stream()
                .map(job -> UpcomingInterviewDto.builder()
                        .company(job.getCompanyName())
                        .role(job.getJobTitle())
                        .date(job.getInterviewDate().toString())
                        .build())
                .toList();

        List<PipelineDistributionDto> pipelineDistribution = List.of(
            PipelineDistributionDto.builder().label("Saved").value(saved).build(),
                PipelineDistributionDto.builder().label("Applied").value(applied).build(),
                PipelineDistributionDto.builder().label("Interviews").value(interviews).build(),
                PipelineDistributionDto.builder().label("Rejected").value(rejected).build(),
                PipelineDistributionDto.builder().label("Offers").value(offers).build()
        );

            log.info("getMySummary userId={} totals: totalJobs={}, applied={}, interviews={}, rejected={}, offers={}",
                user.getId(), totalJobs, applied, interviews, rejected, offers);

        return DashboardSummaryResponse.builder()
                .totalJobs(totalJobs)
            .saved(saved)
                .applied(applied)
                .interviews(interviews)
                .rejected(rejected)
                .offers(offers)
                .conversionRate(conversionRate)
                .weeklyInterviews(weeklyInterviews)
                .applicationGoalTarget(DEFAULT_APPLICATION_GOAL_TARGET)
                .applicationGoalCompleted(totalJobs)
                .stageTrendText(stageTrendText)
                .recentActivities(recentActivities)
                .upcomingInterviews(upcomingInterviews)
                .pipelineDistribution(pipelineDistribution)
                .build();
    }

    private Map<JobStatus, Long> initializeCounts() {
        Map<JobStatus, Long> counts = new EnumMap<>(JobStatus.class);
        for (JobStatus status : JobStatus.values()) {
            counts.put(status, 0L);
        }
        return counts;
    }

    private String buildStageTrendText(Map<JobStatus, Long> counts) {
        JobStatus topStatus = JobStatus.SAVED;
        long maxCount = -1;

        for (Map.Entry<JobStatus, Long> entry : counts.entrySet()) {
            if (entry.getValue() > maxCount) {
                maxCount = entry.getValue();
                topStatus = entry.getKey();
            }
        }

        if (maxCount <= 0) {
            return "No stage trend available yet.";
        }

        return "Most applications are in " + toDisplayStatus(topStatus) + " stage (" + maxCount + " jobs).";
    }

    private String toDisplayStatus(JobStatus status) {
        String lower = status.name().toLowerCase(Locale.ENGLISH);
        return Character.toUpperCase(lower.charAt(0)) + lower.substring(1);
    }
}
