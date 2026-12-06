import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  requireAuth,
  signToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { db, initDatabase } from './server/db.ts';

dotenv.config();

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function cleanString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function getConfiguredAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function timingSafeTextMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================

app.post('/api/auth/patient/register', (req, res) => {
  const fullName = cleanString(req.body?.fullName, 120);
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const phone = cleanString(req.body?.phone, 40);
  const dateOfBirth = cleanString(req.body?.dateOfBirth, 20);
  const gender = cleanString(req.body?.gender, 30);
  const address = cleanString(req.body?.address, 250);
  const bloodGroup = cleanString(req.body?.bloodGroup, 10);

  if (!fullName || fullName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    return;
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }
  if (!phone || phone.length < 7) {
    res.status(400).json({ error: 'Please enter a valid phone number.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email address already exists.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const insert = db.prepare(`
    INSERT INTO users (full_name, email, password_hash, phone, role, active, date_of_birth, gender, address, blood_group)
    VALUES (?, ?, ?, ?, 'PATIENT', 1, ?, ?, ?, ?)
  `);
  const result = insert.run(fullName, email, passwordHash, phone, dateOfBirth, gender, address, bloodGroup);
  const userId = Number(result.lastInsertRowid);

  const token = signToken({
    sub: userId,
    email,
    role: 'PATIENT',
    name: fullName,
  });

  res.status(201).json({
    token,
    user: {
      id: userId,
      fullName,
      email,
      phone,
      role: 'PATIENT',
      dateOfBirth,
      gender,
      address,
      bloodGroup,
    },
  });
});

app.post('/api/auth/patient/login', (req, res) => {
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!EMAIL_RE.test(email) || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = db.prepare(`
    SELECT id, full_name, email, password_hash, phone, role, active, date_of_birth, gender, address, blood_group
    FROM users WHERE email = ? AND role = 'PATIENT'
  `).get(email) as Record<string, unknown> | undefined;

  if (!user || !verifyPassword(password, String(user.password_hash))) {
    res.status(401).json({ error: 'Invalid patient email or password.' });
    return;
  }

  if (Number(user.active) !== 1) {
    res.status(403).json({ error: 'This patient account has been deactivated. Contact support.' });
    return;
  }

  const token = signToken({
    sub: Number(user.id),
    email: String(user.email),
    role: 'PATIENT',
    name: String(user.full_name),
  });

  res.json({
    token,
    user: {
      id: Number(user.id),
      fullName: String(user.full_name),
      email: String(user.email),
      phone: String(user.phone),
      role: 'PATIENT',
      dateOfBirth: String(user.date_of_birth || ''),
      gender: String(user.gender || ''),
      address: String(user.address || ''),
      bloodGroup: String(user.blood_group || ''),
    },
  });
});

app.post('/api/auth/doctor/login', (req, res) => {
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!EMAIL_RE.test(email) || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const row = db.prepare(`
    SELECT u.id as user_id, u.full_name, u.email, u.password_hash, u.phone, u.active,
           d.id as doctor_id, d.specialization, d.qualification, d.experience_years,
           d.consultation_fee, d.clinic_name, d.location, d.verified, d.image_url
    FROM users u
    JOIN doctors d ON d.user_id = u.id
    WHERE u.email = ? AND u.role = 'DOCTOR'
  `).get(email) as Record<string, unknown> | undefined;

  if (!row || !verifyPassword(password, String(row.password_hash))) {
    res.status(401).json({ error: 'Invalid doctor email or password.' });
    return;
  }

  if (Number(row.active) !== 1) {
    res.status(403).json({ error: 'This doctor account is currently suspended.' });
    return;
  }

  const token = signToken({
    sub: Number(row.user_id),
    email: String(row.email),
    role: 'DOCTOR',
    name: String(row.full_name),
  });

  res.json({
    token,
    user: {
      id: Number(row.user_id),
      doctorId: Number(row.doctor_id),
      fullName: String(row.full_name),
      email: String(row.email),
      phone: String(row.phone),
      role: 'DOCTOR',
      specialization: String(row.specialization),
      verified: Number(row.verified) === 1,
      imageUrl: String(row.image_url || ''),
    },
  });
});

app.get('/api/auth/admin/status', (_req, res) => {
  const envPasscode = getConfiguredAdminPasscode();
  const adminRow = db.prepare("SELECT id, email, full_name FROM users WHERE role = 'ADMIN' LIMIT 1").get() as
    | { id: number; email: string; full_name: string }
    | undefined;

  res.json({
    envConfigured: envPasscode.length > 0,
    claimed: Boolean(adminRow),
    adminEmail: adminRow ? adminRow.email : null,
  });
});

app.post('/api/auth/admin/claim', (req, res) => {
  if (getConfiguredAdminPasscode().length > 0) {
    res.status(403).json({ error: 'Administrator passcode is configured via environment settings.' });
    return;
  }

  const fullName = cleanString(req.body?.fullName, 120) || 'System Administrator';
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: 'Please enter a valid administrator email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
    return;
  }

  try {
    db.exec('BEGIN IMMEDIATE');
    const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'ADMIN' LIMIT 1").get();
    if (existingAdmin) {
      db.exec('ROLLBACK');
      res.status(409).json({ error: 'Administrator access has already been claimed.' });
      return;
    }

    const emailConflict = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (emailConflict) {
      db.exec('ROLLBACK');
      res.status(409).json({ error: 'That email address is already registered.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const result = db.prepare(`
      INSERT INTO users (full_name, email, password_hash, phone, role, active)
      VALUES (?, ?, ?, '', 'ADMIN', 1)
    `).run(fullName, email, passwordHash);

    db.exec('COMMIT');

    const userId = Number(result.lastInsertRowid);
    const token = signToken({
      sub: userId,
      email,
      role: 'ADMIN',
      name: fullName,
    });

    res.status(201).json({
      token,
      user: {
        id: userId,
        fullName,
        email,
        role: 'ADMIN',
      },
    });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback errors
    }
    res.status(500).json({ error: 'Unable to claim administrator access.' });
  }
});

app.post('/api/auth/admin/login', (req, res) => {
  const email = cleanString(req.body?.email, 160).toLowerCase() || 'admin@medibook.health';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const envPasscode = getConfiguredAdminPasscode();

  if (!password) {
    res.status(400).json({ error: 'Password is required.' });
    return;
  }

  if (envPasscode.length > 0) {
    if (!timingSafeTextMatch(password, envPasscode)) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }
    let adminUser = db.prepare("SELECT id, full_name, email FROM users WHERE role = 'ADMIN' LIMIT 1").get() as
      | { id: number; full_name: string; email: string }
      | undefined;

    if (!adminUser) {
      const insert = db.prepare(`
        INSERT INTO users (full_name, email, password_hash, phone, role, active)
        VALUES ('MediBook Administrator', ?, ?, '', 'ADMIN', 1)
      `).run(email, hashPassword(envPasscode));
      adminUser = {
        id: Number(insert.lastInsertRowid),
        full_name: 'MediBook Administrator',
        email,
      };
    }

    const token = signToken({
      sub: adminUser.id,
      email: adminUser.email,
      role: 'ADMIN',
      name: adminUser.full_name,
    });

    res.json({
      token,
      user: {
        id: adminUser.id,
        fullName: adminUser.full_name,
        email: adminUser.email,
        role: 'ADMIN',
      },
    });
    return;
  }

  const adminRow = db.prepare(`
    SELECT id, full_name, email, password_hash, active
    FROM users WHERE email = ? AND role = 'ADMIN'
  `).get(email) as Record<string, unknown> | undefined;

  if (!adminRow || !verifyPassword(password, String(adminRow.password_hash))) {
    res.status(401).json({ error: 'Invalid administrator email or password.' });
    return;
  }

  const token = signToken({
    sub: Number(adminRow.id),
    email: String(adminRow.email),
    role: 'ADMIN',
    name: String(adminRow.full_name),
  });

  res.json({
    token,
    user: {
      id: Number(adminRow.id),
      fullName: String(adminRow.full_name),
      email: String(adminRow.email),
      role: 'ADMIN',
    },
  });
});

app.get('/api/auth/me', requireAuth(), (req: AuthenticatedRequest, res) => {
  const user = db.prepare(`
    SELECT id, full_name, email, phone, role, active, date_of_birth, gender, address, blood_group
    FROM users WHERE id = ?
  `).get(req.user!.sub) as Record<string, unknown> | undefined;

  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  res.json({
    user: {
      id: Number(user.id),
      fullName: String(user.full_name),
      email: String(user.email),
      phone: String(user.phone || ''),
      role: String(user.role),
      dateOfBirth: String(user.date_of_birth || ''),
      gender: String(user.gender || ''),
      address: String(user.address || ''),
      bloodGroup: String(user.blood_group || ''),
    },
  });
});

// ============================================================================
// PUBLIC DOCTOR DISCOVERY ROUTES
// ============================================================================

app.get('/api/doctors', (req, res) => {
  const q = cleanString(req.query.q, 100).toLowerCase();
  const specialization = cleanString(req.query.specialization, 80);
  const includeUnverified = req.query.includeUnverified === 'true';

  let sql = `
    SELECT d.id, d.user_id, u.full_name, u.email, u.phone,
           d.specialization, d.qualification, d.experience_years,
           d.consultation_fee, d.bio, d.clinic_name, d.location,
           d.languages, d.image_url, d.verified, d.rating, d.review_count
    FROM doctors d
    JOIN users u ON u.id = d.user_id
    WHERE u.active = 1
  `;
  const params: (string | number)[] = [];

  if (!includeUnverified) {
    sql += ' AND d.verified = 1';
  }
  if (specialization && specialization !== 'All') {
    sql += ' AND LOWER(d.specialization) = LOWER(?)';
    params.push(specialization);
  }
  if (q) {
    sql += ' AND (LOWER(u.full_name) LIKE ? OR LOWER(d.specialization) LIKE ? OR LOWER(d.clinic_name) LIKE ? OR LOWER(d.location) LIKE ?)';
    const pattern = `%${q}%`;
    params.push(pattern, pattern, pattern, pattern);
  }

  sql += ' ORDER BY d.rating DESC, d.experience_years DESC';
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];

  const today = new Date().toISOString().slice(0, 10);
  const doctors = rows.map((row) => {
    const nextSlot = db.prepare(`
      SELECT da.available_date, da.time_slot
      FROM doctor_availability da
      WHERE da.doctor_id = ? AND da.is_available = 1 AND da.available_date >= ?
        AND NOT EXISTS (
          SELECT 1 FROM appointments a
          WHERE a.doctor_id = da.doctor_id
            AND a.appointment_date = da.available_date
            AND a.time_slot = da.time_slot
            AND a.status != 'CANCELLED'
        )
      ORDER BY da.available_date ASC, da.id ASC
      LIMIT 1
    `).get(Number(row.id), today) as { available_date: string; time_slot: string } | undefined;

    return {
      id: Number(row.id),
      userId: Number(row.user_id),
      fullName: String(row.full_name),
      email: String(row.email),
      phone: String(row.phone),
      specialization: String(row.specialization),
      qualification: String(row.qualification),
      experienceYears: Number(row.experience_years),
      consultationFee: Number(row.consultation_fee),
      bio: String(row.bio),
      clinicName: String(row.clinic_name),
      location: String(row.location),
      languages: String(row.languages),
      imageUrl: String(row.image_url || ''),
      verified: Number(row.verified) === 1,
      rating: Number(row.rating),
      reviewCount: Number(row.review_count),
      nextAvailable: nextSlot ? `${nextSlot.available_date} · ${nextSlot.time_slot}` : 'No upcoming slots',
    };
  });

  res.json({ doctors });
});

app.get('/api/doctors/:id', (req, res) => {
  const doctorId = Number(req.params.id);
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
    return;
  }

  const row = db.prepare(`
    SELECT d.id, d.user_id, u.full_name, u.email, u.phone,
           d.specialization, d.qualification, d.experience_years,
           d.consultation_fee, d.bio, d.clinic_name, d.location,
           d.languages, d.image_url, d.verified, d.rating, d.review_count
    FROM doctors d
    JOIN users u ON u.id = d.user_id
    WHERE d.id = ? AND u.active = 1
  `).get(doctorId) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Doctor profile not found.' });
    return;
  }

  res.json({
    doctor: {
      id: Number(row.id),
      userId: Number(row.user_id),
      fullName: String(row.full_name),
      email: String(row.email),
      phone: String(row.phone),
      specialization: String(row.specialization),
      qualification: String(row.qualification),
      experienceYears: Number(row.experience_years),
      consultationFee: Number(row.consultation_fee),
      bio: String(row.bio),
      clinicName: String(row.clinic_name),
      location: String(row.location),
      languages: String(row.languages),
      imageUrl: String(row.image_url || ''),
      verified: Number(row.verified) === 1,
      rating: Number(row.rating),
      reviewCount: Number(row.review_count),
    },
  });
});

app.get('/api/doctors/:id/slots', (req, res) => {
  const doctorId = Number(req.params.id);
  const date = cleanString(req.query.date, 20);
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  if (date && !DATE_RE.test(date)) {
    res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
    return;
  }

  const dates = db.prepare(`
    SELECT DISTINCT available_date
    FROM doctor_availability
    WHERE doctor_id = ? AND is_available = 1 AND available_date >= ?
    ORDER BY available_date ASC
    LIMIT 21
  `).all(doctorId, today) as { available_date: string }[];

  const targetDate = date || (dates[0]?.available_date ?? today);

  const slots = db.prepare(`
    SELECT da.id, da.available_date, da.time_slot, da.is_available,
           CASE WHEN EXISTS (
             SELECT 1 FROM appointments a
             WHERE a.doctor_id = da.doctor_id
               AND a.appointment_date = da.available_date
               AND a.time_slot = da.time_slot
               AND a.status != 'CANCELLED'
           ) THEN 1 ELSE 0 END AS is_booked
    FROM doctor_availability da
    WHERE da.doctor_id = ? AND da.available_date = ? AND da.is_available = 1
    ORDER BY da.id ASC
  `).all(doctorId, targetDate) as {
    id: number;
    available_date: string;
    time_slot: string;
    is_available: number;
    is_booked: number;
  }[];

  res.json({
    availableDates: dates.map((d) => d.available_date),
    selectedDate: targetDate,
    slots: slots.map((s) => ({
      id: s.id,
      date: s.available_date,
      timeSlot: s.time_slot,
      available: s.is_booked === 0,
    })),
  });
});

// ============================================================================
// PATIENT APPOINTMENT & PROFILE ROUTES
// ============================================================================

app.post('/api/appointments', requireAuth(['PATIENT']), (req: AuthenticatedRequest, res) => {
  const doctorId = Number(req.body?.doctorId);
  const appointmentDate = cleanString(req.body?.appointmentDate, 20);
  const timeSlot = cleanString(req.body?.timeSlot, 30);
  const reason = cleanString(req.body?.reason, 200);
  const symptoms = cleanString(req.body?.symptoms, 800);

  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    res.status(400).json({ error: 'Please select a valid specialist.' });
    return;
  }
  if (!DATE_RE.test(appointmentDate)) {
    res.status(400).json({ error: 'Please select a valid appointment date.' });
    return;
  }
  if (!timeSlot) {
    res.status(400).json({ error: 'Please select an available time slot.' });
    return;
  }
  if (!reason || reason.length < 3) {
    res.status(400).json({ error: 'Please enter the reason for your visit.' });
    return;
  }

  try {
    db.exec('BEGIN IMMEDIATE');

    const doctor = db.prepare(`
      SELECT d.id, d.consultation_fee, d.verified, d.specialization, d.clinic_name, d.location, u.full_name, u.active
      FROM doctors d
      JOIN users u ON u.id = d.user_id
      WHERE d.id = ?
    `).get(doctorId) as Record<string, unknown> | undefined;

    if (!doctor || Number(doctor.active) !== 1 || Number(doctor.verified) !== 1) {
      db.exec('ROLLBACK');
      res.status(404).json({ error: 'This specialist is not currently accepting bookings.' });
      return;
    }

    const slotRecord = db.prepare(`
      SELECT id FROM doctor_availability
      WHERE doctor_id = ? AND available_date = ? AND time_slot = ? AND is_available = 1
    `).get(doctorId, appointmentDate, timeSlot);

    if (!slotRecord) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: 'The selected time slot is not in this doctor’s available schedule.' });
      return;
    }

    const existingBooking = db.prepare(`
      SELECT id FROM appointments
      WHERE doctor_id = ? AND appointment_date = ? AND time_slot = ? AND status != 'CANCELLED'
    `).get(doctorId, appointmentDate, timeSlot);

    if (existingBooking) {
      db.exec('ROLLBACK');
      res.status(409).json({ error: 'This time slot has already been booked. Please choose another slot.' });
      return;
    }

    const bookingCode = `MB-${Math.floor(10000 + crypto.randomInt(90000))}`;
    const insert = db.prepare(`
      INSERT INTO appointments (
        booking_code, patient_id, doctor_id, appointment_date, time_slot,
        reason, symptoms, consultation_fee, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')
    `);

    const result = insert.run(
      bookingCode,
      req.user!.sub,
      doctorId,
      appointmentDate,
      timeSlot,
      reason,
      symptoms,
      Number(doctor.consultation_fee)
    );

    db.exec('COMMIT');

    res.status(201).json({
      appointment: {
        id: Number(result.lastInsertRowid),
        bookingCode,
        doctorId,
        doctorName: String(doctor.full_name),
        specialization: String(doctor.specialization),
        clinicName: String(doctor.clinic_name),
        location: String(doctor.location),
        appointmentDate,
        timeSlot,
        reason,
        symptoms,
        consultationFee: Number(doctor.consultation_fee),
        status: 'PENDING',
      },
    });
  } catch (err: unknown) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE') || msg.includes('idx_unique_active_booking')) {
      res.status(409).json({ error: 'This time slot was just reserved by another patient. Please pick another slot.' });
      return;
    }
    res.status(500).json({ error: 'Could not complete appointment booking.' });
  }
});

app.get('/api/appointments/my', requireAuth(['PATIENT']), (req: AuthenticatedRequest, res) => {
  const rows = db.prepare(`
    SELECT a.id, a.booking_code, a.appointment_date, a.time_slot, a.reason, a.symptoms,
           a.doctor_notes, a.consultation_fee, a.status, a.created_at,
           d.id as doctor_id, u.full_name as doctor_name, d.specialization,
           d.clinic_name, d.location, d.image_url
    FROM appointments a
    JOIN doctors d ON d.id = a.doctor_id
    JOIN users u ON u.id = d.user_id
    WHERE a.patient_id = ?
    ORDER BY a.appointment_date DESC, a.id DESC
  `).all(req.user!.sub) as Record<string, unknown>[];

  res.json({
    appointments: rows.map((r) => ({
      id: Number(r.id),
      bookingCode: String(r.booking_code),
      appointmentDate: String(r.appointment_date),
      timeSlot: String(r.time_slot),
      reason: String(r.reason),
      symptoms: String(r.symptoms || ''),
      doctorNotes: String(r.doctor_notes || ''),
      consultationFee: Number(r.consultation_fee),
      status: String(r.status),
      createdAt: String(r.created_at),
      doctorId: Number(r.doctor_id),
      doctorName: String(r.doctor_name),
      specialization: String(r.specialization),
      clinicName: String(r.clinic_name),
      location: String(r.location),
      doctorImageUrl: String(r.image_url || ''),
    })),
  });
});

app.patch('/api/appointments/:id/cancel', requireAuth(['PATIENT']), (req: AuthenticatedRequest, res) => {
  const appointmentId = Number(req.params.id);
  if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
    res.status(400).json({ error: 'Invalid appointment ID.' });
    return;
  }

  const appt = db.prepare('SELECT id, patient_id, status FROM appointments WHERE id = ?').get(appointmentId) as
    | { id: number; patient_id: number; status: string }
    | undefined;

  if (!appt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  if (appt.patient_id !== req.user!.sub) {
    res.status(403).json({ error: 'You can only cancel your own appointments.' });
    return;
  }
  if (appt.status === 'COMPLETED' || appt.status === 'CANCELLED') {
    res.status(400).json({ error: `Cannot cancel an appointment that is already ${appt.status.toLowerCase()}.` });
    return;
  }

  db.prepare("UPDATE appointments SET status = 'CANCELLED', updated_at = datetime('now') WHERE id = ?").run(appointmentId);
  res.json({ success: true, status: 'CANCELLED' });
});

app.get('/api/patient/profile', requireAuth(['PATIENT']), (req: AuthenticatedRequest, res) => {
  const user = db.prepare(`
    SELECT id, full_name, email, phone, date_of_birth, gender, address, blood_group
    FROM users WHERE id = ? AND role = 'PATIENT'
  `).get(req.user!.sub) as Record<string, unknown> | undefined;

  if (!user) {
    res.status(404).json({ error: 'Patient profile not found.' });
    return;
  }

  res.json({
    profile: {
      id: Number(user.id),
      fullName: String(user.full_name),
      email: String(user.email),
      phone: String(user.phone || ''),
      dateOfBirth: String(user.date_of_birth || ''),
      gender: String(user.gender || ''),
      address: String(user.address || ''),
      bloodGroup: String(user.blood_group || ''),
    },
  });
});

app.put('/api/patient/profile', requireAuth(['PATIENT']), (req: AuthenticatedRequest, res) => {
  const fullName = cleanString(req.body?.fullName, 120);
  const phone = cleanString(req.body?.phone, 40);
  const dateOfBirth = cleanString(req.body?.dateOfBirth, 20);
  const gender = cleanString(req.body?.gender, 30);
  const address = cleanString(req.body?.address, 250);
  const bloodGroup = cleanString(req.body?.bloodGroup, 10);

  if (!fullName || fullName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }

  db.prepare(`
    UPDATE users
    SET full_name = ?, phone = ?, date_of_birth = ?, gender = ?, address = ?, blood_group = ?
    WHERE id = ? AND role = 'PATIENT'
  `).run(fullName, phone, dateOfBirth, gender, address, bloodGroup, req.user!.sub);

  res.json({
    profile: {
      id: req.user!.sub,
      fullName,
      email: req.user!.email,
      phone,
      dateOfBirth,
      gender,
      address,
      bloodGroup,
    },
  });
});

// ============================================================================
// DOCTOR PORTAL ROUTES
// ============================================================================

function getDoctorByUserId(userId: number) {
  return db.prepare(`
    SELECT d.id, d.user_id, u.full_name, u.email, u.phone,
           d.specialization, d.qualification, d.experience_years,
           d.consultation_fee, d.bio, d.clinic_name, d.location,
           d.languages, d.image_url, d.verified
    FROM doctors d
    JOIN users u ON u.id = d.user_id
    WHERE d.user_id = ?
  `).get(userId) as Record<string, unknown> | undefined;
}

app.get('/api/doctor/profile', requireAuth(['DOCTOR']), (req: AuthenticatedRequest, res) => {
  const row = getDoctorByUserId(req.user!.sub);
  if (!row) {
    res.status(404).json({ error: 'Doctor profile not found.' });
    return;
  }

  res.json({
    profile: {
      id: Number(row.id),
      userId: Number(row.user_id),
      fullName: String(row.full_name),
      email: String(row.email),
      phone: String(row.phone || ''),
      specialization: String(row.specialization),
      qualification: String(row.qualification),
      experienceYears: Number(row.experience_years),
      consultationFee: Number(row.consultation_fee),
      bio: String(row.bio),
      clinicName: String(row.clinic_name),
      location: String(row.location),
      languages: String(row.languages),
      imageUrl: String(row.image_url || ''),
      verified: Number(row.verified) === 1,
    },
  });
});

app.put('/api/doctor/profile', requireAuth(['DOCTOR']), (req: AuthenticatedRequest, res) => {
  const row = getDoctorByUserId(req.user!.sub);
  if (!row) {
    res.status(404).json({ error: 'Doctor profile not found.' });
    return;
  }

  const fullName = cleanString(req.body?.fullName, 120);
  const phone = cleanString(req.body?.phone, 40);
  const specialization = cleanString(req.body?.specialization, 80);
  const qualification = cleanString(req.body?.qualification, 200);
  const experienceYears = Number(req.body?.experienceYears);
  const consultationFee = Number(req.body?.consultationFee);
  const bio = cleanString(req.body?.bio, 1000);
  const clinicName = cleanString(req.body?.clinicName, 160);
  const location = cleanString(req.body?.location, 120);
  const languages = cleanString(req.body?.languages, 120);

  if (!fullName || !specialization || !qualification || !clinicName || !location) {
    res.status(400).json({ error: 'Name, specialization, qualification, clinic, and location are required.' });
    return;
  }
  if (!Number.isFinite(experienceYears) || experienceYears < 0 || !Number.isFinite(consultationFee) || consultationFee < 0) {
    res.status(400).json({ error: 'Experience and consultation fee must be valid positive numbers.' });
    return;
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('UPDATE users SET full_name = ?, phone = ? WHERE id = ?').run(fullName, phone, req.user!.sub);
    db.prepare(`
      UPDATE doctors
      SET specialization = ?, qualification = ?, experience_years = ?, consultation_fee = ?,
          bio = ?, clinic_name = ?, location = ?, languages = ?
      WHERE id = ?
    `).run(
      specialization,
      qualification,
      Math.round(experienceYears),
      consultationFee,
      bio,
      clinicName,
      location,
      languages || 'English',
      Number(row.id)
    );
    db.exec('COMMIT');
  } catch {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'Failed to update doctor profile.' });
    return;
  }

  res.json({ success: true });
});

app.get('/api/doctor/availability', requireAuth(['DOCTOR']), (req: AuthenticatedRequest, res) => {
  const doc = getDoctorByUserId(req.user!.sub);
  if (!doc) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }
  const date = cleanString(req.query.date, 20) || new Date().toISOString().slice(0, 10);
  if (!DATE_RE.test(date)) {
    res.status(400).json({ error: 'Invalid date.' });
    return;
  }

  const rows = db.prepare(`
    SELECT da.time_slot, da.is_available,
           CASE WHEN EXISTS (
             SELECT 1 FROM appointments a
             WHERE a.doctor_id = da.doctor_id
               AND a.appointment_date = da.available_date
               AND a.time_slot = da.time_slot
               AND a.status != 'CANCELLED'
           ) THEN 1 ELSE 0 END AS is_booked
    FROM doctor_availability da
    WHERE da.doctor_id = ? AND da.available_date = ?
  `).all(Number(doc.id), date) as { time_slot: string; is_available: number; is_booked: number }[];

  res.json({
    date,
    slots: rows.map((r) => ({
      timeSlot: r.time_slot,
      enabled: r.is_available === 1,
      booked: r.is_booked === 1,
    })),
  });
});

app.put('/api/doctor/availability', requireAuth(['DOCTOR']), (req: AuthenticatedRequest, res) => {
  const doc = getDoctorByUserId(req.user!.sub);
  if (!doc) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }
  const date = cleanString(req.body?.date, 20);
  const timeSlots = Array.isArray(req.body?.timeSlots) ? req.body.timeSlots : [];

  if (!DATE_RE.test(date)) {
    res.status(400).json({ error: 'Valid date (YYYY-MM-DD) is required.' });
    return;
  }

  const cleanSlots = timeSlots
    .map((s: unknown) => cleanString(s, 30))
    .filter((s: string) => s.length > 0);

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`
      UPDATE doctor_availability
      SET is_available = 0
      WHERE doctor_id = ? AND available_date = ?
    `).run(Number(doc.id), date);

    const upsert = db.prepare(`
      INSERT INTO doctor_availability (doctor_id, available_date, time_slot, is_available)
      VALUES (?, ?, ?, 1)
      ON CONFLICT(doctor_id, available_date, time_slot)
      DO UPDATE SET is_available = 1
    `);

    for (const slot of cleanSlots) {
      upsert.run(Number(doc.id), date, slot);
    }

    db.exec('COMMIT');
  } catch {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'Could not update availability schedule.' });
    return;
  }

  res.json({ success: true, date, count: cleanSlots.length });
});

app.get('/api/doctor/appointments', requireAuth(['DOCTOR']), (req: AuthenticatedRequest, res) => {
  const doc = getDoctorByUserId(req.user!.sub);
  if (!doc) {
    res.status(404).json({ error: 'Doctor profile not found.' });
    return;
  }

  const rows = db.prepare(`
    SELECT a.id, a.booking_code, a.appointment_date, a.time_slot, a.reason, a.symptoms,
           a.doctor_notes, a.consultation_fee, a.status, a.created_at,
           u.id as patient_id, u.full_name as patient_name, u.email as patient_email,
           u.phone as patient_phone, u.date_of_birth, u.gender, u.blood_group
    FROM appointments a
    JOIN users u ON u.id = a.patient_id
    WHERE a.doctor_id = ?
    ORDER BY a.appointment_date ASC, a.id DESC
  `).all(Number(doc.id)) as Record<string, unknown>[];

  res.json({
    appointments: rows.map((r) => ({
      id: Number(r.id),
      bookingCode: String(r.booking_code),
      appointmentDate: String(r.appointment_date),
      timeSlot: String(r.time_slot),
      reason: String(r.reason),
      symptoms: String(r.symptoms || ''),
      doctorNotes: String(r.doctor_notes || ''),
      consultationFee: Number(r.consultation_fee),
      status: String(r.status),
      createdAt: String(r.created_at),
      patientId: Number(r.patient_id),
      patientName: String(r.patient_name),
      patientEmail: String(r.patient_email),
      patientPhone: String(r.patient_phone || ''),
      patientDob: String(r.date_of_birth || ''),
      patientGender: String(r.gender || ''),
      patientBloodGroup: String(r.blood_group || ''),
    })),
  });
});

app.patch('/api/doctor/appointments/:id/status', requireAuth(['DOCTOR']), (req: AuthenticatedRequest, res) => {
  const doc = getDoctorByUserId(req.user!.sub);
  if (!doc) {
    res.status(404).json({ error: 'Doctor profile not found.' });
    return;
  }

  const appointmentId = Number(req.params.id);
  const nextStatus = cleanString(req.body?.status, 20).toUpperCase();
  const doctorNotes = cleanString(req.body?.doctorNotes, 1000);

  if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
    res.status(400).json({ error: 'Invalid appointment ID.' });
    return;
  }
  if (!['CONFIRMED', 'COMPLETED', 'CANCELLED'].includes(nextStatus)) {
    res.status(400).json({ error: 'Invalid appointment status update.' });
    return;
  }

  const appt = db.prepare('SELECT id, doctor_id, status FROM appointments WHERE id = ?').get(appointmentId) as
    | { id: number; doctor_id: number; status: string }
    | undefined;

  if (!appt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  if (appt.doctor_id !== Number(doc.id)) {
    res.status(403).json({ error: 'You can only manage your own appointments.' });
    return;
  }

  db.prepare(`
    UPDATE appointments
    SET status = ?,
        doctor_notes = CASE WHEN ? != '' THEN ? ELSE doctor_notes END,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(nextStatus, doctorNotes, doctorNotes, appointmentId);

  res.json({ success: true, status: nextStatus });
});

// ============================================================================
// ADMIN PORTAL ROUTES
// ============================================================================

app.get('/api/admin/stats', requireAuth(['ADMIN']), (_req, res) => {
  const totalPatients = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'PATIENT'").get() as { c: number }).c;
  const totalDoctors = (db.prepare('SELECT COUNT(*) as c FROM doctors').get() as { c: number }).c;
  const verifiedDoctors = (db.prepare('SELECT COUNT(*) as c FROM doctors WHERE verified = 1').get() as { c: number }).c;
  const pendingVerifications = totalDoctors - verifiedDoctors;
  const totalAppointments = (db.prepare('SELECT COUNT(*) as c FROM appointments').get() as { c: number }).c;

  const statusCounts = db.prepare(`
    SELECT status, COUNT(*) as count
    FROM appointments
    GROUP BY status
  `).all() as { status: string; count: number }[];

  const specialtyCounts = db.prepare(`
    SELECT d.specialization, COUNT(a.id) as bookings, COALESCE(SUM(CASE WHEN a.status != 'CANCELLED' THEN a.consultation_fee ELSE 0 END), 0) as revenue
    FROM doctors d
    LEFT JOIN appointments a ON a.doctor_id = d.id
    GROUP BY d.specialization
    ORDER BY bookings DESC
  `).all() as { specialization: string; bookings: number; revenue: number }[];

  const totalRevenue = (
    db.prepare("SELECT COALESCE(SUM(consultation_fee), 0) as rev FROM appointments WHERE status IN ('CONFIRMED', 'COMPLETED')").get() as {
      rev: number;
    }
  ).rev;

  res.json({
    stats: {
      totalPatients,
      totalDoctors,
      verifiedDoctors,
      pendingVerifications,
      totalAppointments,
      totalRevenue,
      statusBreakdown: statusCounts,
      specialtyBreakdown: specialtyCounts,
    },
  });
});

app.get('/api/admin/doctors', requireAuth(['ADMIN']), (_req, res) => {
  const rows = db.prepare(`
    SELECT d.id, d.user_id, u.full_name, u.email, u.phone, u.active,
           d.specialization, d.qualification, d.experience_years,
           d.consultation_fee, d.bio, d.clinic_name, d.location,
           d.languages, d.image_url, d.verified, d.rating, d.review_count
    FROM doctors d
    JOIN users u ON u.id = d.user_id
    ORDER BY d.verified ASC, d.id DESC
  `).all() as Record<string, unknown>[];

  res.json({
    doctors: rows.map((r) => ({
      id: Number(r.id),
      userId: Number(r.user_id),
      fullName: String(r.full_name),
      email: String(r.email),
      phone: String(r.phone || ''),
      active: Number(r.active) === 1,
      specialization: String(r.specialization),
      qualification: String(r.qualification),
      experienceYears: Number(r.experience_years),
      consultationFee: Number(r.consultation_fee),
      bio: String(r.bio),
      clinicName: String(r.clinic_name),
      location: String(r.location),
      languages: String(r.languages),
      imageUrl: String(r.image_url || ''),
      verified: Number(r.verified) === 1,
      rating: Number(r.rating),
      reviewCount: Number(r.review_count),
    })),
  });
});

app.post('/api/admin/doctors', requireAuth(['ADMIN']), (req, res) => {
  const fullName = cleanString(req.body?.fullName, 120);
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' && req.body.password.length >= 8 ? req.body.password : 'Doctor@123';
  const phone = cleanString(req.body?.phone, 40);
  const specialization = cleanString(req.body?.specialization, 80);
  const qualification = cleanString(req.body?.qualification, 200);
  const experienceYears = Number(req.body?.experienceYears || 5);
  const consultationFee = Number(req.body?.consultationFee || 150);
  const bio = cleanString(req.body?.bio, 1000);
  const clinicName = cleanString(req.body?.clinicName, 160);
  const location = cleanString(req.body?.location, 120);
  const languages = cleanString(req.body?.languages, 120) || 'English';
  const verified = req.body?.verified === false ? 0 : 1;

  if (!fullName || !EMAIL_RE.test(email) || !specialization || !qualification || !clinicName || !location) {
    res.status(400).json({ error: 'Name, valid email, specialization, qualification, clinic, and location are required.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'A user with this email already exists.' });
    return;
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    const userRes = db.prepare(`
      INSERT INTO users (full_name, email, password_hash, phone, role, active)
      VALUES (?, ?, ?, ?, 'DOCTOR', 1)
    `).run(fullName, email, hashPassword(password), phone);
    const userId = Number(userRes.lastInsertRowid);

    const docRes = db.prepare(`
      INSERT INTO doctors (
        user_id, specialization, qualification, experience_years, consultation_fee,
        bio, clinic_name, location, languages, image_url, verified, rating, review_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, 4.8, 0)
    `).run(
      userId,
      specialization,
      qualification,
      Math.max(0, Math.round(experienceYears)),
      Math.max(0, consultationFee),
      bio || `Board-certified specialist in ${specialization}.`,
      clinicName,
      location,
      languages,
      verified
    );
    const doctorId = Number(docRes.lastInsertRowid);

    // Seed 7 days of default availability
    const insertSlot = db.prepare(`
      INSERT OR IGNORE INTO doctor_availability (doctor_id, available_date, time_slot, is_available)
      VALUES (?, ?, ?, 1)
    `);
    const slots = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:30 PM'];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      for (const s of slots) {
        insertSlot.run(doctorId, dateStr, s);
      }
    }

    db.exec('COMMIT');
    res.status(201).json({ id: doctorId, fullName, email, specialization });
  } catch {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'Unable to create doctor profile.' });
  }
});

app.put('/api/admin/doctors/:id', requireAuth(['ADMIN']), (req, res) => {
  const doctorId = Number(req.params.id);
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
    return;
  }

  const doc = db.prepare('SELECT id, user_id FROM doctors WHERE id = ?').get(doctorId) as
    | { id: number; user_id: number }
    | undefined;
  if (!doc) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }

  const fullName = cleanString(req.body?.fullName, 120);
  const phone = cleanString(req.body?.phone, 40);
  const specialization = cleanString(req.body?.specialization, 80);
  const qualification = cleanString(req.body?.qualification, 200);
  const experienceYears = Number(req.body?.experienceYears);
  const consultationFee = Number(req.body?.consultationFee);
  const clinicName = cleanString(req.body?.clinicName, 160);
  const location = cleanString(req.body?.location, 120);
  const bio = cleanString(req.body?.bio, 1000);

  if (!fullName || !specialization || !qualification || !clinicName || !location) {
    res.status(400).json({ error: 'All primary doctor fields are required.' });
    return;
  }

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('UPDATE users SET full_name = ?, phone = ? WHERE id = ?').run(fullName, phone, doc.user_id);
    db.prepare(`
      UPDATE doctors
      SET specialization = ?, qualification = ?, experience_years = ?, consultation_fee = ?,
          clinic_name = ?, location = ?, bio = ?
      WHERE id = ?
    `).run(
      specialization,
      qualification,
      Math.max(0, Math.round(experienceYears)),
      Math.max(0, consultationFee),
      clinicName,
      location,
      bio,
      doctorId
    );
    db.exec('COMMIT');
    res.json({ success: true });
  } catch {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'Failed to update doctor.' });
  }
});

