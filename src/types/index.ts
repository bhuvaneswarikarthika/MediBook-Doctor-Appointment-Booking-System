export type UserRole = 'PATIENT' | 'DOCTOR' | 'ADMIN';

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

export interface AuthUser {
  id: number;
  doctorId?: number;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  bloodGroup?: string;
  specialization?: string;
  verified?: boolean;
  imageUrl?: string;
}

export interface Doctor {
  id: number;
  userId?: number;
  fullName: string;
  email: string;
  phone: string;
  active?: boolean;
  specialization: string;
  qualification: string;
  experienceYears: number;
  consultationFee: number;
  bio: string;
  clinicName: string;
  location: string;
  languages: string;
  imageUrl: string;
  verified: boolean;
  rating: number;
  reviewCount: number;
  nextAvailable?: string;
}

export interface TimeSlotOption {
  id: number;
  date: string;
  timeSlot: string;
  available: boolean;
}

export interface Appointment {
  id: number;
  bookingCode: string;
  appointmentDate: string;
  timeSlot: string;
  reason: string;
  symptoms: string;
  doctorNotes: string;
  consultationFee: number;
  status: AppointmentStatus;
  createdAt?: string;
  doctorId?: number;
  doctorName?: string;
  specialization?: string;
  clinicName?: string;
  location?: string;
  doctorImageUrl?: string;
  patientId?: number;
  patientName?: string;
  patientEmail?: string;
  patientPhone?: string;
  patientDob?: string;
  patientGender?: string;
  patientBloodGroup?: string;
}

export interface AdminStats {
  totalPatients: number;
  totalDoctors: number;
  verifiedDoctors: number;
  pendingVerifications: number;
  totalAppointments: number;
  totalRevenue: number;
  statusBreakdown: { status: string; count: number }[];
  specialtyBreakdown: { specialization: string; bookings: number; revenue: number }[];
}

export interface PatientRecord {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  active: boolean;
  gender: string;
  bloodGroup: string;
  createdAt: string;
  appointmentCount: number;
}
