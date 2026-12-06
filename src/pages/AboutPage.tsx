import { Link } from 'react-router-dom';
import { ShieldCheck, CalendarCheck2, HeartHandshake, ArrowRight } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="bg-white">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="text-sm font-medium text-teal-800">About MediBook</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Transparent outpatient scheduling built around clinical trust.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              MediBook was founded to eliminate the administrative friction between patients seeking timely specialist care and physicians managing complex clinic calendars.
            </p>
            <p className="text-base text-slate-600 leading-relaxed">
              Every physician listed on our platform undergoes credential verification by clinic administrators. Consultation fees, board qualifications, clinic locations, and open appointment windows are published upfront before you book.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to="/doctors"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                Explore Specialists
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900"
              >
                Contact Our Team
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-80 lg:h-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/about_medical_team_1796540866275.jpg"
                alt="Medical specialists collaborating in a sunlit hospital atrium"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-slate-50/60 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-slate-900 mb-8">
            Our Clinical Pillars
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <ShieldCheck className="w-6 h-6 text-teal-700" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-slate-900">
                Credential Verification
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Administrators audit medical degrees, board fellowships, and clinic affiliations prior to activating public booking visibility.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <CalendarCheck2 className="w-6 h-6 text-teal-700" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-slate-900">
                Atomic Schedule Protection
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Real-time slot locking ensures every confirmed or pending time window belongs exclusively to one patient at a time.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <HeartHandshake className="w-6 h-6 text-teal-700" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-slate-900">
                Continuity of Records
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Patients retain full visibility into upcoming visits, historical consultations, and physician follow-up notes in one account.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
