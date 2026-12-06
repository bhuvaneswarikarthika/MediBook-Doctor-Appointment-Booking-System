import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Plus } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Appointment } from '../types';
import { DoctorPortrait } from '../components/DoctorPortrait';
import { StatusLabel } from '../components/StatusLabel';

const STATUS_TABS = ['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const;

export function MyAppointmentsPage() {
  const { user, token } = useAuth();
  const { showToast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof STATUS_TABS)[number]>('ALL');
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const fetchAppointments = () => {
    if (!token || user?.role !== 'PATIENT') {
      setLoading(false);
      return;
    }
    setLoading(true);
    apiRequest<{ appointments: Appointment[] }>('/api/appointments/my', { token })
      .then((res) => setAppointments(res.appointments))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAppointments();
  }, [token, user?.role]);

  const handleCancel = async (id: number) => {
    if (!token) return;
    setCancellingId(id);
    try {
      await apiRequest(`/api/appointments/${id}/cancel`, {
        method: 'PATCH',
        token,
      });
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'CANCELLED' } : a))
      );
      setConfirmCancelId(null);
      showToast('Appointment Cancelled', 'info', 'The time slot has been released back to the clinic schedule.');
    } catch (err) {
      showToast('Unable to Cancel', 'error', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  if (!user || user.role !== 'PATIENT') {
    return (
      <div className="bg-slate-50/40 min-h-[calc(100vh-4rem)] py-16 px-4">
        <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <Calendar className="w-10 h-10 text-teal-700 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-slate-900">My Appointments</h1>
          <p className="text-sm text-slate-600">
            Sign in with your Patient account to view upcoming consultations, confirmation codes, and visit history.
          </p>
          <div className="pt-2">
            <Link
              to="/patient/auth?redirect=/appointments"
              className="inline-block px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              Sign In to Patient Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filtered =
    filter === 'ALL' ? appointments : appointments.filter((a) => a.status === filter);

  return (
    <div className="bg-slate-50/40 min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900">My Appointments</h1>
            <p className="text-sm text-slate-600 mt-1">
              Track reservation status, doctor notes, and manage upcoming visits.
            </p>
          </div>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Book New Visit
          </Link>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab === 'ALL' ? 'All Visits' : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-36 rounded-xl border border-slate-200 bg-white animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900">No appointments found</h2>
            <p className="text-sm text-slate-600">
              {filter === 'ALL'
                ? 'You have not booked any specialist consultations yet.'
                : `No appointments currently marked as ${filter.toLowerCase()}.`}
            </p>
            <Link
              to="/doctors"
              className="inline-block mt-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg"
            >
              Find a Doctor
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((appt) => {
              const canCancel = appt.status === 'PENDING' || appt.status === 'CONFIRMED';
              return (
                <article
                  key={appt.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <DoctorPortrait
                        name={appt.doctorName || 'Doctor'}
                        specialization={appt.specialization || ''}
                        imageUrl={appt.doctorImageUrl}
                        className="w-14 h-14 rounded-xl"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <h2 className="font-display text-lg font-bold text-slate-900">
                            {appt.doctorName}
                          </h2>
                          <StatusLabel status={appt.status} />
                        </div>
                        <p className="text-sm text-teal-800 font-medium">{appt.specialization}</p>
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {appt.clinicName} · {appt.location}
                        </p>
                      </div>
                    </div>

                    <div className="sm:text-right space-y-1">
                      <p className="font-mono-nums text-xs text-slate-500">
                        Ref {appt.bookingCode}
                      </p>
                      <p className="font-mono-nums text-sm font-bold text-slate-900">
                        {appt.appointmentDate} · {appt.timeSlot}
                      </p>
                      <p className="font-mono-nums text-sm font-semibold text-slate-700">
                        ${appt.consultationFee}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 text-sm text-slate-700 space-y-1.5">
                    <p>
                      <span className="font-semibold text-slate-900">Visit Reason:</span> {appt.reason}
                    </p>
                    {appt.symptoms && (
                      <p className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">Submitted Notes:</span> {appt.symptoms}
                      </p>
                    )}
                    {appt.doctorNotes && (
                      <div className="mt-2 p-3 rounded-lg bg-sky-50/70 border border-sky-200 text-xs text-slate-800">
                        <span className="font-semibold text-sky-950 block mb-0.5">Physician Notes:</span>
                        {appt.doctorNotes}
                      </div>
                    )}
                  </div>

                  {canCancel && (
                    <div className="pt-2 flex items-center justify-end gap-3">
                      {confirmCancelId === appt.id ? (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-slate-600 font-medium">Cancel this reservation?</span>
                          <button
                            type="button"
                            disabled={cancellingId === appt.id}
                            onClick={() => handleCancel(appt.id)}
                            className="px-3 py-1.5 font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer"
                          >
                            {cancellingId === appt.id ? 'Cancelling...' : 'Yes, Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="px-3 py-1.5 font-medium text-slate-600 border border-slate-200 rounded-md cursor-pointer"
                          >
                            Keep Visit
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(appt.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        >
                          Cancel Appointment
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
