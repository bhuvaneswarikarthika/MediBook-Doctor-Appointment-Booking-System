package com.medibook.controller;

import com.medibook.entity.Role;
import com.medibook.entity.User;
import com.medibook.repository.DoctorRepository;
import com.medibook.repository.UserRepository;
import com.medibook.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository userRepo;
    private final DoctorRepository doctorRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final String adminPasscode;

    public AuthController(
        UserRepository userRepo,
        DoctorRepository doctorRepo,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        @Value("${medibook.admin.passcode:}") String adminPasscode
    ) {
        this.userRepo = userRepo;
        this.doctorRepo = doctorRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.adminPasscode = adminPasscode != null ? adminPasscode.trim() : "";
    }

    @PostMapping("/patient/register")
    public ResponseEntity<?> registerPatient(@RequestBody Map<String, String> body) {
        String fullName = body.getOrDefault("fullName", "").trim();
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");
        String phone = body.getOrDefault("phone", "").trim();

        if (fullName.length() < 2 || !email.contains("@") || password.length() < 8 || phone.length() < 7) {
            return ResponseEntity.badRequest().body(Map.of("error", "Valid name, email, phone, and password (8+ chars) are required."));
        }
        if (userRepo.findByEmail(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Email is already registered."));
        }

        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setPhone(phone);
        user.setRole(Role.PATIENT);
        user.setDateOfBirth(body.getOrDefault("dateOfBirth", ""));
        user.setGender(body.getOrDefault("gender", ""));
        user.setAddress(body.getOrDefault("address", ""));
        user.setBloodGroup(body.getOrDefault("bloodGroup", ""));
        user = userRepo.save(user);

        String token = jwtService.generateToken(user.getId(), user.getEmail(), "PATIENT", user.getFullName());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
            "token", token,
            "user", Map.of("id", user.getId(), "fullName", user.getFullName(), "email", user.getEmail(), "role", "PATIENT")
        ));
    }

    @PostMapping("/patient/login")
    public ResponseEntity<?> loginPatient(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");

        var userOpt = userRepo.findByEmailAndRole(email, Role.PATIENT);
        if (userOpt.isEmpty() || !passwordEncoder.matches(password, userOpt.get().getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid patient email or password."));
        }
        User user = userOpt.get();
        if (!user.isActive()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Account deactivated."));
        }
        String token = jwtService.generateToken(user.getId(), user.getEmail(), "PATIENT", user.getFullName());
        return ResponseEntity.ok(Map.of(
            "token", token,
            "user", Map.of("id", user.getId(), "fullName", user.getFullName(), "email", user.getEmail(), "phone", user.getPhone(), "role", "PATIENT")
        ));
    }

    @PostMapping("/doctor/login")
    public ResponseEntity<?> loginDoctor(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");

        var userOpt = userRepo.findByEmailAndRole(email, Role.DOCTOR);
        if (userOpt.isEmpty() || !passwordEncoder.matches(password, userOpt.get().getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid doctor email or password."));
        }
        User user = userOpt.get();
        var doc = doctorRepo.findByUserId(user.getId()).orElse(null);
        String token = jwtService.generateToken(user.getId(), user.getEmail(), "DOCTOR", user.getFullName());
        return ResponseEntity.ok(Map.of(
            "token", token,
            "user", Map.of(
                "id", user.getId(),
                "doctorId", doc != null ? doc.getId() : 0,
                "fullName", user.getFullName(),
                "email", user.getEmail(),
                "role", "DOCTOR"
            )
        ));
    }

    @GetMapping("/admin/status")
    public Map<String, Object> adminStatus() {
        var admin = userRepo.findFirstByRole(Role.ADMIN);
        return Map.of(
            "envConfigured", !adminPasscode.isEmpty(),
            "claimed", admin.isPresent()
        );
    }

    @PostMapping("/admin/claim")
    public ResponseEntity<?> claimAdmin(@RequestBody Map<String, String> body) {
        if (!adminPasscode.isEmpty() || userRepo.findFirstByRole(Role.ADMIN).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Administrator access already configured."));
        }
        String fullName = body.getOrDefault("fullName", "System Administrator").trim();
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");
        if (!email.contains("@") || password.length() < 8) {
            return ResponseEntity.badRequest().body(Map.of("error", "Valid email and 8+ character password required."));
        }

        User admin = new User();
        admin.setFullName(fullName);
        admin.setEmail(email);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(Role.ADMIN);
        admin = userRepo.save(admin);

        String token = jwtService.generateToken(admin.getId(), admin.getEmail(), "ADMIN", admin.getFullName());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
            "token", token,
            "user", Map.of("id", admin.getId(), "fullName", admin.getFullName(), "email", admin.getEmail(), "role", "ADMIN")
        ));
    }

    @PostMapping("/admin/login")
    public ResponseEntity<?> loginAdmin(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "admin@medibook.health").trim().toLowerCase();
        String password = body.getOrDefault("password", "");

        if (!adminPasscode.isEmpty()) {
            if (!adminPasscode.equals(password)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid administrator credentials."));
            }
            User admin = userRepo.findFirstByRole(Role.ADMIN).orElseGet(() -> {
                User u = new User();
                u.setFullName("MediBook Administrator");
                u.setEmail(email);
                u.setPasswordHash(passwordEncoder.encode(adminPasscode));
                u.setRole(Role.ADMIN);
                return userRepo.save(u);
            });
            String token = jwtService.generateToken(admin.getId(), admin.getEmail(), "ADMIN", admin.getFullName());
            return ResponseEntity.ok(Map.of("token", token, "user", Map.of("id", admin.getId(), "fullName", admin.getFullName(), "email", admin.getEmail(), "role", "ADMIN")));
        }

        var adminOpt = userRepo.findByEmailAndRole(email, Role.ADMIN);
        if (adminOpt.isEmpty() || !passwordEncoder.matches(password, adminOpt.get().getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid administrator email or password."));
        }
        User admin = adminOpt.get();
        String token = jwtService.generateToken(admin.getId(), admin.getEmail(), "ADMIN", admin.getFullName());
        return ResponseEntity.ok(Map.of("token", token, "user", Map.of("id", admin.getId(), "fullName", admin.getFullName(), "email", admin.getEmail(), "role", "ADMIN")));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        return userRepo.findById(userId)
            .<ResponseEntity<?>>map(u -> ResponseEntity.ok(Map.of(
                "user", Map.of("id", u.getId(), "fullName", u.getFullName(), "email", u.getEmail(), "phone", u.getPhone(), "role", u.getRole().name())
            )))
            .orElse(ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found")));
    }
}
