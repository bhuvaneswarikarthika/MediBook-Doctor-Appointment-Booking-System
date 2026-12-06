package com.medibook.repository;

import com.medibook.entity.DoctorAvailability;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DoctorAvailabilityRepository extends JpaRepository<DoctorAvailability, Long> {
    List<DoctorAvailability> findByDoctorIdAndAvailableDateOrderByIdAsc(Long doctorId, LocalDate availableDate);
    List<DoctorAvailability> findByDoctorIdAndAvailableDateGreaterThanEqualAndAvailableTrueOrderByAvailableDateAsc(Long doctorId, LocalDate fromDate);
    Optional<DoctorAvailability> findByDoctorIdAndAvailableDateAndTimeSlotAndAvailableTrue(Long doctorId, LocalDate availableDate, String timeSlot);
    Optional<DoctorAvailability> findByDoctorIdAndAvailableDateAndTimeSlot(Long doctorId, LocalDate availableDate, String timeSlot);
}
