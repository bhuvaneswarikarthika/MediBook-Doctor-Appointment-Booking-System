package com.medibook.controller;

import com.medibook.entity.*;
import com.medibook.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final UserRepository userRepo;
    private final DoctorRepository doctorRepo;
    private final AppointmentRepository apptRepo;
    private final ContactMessageRepository contactRepo;
    private final PasswordEncoder passwordEncoder;

    public AdminController(
        UserRepository userRepo,
        DoctorRepository doctorRepo,
        AppointmentRepository apptRepo,
        ContactMessageRepository contactRepo,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepo = userRepo;
        this.doctorRepo = doctorRepo;
        this.apptRepo = apptRepo;
        this.contactRepo = contactRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        long totalPatients = userRepo.countByRole(Role.PATIENT);
        long totalDoctors = doctorRepo.count();
        long verifiedDoctors = doctorRepo.countByVerifiedTrue();
        long totalAppointments = apptRepo.count();
        return Map.of("stats", Map.of(
            "totalPatients", totalPatients,
            "totalDoctors", totalDoctors,
            "verifiedDoctors", verifiedDoctors,
            "pendingVerifications", totalDoctors - verifiedDoctors,
            "totalAppointments", totalAppointments
        ));
    }

    @PostMapping("/doctors")
    public ResponseEntity<?> addDoctor(@RequestBody Map<String, Object> body) {
        String email = String.valueOf(body.get("email")).trim().toLowerCase();
        if (userRepo.findByEmail(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Email already registered."));
        }
        User u = new User();
        u.setFullName(String.valueOf(body.get("fullName")));
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode("Doctor@123"));
        u.setPhone(String.valueOf(body.getOrDefault("phone", "")));
        u.setRole(Role.DOCTOR);
        u = userRepo.save(u);

        Doctor d = new Doctor();
        d.setUser(u);
        d.setSpecialization(String.valueOf(body.get("specialization")));
        d.setQualification(String.valueOf(body.get("qualification")));
        d.setExperienceYears(Integer.parseInt(String.valueOf(body.getOrDefault("experienceYears", 5))));
        d.setConsultationFee(new BigDecimal(String.valueOf(body.getOrDefault("consultationFee", "150.00"))));
        d.setClinicName(String.valueOf(body.get("clinicName")));
        d.setLocation(String.valueOf(body.get("location")));
        d.setBio(String.valueOf(body.getOrDefault("bio", "")));
        d.setVerified(true);
        d = doctorRepo.save(d);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", d.getId()));
    }

    @PatchMapping("/doctors/{id}/verify")
    public Map<String, Object> verifyDoctor(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        Doctor d = doctorRepo.findById(id).orElseThrow();
        d.setVerified(Boolean.TRUE.equals(body.get("verified")));
        doctorRepo.save(d);
        return Map.of("success", true, "verified", d.isVerified());
    }

    @DeleteMapping("/doctors/{id}")
    public Map<String, Object> deleteDoctor(@PathVariable Long id) {
        Doctor d = doctorRepo.findById(id).orElseThrow();
        userRepo.delete(d.getUser());
        return Map.of("success", true);
    }

    @GetMapping("/patients")
    public Map<String, Object> listPatients() {
        var list = userRepo.findByRoleOrderByIdDesc(Role.PATIENT).stream().map(u -> Map.<String, Object>of(
            "id", u.getId(), "fullName", u.getFullName(), "email", u.getEmail(),
            "phone", u.getPhone(), "active", u.isActive(),
            "appointmentCount", apptRepo.countByPatientId(u.getId())
        )).toList();
        return Map.of("patients", list);
    }

    @PatchMapping("/patients/{id}/status")
    public Map<String, Object> togglePatient(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        User u = userRepo.findById(id).orElseThrow();
        u.setActive(Boolean.TRUE.equals(body.get("active")));
        userRepo.save(u);
        return Map.of("success", true, "active", u.isActive());
    }

    @GetMapping("/appointments")
    public Map<String, Object> listAppointments() {
        var list = apptRepo.findAllByOrderByAppointmentDateDescIdDesc().stream().map(a -> Map.<String, Object>of(
            "id", a.getId(), "bookingCode", a.getBookingCode(),
            "appointmentDate", a.getAppointmentDate().toString(),
            "timeSlot", a.getTimeSlot(), "reason", a.getReason(),
            "consultationFee", a.getConsultationFee(), "status", a.getStatus().name(),
            "patientName", a.getPatient().getFullName(), "doctorName", a.getDoctor().getUser().getFullName(),
            "specialization", a.getDoctor().getSpecialization()
        )).toList();
        return Map.of("appointments", list);
    }

    @PostMapping("/contact-preview")
    public long contactCount() {
        return contactRepo.count();
    }
}
