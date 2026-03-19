package com.smartjobapp.backend.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
@AllArgsConstructor
public class UpcomingInterviewDto {
    private String company;
    private String role;
    private String date;
}