app.patch('/api/admin/doctors/:id/verify', requireAuth(['ADMIN']), (req, res) => {
  const doctorId = Number(req.params.id);
  const verified = req.body?.verified ? 1 : 0;
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
    return;
  }

  const result = db.prepare('UPDATE doctors SET verified = ? WHERE id = ?').run(verified, doctorId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }
  res.json({ success: true, verified: verified === 1 });
});

app.delete('/api/admin/doctors/:id', requireAuth(['ADMIN']), (req, res) => {
  const doctorId = Number(req.params.id);
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
    return;
  }

  const doc = db.prepare('SELECT user_id FROM doctors WHERE id = ?').get(doctorId) as { user_id: number } | undefined;
  if (!doc) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(doc.user_id);
  res.json({ success: true });
});

app.get('/api/admin/patients', requireAuth(['ADMIN']), (_req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.full_name, u.email, u.phone, u.active, u.gender, u.blood_group, u.created_at,
           COUNT(a.id) as appointment_count
    FROM users u
    LEFT JOIN appointments a ON a.patient_id = u.id
    WHERE u.role = 'PATIENT'
    GROUP BY u.id
    ORDER BY u.id DESC
  `).all() as Record<string, unknown>[];

  res.json({
    patients: rows.map((r) => ({
      id: Number(r.id),
      fullName: String(r.full_name),
      email: String(r.email),
      phone: String(r.phone || ''),
      active: Number(r.active) === 1,
      gender: String(r.gender || ''),
      bloodGroup: String(r.blood_group || ''),
      createdAt: String(r.created_at),
      appointmentCount: Number(r.appointment_count),
    })),
  });
});

app.patch('/api/admin/patients/:id/status', requireAuth(['ADMIN']), (req, res) => {
  const patientId = Number(req.params.id);
  const active = req.body?.active ? 1 : 0;
  if (!Number.isInteger(patientId) || patientId <= 0) {
    res.status(400).json({ error: 'Invalid patient ID.' });
    return;
  }

  const result = db.prepare("UPDATE users SET active = ? WHERE id = ? AND role = 'PATIENT'").run(active, patientId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Patient not found.' });
    return;
  }
  res.json({ success: true, active: active === 1 });
});

app.get('/api/admin/appointments', requireAuth(['ADMIN']), (_req, res) => {
  const rows = db.prepare(`
    SELECT a.id, a.booking_code, a.appointment_date, a.time_slot, a.reason,
           a.consultation_fee, a.status, a.created_at,
           pu.full_name as patient_name, pu.email as patient_email,
           du.full_name as doctor_name, d.specialization
    FROM appointments a
    JOIN users pu ON pu.id = a.patient_id
    JOIN doctors d ON d.id = a.doctor_id
    JOIN users du ON du.id = d.user_id
    ORDER BY a.appointment_date DESC, a.id DESC
  `).all() as Record<string, unknown>[];

  res.json({
    appointments: rows.map((r) => ({
      id: Number(r.id),
      bookingCode: String(r.booking_code),
      appointmentDate: String(r.appointment_date),
      timeSlot: String(r.time_slot),
      reason: String(r.reason),
      consultationFee: Number(r.consultation_fee),
      status: String(r.status),
      createdAt: String(r.created_at),
      patientName: String(r.patient_name),
      patientEmail: String(r.patient_email),
      doctorName: String(r.doctor_name),
      specialization: String(r.specialization),
    })),
  });
});

app.patch('/api/admin/appointments/:id/status', requireAuth(['ADMIN']), (req, res) => {
  const appointmentId = Number(req.params.id);
  const status = cleanString(req.body?.status, 20).toUpperCase();
  if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
    res.status(400).json({ error: 'Invalid appointment ID.' });
    return;
  }
  if (!['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].includes(status)) {
    res.status(400).json({ error: 'Invalid appointment status.' });
    return;
  }

  const result = db.prepare("UPDATE appointments SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, appointmentId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  res.json({ success: true, status });
});

// ============================================================================
// CONTACT FORM ROUTE
// ============================================================================

app.post('/api/contact', (req, res) => {
  const fullName = cleanString(req.body?.fullName, 120);
  const email = cleanString(req.body?.email, 160);
  const subject = cleanString(req.body?.subject, 160);
  const message = cleanString(req.body?.message, 2000);

  if (!fullName || !EMAIL_RE.test(email) || !subject || message.length < 10) {
    res.status(400).json({ error: 'Please complete all fields with a valid email and message.' });
    return;
  }

  db.prepare(`
    INSERT INTO contact_messages (full_name, email, subject, message)
    VALUES (?, ?, ?, ?)
  `).run(fullName, email, subject, message);

  res.status(201).json({ success: true, message: 'Thank you. Our patient care desk has received your inquiry.' });
});

// ============================================================================
// VITE / STATIC SERVING
// ============================================================================

async function startServer() {
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MediBook server listening on http://localhost:${PORT}`);
  });
}

startServer();
