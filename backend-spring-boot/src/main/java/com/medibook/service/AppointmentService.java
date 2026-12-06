package com.medibook.service;

import com.medibook.entity.*;
import com.medibook.repository.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.LocalDate;

@Service
public class AppointmentService {
    private final AppointmentRepository appointmentRepo;
    private final DoctorRepository doctorRepo;
    private final UserRepository userRepo;
    private final DoctorAvailabilityRepository availabilityRepo;
    private final SecureRandom random = new SecureRandom();

    public AppointmentService(
        AppointmentRepository appointmentRepo,
        DoctorRepository doctorRepo,
        UserRepository userRepo,
        DoctorAvailabilityRepository availabilityRepo
    ) {
        this.appointmentRepo = appointmentRepo;
        this.doctorRepo = doctorRepo;
        this.userRepo = userRepo;
        this.availabilityRepo = availabilityRepo;
    }

    @Transactional
    public Appointment bookAppointment(Long patientId, Long doctorId, LocalDate date, String timeSlot, String reason, String symptoms) {
        User patient = userRepo.findById(patientId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient account not found."));
        Doctor doctor = doctorRepo.findById(doctorId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found."));

        if (!doctor.isVerified() || !doctor.getUser().isActive()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This specialist is not currently accepting bookings.");
        }

        availabilityRepo.findByDoctorIdAndAvailableDateAndTimeSlotAndAvailableTrue(doctorId, date, timeSlot)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "The selected time slot is not in this doctor's schedule."));

        boolean alreadyBooked = appointmentRepo.existsByDoctorIdAndAppointmentDateAndTimeSlotAndStatusNot(
            doctorId, date, timeSlot, AppointmentStatus.CANCELLED
        );
        if (alreadyBooked) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This time slot has already been booked. Please select another slot.");
        }

        Appointment appt = new Appointment();
        appt.setBookingCode("MB-" + (10000 + random.nextInt(90000)));
        appt.setPatient(patient);
        appt.setDoctor(doctor);
        appt.setAppointmentDate(date);
        appt.setTimeSlot(timeSlot);
        appt.setReason(reason);
        appt.setSymptoms(symptoms != null ? symptoms : "");
        appt.setConsultationFee(doctor.getConsultationFee());
        appt.setStatus(AppointmentStatus.PENDING);

        try {
            return appointmentRepo.save(appt);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This time slot was just reserved by another patient.");
        }
    }

    @Transactional
    public void cancelByPatient(Long appointmentId, Long patientId) {
        Appointment appt = appointmentRepo.findById(appointmentId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found."));

        if (!appt.getPatient().getId().equals(patientId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only cancel your own appointments.");
        }
        if (appt.getStatus() == AppointmentStatus.COMPLETED || appt.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot cancel a completed or already cancelled appointment.");
        }
        appt.setStatus(AppointmentStatus.CANCELLED);
        appointmentRepo.save(appt);
    }

    @Transactional
    public void updateStatusByDoctor(Long appointmentId, Long doctorUserId, AppointmentStatus status, String doctorNotes) {
        Doctor doctor = doctorRepo.findByUserId(doctorUserId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor profile not found."));
        Appointment appt = appointmentRepo.findById(appointmentId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found."));

        if (!appt.getDoctor().getId().equals(doctor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only update your own appointments.");
        }

        appt.setStatus(status);
        if (doctorNotes != null && !doctorNotes.isBlank()) {
            appt.setDoctorNotes(doctorNotes);
        }
        appointmentRepo.save(appt);
    }
}
