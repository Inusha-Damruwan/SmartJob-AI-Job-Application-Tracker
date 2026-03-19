package com.smartjobapp.backend.repository;

import com.smartjobapp.backend.model.Job;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findAllByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<Job> findByIdAndUserId(Long id, Long userId);
    long countByUserId(Long userId);
    List<Job> findTop5ByUserIdOrderByUpdatedAtDesc(Long userId);
    List<Job> findTop5ByUserIdAndInterviewDateGreaterThanEqualOrderByInterviewDateAsc(Long userId, LocalDate fromDate);
}
