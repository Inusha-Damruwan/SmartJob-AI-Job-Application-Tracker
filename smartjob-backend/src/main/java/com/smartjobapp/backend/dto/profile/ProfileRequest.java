package com.smartjobapp.backend.dto.profile;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ProfileRequest {

    @Size(max = 40, message = "Phone cannot exceed 40 characters")
    private String phone;

    @Size(max = 2000, message = "Skills cannot exceed 2000 characters")
    private String skills;

    @Size(max = 5000, message = "Experience summary cannot exceed 5000 characters")
    private String experienceSummary;

    @Size(max = 60, message = "Preferred tone cannot exceed 60 characters")
    private String preferredTone;
}
