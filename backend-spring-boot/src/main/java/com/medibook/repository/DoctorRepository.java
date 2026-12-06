package com.medibook.repository;

import com.medibook.entity.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    Optional<Doctor> findByUserId(Long userId);
    long countByVerifiedTrue();

    @Query("""
        SELECT d FROM Doctor d
        WHERE d.user.active = true
          AND (:includeUnverified = true OR d.verified = true)
          AND (:spec IS NULL OR LOWER(d.specialization) = LOWER(:spec))
          AND (:q IS NULL OR LOWER(d.user.fullName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(d.specialization) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(d.clinicName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(d.location) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY d.rating DESC, d.experienceYears DESC
    """)
    List<Doctor> searchDoctors(@Param("q") String q,
                               @Param("spec") String spec,
                               @Param("includeUnverified") boolean includeUnverified);
}
