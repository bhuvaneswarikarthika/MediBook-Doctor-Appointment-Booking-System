import { useEffect, useState, type FormEvent } from 'react';
import {
  BarChart3,
  Stethoscope,
  Users,
  CalendarDays,
  Plus,
  CheckCircle2,
  Trash2,
  Pencil,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AdminStats, Appointment, Doctor, PatientRecord } from '../types';
import { StatusLabel } from '../components/StatusLabel';

type AdminTab = 'reports' | 'doctors' | 'patients' | 'appointments';

export function AdminDashboardPage() {
  const { token } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('reports');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddDoctor, setShowAddDoctor] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [docForm, setDocForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    specialization: 'Cardiology',
    qualification: '',
    experienceYears: 5,
    consultationFee: 150,
    clinicName: '',
    location: '',
    bio: '',
  });

  const loadAll = () => {
    if (!token) return;
    setLoading(true);
    Promise.all([
      apiRequest<{ stats: AdminStats }>('/api/admin/stats', { token }),
      apiRequest<{ doctors: Doctor[] }>('/api/admin/doctors', { token }),
      apiRequest<{ patients: PatientRecord[] }>('/api/admin/patients', { token }),
      apiRequest<{ appointments: Appointment[] }>('/api/admin/appointments', { token }),
    ])
      .then(([sRes, dRes, pRes, aRes]) => {
        setStats(sRes.stats);
        setDoctors(dRes.doctors);
        setPatients(pRes.patients);
        setAppointments(aRes.appointments);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, [token]);

  const handleToggleVerify = async (doc: Doctor) => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/doctors/${doc.id}/verify`, {
        method: 'PATCH',
        token,
        body: { verified: !doc.verified },
      });
      showToast(
        !doc.verified ? 'Doctor Verified' : 'Doctor Unverified',
        'success',
        `${doc.fullName} is now ${!doc.verified ? 'visible to patients' : 'hidden from public directory'}.`
      );
      loadAll();
    } catch (err) {
      showToast('Error', 'error', err instanceof Error ? err.message : 'Unable to update verification.');
    }
  };

  const handleDeleteDoctor = async (id: number) => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/doctors/${id}`, { method: 'DELETE', token });
      setConfirmDeleteId(null);
      showToast('Doctor Removed', 'info');
      loadAll();
    } catch (err) {
      showToast('Delete Failed', 'error', err instanceof Error ? err.message : 'Unable to remove doctor.');
    }
  };

  const handleCreateOrUpdateDoctor = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      if (editingDoctor) {
        await apiRequest(`/api/admin/doctors/${editingDoctor.id}`, {
          method: 'PUT',
          token,
          body: docForm,
        });
        showToast('Doctor Details Updated', 'success');
      } else {
        await apiRequest('/api/admin/doctors', {
          method: 'POST',
          token,
          body: { ...docForm, verified: true },
        });
        showToast('Doctor Added', 'success', 'Default login password for new doctor: Doctor@123');
      }
      setShowAddDoctor(false);
      setEditingDoctor(null);
      setDocForm({
        fullName: '',
        email: '',
        phone: '',
        specialization: 'Cardiology',
        qualification: '',
        experienceYears: 5,
        consultationFee: 150,
        clinicName: '',
        location: '',
        bio: '',
      });
      loadAll();
    } catch (err) {
      showToast('Save Failed', 'error', err instanceof Error ? err.message : 'Check required fields.');
    }
  };

  const handleTogglePatient = async (patient: PatientRecord) => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/patients/${patient.id}/status`, {
        method: 'PATCH',
        token,
        body: { active: !patient.active },
      });
      showToast(
        patient.active ? 'Patient Deactivated' : 'Patient Activated',
        'info'
      );
      loadAll();
    } catch (err) {
      showToast('Error', 'error', err instanceof Error ? err.message : 'Could not update account.');
    }
  };

  const handleAdminApptStatus = async (id: number, status: string) => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/appointments/${id}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      showToast('Appointment Status Updated', 'success');
      loadAll();
    } catch (err) {
      showToast('Error', 'error', err instanceof Error ? err.message : 'Could not update status.');
    }
  };

  const openEditDoctor = (doc: Doctor) => {
    setEditingDoctor(doc);
    setShowAddDoctor(true);
    setDocForm({
      fullName: doc.fullName,
      email: doc.email,
      phone: doc.phone,
      specialization: doc.specialization,
      qualification: doc.qualification,
      experienceYears: doc.experienceYears,
      consultationFee: doc.consultationFee,
      clinicName: doc.clinicName,
      location: doc.location,
      bio: doc.bio,
    });
  };

  return (
    <div className="bg-slate-50/50 min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="px-2 pt-1 pb-3 border-b border-slate-100">
              <p className="text-xs font-medium text-slate-500">Administration</p>
              <p className="font-display text-base font-bold text-slate-900 mt-0.5">
                MediBook Control
              </p>
            </div>

            <nav className="space-y-1" aria-label="Admin dashboard navigation">
              <button
                type="button"
                onClick={() => setTab('reports')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === 'reports' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                Reports & Overview
              </button>
              <button
                type="button"
                onClick={() => setTab('doctors')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === 'doctors' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Stethoscope className="w-4 h-4" aria-hidden="true" />
                Doctors ({doctors.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('patients')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === 'patients' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                Patients ({patients.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('appointments')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === 'appointments' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <CalendarDays className="w-4 h-4" aria-hidden="true" />
                All Appointments ({appointments.length})
              </button>
            </nav>
          </aside>

          {/* Main Workspace */}
          <main className="lg:col-span-9 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">
                  Admin Console /{' '}
                  {tab === 'reports'
                    ? 'Reports & Statistics'
                    : tab === 'doctors'
                    ? 'Doctor Verification & Directory'
                    : tab === 'patients'
                    ? 'Patient Accounts'
                    : 'All Bookings'}
                </p>
                <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                  {tab === 'reports'
                    ? 'Clinic Operations & Reports'
                    : tab === 'doctors'
                    ? 'Manage Doctors & Verifications'
                    : tab === 'patients'
                    ? 'Manage Patient Accounts'
                    : 'Appointment Ledger'}
                </h1>
              </div>

              {tab === 'doctors' && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingDoctor(null);
                    setShowAddDoctor((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  {showAddDoctor ? 'Close Form' : 'Add Doctor'}
                </button>
              )}
            </div>

            {loading ? (
              <div className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
            ) : (
              <>
                {tab === 'reports' && stats && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                      <div className="p-5">
                        <span className="text-xs font-medium text-slate-500">Total Patients</span>
                        <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                          {stats.totalPatients}
                        </p>
                      </div>
                      <div className="p-5">
                        <span className="text-xs font-medium text-slate-500">Doctors (Verified)</span>
                        <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                          {stats.verifiedDoctors} / {stats.totalDoctors}
                        </p>
                      </div>
                      <div className="p-5">
                        <span className="text-xs font-medium text-slate-500">Total Appointments</span>
                        <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                          {stats.totalAppointments}
                        </p>
                      </div>
                      <div className="p-5">
                        <span className="text-xs font-medium text-slate-500">Booked Fee Volume</span>
                        <p className="font-display text-2xl font-bold text-slate-900 font-mono-nums mt-1">
                          ${stats.totalRevenue.toFixed(0)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                        <h2 className="font-display text-base font-bold text-slate-900">
                          Appointment Status Breakdown
                        </h2>
                        <div className="space-y-3">
                          {stats.statusBreakdown.map((item) => {
                            const pct =
                              stats.totalAppointments > 0
                                ? Math.round((item.count / stats.totalAppointments) * 100)
                                : 0;
                            return (
                              <div key={item.status} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                  <StatusLabel status={item.status} />
                                  <span className="font-mono-nums text-slate-700 font-semibold">
                                    {item.count} ({pct}%)
                                  </span>
                                </div>
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-teal-700 rounded-full"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                        <h2 className="font-display text-base font-bold text-slate-900">
                          Specialty Booking Volume
                        </h2>
                        <table className="w-full text-sm text-left">
                          <thead>
                            <tr className="border-b border-slate-200 text-xs text-slate-500">
                              <th className="py-2 font-semibold">Specialty</th>
                              <th className="py-2 font-semibold text-right">Bookings</th>
                              <th className="py-2 font-semibold text-right">Volume</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {stats.specialtyBreakdown.map((row) => (
                              <tr key={row.specialization}>
                                <td className="py-2 text-slate-900 font-medium">
                                  {row.specialization}
                                </td>
                                <td className="py-2 text-right font-mono-nums text-slate-700">
                                  {row.bookings}
                                </td>
                                <td className="py-2 text-right font-mono-nums text-slate-900 font-semibold">
                                  ${row.revenue}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'doctors' && (
                  <div className="space-y-6">
                    {showAddDoctor && (
                      <form
                        onSubmit={handleCreateOrUpdateDoctor}
                        className="bg-white border border-teal-200 rounded-xl p-6 space-y-4"
                      >
                        <h2 className="font-display text-base font-bold text-slate-900">
                          {editingDoctor ? `Edit ${editingDoctor.fullName}` : 'Add New Specialist'}
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <input
                            type="text"
                            required
                            placeholder="Full Name *"
                            value={docForm.fullName}
                            onChange={(e) => setDocForm({ ...docForm, fullName: e.target.value })}
                            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                          <input
                            type="email"
                            required
                            disabled={Boolean(editingDoctor)}
                            placeholder="Email Address *"
                            value={docForm.email}
                            onChange={(e) => setDocForm({ ...docForm, email: e.target.value })}
                            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100"
                          />
                          <input
                            type="text"
                            required
                            placeholder="Specialization *"
                            value={docForm.specialization}
                            onChange={(e) => setDocForm({ ...docForm, specialization: e.target.value })}
                            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            required
                            placeholder="Qualification (e.g., MD, FACC) *"
                            value={docForm.qualification}
                            onChange={(e) => setDocForm({ ...docForm, qualification: e.target.value })}
                            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            required
                            placeholder="Clinic Name *"
                            value={docForm.clinicName}
                            onChange={(e) => setDocForm({ ...docForm, clinicName: e.target.value })}
                            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            required
                            placeholder="City / Location *"
                            value={docForm.location}
                            onChange={(e) => setDocForm({ ...docForm, location: e.target.value })}
                            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                          <input
                            type="number"
                            min={0}
                            required
                            placeholder="Experience Years"
                            value={docForm.experienceYears}
                            onChange={(e) => setDocForm({ ...docForm, experienceYears: Number(e.target.value) })}
                            className="px-3.5 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg"
                          />
                          <input
                            type="number"
                            min={0}
                            required
                            placeholder="Consultation Fee ($)"
                            value={docForm.consultationFee}
                            onChange={(e) => setDocForm({ ...docForm, consultationFee: Number(e.target.value) })}
                            className="px-3.5 py-2 text-sm font-mono-nums border border-slate-300 rounded-lg"
                          />
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Clinical biography..."
                          value={docForm.bio}
                          onChange={(e) => setDocForm({ ...docForm, bio: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddDoctor(false);
                              setEditingDoctor(null);
                            }}
                            className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                          >
                            {editingDoctor ? 'Save Updates' : 'Create Specialist'}
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                      <table className="w-full text-left text-sm border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                            <th className="py-3 px-4 font-semibold">Doctor</th>
                            <th className="py-3 px-4 font-semibold">Specialty</th>
                            <th className="py-3 px-4 font-semibold text-right">Fee</th>
                            <th className="py-3 px-4 font-semibold">Verification</th>
                            <th className="py-3 px-4 font-semibold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {doctors.map((d) => (
                            <tr key={d.id} className="hover:bg-slate-50/60">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-slate-900">{d.fullName}</p>
                                <p className="text-xs text-slate-500">{d.clinicName} · {d.location}</p>
                              </td>
                              <td className="py-3 px-4 text-slate-700">{d.specialization}</td>
                              <td className="py-3 px-4 text-right font-mono-nums font-semibold">
                                ${d.consultationFee}
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  type="button"
                                  onClick={() => handleToggleVerify(d)}
                                  className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                                    d.verified ? 'text-teal-800' : 'text-amber-800'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  {d.verified ? 'Verified' : 'Verify Now'}
                                </button>
                              </td>
                              <td className="py-3 px-4 text-right">
                                {confirmDeleteId === d.id ? (
                                  <div className="inline-flex items-center gap-2 text-xs">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteDoctor(d.id)}
                                      className="px-2.5 py-1 bg-rose-600 text-white font-semibold rounded cursor-pointer"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 py-1 border border-slate-200 rounded cursor-pointer"
                                    >
                                      No
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => openEditDoctor(d)}
                                      aria-label={`Edit ${d.fullName}`}
                                      className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(d.id)}
                                      aria-label={`Delete ${d.fullName}`}
                                      className="p-1.5 text-slate-500 hover:text-rose-700 rounded cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {tab === 'patients' && (
                  <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                          <th className="py-3 px-4 font-semibold">Patient</th>
                          <th className="py-3 px-4 font-semibold">Contact</th>
                          <th className="py-3 px-4 font-semibold text-right">Appointments</th>
                          <th className="py-3 px-4 font-semibold">Account State</th>
                          <th className="py-3 px-4 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {patients.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-900">{p.fullName}</p>
                              <p className="text-xs text-slate-500">
                                {p.gender || 'N/A'} {p.bloodGroup ? `· ${p.bloodGroup}` : ''}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              <p>{p.email}</p>
                              <p className="font-mono-nums">{p.phone}</p>
                            </td>
                            <td className="py-3 px-4 text-right font-mono-nums font-semibold">
                              {p.appointmentCount}
                            </td>
                            <td className="py-3 px-4 text-xs font-semibold">
                              <span className={p.active ? 'text-teal-800' : 'text-rose-700'}>
                                {p.active ? 'Active' : 'Suspended'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleTogglePatient(p)}
                                className="px-3 py-1.5 text-xs font-semibold border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
                              >
                                {p.active ? 'Deactivate' : 'Reactivate'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {tab === 'appointments' && (
                  <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                          <th className="py-3 px-4 font-semibold">Ref</th>
                          <th className="py-3 px-4 font-semibold">Patient</th>
                          <th className="py-3 px-4 font-semibold">Doctor</th>
                          <th className="py-3 px-4 font-semibold">Schedule</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold text-right">Update</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {appointments.map((a) => (
                          <tr key={a.id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-4 font-mono-nums text-xs text-slate-600">
                              {a.bookingCode}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-900">{a.patientName}</p>
                              <p className="text-xs text-slate-500 truncate max-w-[180px]">{a.reason}</p>
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-medium text-slate-900">{a.doctorName}</p>
                              <p className="text-xs text-slate-500">{a.specialization}</p>
                            </td>
                            <td className="py-3 px-4 font-mono-nums text-xs text-slate-700">
                              {a.appointmentDate} · {a.timeSlot}
                            </td>
                            <td className="py-3 px-4">
                              <StatusLabel status={a.status} />
                            </td>
                            <td className="py-3 px-4 text-right">
                              <select
                                aria-label={`Change status for ${a.bookingCode}`}
                                value={a.status}
                                onChange={(e) => handleAdminApptStatus(a.id, e.target.value)}
                                className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                              >
                                <option value="PENDING">Pending</option>
                                <option value="CONFIRMED">Confirmed</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="CANCELLED">Cancelled</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
