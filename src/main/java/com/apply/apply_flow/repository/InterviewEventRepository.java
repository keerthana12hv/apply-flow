package com.apply.apply_flow.repository;

import com.apply.apply_flow.model.InterviewEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface InterviewEventRepository extends JpaRepository<InterviewEvent, Long> {
    List<InterviewEvent> findByInterviewDateBetween(LocalDate start, LocalDate end);
    Optional<InterviewEvent> findByEmailId(String emailId);
}
