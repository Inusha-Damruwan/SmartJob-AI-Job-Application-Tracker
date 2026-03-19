package com.smartjobapp.backend.service;

import com.smartjobapp.backend.dto.auth.AuthResponse;
import com.smartjobapp.backend.dto.auth.LoginRequest;
import com.smartjobapp.backend.dto.auth.SignupRequest;
import com.smartjobapp.backend.dto.auth.UserResponse;
import com.smartjobapp.backend.exception.BadRequestException;
import com.smartjobapp.backend.exception.ResourceNotFoundException;
import com.smartjobapp.backend.model.Profile;
import com.smartjobapp.backend.model.User;
import com.smartjobapp.backend.repository.ProfileRepository;
import com.smartjobapp.backend.repository.UserRepository;
import com.smartjobapp.backend.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final JwtService jwtService;

    @Transactional
    public AuthResponse signup(SignupRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("An account with this email already exists.");
        }

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .build();
        User savedUser = userRepository.save(user);

        Profile profile = Profile.builder()
                .user(savedUser)
                .preferredTone("Professional")
                .phone("")
                .skills("")
                .experienceSummary("")
                .build();
        profileRepository.save(profile);

        UserDetails userDetails = userDetailsService.loadUserByUsername(savedUser.getEmail());
        String token = jwtService.generateToken(userDetails);
        return AuthResponse.builder()
                .token(token)
                .user(toUserResponse(savedUser))
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        String rawPassword = request.getPassword();

        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new BadRequestException("Invalid email or password."));

        try {
            authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, rawPassword)
            );
        } catch (AuthenticationException ex) {
            if (!tryLegacyPasswordMigration(user, rawPassword)) {
                throw new BadRequestException("Invalid email or password.");
            }
        }

        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(userDetails);

        return AuthResponse.builder()
                .token(token)
                .user(toUserResponse(user))
                .build();
    }

    @Transactional
    protected boolean tryLegacyPasswordMigration(User user, String rawPassword) {
        String storedPassword = user.getPassword();
        if (storedPassword == null || storedPassword.isBlank()) {
            return false;
        }

        if (matchesEncodedPassword(rawPassword, storedPassword)) {
            return true;
        }

        // Supports older accounts that were persisted in plain text before bcrypt was enforced.
        if (storedPassword.equals(rawPassword)) {
            user.setPassword(passwordEncoder.encode(rawPassword));
            userRepository.save(user);
            return true;
        }

        return false;
    }

    private boolean matchesEncodedPassword(String rawPassword, String storedPassword) {
        try {
            return passwordEncoder.matches(rawPassword, storedPassword);
        } catch (IllegalArgumentException ignored) {
            // Supports historical bare BCrypt hashes when the active encoder expects prefixes.
            return new BCryptPasswordEncoder().matches(rawPassword, storedPassword);
        }
    }

    public UserResponse getCurrentUser() {
        User user = requireCurrentUser();
        return toUserResponse(user);
    }

    public User requireCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getName() == null) {
            throw new BadRequestException("No authenticated user context found.");
        }

        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
    }

    private UserResponse toUserResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .build();
    }
}
