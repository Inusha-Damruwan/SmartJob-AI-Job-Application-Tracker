package com.smartjobapp.backend.dto.job;

import com.smartjobapp.backend.model.JobStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@AllArgsConstructor
public class JobResponse {
    private Long id;
    private String companyName;
    private String jobTitle;
    private String location;
    private String applicationLink;
    private JobStatus status;
    private LocalDate appliedDate;
    private LocalDate deadline;
    private String notes;
    private LocalDate interviewDate;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
