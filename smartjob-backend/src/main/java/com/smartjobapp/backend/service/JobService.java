package com.smartjobapp.backend.service;

import com.smartjobapp.backend.dto.job.JobRequest;
import com.smartjobapp.backend.dto.job.JobResponse;
import com.smartjobapp.backend.exception.ResourceNotFoundException;
import com.smartjobapp.backend.model.Job;
import com.smartjobapp.backend.model.User;
import com.smartjobapp.backend.repository.JobRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class JobService {

    private final JobRepository jobRepository;
    private final AuthService authService;

    @Transactional
    public JobResponse createJob(JobRequest request) {
        User user = authService.requireCurrentUser();
        log.info("createJob called by userId={}, email={}, status={}", user.getId(), user.getEmail(), request.getStatus());

        Job job = Job.builder()
                .user(user)
                .companyName(request.getCompanyName().trim())
                .jobTitle(request.getJobTitle().trim())
                .location(trimNullable(request.getLocation()))
                .applicationLink(trimNullable(request.getApplicationLink()))
                .status(request.getStatus())
                .appliedDate(request.getAppliedDate())
                .deadline(request.getDeadline())
                .notes(trimNullable(request.getNotes()))
                .interviewDate(request.getInterviewDate())
                .build();

        Job saved = jobRepository.save(job);
        log.info("createJob saved jobId={} for userId={}", saved.getId(), user.getId());
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<JobResponse> getMyJobs() {
        User user = authService.requireCurrentUser();
        List<JobResponse> jobs = jobRepository.findAllByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
        log.info("getMyJobs called by userId={}, email={}, returnedRows={}", user.getId(), user.getEmail(), jobs.size());
        return jobs;
    }

    @Transactional(readOnly = true)
    public JobResponse getMyJobById(Long id) {
        User user = authService.requireCurrentUser();
        Job job = jobRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found."));
        return toResponse(job);
    }

    @Transactional
    public JobResponse updateMyJob(Long id, JobRequest request) {
        User user = authService.requireCurrentUser();
        Job job = jobRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found."));

        job.setCompanyName(request.getCompanyName().trim());
        job.setJobTitle(request.getJobTitle().trim());
        job.setLocation(trimNullable(request.getLocation()));
        job.setApplicationLink(trimNullable(request.getApplicationLink()));
        job.setStatus(request.getStatus());
        job.setAppliedDate(request.getAppliedDate());
        job.setDeadline(request.getDeadline());
        job.setNotes(trimNullable(request.getNotes()));
        job.setInterviewDate(request.getInterviewDate());

        Job updated = jobRepository.save(job);
        return toResponse(updated);
    }

    @Transactional
    public void deleteMyJob(Long id) {
        User user = authService.requireCurrentUser();
        Job job = jobRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found."));
        jobRepository.delete(job);
    }

    private JobResponse toResponse(Job job) {
        return JobResponse.builder()
                .id(job.getId())
                .companyName(job.getCompanyName())
                .jobTitle(job.getJobTitle())
                .location(job.getLocation())
                .applicationLink(job.getApplicationLink())
                .status(job.getStatus())
                .appliedDate(job.getAppliedDate())
                .deadline(job.getDeadline())
                .notes(job.getNotes())
                .interviewDate(job.getInterviewDate())
                .createdAt(job.getCreatedAt())
                .updatedAt(job.getUpdatedAt())
                .build();
    }

    private String trimNullable(String value) {
        return value == null ? null : value.trim();
    }
}
