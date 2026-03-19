package com.smartjobapp.backend.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
@AllArgsConstructor
public class RecentActivityDto {
    private String title;
    private String subtitle;
    private String date;
    private String status;
}
