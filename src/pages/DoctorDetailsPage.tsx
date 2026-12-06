import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Award,
  Languages,
  CheckCircle2,
  Calendar,
  Star,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Doctor, TimeSlotOption } from '../types';
import { DoctorPortrait } from '../components/DoctorPortrait';

export function DoctorDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState<TimeSlotOption[]>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    Promise.all([
      apiRequest<{ doctor: Doctor }>(`/api/doctors/${id}`),
      apiRequest<{ availableDates: string[]; selectedDate: string; slots: TimeSlotOption[] }>(
        `/api/doctors/${id}/slots`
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
        if (active) setError(err instanceof Error ? err.message : 'Doctor not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    setSelectedSlot('');
    if (!id) return;
    apiRequest<{ slots: TimeSlotOption[] }>(`/api/doctors/${id}/slots?date=${encodeURIComponent(date)}`)
      .then((res) => setSlots(res.slots))
      .catch(() => setSlots([]));
  };

  const handleContinueToBook = () => {
    if (!doctor) return;
    const params = new URLSearchParams();
    if (selectedDate) params.set('date', selectedDate);
    if (selectedSlot) params.set('slot', selectedSlot);
    navigate(`/book/${doctor.id}${params.toString() ? `?${params.toString()}` : ''}`);
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-72 rounded-xl border border-slate-200 bg-slate-50 animate-pulse" />
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Specialist Profile Unavailable
        </h1>
        <p className="text-slate-600">{error || 'This doctor profile could not be found.'}</p>
        <Link
          to="/doctors"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Directory
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-slate-50/40 min-h-[calc(100vh-4rem)] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <Link
          to="/doctors"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Find Doctors
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Doctor Profile Column */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start gap-6">
              <DoctorPortrait
                name={doctor.fullName}
                specialization={doctor.specialization}
                imageUrl={doctor.imageUrl}
                className="w-24 h-24 rounded-2xl"
              />
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    {doctor.fullName}
                  </h1>
                  {doctor.verified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800">
                      <CheckCircle2 className="w-4 h-4 text-teal-700" aria-hidden="true" />
                      Verified Physician
                    </span>
                  )}
                </div>
                <p className="text-base font-semibold text-teal-800">
                  {doctor.specialization} · {doctor.experienceYears} years experience
                </p>
                <p className="text-sm text-slate-600 flex items-center gap-1.5 tabular-nums">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" aria-hidden="true" />
                  {doctor.rating.toFixed(1)} rating · {doctor.reviewCount} verified patient reviews
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-sm">
              <div className="flex items-start gap-2.5">
                <Award className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="text-xs text-slate-500 block">Qualification</span>
                  <span className="font-medium text-slate-900">{doctor.qualification}</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="text-xs text-slate-500 block">Clinic Location</span>
                  <span className="font-medium text-slate-900">
                    {doctor.clinicName} · {doctor.location}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Languages className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="text-xs text-slate-500 block">Languages</span>
                  <span className="font-medium text-slate-900">{doctor.languages}</span>
                </div>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Consultation Fee</span>
                <span className="font-mono-nums text-lg font-bold text-slate-900">
                  ${doctor.consultationFee}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <h2 className="font-display text-base font-bold text-slate-900">Clinical Biography</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{doctor.bio}</p>
            </div>
          </div>

          {/* Live Availability Picker Column */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-teal-700" aria-hidden="true" />
                Check Available Slots
              </h2>
              <span className="font-mono-nums text-sm font-bold text-slate-900">
                ${doctor.consultationFee}
              </span>
            </div>

            <div>
              <label htmlFor="detail-date-select" className="block text-xs font-semibold text-slate-600 mb-2">
                Select Appointment Date
              </label>
              <select
                id="detail-date-select"
                value={selectedDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              >
                {availableDates.length === 0 ? (
                  <option value="">No upcoming dates configured</option>
                ) : (
                  availableDates.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Available Time Slots</p>
              {slots.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                  No open slots on this date. Try another date above.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {slots.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedSlot(slot.timeSlot)}
                      className={`py-2 px-2.5 text-xs font-mono-nums font-medium rounded-lg border transition-colors ${
                        !slot.available
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                          : selectedSlot === slot.timeSlot
                          ? 'bg-teal-700 text-white border-teal-700 cursor-pointer'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-teal-600 cursor-pointer'
                      }`}
                    >
                      {slot.timeSlot}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleContinueToBook}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              {selectedSlot ? `Book ${selectedSlot} Visit` : 'Continue to Appointment Booking'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
