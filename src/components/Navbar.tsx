import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'DOCTOR'
      ? '/doctor/dashboard'
      : user?.role === 'ADMIN'
      ? '/admin/dashboard'
      : '/patient/dashboard';

  const isActive = (path: string) => location.pathname === path;

  const navLinkClass = (path: string) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 py-1 border-b-2 ${
      isActive(path)
        ? 'text-teal-800 border-teal-700'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    }`;

  const handleSignOut = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
        >
          MediBook
        </Link>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          <Link to="/doctors" className={navLinkClass('/doctors')}>
            Find Doctors
          </Link>
          <Link to="/about" className={navLinkClass('/about')}>
            About Us
          </Link>
          <Link to="/appointments" className={navLinkClass('/appointments')}>
            My Appointments
          </Link>
          <Link to="/contact" className={navLinkClass('/contact')}>
            Contact Us
          </Link>
          <Link to="/doctor/login" className={navLinkClass('/doctor/login')}>
            Staff Portals
          </Link>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          {user ? (
            <div className="flex items-center gap-4 shrink-0">
              <Link
                to={dashboardPath}
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              to="/patient/auth"
              className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Patient Sign In
            </Link>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="md:hidden p-2.5 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-2">
          <Link
            to="/doctors"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            Find Doctors
          </Link>
          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            About Us
          </Link>
          <Link
            to="/appointments"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            My Appointments
          </Link>
          <Link
            to="/contact"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            Contact Us
          </Link>
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <Link
              to="/doctor/login"
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              Doctor Login
            </Link>
            <Link
              to="/admin/login"
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
            >
              Admin Login
            </Link>
            {user ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="block text-center py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 rounded-lg"
                >
                  Open Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full py-2.5 px-4 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                to="/patient/auth"
                onClick={() => setMobileOpen(false)}
                className="block text-center py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 rounded-lg"
              >
                Patient Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
