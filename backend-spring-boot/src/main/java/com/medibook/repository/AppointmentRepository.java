package com.medibook.repository;

import com.medibook.entity.Appointment;
import com.medibook.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByPatientIdOrderByAppointmentDateDescIdDesc(Long patientId);
    List<Appointment> findByDoctorIdOrderByAppointmentDateAscIdDesc(Long doctorId);
    List<Appointment> findAllByOrderByAppointmentDateDescIdDesc();
    boolean existsByDoctorIdAndAppointmentDateAndTimeSlotAndStatusNot(Long doctorId, LocalDate date, String timeSlot, AppointmentStatus status);
    long countByPatientId(Long patientId);
}
