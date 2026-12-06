import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Clock, MapPin, AlertCircle } from 'lucide-react';
import { apiRequest, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Appointment, Doctor, TimeSlotOption } from '../types';
import { DoctorPortrait } from '../components/DoctorPortrait';
import { StatusLabel } from '../components/StatusLabel';

export function BookAppointmentPage() {
  const { doctorId } = useParams();
  const [searchParams] = useSearchParams();
  const { user, token } = useAuth();
  const { showToast } = useToast();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(searchParams.get('date') || '');
  const [slots, setSlots] = useState<TimeSlotOption[]>([]);
  const [selectedSlot, setSelectedSlot] = useState(searchParams.get('slot') || '');
  const [reason, setReason] = useState('');
  const [symptoms, setSymptoms] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);

  const loadSlots = async (docId: string, dateParam?: string) => {
    const query = dateParam ? `?date=${encodeURIComponent(dateParam)}` : '';
    const slotRes = await apiRequest<{
      availableDates: string[];
      selectedDate: string;
      slots: TimeSlotOption[];
    }>(`/api/doctors/${docId}/slots${query}`);
    setAvailableDates(slotRes.availableDates);
    setSelectedDate(slotRes.selectedDate);
    setSlots(slotRes.slots);
  };

  useEffect(() => {
    if (!doctorId) return;
    let active = true;
    setLoading(true);
    setError('');

    const initialDate = searchParams.get('date') || undefined;
    Promise.all([
      apiRequest<{ doctor: Doctor }>(`/api/doctors/${doctorId}`),
      apiRequest<{ availableDates: string[]; selectedDate: string; slots: TimeSlotOption[] }>(
        `/api/doctors/${doctorId}/slots${initialDate ? `?date=${encodeURIComponent(initialDate)}` : ''}`
      ),
    ])
      .then(([docRes, slotRes]) => {
        if (!active) return;
        setDoctor(docRes.doctor);
        setAvailableDates(slotRes.availableDates);
        setSelectedDate(slotRes.selectedDate);
        setSlots(slotRes.slots);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load specialist.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [doctorId]);

  const handleDateChange = (nextDate: string) => {
    setSelectedDate(nextDate);
    setSelectedSlot('');
    if (doctorId) {
      loadSlots(doctorId, nextDate).catch(() => setSlots([]));
    }
  };

  const handleBookSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user || !token || user.role !== 'PATIENT') {
      setError('Please sign in with a Patient account to confirm your booking.');
      return;
    }
    if (!selectedDate) {
      setError('Please select an appointment date.');
      return;
    }
    if (!selectedSlot) {
      setError('Please select an available time slot.');
      return;
    }
    if (reason.trim().length < 3) {
      setError('Please enter a brief reason for your visit (at least 3 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ appointment: Appointment }>('/api/appointments', {
        method: 'POST',
        token,
        body: {
          doctorId: Number(doctorId),
          appointmentDate: selectedDate,
          timeSlot: selectedSlot,
          reason: reason.trim(),
          symptoms: symptoms.trim(),
        },
      });
      setConfirmedAppointment(res.appointment);
      showToast(
        'Appointment Booked Successfully',
        'success',
        `Booking Reference ${res.appointment.bookingCode} · ${selectedDate} at ${selectedSlot}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete booking.';
      setError(msg);
      showToast('Booking Error', 'error', msg);
      if (err instanceof ApiError && err.status === 409 && doctorId) {
        setSelectedSlot('');
        loadSlots(doctorId, selectedDate).catch(() => {});
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-80 rounded-xl border border-slate-200 bg-slate-50 animate-pulse" />
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">Specialist Not Found</h1>
        <p className="text-slate-600">{error || 'Unable to load booking information.'}</p>
        <Link to="/doctors" className="inline-block px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg">
          Find Doctors
        </Link>
      </div>
    );
  }

  if (confirmedAppointment) {
    return (
      <div className="bg-slate-50/50 min-h-[calc(100vh-4rem)] py-12">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-teal-200 rounded-2xl p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-teal-700" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold text-teal-800 font-mono-nums">
                  Confirmation #{confirmedAppointment.bookingCode}
                </p>
                <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
                  Your appointment request is booked
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Your slot is reserved and awaiting clinic confirmation. You can track status updates or cancel anytime from My Appointments.
                </p>
              </div>
            </div>

            <div className="border-t border-b border-slate-200 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-slate-500 block">Specialist</span>
                <span className="font-semibold text-slate-900">{confirmedAppointment.doctorName}</span>
                <span className="block text-xs text-teal-800">{confirmedAppointment.specialization}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Status</span>
                <div className="mt-0.5">
                  <StatusLabel status={confirmedAppointment.status} />
                </div>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Date & Time</span>
                <span className="font-mono-nums font-semibold text-slate-900">
                  {confirmedAppointment.appointmentDate} · {confirmedAppointment.timeSlot}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Consultation Fee</span>
                <span className="font-mono-nums font-semibold text-slate-900">
                  ${confirmedAppointment.consultationFee}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-slate-500 block">Clinic Location</span>
                <span className="font-medium text-slate-900">
                  {confirmedAppointment.clinicName} · {confirmedAppointment.location}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-slate-500 block">Reason for Visit</span>
                <span className="font-medium text-slate-900">{confirmedAppointment.reason}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/appointments"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                View My Appointments
              </Link>
              <Link
                to="/patient/dashboard"
                className="px-5 py-2.5 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              >
                Patient Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50/40 min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <Link
          to={`/doctors/${doctor.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to {doctor.fullName}
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Summary Card */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-start gap-3.5">
              <DoctorPortrait
                name={doctor.fullName}
                specialization={doctor.specialization}
                imageUrl={doctor.imageUrl}
                className="w-16 h-16 rounded-xl"
              />
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-slate-900">{doctor.fullName}</h2>
                <p className="text-sm font-medium text-teal-800">{doctor.specialization}</p>
                <p className="text-xs text-slate-500 mt-0.5">{doctor.experienceYears} yrs experience</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>{doctor.clinicName}, {doctor.location}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-sm">
                <span className="text-slate-600">Consultation Fee</span>
                <span className="font-mono-nums font-bold text-slate-900">${doctor.consultationFee}</span>
              </div>
            </div>
          </aside>

          {/* Booking Form */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Schedule Your Appointment
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Select an available date and time slot below to lock in your visit.
              </p>
            </div>

            {(!user || user.role !== 'PATIENT') && (
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm text-amber-950">
                  <p className="font-semibold">Patient account required to confirm booking</p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Sign in or register as a patient to reserve this time slot.
                  </p>
                </div>
                <Link
                  to={`/patient/auth?redirect=${encodeURIComponent(`/book/${doctor.id}`)}`}
                  className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap shrink-0 text-center"
                >
                  Patient Sign In / Register
                </Link>
              </div>
            )}

            {error && (
              <div role="alert" className="p-4 rounded-xl border border-rose-200 bg-rose-50 flex items-start gap-2.5 text-sm text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleBookSubmit} className="space-y-6">
              <div>
                <label htmlFor="booking-date" className="block text-sm font-semibold text-slate-800 mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-teal-700" aria-hidden="true" />
                    Appointment Date
                  </span>
                </label>
                <select
                  id="booking-date"
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full sm:w-72 px-3.5 py-2.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                >
                  {availableDates.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-sm font-semibold text-slate-800 mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-teal-700" aria-hidden="true" />
                    Select Time Slot
                  </span>
                </span>
                {slots.length === 0 ? (
                  <p className="text-sm text-slate-500 p-4 border border-dashed border-slate-200 rounded-lg">
                    No slots open on {selectedDate}. Please pick another date.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {slots.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedSlot(slot.timeSlot)}
                        className={`py-2.5 px-3 text-xs font-mono-nums font-medium rounded-lg border transition-colors ${
                          !slot.available
                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                            : selectedSlot === slot.timeSlot
                            ? 'bg-teal-700 text-white border-teal-700 cursor-pointer'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-teal-600 cursor-pointer'
                        }`}
                      >
                        {slot.timeSlot} {!slot.available ? '· Booked' : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="visit-reason" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Reason for Visit *
                </label>
                <input
                  id="visit-reason"
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Annual cardiac checkup, persistent migraine consultation"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                />
              </div>

              <div>
                <label htmlFor="visit-symptoms" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Symptoms or Notes for Doctor (Optional)
                </label>
                <textarea
                  id="visit-symptoms"
                  rows={3}
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="Share relevant symptoms, current medications, or questions for the physician..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100">
                <p className="text-xs text-slate-500">
                  Slot reservation is atomic—no duplicate bookings are permitted.
                </p>
                <button
                  type="submit"
                  disabled={submitting || !user || user.role !== 'PATIENT'}
                  className="px-6 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {submitting ? 'Confirming Reservation...' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
