package com.medibook.controller;

import com.medibook.entity.ContactMessage;
import com.medibook.repository.ContactMessageRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/contact")
public class ContactController {
    private final ContactMessageRepository contactRepo;

    public ContactController(ContactMessageRepository contactRepo) {
        this.contactRepo = contactRepo;
    }

    @PostMapping
    public ResponseEntity<?> submit(@RequestBody Map<String, String> body) {
        String fullName = body.getOrDefault("fullName", "").trim();
        String email = body.getOrDefault("email", "").trim();
        String subject = body.getOrDefault("subject", "").trim();
        String message = body.getOrDefault("message", "").trim();

        if (fullName.isEmpty() || !email.contains("@") || subject.isEmpty() || message.length() < 10) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please fill in all fields."));
        }

        ContactMessage cm = new ContactMessage();
        cm.setFullName(fullName);
        cm.setEmail(email);
        cm.setSubject(subject);
        cm.setMessage(message);
        contactRepo.save(cm);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
            "success", true,
            "message", "Thank you. Our patient care desk has received your inquiry."
        ));
    }
}
