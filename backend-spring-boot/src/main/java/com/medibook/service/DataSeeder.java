package com.medibook.service;

import com.medibook.entity.*;
import com.medibook.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {
    private final UserRepository userRepo;
    private final DoctorRepository doctorRepo;
    private final DoctorAvailabilityRepository availRepo;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
        UserRepository userRepo,
        DoctorRepository doctorRepo,
        DoctorAvailabilityRepository availRepo,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepo = userRepo;
        this.doctorRepo = doctorRepo;
        this.availRepo = availRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (doctorRepo.count() > 0) return;

        String doctorHash = passwordEncoder.encode("Doctor@123");
        String patientHash = passwordEncoder.encode("Patient@123");

        List<Object[]> seedDocs = List.of(
            new Object[]{"Dr. Alan Harrison", "alan.harrison@medibook.health", "Cardiology", "MD, FACC · Johns Hopkins University", 16, "180.00", "Pacific Heart & Vascular Center", "San Francisco, CA", true},
            new Object[]{"Dr. Sarah Jenkins", "sarah.jenkins@medibook.health", "Dermatology", "MD, FAAD · Stanford University", 11, "150.00", "Bayview Dermatology Clinic", "Palo Alto, CA", true},
            new Object[]{"Dr. Arthur Chen", "arthur.chen@medibook.health", "Neurology", "MD, PhD · Harvard Medical School", 21, "210.00", "Bay Neurological Institute", "San Francisco, CA", true},
            new Object[]{"Dr. Sarah Evans", "sarah.evans@medibook.health", "Pediatrics", "MD, FAAP · Columbia University", 12, "130.00", "Harbor Family Pediatrics", "Oakland, CA", true}
        );

        List<String> slots = List.of("09:00 AM", "09:30 AM", "10:00 AM", "11:00 AM", "01:30 PM", "02:30 PM", "03:30 PM", "04:30 PM");

        for (Object[] row : seedDocs) {
            User u = new User();
            u.setFullName((String) row[0]);
            u.setEmail((String) row[1]);
            u.setPasswordHash(doctorHash);
            u.setPhone("+1 (415) 890-2100");
            u.setRole(Role.DOCTOR);
            u.setActive(true);
            u = userRepo.save(u);

            Doctor d = new Doctor();
            d.setUser(u);
            d.setSpecialization((String) row[2]);
            d.setQualification((String) row[3]);
            d.setExperienceYears((Integer) row[4]);
            d.setConsultationFee(new BigDecimal((String) row[5]));
            d.setBio("Board-certified specialist providing comprehensive clinical care.");
            d.setClinicName((String) row[6]);
            d.setLocation((String) row[7]);
            d.setVerified((Boolean) row[8]);
            d = doctorRepo.save(d);

            for (int i = 0; i < 14; i++) {
                LocalDate date = LocalDate.now().plusDays(i);
                for (String slot : slots) {
                    DoctorAvailability da = new DoctorAvailability();
                    da.setDoctor(d);
                    da.setAvailableDate(date);
                    da.setTimeSlot(slot);
                    da.setAvailable(true);
                    availRepo.save(da);
                }
            }
        }

        User patient = new User();
        patient.setFullName("Claire Bennett");
        patient.setEmail("claire.bennett@example.com");
        patient.setPasswordHash(patientHash);
        patient.setPhone("+1 (415) 555-0142");
        patient.setRole(Role.PATIENT);
        patient.setBloodGroup("O+");
        userRepo.save(patient);
    }
}
