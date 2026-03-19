package com.smartjobapp.backend.controller;

import com.smartjobapp.backend.dto.profile.ProfileRequest;
import com.smartjobapp.backend.dto.profile.ProfileResponse;
import com.smartjobapp.backend.service.ProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping
    public ResponseEntity<ProfileResponse> getMyProfile() {
        return ResponseEntity.ok(profileService.getMyProfile());
    }

    @PutMapping
    public ResponseEntity<ProfileResponse> upsertMyProfile(@Valid @RequestBody ProfileRequest request) {
        return ResponseEntity.ok(profileService.upsertMyProfile(request));
    }
}
