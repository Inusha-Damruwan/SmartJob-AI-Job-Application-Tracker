package com.smartjobapp.backend.dto.job;

import com.smartjobapp.backend.model.JobStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class JobRequest {

    @NotBlank(message = "Company name is required")
    @Size(max = 150, message = "Company name cannot exceed 150 characters")
    private String companyName;

    @NotBlank(message = "Job title is required")
    @Size(max = 150, message = "Job title cannot exceed 150 characters")
    private String jobTitle;

    @Size(max = 120, message = "Location cannot exceed 120 characters")
    private String location;

    @Size(max = 1024, message = "Application link cannot exceed 1024 characters")
    private String applicationLink;

    @NotNull(message = "Status is required")
    private JobStatus status;

    private LocalDate appliedDate;
    private LocalDate deadline;

    @Size(max = 10000, message = "Notes cannot exceed 10000 characters")
    private String notes;

    private LocalDate interviewDate;
}
