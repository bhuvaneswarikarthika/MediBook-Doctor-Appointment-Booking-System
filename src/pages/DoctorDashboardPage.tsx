import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Clock, UserCog, ClipboardList } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Appointment, Doctor } from '../types';
import { StatusLabel } from '../components/StatusLabel';

type DoctorTab = 'appointments' | 'availability' | 'profile';

const STANDARD_SLOTS = [
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '01:30 PM',
  '02:00 PM',
  '02:30 PM',
  '03:30 PM',
  '04:30 PM',
  '05:00 PM',
];

export function DoctorDashboardPage() {
  const { user, token, updateUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<DoctorTab>('appointments');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [notesDraft, setNotesDraft] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);

  // Availability state
  const [availDate, setAvailDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [savingSlots, setSavingSlots] = useState(false);

  // Profile state
  const [profile, setProfile] = useState<Partial<Doctor>>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDoctorData = () => {
    if (!token) return;
    setLoading(true);
    Promise.all([
      apiRequest<{ appointments: Appointment[] }>('/api/doctor/appointments', { token }),
      apiRequest<{ profile: Doctor }>('/api/doctor/profile', { token }),
    ])
      .then(([apptRes, profRes]) => {
        setAppointments(apptRes.appointments);
        setProfile(profRes.profile);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDoctorData();
  }, [token]);

  useEffect(() => {
    if (!token || tab !== 'availability') return;
    apiRequest<{ slots: { timeSlot: string; enabled: boolean; booked: boolean }[] }>(
      `/api/doctor/availability?date=${encodeURIComponent(availDate)}`,
      { token }
    )
      .then((res) => {
        setSelectedSlots(res.slots.filter((s) => s.enabled).map((s) => s.timeSlot));
        setBookedSlots(res.slots.filter((s) => s.booked).map((s) => s.timeSlot));
      })
      .catch(() => {});
  }, [token, tab, availDate]);

  const updateAppointmentStatus = async (
    id: number,
    nextStatus: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
  ) => {
    if (!token) return;
    const doctorNotes = notesDraft[id] || '';
    try {
      await apiRequest(`/api/doctor/appointments/${id}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus, doctorNotes },
      });
      setAppointments((prev) =>
        prev.map((a) =>
          a.id === id
            ? { ...a, status: nextStatus, doctorNotes: doctorNotes || a.doctorNotes }
            : a
        )
      );
      showToast(
        `Appointment ${nextStatus.charAt(0) + nextStatus.slice(1).toLowerCase()}`,
        'success'
      );
    } catch (err) {
      showToast('Update Failed', 'error', err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const toggleSlot = (slot: string) => {
    if (bookedSlots.includes(slot)) return;
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const handleSaveSlots = async () => {
    if (!token) return;
    setSavingSlots(true);
    try {
      await apiRequest('/api/doctor/availability', {
        method: 'PUT',
        token,
        body: { date: availDate, timeSlots: selectedSlots },
      });
      showToast('Schedule Updated', 'success', `${selectedSlots.length} open slots saved for ${availDate}.`);
    } catch (err) {
      showToast('Schedule Error', 'error', err instanceof Error ? err.message : 'Could not save slots.');
    } finally {
      setSavingSlots(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingProfile(true);
    try {
      await apiRequest('/api/doctor/profile', {
        method: 'PUT',
        token,
        body: profile,
      });
      if (profile.fullName) updateUser({ fullName: profile.fullName });
      showToast('Doctor Profile Updated', 'success');
    } catch (err) {
      showToast('Update Failed', 'error', err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const pendingCount = appointments.filter((a) => a.status === 'PENDING').length;
  const confirmedCount = appointments.filter((a) => a.status === 'CONFIRMED').length;
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;

  const visibleAppointments =
    statusFilter === 'ALL' ? appointments : appointments.filter((a) => a.status === statusFilter);

  return (
    <div className="bg-slate-50/50 min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="px-2 pt-1 pb-3 border-b border-slate-100">
              <p className="text-xs font-medium text-teal-800">Doctor Portal</p>
              <p className="font-display text-base font-bold text-slate-900 truncate mt-0.5">
                {profile.fullName || user?.fullName}
              </p>
              <p className="text-xs text-slate-500 truncate">{profile.specialization}</p>
            </div>

            <nav className="space-y-1" aria-label="Doctor dashboard navigation">
              <button
                type="button"
                onClick={() => setTab('appointments')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === 'appointments' ? 'bg-teal-50 text-teal-900' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ClipboardList className="w-4 h-4" aria-hidden="true" />
                Appointments
              </button>
              <button
                type="button"
                onClick={() => setTab('availability')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === 'availability' ? 'bg-teal-50 text-teal-900' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                Dates & Time Slots
              </button>
              <button
                type="button"
                onClick={() => setTab('profile')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === 'profile' ? 'bg-teal-50 text-teal-900' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <UserCog className="w-4 h-4" aria-hidden="true" />
                Manage Profile
              </button>
            </nav>
          </aside>

          {/* Main Workspace */}
          <main className="lg:col-span-9 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs text-slate-500">
                  Doctor Portal /{' '}
                  {tab === 'appointments'
                    ? 'Patient Queue'
                    : tab === 'availability'
                    ? 'Schedule Management'
                    : 'Clinical Profile'}
                </p>
                <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                  {tab === 'appointments'
                    ? 'Patient Appointments'
                    : tab === 'availability'
                    ? 'Configure Available Dates & Time Slots'
                    : 'Manage Physician Profile'}
                </h1>
              </div>
              {profile.verified !== undefined && (
                <span className="text-xs font-semibold text-slate-700">
                  Verification: {profile.verified ? 'Verified Specialist' : 'Pending Admin Verification'}
                </span>
              )}
            </div>

            {tab === 'appointments' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 border border-slate-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                  <div className="p-5">
                    <span className="text-xs font-medium text-slate-500">Pending Requests</span>
                    <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                      {pendingCount}
                    </p>
                  </div>
                  <div className="p-5">
                    <span className="text-xs font-medium text-slate-500">Confirmed Upcoming</span>
                    <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                      {confirmedCount}
                    </p>
                  </div>
                  <div className="p-5">
                    <span className="text-xs font-medium text-slate-500">Completed Visits</span>
                    <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                      {completedCount}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                        statusFilter === st
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {st === 'ALL' ? 'All Requests' : st.charAt(0) + st.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>

                {loading ? (
                  <div className="h-48 rounded-xl bg-white border border-slate-200 animate-pulse" />
                ) : visibleAppointments.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
                    No patient appointments match this filter.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {visibleAppointments.map((a) => (
                      <article
                        key={a.id}
                        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-3">
                              <h2 className="font-display text-lg font-bold text-slate-900">
                                {a.patientName}
                              </h2>
                              <StatusLabel status={a.status} />
                            </div>
                            <p className="text-xs text-slate-500">
                              {a.patientEmail}
                              {a.patientPhone ? ` · ${a.patientPhone}` : ''}
                              {a.patientGender ? ` · ${a.patientGender}` : ''}
                              {a.patientBloodGroup ? ` · Blood ${a.patientBloodGroup}` : ''}
                            </p>
                          </div>

                          <div className="sm:text-right">
                            <p className="font-mono-nums text-xs text-slate-500">Ref {a.bookingCode}</p>
                            <p className="font-mono-nums text-sm font-bold text-slate-900">
                              {a.appointmentDate} · {a.timeSlot}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 text-sm text-slate-700 space-y-1">
                          <p>
                            <span className="font-semibold text-slate-900">Visit Reason:</span> {a.reason}
                          </p>
                          {a.symptoms && (
                            <p className="text-xs text-slate-600">
                              <span className="font-semibold text-slate-700">Patient Symptoms:</span> {a.symptoms}
                            </p>
                          )}
                        </div>

                        {(a.status === 'PENDING' || a.status === 'CONFIRMED' || a.status === 'COMPLETED') && (
                          <div className="pt-3 border-t border-slate-100 space-y-3">
                            <input
                              type="text"
                              value={notesDraft[a.id] ?? a.doctorNotes ?? ''}
                              onChange={(e) =>
                                setNotesDraft((prev) => ({ ...prev, [a.id]: e.target.value }))
                              }
                              placeholder="Optional clinical summary or follow-up instructions..."
                              className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                            />
                            <div className="flex flex-wrap items-center gap-2.5">
                              {a.status === 'PENDING' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => updateAppointmentStatus(a.id, 'CONFIRMED')}
                                    className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                                  >
                                    Accept Appointment
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateAppointmentStatus(a.id, 'CANCELLED')}
                                    className="px-4 py-2 text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg cursor-pointer"
                                  >
                                    Decline Request
                                  </button>
                                </>
                              )}
                              {a.status === 'CONFIRMED' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => updateAppointmentStatus(a.id, 'COMPLETED')}
                                    className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                                  >
                                    Mark Completed
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateAppointmentStatus(a.id, 'CANCELLED')}
                                    className="px-4 py-2 text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg cursor-pointer"
                                  >
                                    Cancel Visit
                                  </button>
                                </>
                              )}
                              {a.status === 'COMPLETED' && (
                                <button
                                  type="button"
                                  onClick={() => updateAppointmentStatus(a.id, 'COMPLETED')}
                                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
                                >
                                  Save Clinical Notes
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}

            {tab === 'availability' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <label htmlFor="avail-date" className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Select Clinic Date
                    </label>
                    <input
                      id="avail-date"
                      type="date"
                      value={availDate}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setAvailDate(e.target.value)}
                      className="px-3.5 py-2.5 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSlots([...STANDARD_SLOTS])
                    }
                    className="text-xs font-semibold text-teal-800 hover:text-teal-900 cursor-pointer"
                  >
                    Select Full Day Slots
                  </button>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-600 mb-3 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-teal-700" aria-hidden="true" />
                    Toggle open consultation windows for {availDate} (already-booked slots are locked)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {STANDARD_SLOTS.map((slot) => {
                      const active = selectedSlots.includes(slot);
                      const isBooked = bookedSlots.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isBooked}
                          onClick={() => toggleSlot(slot)}
                          className={`py-2.5 px-3 text-xs font-mono-nums font-semibold rounded-lg border transition-colors ${
                            isBooked
                              ? 'bg-amber-50 text-amber-900 border-amber-200 cursor-not-allowed'
                              : active
                              ? 'bg-teal-700 text-white border-teal-700 cursor-pointer'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400 cursor-pointer'
                          }`}
                        >
                          {slot} {isBooked ? '· Booked' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    disabled={savingSlots}
                    onClick={handleSaveSlots}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    {savingSlots ? 'Saving Schedule...' : 'Save Available Slots'}
                  </button>
                </div>
              </div>
            )}

            {tab === 'profile' && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="dp-name" className="block text-sm font-medium text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      id="dp-name"
                      type="text"
                      required
                      value={profile.fullName || ''}
                      onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="dp-phone" className="block text-sm font-medium text-slate-700 mb-1">
                      Phone
                    </label>
                    <input
                      id="dp-phone"
                      type="tel"
                      value={profile.phone || ''}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="dp-spec" className="block text-sm font-medium text-slate-700 mb-1">
                      Specialization *
                    </label>
                    <input
                      id="dp-spec"
                      type="text"
                      required
                      value={profile.specialization || ''}
                      onChange={(e) => setProfile({ ...profile, specialization: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="dp-qual" className="block text-sm font-medium text-slate-700 mb-1">
                      Qualifications *
                    </label>
                    <input
                      id="dp-qual"
                      type="text"
                      required
                      value={profile.qualification || ''}
                      onChange={(e) => setProfile({ ...profile, qualification: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="dp-exp" className="block text-sm font-medium text-slate-700 mb-1">
                      Experience (Years) *
                    </label>
                    <input
                      id="dp-exp"
                      type="number"
                      min={0}
                      required
                      value={profile.experienceYears ?? 0}
                      onChange={(e) => setProfile({ ...profile, experienceYears: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="dp-fee" className="block text-sm font-medium text-slate-700 mb-1">
                      Consultation Fee ($) *
                    </label>
                    <input
                      id="dp-fee"
                      type="number"
                      min={0}
                      required
                      value={profile.consultationFee ?? 0}
                      onChange={(e) => setProfile({ ...profile, consultationFee: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono-nums border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="dp-clinic" className="block text-sm font-medium text-slate-700 mb-1">
                      Clinic Name *
                    </label>
                    <input
                      id="dp-clinic"
                      type="text"
                      required
                      value={profile.clinicName || ''}
                      onChange={(e) => setProfile({ ...profile, clinicName: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="dp-loc" className="block text-sm font-medium text-slate-700 mb-1">
                      Location *
                    </label>
                    <input
                      id="dp-loc"
                      type="text"
                      required
                      value={profile.location || ''}
                      onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="dp-bio" className="block text-sm font-medium text-slate-700 mb-1">
                    Clinical Biography
                  </label>
                  <textarea
                    id="dp-bio"
                    rows={3}
                    value={profile.bio || ''}
                    onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 rounded-lg transition-colors cursor-pointer"
                >
                  {savingProfile ? 'Saving...' : 'Save Physician Profile'}
                </button>
              </form>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
