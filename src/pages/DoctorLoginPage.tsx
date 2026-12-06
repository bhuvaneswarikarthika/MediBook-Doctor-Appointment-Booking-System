import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Stethoscope } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AuthUser } from '../types';

const SAMPLE_DOCTORS = [
  { label: 'Dr. Alan Harrison (Cardiology)', email: 'alan.harrison@medibook.health' },
  { label: 'Dr. Sarah Jenkins (Dermatology)', email: 'sarah.jenkins@medibook.health' },
  { label: 'Dr. Arthur Chen (Neurology)', email: 'arthur.chen@medibook.health' },
];

export function DoctorLoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.includes('@') || !password) {
      setError('Please enter your physician email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/doctor/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      setSession(res.token, res.user);
      showToast(`Signed in as ${res.user.fullName}`, 'success');
      navigate('/doctor/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50/50 min-h-[calc(100vh-4rem)] py-12 px-4 sm:px-6">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center mx-auto">
            <Stethoscope className="w-5 h-5 text-teal-700" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Doctor Portal Login
          </h1>
          <p className="text-sm text-slate-600">
            Manage your clinic schedule, review patient requests, and update consultation notes.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          {error && (
            <div role="alert" className="p-3.5 rounded-lg border border-rose-200 bg-rose-50 text-sm text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="doc-email" className="block text-sm font-medium text-slate-700 mb-1">
                Physician Email
              </label>
              <input
                id="doc-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@medibook.health"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>

            <div>
              <label htmlFor="doc-password" className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                id="doc-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'Verifying Credentials...' : 'Sign In to Doctor Portal'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-xs font-medium text-slate-500">Quick-fill sample specialist account:</p>
            <div className="flex flex-col gap-1.5">
              {SAMPLE_DOCTORS.map((doc) => (
                <button
                  key={doc.email}
                  type="button"
                  onClick={() => {
                    setEmail(doc.email);
                    setPassword('Doctor@123');
                    setError('');
                  }}
                  className="text-left px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50/70 hover:bg-teal-100/70 rounded-md transition-colors cursor-pointer"
                >
                  {doc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-6 text-xs text-slate-600">
          <Link to="/patient/auth" className="hover:text-teal-800 font-medium">
            Patient Sign In
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/admin/login" className="hover:text-teal-800 font-medium">
            Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}
