package com.smartjobapp.backend.dto.profile;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
@AllArgsConstructor
public class ProfileResponse {
    private String fullName;
    private String email;
    private String phone;
    private String skills;
    private String experienceSummary;
    private String preferredTone;
}
