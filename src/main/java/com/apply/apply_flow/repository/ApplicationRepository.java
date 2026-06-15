package com.apply.apply_flow.repository;

import com.apply.apply_flow.model.ApplicationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<ApplicationEntity, Long> {
    Optional<ApplicationEntity> findByEmailId(String emailId);
    Optional<ApplicationEntity> findByCompanyIgnoreCaseAndRoleIgnoreCase(String company, String role);
}