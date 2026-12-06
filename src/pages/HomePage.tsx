import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Calendar, ShieldCheck, Clock, MapPin } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Doctor } from '../types';
import { DoctorPortrait } from '../components/DoctorPortrait';

const SPECIALTIES = [
  'All Specialties',
  'Cardiology',
  'Dermatology',
  'Neurology',
  'Pediatrics',
  'Orthopedics',
  'Ophthalmology',
  'Internal Medicine',
];

export function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [specialty, setSpecialty] = useState('All Specialties');
  const [featuredDoctors, setFeaturedDoctors] = useState<Doctor[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<{ doctors: Doctor[] }>('/api/doctors')
      .then((res) => {
        if (active) setFeaturedDoctors(res.doctors.slice(0, 4));
      })
      .catch(() => {
        if (active) setFeaturedDoctors([]);
      })
      .finally(() => {
        if (active) setLoadingDoctors(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (specialty !== 'All Specialties') params.set('specialization', specialty);
    navigate(`/doctors${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-sm font-medium text-teal-800">
              Verified Specialist Network · Bay Area Outpatient Clinics
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
              Book the right specialist without waiting on hold.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Compare board-certified physicians, inspect transparent consultation fees, and reserve verified clinic time slots in real time with zero double-booking.
            </p>

            {/* Quick Specialist Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="p-2 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            >
              <div className="flex items-center gap-2.5 px-3 py-2 flex-1 bg-white border border-slate-200 rounded-lg">
                <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Doctor name, clinic, or city..."
                  aria-label="Search doctors by name or clinic"
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                />
              </div>

              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                aria-label="Filter by medical specialty"
                className="px-3 py-2.5 text-sm text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
              >
                {SPECIALTIES.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Find Doctors
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-6 pt-1 text-sm">
              <Link
                to="/patient/auth"
                className="inline-flex items-center gap-1.5 font-semibold text-teal-800 hover:text-teal-900 transition-colors"
              >
                Register as a Patient
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/doctor/login"
                className="font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                Physician Portal
              </Link>
              <Link
                to="/admin/login"
                className="font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                Clinic Administration
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-72 sm:h-96 lg:h-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/hero_healthcare_clinic_1796540866467.jpg"
                alt="Physician consulting with a patient inside a sunlit MediBook outpatient clinic"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-Width Clinical Proof Strip */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-slate-50/70 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="p-5 sm:p-6">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">8+</p>
            <p className="text-sm text-slate-600 mt-1">Medical specialties available</p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">100%</p>
            <p className="text-sm text-slate-600 mt-1">Admin-verified physician credentials</p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">0</p>
            <p className="text-sm text-slate-600 mt-1">Double-booked clinic slots</p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">Mon–Sat</p>
            <p className="text-sm text-slate-600 mt-1">Same-week & next-day visits</p>
          </div>
        </div>
      </section>

      {/* Featured Specialists */}
      <section className="border-t border-slate-200 bg-slate-50/50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Featured Specialists
              </h2>
              <p className="text-slate-600 mt-2 max-w-2xl">
                Review board certifications, consultation fees, and upcoming availability before booking your visit.
              </p>
            </div>
            <Link
              to="/doctors"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:text-teal-900 whitespace-nowrap shrink-0"
            >
              Browse All Doctors
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {loadingDoctors ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-48 rounded-xl border border-slate-200 bg-white animate-pulse p-6"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {featuredDoctors.map((doc) => (
                <article
                  key={doc.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-teal-300 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <DoctorPortrait
                      name={doc.fullName}
                      specialization={doc.specialization}
                      imageUrl={doc.imageUrl}
                      className="w-20 h-20 rounded-xl"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-lg font-bold text-slate-900 truncate">
                          {doc.fullName}
                        </h3>
                        <span className="font-mono-nums text-base font-semibold text-slate-900 shrink-0">
                          ${doc.consultationFee}
                        </span>
                      </div>
                      <p className="text-sm text-teal-800 font-medium mt-0.5">
                        {doc.specialization} · {doc.experienceYears} yrs experience
                      </p>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                        {doc.qualification}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {doc.clinicName}, {doc.location}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-nums">
                          <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {doc.nextAvailable || 'Check calendar'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                    <Link
                      to={`/doctors/${doc.id}`}
                      className="text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors"
                    >
                      View Profile
                    </Link>
                    <Link
                      to={`/book/${doc.id}`}
                      className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Book Appointment
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Care Workflow & Capabilities */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Built for patients, doctors, and clinic coordinators.
            </h2>
            <p className="text-slate-600 leading-relaxed">
              MediBook replaces fragmented phone scheduling with one shared clinical calendar. Every role operates in a focused workspace tailored to its daily decisions.
            </p>
            <div className="pt-2">
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:text-teal-900"
              >
                Read about our clinical standards
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
            <div className="p-6 flex items-start gap-4">
              <Calendar className="w-5 h-5 text-teal-700 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  01. Conflict-Free Slot Reservation
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Database-level slot uniqueness ensures two patients can never reserve the same physician and time slot simultaneously.
                </p>
              </div>
            </div>

            <div className="p-6 flex items-start gap-4">
              <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  02. Verified Physician Directory
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  New physician profiles require administrator verification before appearing in public patient search results.
                </p>
              </div>
            </div>

            <div className="p-6 flex items-start gap-4">
              <Clock className="w-5 h-5 text-teal-700 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  03. End-to-End Visit Tracking
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Follow every appointment from Pending request through Confirmed schedule, Completed visit summary, or Patient cancellation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
