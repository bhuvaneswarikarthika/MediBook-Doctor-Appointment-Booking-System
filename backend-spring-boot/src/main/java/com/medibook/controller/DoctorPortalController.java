package com.medibook.controller;

import com.medibook.entity.*;
import com.medibook.repository.*;
import com.medibook.service.AppointmentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/doctor")
public class DoctorPortalController {
    private final DoctorRepository doctorRepo;
    private final UserRepository userRepo;
    private final DoctorAvailabilityRepository availRepo;
    private final AppointmentRepository apptRepo;
    private final AppointmentService appointmentService;

    public DoctorPortalController(
        DoctorRepository doctorRepo,
        UserRepository userRepo,
        DoctorAvailabilityRepository availRepo,
        AppointmentRepository apptRepo,
        AppointmentService appointmentService
    ) {
        this.doctorRepo = doctorRepo;
        this.userRepo = userRepo;
        this.availRepo = availRepo;
        this.apptRepo = apptRepo;
        this.appointmentService = appointmentService;
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication auth) {
        Doctor d = doctorRepo.findByUserId((Long) auth.getPrincipal()).orElse(null);
        if (d == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(Map.of("profile", Map.of(
            "id", d.getId(), "fullName", d.getUser().getFullName(), "email", d.getUser().getEmail(),
            "phone", d.getUser().getPhone(), "specialization", d.getSpecialization(),
            "qualification", d.getQualification(), "experienceYears", d.getExperienceYears(),
            "consultationFee", d.getConsultationFee(), "bio", d.getBio(),
            "clinicName", d.getClinicName(), "location", d.getLocation(),
            "languages", d.getLanguages(), "verified", d.isVerified()
        )));
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, Object> body, Authentication auth) {
        Doctor d = doctorRepo.findByUserId((Long) auth.getPrincipal()).orElse(null);
        if (d == null) return ResponseEntity.notFound().build();
        User u = d.getUser();
        u.setFullName(String.valueOf(body.getOrDefault("fullName", u.getFullName())));
        u.setPhone(String.valueOf(body.getOrDefault("phone", u.getPhone())));
        userRepo.save(u);

        d.setSpecialization(String.valueOf(body.getOrDefault("specialization", d.getSpecialization())));
        d.setQualification(String.valueOf(body.getOrDefault("qualification", d.getQualification())));
        d.setExperienceYears(Integer.parseInt(String.valueOf(body.getOrDefault("experienceYears", d.getExperienceYears()))));
        d.setConsultationFee(new BigDecimal(String.valueOf(body.getOrDefault("consultationFee", d.getConsultationFee()))));
        d.setClinicName(String.valueOf(body.getOrDefault("clinicName", d.getClinicName())));
        d.setLocation(String.valueOf(body.getOrDefault("location", d.getLocation())));
        d.setBio(String.valueOf(body.getOrDefault("bio", d.getBio())));
        doctorRepo.save(d);
        return ResponseEntity.ok(Map.of("success", true));
    }

    @PutMapping("/availability")
    public Map<String, Object> updateAvailability(@RequestBody Map<String, Object> body, Authentication auth) {
        Doctor d = doctorRepo.findByUserId((Long) auth.getPrincipal()).orElseThrow();
        LocalDate date = LocalDate.parse(String.valueOf(body.get("date")));
        @SuppressWarnings("unchecked")
        List<String> timeSlots = (List<String>) body.getOrDefault("timeSlots", List.of());

        availRepo.findByDoctorIdAndAvailableDateOrderByIdAsc(d.getId(), date).forEach(existing -> {
            existing.setAvailable(false);
            availRepo.save(existing);
        });

        for (String slot : timeSlots) {
            DoctorAvailability da = availRepo.findByDoctorIdAndAvailableDateAndTimeSlot(d.getId(), date, slot)
                .orElseGet(DoctorAvailability::new);
            da.setDoctor(d);
            da.setAvailableDate(date);
            da.setTimeSlot(slot);
            da.setAvailable(true);
            availRepo.save(da);
        }
        return Map.of("success", true, "date", date.toString(), "count", timeSlots.size());
    }

    @GetMapping("/appointments")
    public Map<String, Object> listAppointments(Authentication auth) {
        Doctor d = doctorRepo.findByUserId((Long) auth.getPrincipal()).orElseThrow();
        var list = apptRepo.findByDoctorIdOrderByAppointmentDateAscIdDesc(d.getId()).stream()
            .map(a -> Map.<String, Object>of(
                "id", a.getId(), "bookingCode", a.getBookingCode(),
                "appointmentDate", a.getAppointmentDate().toString(),
                "timeSlot", a.getTimeSlot(), "reason", a.getReason(),
                "symptoms", a.getSymptoms() != null ? a.getSymptoms() : "",
                "doctorNotes", a.getDoctorNotes() != null ? a.getDoctorNotes() : "",
                "consultationFee", a.getConsultationFee(), "status", a.getStatus().name(),
                "patientName", a.getPatient().getFullName(), "patientEmail", a.getPatient().getEmail()
            )).toList();
        return Map.of("appointments", list);
    }

    @PatchMapping("/appointments/{id}/status")
    public Map<String, Object> updateAppointmentStatus(@PathVariable Long id, @RequestBody Map<String, String> body, Authentication auth) {
        AppointmentStatus next = AppointmentStatus.valueOf(body.get("status").toUpperCase());
        appointmentService.updateStatusByDoctor(id, (Long) auth.getPrincipal(), next, body.get("doctorNotes"));
        return Map.of("success", true, "status", next.name());
    }
}
