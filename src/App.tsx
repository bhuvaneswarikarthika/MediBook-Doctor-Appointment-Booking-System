import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';

import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { FindDoctorsPage } from './pages/FindDoctorsPage';
import { DoctorDetailsPage } from './pages/DoctorDetailsPage';
import { BookAppointmentPage } from './pages/BookAppointmentPage';
import { PatientAuthPage } from './pages/PatientAuthPage';
import { DoctorLoginPage } from './pages/DoctorLoginPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { MyAppointmentsPage } from './pages/MyAppointmentsPage';
import { PatientDashboardPage } from './pages/PatientDashboardPage';
import { DoctorDashboardPage } from './pages/DoctorDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ContactPage } from './pages/ContactPage';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col bg-white text-slate-900">
            <Navbar />
            <div className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/doctors" element={<FindDoctorsPage />} />
                <Route path="/doctors/:id" element={<DoctorDetailsPage />} />
                <Route path="/book/:doctorId" element={<BookAppointmentPage />} />
                <Route path="/patient/auth" element={<PatientAuthPage />} />
                <Route path="/doctor/login" element={<DoctorLoginPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/appointments" element={<MyAppointmentsPage />} />
                <Route path="/contact" element={<ContactPage />} />

                <Route
                  path="/patient/dashboard"
                  element={
                    <ProtectedRoute allowedRole="PATIENT">
                      <PatientDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/doctor/dashboard"
                  element={
                    <ProtectedRoute allowedRole="DOCTOR">
                      <DoctorDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRole="ADMIN">
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
            <Footer />
          </div>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
