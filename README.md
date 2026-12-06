# MediBook — Doctor Appointment Booking System

MediBook is a full-stack healthcare appointment booking and clinic management platform featuring role-based portals for **Patients**, **Doctors**, and **Administrators**.

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons
- **Live Preview Server (Port 3000):** Node.js + Express + SQLite (`node:sqlite`) REST API with `scrypt` password hashing and HMAC-SHA256 Bearer authentication
- **Java Spring Boot + MySQL Backend (`/backend-spring-boot`):** Java 17, Spring Boot 3.3, Spring Web, Spring Data JPA, Spring Security (BCrypt + JJWT), MySQL 8

---

## Project Structure

```text
├── server.ts                          # Live Express REST API + Vite middleware (Port 3000)
├── server/
│   ├── auth.ts                        # scrypt hashing, HMAC Bearer token verification, RBAC guards
│   └── db.ts                          # Relational SQLite schema, double-booking unique index, seed data
├── backend-spring-boot/               # Complete Java Spring Boot + MySQL backend (Port 8080)
│   ├── pom.xml
│   └── src/main/
│       ├── resources/
│       │   ├── application.properties # MySQL datasource & JWT configuration
│       │   └── schema.sql             # MySQL schema with generated active_slot_guard unique key
│       └── java/com/medibook/
│           ├── MediBookApplication.java
│           ├── entity/                # User, Doctor, DoctorAvailability, Appointment, ContactMessage
│           ├── repository/            # Spring Data JPA repositories
│           ├── security/              # SecurityConfig (BCrypt + CORS + RBAC), JwtService, JwtAuthFilter
│           ├── service/               # AppointmentService (transactional booking), DataSeeder
│           └── controller/            # AuthController, DoctorPublicController, PatientAppointmentController,
│                                      # DoctorPortalController, AdminController, ContactController
└── src/
    ├── api/client.ts                  # Typed REST API client with Bearer token headers
    ├── context/AuthContext.tsx        # In-memory authentication state & role guards
    ├── context/ToastContext.tsx       # Non-blocking confirmation & notification banners
    ├── components/                    # Navbar, Footer, DoctorPortrait, StatusLabel, ProtectedRoute
    └── pages/                         # Home, About, FindDoctors, DoctorDetails, BookAppointment,
                                       # PatientAuth, DoctorLogin, AdminLogin, MyAppointments,
                                       # PatientDashboard, DoctorDashboard, AdminDashboard, ContactUs
```

---

## Core Features

1. **Patient Portal**
   - Register and log in with validated credentials.
   - Search and filter verified specialists by name, clinic, location, or medical specialization.
   - View doctor qualifications, experience, consultation fee, bio, and real-time slot availability.
   - Book appointments with automatic double-booking prevention (enforced both transactionally and at the database constraint level).
   - View booking confirmation codes, cancel pending/confirmed visits, review appointment history, and update patient profile details.

2. **Doctor Portal**
   - Secure login for physicians.
   - Manage clinic profile, bio, experience, and consultation fees.
   - Configure available dates and individual time slots.
   - View upcoming appointments, inspect patient details and symptoms, confirm or decline requests, and mark visits completed with clinical notes.

3. **Admin Portal**
   - First-run administrator claim flow or `ADMIN_PASSCODE` environment override.
   - Platform overview metrics, appointment status breakdown, and specialty volume reports.
   - Add, edit, verify, and delete doctor profiles.
   - Activate or deactivate patient accounts and oversee all bookings across the clinic network.

---

## Running Locally

### Option 1: Full-Stack Live Preview (Node.js + Express + Vite)

```bash
npm install
npm run dev
```

The application and REST API run together at `http://localhost:3000`.

### Option 2: Java Spring Boot + MySQL Backend

1. **Create the MySQL Database** (MySQL 8+ running on port `3306`):
   ```bash
   mysql -u root -p < backend-spring-boot/src/main/resources/schema.sql
   ```
2. **Set Environment Variables** (or edit `backend-spring-boot/src/main/resources/application.properties`):
   ```bash
   export MYSQL_USERNAME=root
   export MYSQL_PASSWORD=your_mysql_password
   export JWT_SECRET=replace-with-32-plus-byte-random-secret
   ```
3. **Run Spring Boot:**
   ```bash
   cd backend-spring-boot
   mvn spring-boot:run
   ```
   The Spring Boot REST API listens on `http://localhost:8080`.
4. **Point Vite Frontend to Spring Boot** (when running frontend separately):
   Set `VITE_API_BASE_URL=http://localhost:8080` and run `npm run dev`.

---

## Sample Test Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Patient** | `claire.bennett@example.com` | `Patient@123` |
| **Doctor (Cardiology)** | `alan.harrison@medibook.health` | `Doctor@123` |
| **Doctor (Dermatology)** | `sarah.jenkins@medibook.health` | `Doctor@123` |
| **Doctor (Neurology)** | `arthur.chen@medibook.health` | `Doctor@123` |
| **Admin** | Claimed on first visit at `/admin/login` (or via `ADMIN_PASSCODE` env var) | Set by administrator |
