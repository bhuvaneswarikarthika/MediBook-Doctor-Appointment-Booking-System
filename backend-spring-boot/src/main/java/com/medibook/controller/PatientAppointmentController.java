package com.medibook.controller;

import com.medibook.entity.Appointment;
import com.medibook.entity.User;
import com.medibook.repository.AppointmentRepository;
import com.medibook.repository.UserRepository;
import com.medibook.service.AppointmentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
public class PatientAppointmentController {
    private final AppointmentService appointmentService;
    private final AppointmentRepository appointmentRepo;
    private final UserRepository userRepo;

    public PatientAppointmentController(
        AppointmentService appointmentService,
        AppointmentRepository appointmentRepo,
        UserRepository userRepo
    ) {
        this.appointmentService = appointmentService;
        this.appointmentRepo = appointmentRepo;
        this.userRepo = userRepo;
    }

    @PostMapping("/api/appointments")
    public ResponseEntity<?> book(@RequestBody Map<String, Object> body, Authentication auth) {
        Long patientId = (Long) auth.getPrincipal();
        Long doctorId = Long.valueOf(String.valueOf(body.get("doctorId")));
        LocalDate date = LocalDate.parse(String.valueOf(body.get("appointmentDate")));
        String timeSlot = String.valueOf(body.get("timeSlot"));
        String reason = String.valueOf(body.get("reason"));
        String symptoms = body.get("symptoms") != null ? String.valueOf(body.get("symptoms")) : "";

        Appointment saved = appointmentService.bookAppointment(patientId, doctorId, date, timeSlot, reason, symptoms);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
            "appointment", Map.of(
                "id", saved.getId(),
                "bookingCode", saved.getBookingCode(),
                "doctorName", saved.getDoctor().getUser().getFullName(),
                "specialization", saved.getDoctor().getSpecialization(),
                "appointmentDate", saved.getAppointmentDate().toString(),
                "timeSlot", saved.getTimeSlot(),
                "status", saved.getStatus().name()
            )
        ));
    }

    @GetMapping("/api/appointments/my")
    public Map<String, Object> myAppointments(Authentication auth) {
        Long patientId = (Long) auth.getPrincipal();
        List<Map<String, Object>> list = appointmentRepo.findByPatientIdOrderByAppointmentDateDescIdDesc(patientId)
            .stream().map(a -> Map.<String, Object>of(
                "id", a.getId(),
                "bookingCode", a.getBookingCode(),
                "appointmentDate", a.getAppointmentDate().toString(),
                "timeSlot", a.getTimeSlot(),
                "reason", a.getReason(),
                "symptoms", a.getSymptoms() != null ? a.getSymptoms() : "",
                "doctorNotes", a.getDoctorNotes() != null ? a.getDoctorNotes() : "",
                "consultationFee", a.getConsultationFee(),
                "status", a.getStatus().name(),
                "doctorId", a.getDoctor().getId(),
                "doctorName", a.getDoctor().getUser().getFullName(),
                "specialization", a.getDoctor().getSpecialization(),
                "clinicName", a.getDoctor().getClinicName(),
                "location", a.getDoctor().getLocation()
            )).toList();
        return Map.of("appointments", list);
    }

    @PatchMapping("/api/appointments/{id}/cancel")
    public Map<String, Object> cancel(@PathVariable Long id, Authentication auth) {
        appointmentService.cancelByPatient(id, (Long) auth.getPrincipal());
        return Map.of("success", true, "status", "CANCELLED");
    }

    @GetMapping("/api/patient/profile")
    public ResponseEntity<?> getProfile(Authentication auth) {
        Long patientId = (Long) auth.getPrincipal();
        return userRepo.findById(patientId)
            .<ResponseEntity<?>>map(u -> ResponseEntity.ok(Map.of("profile", Map.of(
                "id", u.getId(), "fullName", u.getFullName(), "email", u.getEmail(),
                "phone", u.getPhone(), "dateOfBirth", u.getDateOfBirth(),
                "gender", u.getGender(), "address", u.getAddress(), "bloodGroup", u.getBloodGroup()
            ))))
            .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/api/patient/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, String> body, Authentication auth) {
        Long patientId = (Long) auth.getPrincipal();
        User u = userRepo.findById(patientId).orElseThrow();
        u.setFullName(body.getOrDefault("fullName", u.getFullName()));
        u.setPhone(body.getOrDefault("phone", u.getPhone()));
        u.setDateOfBirth(body.getOrDefault("dateOfBirth", u.getDateOfBirth()));
        u.setGender(body.getOrDefault("gender", u.getGender()));
        u.setAddress(body.getOrDefault("address", u.getAddress()));
        u.setBloodGroup(body.getOrDefault("bloodGroup", u.getBloodGroup()));
        userRepo.save(u);
        return ResponseEntity.ok(Map.of("profile", Map.of("id", u.getId(), "fullName", u.getFullName())));
    }
}
