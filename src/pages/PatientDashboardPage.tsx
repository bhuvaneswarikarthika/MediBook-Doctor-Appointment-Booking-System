import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, UserCheck, LayoutDashboard, Plus } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Appointment } from '../types';
import { StatusLabel } from '../components/StatusLabel';

type PatientTab = 'overview' | 'appointments' | 'profile';

export function PatientDashboardPage() {
  const { user, token, updateUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<PatientTab>('overview');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth || '');
  const [gender, setGender] = useState(user?.gender || '');
  const [bloodGroup, setBloodGroup] = useState(user?.bloodGroup || '');
  const [address, setAddress] = useState(user?.address || '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    Promise.all([
      apiRequest<{ appointments: Appointment[] }>('/api/appointments/my', { token }),
      apiRequest<{
        profile: {
          fullName: string;
          phone: string;
          dateOfBirth: string;
          gender: string;
          bloodGroup: string;
          address: string;
        };
      }>('/api/patient/profile', { token }),
    ])
      .then(([apptRes, profRes]) => {
        setAppointments(apptRes.appointments);
        setFullName(profRes.profile.fullName);
        setPhone(profRes.profile.phone);
        setDateOfBirth(profRes.profile.dateOfBirth);
        setGender(profRes.profile.gender);
        setBloodGroup(profRes.profile.bloodGroup);
        setAddress(profRes.profile.address);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  const handleCancel = async (id: number) => {
    if (!token) return;
    try {
      await apiRequest(`/api/appointments/${id}/cancel`, { method: 'PATCH', token });
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'CANCELLED' } : a))
      );
      showToast('Appointment Cancelled', 'info');
    } catch (err) {
      showToast('Error', 'error', err instanceof Error ? err.message : 'Unable to cancel.');
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingProfile(true);
    try {
      await apiRequest('/api/patient/profile', {
        method: 'PUT',
        token,
        body: { fullName, phone, dateOfBirth, gender, bloodGroup, address },
      });
      updateUser({ fullName, phone, dateOfBirth, gender, bloodGroup, address });
      showToast('Profile Updated', 'success', 'Your personal health details have been saved.');
    } catch (err) {
      showToast('Update Failed', 'error', err instanceof Error ? err.message : 'Unable to save.');
    } finally {
      setSavingProfile(false);
    }
  };

  const upcomingCount = appointments.filter((a) => a.status === 'CONFIRMED' || a.status === 'PENDING').length;
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;
  const pendingCount = appointments.filter((a) => a.status === 'PENDING').length;

  return (
    <div className="bg-slate-50/50 min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="px-2 pt-1 pb-3 border-b border-slate-100">
              <p className="text-xs font-medium text-slate-500">Patient Portal</p>
              <p className="font-display text-base font-bold text-slate-900 truncate mt-0.5">
                {fullName || user?.fullName}
              </p>
            </div>
            <nav className="space-y-1" aria-label="Patient dashboard navigation">
              <button
                type="button"
                onClick={() => setTab('overview')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === 'overview' ? 'bg-teal-50 text-teal-900' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                Overview
              </button>
              <button
                type="button"
                onClick={() => setTab('appointments')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === 'appointments' ? 'bg-teal-50 text-teal-900' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                Appointment History
              </button>
              <button
                type="button"
                onClick={() => setTab('profile')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === 'profile' ? 'bg-teal-50 text-teal-900' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                My Profile
              </button>
            </nav>
          </aside>

          {/* Main Workspace */}
          <main className="lg:col-span-9 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-6 py-4">
              <div>
                <p className="text-xs text-slate-500">
                  Patient Portal / {tab === 'overview' ? 'Overview' : tab === 'appointments' ? 'Appointments' : 'Profile'}
                </p>
                <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                  {tab === 'overview'
                    ? 'Care Overview'
                    : tab === 'appointments'
                    ? 'Appointment History'
                    : 'Personal Health Profile'}
                </h1>
              </div>
              <Link
                to="/doctors"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Book Appointment
              </Link>
            </div>

            {tab === 'overview' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 border border-slate-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                  <div className="p-5">
                    <span className="text-xs font-medium text-slate-500">Active / Upcoming Visits</span>
                    <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                      {upcomingCount}
                    </p>
                  </div>
                  <div className="p-5">
                    <span className="text-xs font-medium text-slate-500">Awaiting Confirmation</span>
                    <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                      {pendingCount}
                    </p>
                  </div>
                  <div className="p-5">
                    <span className="text-xs font-medium text-slate-500">Completed Consultations</span>
                    <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                      {completedCount}
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Recent & Upcoming Visits
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('appointments')}
                      className="text-xs font-semibold text-teal-800 hover:text-teal-900 cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {loading ? (
                    <div className="p-6 h-32 animate-pulse bg-slate-50" />
                  ) : appointments.length === 0 ? (
                    <div className="p-10 text-center space-y-2">
                      <p className="text-sm text-slate-600">You have no scheduled appointments yet.</p>
                      <Link to="/doctors" className="text-sm font-semibold text-teal-800">
                        Browse verified specialists
                      </Link>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50/70">
                            <th className="py-3 px-4 font-semibold">Ref</th>
                            <th className="py-3 px-4 font-semibold">Specialist</th>
                            <th className="py-3 px-4 font-semibold">Date & Time</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold text-right">Fee</th>
                            <th className="py-3 px-4 font-semibold text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {appointments.slice(0, 5).map((a) => (
                            <tr key={a.id} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4 font-mono-nums text-xs text-slate-600">
                                {a.bookingCode}
                              </td>
                              <td className="py-3 px-4">
                                <p className="font-semibold text-slate-900">{a.doctorName}</p>
                                <p className="text-xs text-slate-500">{a.specialization}</p>
                              </td>
                              <td className="py-3 px-4 font-mono-nums text-xs text-slate-700">
                                {a.appointmentDate} · {a.timeSlot}
                              </td>
                              <td className="py-3 px-4">
                                <StatusLabel status={a.status} />
                              </td>
                              <td className="py-3 px-4 text-right font-mono-nums font-medium text-slate-900">
                                ${a.consultationFee}
                              </td>
                              <td className="py-3 px-4 text-right">
                                {(a.status === 'PENDING' || a.status === 'CONFIRMED') && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancel(a.id)}
                                    className="text-xs font-semibold text-rose-700 hover:text-rose-800 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'appointments' && (
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {appointments.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-600">
                    No appointment records found.
                  </div>
                ) : (
                  appointments.map((a) => (
                    <div key={a.id} className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-mono-nums text-xs text-slate-500">{a.bookingCode}</span>
                          <StatusLabel status={a.status} />
                        </div>
                        <p className="font-display text-base font-bold text-slate-900">
                          {a.doctorName} · <span className="text-teal-800 font-medium">{a.specialization}</span>
                        </p>
                        <p className="text-xs text-slate-600">{a.clinicName} · {a.location}</p>
                        <p className="text-sm text-slate-700 pt-1">
                          <span className="font-semibold">Reason:</span> {a.reason}
                        </p>
                        {a.doctorNotes && (
                          <p className="text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-lg p-2.5 mt-2">
                            <span className="font-semibold">Doctor Notes:</span> {a.doctorNotes}
                          </p>
                        )}
                      </div>
                      <div className="sm:text-right space-y-2 shrink-0">
                        <p className="font-mono-nums text-sm font-bold text-slate-900">
                          {a.appointmentDate} · {a.timeSlot}
                        </p>
                        <p className="font-mono-nums text-xs text-slate-600">${a.consultationFee}</p>
                        {(a.status === 'PENDING' || a.status === 'CONFIRMED') && (
                          <button
                            type="button"
                            onClick={() => handleCancel(a.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            Cancel Visit
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'profile' && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-phone" className="block text-sm font-medium text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      id="prof-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-dob" className="block text-sm font-medium text-slate-700 mb-1">
                      Date of Birth
                    </label>
                    <input
                      id="prof-dob"
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-gender" className="block text-sm font-medium text-slate-700 mb-1">
                      Gender
                    </label>
                    <select
                      id="prof-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
                    >
                      <option value="">Select</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Non-binary">Non-binary</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="prof-blood" className="block text-sm font-medium text-slate-700 mb-1">
                      Blood Group
                    </label>
                    <select
                      id="prof-blood"
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
                    >
                      <option value="">Select</option>
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="prof-address" className="block text-sm font-medium text-slate-700 mb-1">
                      Residential Address
                    </label>
                    <input
                      id="prof-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    {savingProfile ? 'Saving Changes...' : 'Save Patient Profile'}
                  </button>
                </div>
              </form>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
