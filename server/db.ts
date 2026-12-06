import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.ts';

const DB_PATH = path.resolve(process.cwd(), 'medibook.db');
export const db = new DatabaseSync(DB_PATH);

function formatLocalDateOffset(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function initDatabase(): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK(role IN ('PATIENT', 'DOCTOR', 'ADMIN')),
      active INTEGER NOT NULL DEFAULT 1,
      date_of_birth TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      blood_group TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      specialization TEXT NOT NULL,
      qualification TEXT NOT NULL,
      experience_years INTEGER NOT NULL CHECK(experience_years >= 0),
      consultation_fee REAL NOT NULL CHECK(consultation_fee >= 0),
      bio TEXT NOT NULL,
      clinic_name TEXT NOT NULL,
      location TEXT NOT NULL,
      languages TEXT NOT NULL DEFAULT 'English',
      image_url TEXT NOT NULL DEFAULT '',
      verified INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS doctor_availability (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doctor_id INTEGER NOT NULL,
      available_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      is_available INTEGER NOT NULL DEFAULT 1,
      UNIQUE(doctor_id, available_date, time_slot),
      FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      patient_id INTEGER NOT NULL,
      doctor_id INTEGER NOT NULL,
      appointment_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      reason TEXT NOT NULL,
      symptoms TEXT NOT NULL DEFAULT '',
      doctor_notes TEXT NOT NULL DEFAULT '',
      consultation_fee REAL NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED')) DEFAULT 'PENDING',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_booking
      ON appointments(doctor_id, appointment_date, time_slot)
      WHERE status != 'CANCELLED';

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const doctorCountRow = db.prepare('SELECT COUNT(*) as count FROM doctors').get() as { count: number };
  if (doctorCountRow.count === 0) {
    seedInitialData();
  }
}

function seedInitialData(): void {
  const defaultDoctorHash = hashPassword('Doctor@123');
  const defaultPatientHash = hashPassword('Patient@123');

  const insertUser = db.prepare(`
    INSERT INTO users (full_name, email, password_hash, phone, role, active, date_of_birth, gender, address, blood_group)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertDoctor = db.prepare(`
    INSERT INTO doctors (user_id, specialization, qualification, experience_years, consultation_fee, bio, clinic_name, location, languages, image_url, verified, rating, review_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleDoctors = [
    {
      name: 'Dr. Alan Harrison',
      email: 'alan.harrison@medibook.health',
      phone: '+1 (415) 890-2101',
      specialization: 'Cardiology',
      qualification: 'MD, FACC · Johns Hopkins University School of Medicine',
      experience_years: 16,
      consultation_fee: 180,
      bio: 'Board-certified interventional and preventive cardiologist specializing in arrhythmia diagnostics, hypertension management, and non-invasive cardiac imaging.',
      clinic_name: 'Pacific Heart & Vascular Center',
      location: 'San Francisco, CA',
      languages: 'English, Spanish',
      image_url: '/src/assets/images/doctor_cardiology_male_1796540867783.jpg',
      verified: 1,
      rating: 4.9,
      review_count: 142,
    },
    {
      name: 'Dr. Sarah Jenkins',
      email: 'sarah.jenkins@medibook.health',
      phone: '+1 (415) 890-2102',
      specialization: 'Dermatology',
      qualification: 'MD, FAAD · Stanford University School of Medicine',
      experience_years: 11,
      consultation_fee: 150,
      bio: 'Clinical and surgical dermatologist focused on early skin cancer screening, chronic eczema and psoriasis care, and evidence-based dermatologic therapy.',
      clinic_name: 'Bayview Dermatology Clinic',
      location: 'Palo Alto, CA',
      languages: 'English, French',
      image_url: '/src/assets/images/doctor_dermatology_female_1796540867685.jpg',
      verified: 1,
      rating: 4.9,
      review_count: 118,
    },
    {
      name: 'Dr. Arthur Chen',
      email: 'arthur.chen@medibook.health',
      phone: '+1 (415) 890-2103',
      specialization: 'Neurology',
      qualification: 'MD, PhD · Harvard Medical School',
      experience_years: 21,
      consultation_fee: 210,
      bio: 'Senior neurologist leading multidisciplinary evaluations for migraine syndromes, peripheral neuropathy, memory disorders, and cerebrovascular prevention.',
      clinic_name: 'Bay Neurological Institute',
      location: 'San Francisco, CA',
      languages: 'English, Mandarin',
      image_url: '/src/assets/images/doctor_neurology_male_1796540867329.jpg',
      verified: 1,
      rating: 4.9,
      review_count: 196,
    },
    {
      name: 'Dr. Sarah Evans',
      email: 'sarah.evans@medibook.health',
      phone: '+1 (415) 890-2104',
      specialization: 'Pediatrics',
      qualification: 'MD, FAAP · Columbia University Vagelos College',
      experience_years: 12,
      consultation_fee: 130,
      bio: 'Dedicated pediatrician partnering with families from newborn wellness checks and childhood immunizations through adolescent preventive medicine.',
      clinic_name: 'Harbor Family Pediatrics',
      location: 'Oakland, CA',
      languages: 'English',
      image_url: '/src/assets/images/doctor_pediatrics_female_1796540868429.jpg',
      verified: 1,
      rating: 4.8,
      review_count: 164,
    },
    {
      name: 'Dr. Marcus Thorne',
      email: 'marcus.thorne@medibook.health',
      phone: '+1 (415) 890-2105',
      specialization: 'Orthopedics',
      qualification: 'MD, FAAOS · Perelman School of Medicine, UPenn',
      experience_years: 14,
      consultation_fee: 175,
      bio: 'Sports medicine and joint preservation specialist treating ligament injuries, rotator cuff tears, and osteoarthritis with minimally invasive rehabilitation plans.',
      clinic_name: 'Golden Gate Orthopedic Associates',
      location: 'San Mateo, CA',
      languages: 'English',
      image_url: '',
      verified: 1,
      rating: 4.8,
      review_count: 93,
    },
    {
      name: 'Dr. Elena Rostova',
      email: 'elena.rostova@medibook.health',
      phone: '+1 (415) 890-2106',
      specialization: 'Ophthalmology',
      qualification: 'MD · Yale School of Medicine',
      experience_years: 9,
      consultation_fee: 145,
      bio: 'Comprehensive ophthalmologist specializing in retinal screening, glaucoma management, dry eye therapeutics, and refractive surgical consultations.',
      clinic_name: 'ClearSight Eye Specialists',
      location: 'San Francisco, CA',
      languages: 'English, Russian',
      image_url: '',
      verified: 1,
      rating: 4.7,
      review_count: 74,
    },
    {
      name: 'Dr. Priya Nair',
      email: 'priya.nair@medibook.health',
      phone: '+1 (415) 890-2107',
      specialization: 'Internal Medicine',
      qualification: 'MD, MPH · UCSF School of Medicine',
      experience_years: 13,
      consultation_fee: 125,
      bio: 'Primary care internist focused on metabolic health, preventive annual physicals, diabetes care, and coordinated chronic condition management.',
      clinic_name: 'Civic Primary & Preventive Care',
      location: 'Berkeley, CA',
      languages: 'English, Hindi, Malayalam',
      image_url: '',
      verified: 1,
      rating: 4.9,
      review_count: 131,
    },
    {
      name: 'Dr. David Morales',
      email: 'david.morales@medibook.health',
      phone: '+1 (415) 890-2108',
      specialization: 'Psychiatry',
      qualification: 'MD · Duke University School of Medicine',
      experience_years: 8,
      consultation_fee: 165,
      bio: 'Adult psychiatrist offering evidence-based medication management and integrative care for anxiety, mood disorders, and sleep medicine.',
      clinic_name: 'MindWell Behavioral Clinic',
      location: 'San Jose, CA',
      languages: 'English, Spanish',
      image_url: '',
      verified: 0,
      rating: 4.7,
      review_count: 48,
    },
  ];

  const doctorIds: number[] = [];
  for (const doc of sampleDoctors) {
    const userRes = insertUser.run(
      doc.name,
      doc.email,
      defaultDoctorHash,
      doc.phone,
      'DOCTOR',
      1,
      '',
      '',
      doc.location,
      ''
    );
    const userId = Number(userRes.lastInsertRowid);
    const docRes = insertDoctor.run(
      userId,
      doc.specialization,
      doc.qualification,
      doc.experience_years,
      doc.consultation_fee,
      doc.bio,
      doc.clinic_name,
      doc.location,
      doc.languages,
      doc.image_url,
      doc.verified,
      doc.rating,
      doc.review_count
    );
    doctorIds.push(Number(docRes.lastInsertRowid));
  }

  // Seed sample patients
  const patient1 = insertUser.run(
    'Claire Bennett',
    'claire.bennett@example.com',
    defaultPatientHash,
    '+1 (415) 555-0142',
    'PATIENT',
    1,
    '1991-06-18',
    'Female',
    '742 Valencia St, San Francisco, CA',
    'O+'
  );
  const patient2 = insertUser.run(
    'Liam OConnor',
    'liam.oconnor@example.com',
    defaultPatientHash,
    '+1 (415) 555-0188',
    'PATIENT',
    1,
    '1985-11-03',
    'Male',
    '210 University Ave, Palo Alto, CA',
    'A+'
  );
  const patient1Id = Number(patient1.lastInsertRowid);
  const patient2Id = Number(patient2.lastInsertRowid);

  // Seed 14 days of availability slots for each doctor
  const insertSlot = db.prepare(`
    INSERT OR IGNORE INTO doctor_availability (doctor_id, available_date, time_slot, is_available)
    VALUES (?, ?, ?, 1)
  `);
  const defaultSlots = [
    '09:00 AM',
    '09:30 AM',
    '10:00 AM',
    '11:00 AM',
    '01:30 PM',
    '02:30 PM',
    '03:30 PM',
    '04:30 PM',
  ];

  for (const doctorId of doctorIds) {
    for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
      const dateStr = formatLocalDateOffset(dayOffset);
      for (const slot of defaultSlots) {
        insertSlot.run(doctorId, dateStr, slot);
      }
    }
  }

  // Seed realistic sample appointments across all statuses
  const insertAppointment = db.prepare(`
    INSERT INTO appointments (
      booking_code, patient_id, doctor_id, appointment_date, time_slot,
      reason, symptoms, doctor_notes, consultation_fee, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertAppointment.run(
    'MB-10421',
    patient1Id,
    doctorIds[0],
    formatLocalDateOffset(1),
    '10:00 AM',
    'Annual Cardiac Screening & ECG',
    'Mild palpitations during evening runs over the past two weeks.',
    '',
    180,
    'CONFIRMED'
  );
  insertAppointment.run(
    'MB-10422',
    patient1Id,
    doctorIds[1],
    formatLocalDateOffset(2),
    '02:30 PM',
    'Mole Mapping & Skin Check',
    'Routine annual dermatologic screening.',
    '',
    150,
    'PENDING'
  );
  insertAppointment.run(
    'MB-10398',
    patient1Id,
    doctorIds[6],
    formatLocalDateOffset(-7),
    '09:30 AM',
    'Preventive Annual Physical',
    'Complete metabolic panel and blood pressure follow-up.',
    'Vitals nominal. Continue vitamin D 2000 IU daily; repeat lipid panel in 12 months.',
    125,
    'COMPLETED'
  );
  insertAppointment.run(
    'MB-10384',
    patient1Id,
    doctorIds[2],
    formatLocalDateOffset(-3),
    '03:30 PM',
    'Tension Headache Evaluation',
    'Rescheduled due to travel.',
    '',
    210,
    'CANCELLED'
  );
  insertAppointment.run(
    'MB-10425',
    patient2Id,
    doctorIds[0],
    formatLocalDateOffset(1),
    '11:00 AM',
    'Blood Pressure Follow-up',
    'Reviewing 30-day home blood pressure log.',
    '',
    180,
    'PENDING'
  );
  insertAppointment.run(
    'MB-10426',
    patient2Id,
    doctorIds[4],
    formatLocalDateOffset(3),
    '01:30 PM',
    'Right Knee Pain Assessment',
    'Discomfort when climbing stairs after half-marathon.',
    '',
    175,
    'CONFIRMED'
  );
}
