package com.medibook.controller;

import com.medibook.entity.AppointmentStatus;
import com.medibook.entity.Doctor;
import com.medibook.repository.AppointmentRepository;
import com.medibook.repository.DoctorAvailabilityRepository;
import com.medibook.repository.DoctorRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/doctors")
public class DoctorPublicController {
    private final DoctorRepository doctorRepo;
    private final DoctorAvailabilityRepository availRepo;
    private final AppointmentRepository apptRepo;

    public DoctorPublicController(
        DoctorRepository doctorRepo,
        DoctorAvailabilityRepository availRepo,
        AppointmentRepository apptRepo
    ) {
        this.doctorRepo = doctorRepo;
        this.availRepo = availRepo;
        this.apptRepo = apptRepo;
    }

    @GetMapping
    public Map<String, Object> listDoctors(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) String specialization,
        @RequestParam(defaultValue = "false") boolean includeUnverified
    ) {
        String cleanSpec = (specialization == null || specialization.equalsIgnoreCase("All") || specialization.isBlank()) ? null : specialization;
        String cleanQ = (q == null || q.isBlank()) ? null : q.trim();
        List<Doctor> docs = doctorRepo.searchDoctors(cleanQ, cleanSpec, includeUnverified);

        List<Map<String, Object>> result = docs.stream().map(d -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", d.getId());
            item.put("fullName", d.getUser().getFullName());
            item.put("email", d.getUser().getEmail());
            item.put("phone", d.getUser().getPhone());
            item.put("specialization", d.getSpecialization());
            item.put("qualification", d.getQualification());
            item.put("experienceYears", d.getExperienceYears());
            item.put("consultationFee", d.getConsultationFee());
            item.put("bio", d.getBio());
            item.put("clinicName", d.getClinicName());
            item.put("location", d.getLocation());
            item.put("languages", d.getLanguages());
            item.put("imageUrl", d.getImageUrl());
            item.put("verified", d.isVerified());
            item.put("rating", d.getRating());
            item.put("reviewCount", d.getReviewCount());
            return item;
        }).toList();

        return Map.of("doctors", result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getDoctor(@PathVariable Long id) {
        return doctorRepo.findById(id)
            .<ResponseEntity<?>>map(d -> ResponseEntity.ok(Map.of("doctor", Map.of(
                "id", d.getId(),
                "fullName", d.getUser().getFullName(),
                "specialization", d.getSpecialization(),
                "qualification", d.getQualification(),
                "experienceYears", d.getExperienceYears(),
                "consultationFee", d.getConsultationFee(),
                "bio", d.getBio(),
                "clinicName", d.getClinicName(),
                "location", d.getLocation(),
                "languages", d.getLanguages(),
                "imageUrl", d.getImageUrl(),
                "verified", d.isVerified(),
                "rating", d.getRating(),
                "reviewCount", d.getReviewCount()
            ))))
            .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/slots")
    public Map<String, Object> getSlots(@PathVariable Long id, @RequestParam(required = false) String date) {
        LocalDate today = LocalDate.now();
        var upcoming = availRepo.findByDoctorIdAndAvailableDateGreaterThanEqualAndAvailableTrueOrderByAvailableDateAsc(id, today);
        List<String> dates = upcoming.stream().map(a -> a.getAvailableDate().toString()).distinct().limit(21).toList();

        LocalDate target = (date != null && !date.isBlank()) ? LocalDate.parse(date)
            : (dates.isEmpty() ? today : LocalDate.parse(dates.get(0)));

        var daySlots = availRepo.findByDoctorIdAndAvailableDateOrderByIdAsc(id, target).stream()
            .filter(s -> s.isAvailable())
            .map(s -> {
                boolean booked = apptRepo.existsByDoctorIdAndAppointmentDateAndTimeSlotAndStatusNot(
                    id, target, s.getTimeSlot(), AppointmentStatus.CANCELLED
                );
                return Map.of("id", s.getId(), "date", target.toString(), "timeSlot", s.getTimeSlot(), "available", !booked);
            }).toList();

        return Map.of("availableDates", dates, "selectedDate", target.toString(), "slots", daySlots);
    }
}
