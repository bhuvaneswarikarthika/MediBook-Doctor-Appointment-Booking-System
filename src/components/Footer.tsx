import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-slate-50 border-t border-slate-200 text-slate-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-200">
          <div className="space-y-3">
            <Link to="/" className="font-display text-lg font-bold tracking-tight text-slate-900">
              MediBook
            </Link>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xs">
              Coordinated outpatient scheduling connecting patients with verified medical specialists across primary and specialty clinics.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Patient Care</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/doctors" className="hover:text-teal-800 transition-colors">
                  Find Specialists
                </Link>
              </li>
              <li>
                <Link to="/appointments" className="hover:text-teal-800 transition-colors">
                  My Appointments
                </Link>
              </li>
              <li>
                <Link to="/patient/auth" className="hover:text-teal-800 transition-colors">
                  Patient Registration & Sign In
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-teal-800 transition-colors">
                  About MediBook
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Clinical Portals</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/doctor/login" className="hover:text-teal-800 transition-colors">
                  Doctor Portal Login
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-teal-800 transition-colors">
                  Administrator Login
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-teal-800 transition-colors">
                  Clinic Partnership Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Support Desk</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>550 Mission St, Suite 420</li>
              <li>San Francisco, CA 94105</li>
              <li className="font-mono-nums">+1 (415) 890-4400</li>
              <li>care@medibook.health</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} MediBook Health Scheduling Systems. All rights reserved.</p>
          <p>Mon–Sat · 08:00 AM – 06:00 PM PT</p>
        </div>
      </div>
    </footer>
  );
}
