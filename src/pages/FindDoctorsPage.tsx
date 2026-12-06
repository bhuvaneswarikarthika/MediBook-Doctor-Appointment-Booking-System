import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Clock, Star, RotateCcw } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Doctor } from '../types';
import { DoctorPortrait } from '../components/DoctorPortrait';

const SPECIALTY_FILTERS = [
  'All',
  'Cardiology',
  'Dermatology',
  'Neurology',
  'Pediatrics',
  'Orthopedics',
  'Ophthalmology',
  'Internal Medicine',
];

export function FindDoctorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedSpec, setSelectedSpec] = useState(searchParams.get('specialization') || 'All');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedSpec !== 'All') params.set('specialization', selectedSpec);

    apiRequest<{ doctors: Doctor[] }>(`/api/doctors?${params.toString()}`)
      .then((res) => {
        if (active) setDoctors(res.doctors);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load doctors.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, selectedSpec]);

  const handleSpecChange = (spec: string) => {
    setSelectedSpec(spec);
    const next = new URLSearchParams(searchParams);
    if (spec === 'All') next.delete('specialization');
    else next.set('specialization', spec);
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setQuery('');
    setSelectedSpec('All');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="bg-slate-50/40 min-h-[calc(100vh-4rem)]">
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
              Find a Verified Specialist
            </h1>
            <p className="text-slate-600 mt-1.5">
              Search by physician name, medical specialty, clinic, or city to inspect open slots and consultation fees.
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by doctor name, clinic, or city..."
                aria-label="Search specialists"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              {SPECIALTY_FILTERS.map((spec) => (
                <button
                  key={spec}
                  type="button"
                  onClick={() => handleSpecChange(spec)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedSpec === spec
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {spec}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {error && (
          <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-sm text-rose-800 mb-6">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="h-64 rounded-xl border border-slate-200 bg-white animate-pulse p-6" />
            ))}
          </div>
        ) : doctors.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center max-w-lg mx-auto">
            <h2 className="font-display text-lg font-bold text-slate-900">
              No matching specialists found
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Try clearing your search query or switching to another medical specialty.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reset Search Filters
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs font-medium text-slate-500 mb-5 tabular-nums">
              Showing {doctors.length} verified {doctors.length === 1 ? 'specialist' : 'specialists'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {doctors.map((doc) => (
                <article
                  key={doc.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-teal-300 transition-colors"
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      <DoctorPortrait
                        name={doc.fullName}
                        specialization={doc.specialization}
                        imageUrl={doc.imageUrl}
                        className="w-16 h-16 rounded-xl"
                      />
                      <div className="min-w-0 flex-1">
                        <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                          {doc.fullName}
                        </h2>
                        <p className="text-sm font-medium text-teal-800">
                          {doc.specialization}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {doc.experienceYears} yrs exp ·{' '}
                          <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" aria-hidden="true" />
                            {doc.rating.toFixed(1)} ({doc.reviewCount})
                          </span>
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {doc.qualification}
                    </p>

                    <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{doc.clinicName} · {doc.location}</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>Next: {doc.nextAvailable || 'View schedule'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs text-slate-500 block">Consultation Fee</span>
                      <span className="font-mono-nums text-base font-bold text-slate-900">
                        ${doc.consultationFee}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/doctors/${doc.id}`}
                        className="px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Details
                      </Link>
                      <Link
                        to={`/book/${doc.id}`}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Book Slot
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
