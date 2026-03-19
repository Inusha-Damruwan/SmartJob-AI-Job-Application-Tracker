package com.smartjobapp.backend.service;

import com.smartjobapp.backend.dto.profile.ProfileRequest;
import com.smartjobapp.backend.dto.profile.ProfileResponse;
import com.smartjobapp.backend.model.Profile;
import com.smartjobapp.backend.model.User;
import com.smartjobapp.backend.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final ProfileRepository profileRepository;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public ProfileResponse getMyProfile() {
        User user = authService.requireCurrentUser();
        Profile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> createDefaultProfile(user));

        return toResponse(user, profile);
    }

    @Transactional
    public ProfileResponse upsertMyProfile(ProfileRequest request) {
        User user = authService.requireCurrentUser();

        Profile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> createDefaultProfile(user));

        profile.setPhone(safe(request.getPhone()));
        profile.setSkills(safe(request.getSkills()));
        profile.setExperienceSummary(safe(request.getExperienceSummary()));
        profile.setPreferredTone(safeOrDefault(request.getPreferredTone(), "Professional"));

        Profile saved = profileRepository.save(profile);
        return toResponse(user, saved);
    }

    private Profile createDefaultProfile(User user) {
        Profile profile = Profile.builder()
                .user(user)
                .phone("")
                .skills("")
                .experienceSummary("")
                .preferredTone("Professional")
                .build();
        return profileRepository.save(profile);
    }

    private ProfileResponse toResponse(User user, Profile profile) {
        return ProfileResponse.builder()
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(safe(profile.getPhone()))
                .skills(safe(profile.getSkills()))
                .experienceSummary(safe(profile.getExperienceSummary()))
                .preferredTone(safeOrDefault(profile.getPreferredTone(), "Professional"))
                .build();
    }

    private String safe(String value) {
        return value == null ? "" : value;
    }

    private String safeOrDefault(String value, String defaultValue) {
        if (value == null || value.isBlank()) {
            return defaultValue;
        }
        return value;
    }
}
