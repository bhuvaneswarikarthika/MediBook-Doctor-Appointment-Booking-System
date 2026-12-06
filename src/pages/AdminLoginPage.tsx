import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AuthUser } from '../types';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const { showToast } = useToast();

  const [loadingStatus, setLoadingStatus] = useState(true);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const [fullName, setFullName] = useState('MediBook Administrator');
  const [email, setEmail] = useState('admin@medibook.health');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest<{ envConfigured: boolean; claimed: boolean; adminEmail: string | null }>('/api/auth/admin/status')
      .then((res) => {
        setEnvConfigured(res.envConfigured);
        setClaimed(res.claimed);
        if (res.adminEmail) setEmail(res.adminEmail);
      })
      .catch(() => {})
      .finally(() => setLoadingStatus(false));
  }, []);

  const needsFirstRunClaim = !loadingStatus && !envConfigured && !claimed;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (needsFirstRunClaim && password.length < 8) {
      setError('Please choose an administrator password of at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = needsFirstRunClaim ? '/api/auth/admin/claim' : '/api/auth/admin/login';
      const body = needsFirstRunClaim
        ? { fullName: fullName.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const res = await apiRequest<{ token: string; user: AuthUser }>(endpoint, {
        method: 'POST',
        body,
      });
      setSession(res.token, res.user);
      showToast(
        needsFirstRunClaim ? 'Administrator Access Claimed' : 'Administrator Signed In',
        'success'
      );
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50/50 min-h-[calc(100vh-4rem)] py-12 px-4 sm:px-6">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center mx-auto">
            <Shield className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {needsFirstRunClaim ? 'Claim Administrator Access' : 'Admin Portal Login'}
          </h1>
          <p className="text-sm text-slate-600">
            {needsFirstRunClaim
              ? 'No administrator account is set up yet. Claim initial admin access below.'
              : 'Verify doctor credentials, manage patients, and monitor clinic operations.'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          {error && (
            <div role="alert" className="p-3.5 rounded-lg border border-rose-200 bg-rose-50 text-sm text-rose-800">
              {error}
            </div>
          )}

          {loadingStatus ? (
            <div className="h-40 animate-pulse bg-slate-50 rounded-lg" />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {needsFirstRunClaim && (
                <div>
                  <label htmlFor="admin-name" className="block text-sm font-medium text-slate-700 mb-1">
                    Administrator Name
                  </label>
                  <input
                    id="admin-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                  />
                </div>
              )}

              {!envConfigured && (
                <div>
                  <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700 mb-1">
                    Administrator Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                  />
                </div>
              )}

              <div>
                <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700 mb-1">
                  {envConfigured ? 'Administrator Passcode' : needsFirstRunClaim ? 'Create Password (8+ chars)' : 'Password'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter secure password"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Authenticating...'
                  : needsFirstRunClaim
                  ? 'Claim Admin Access & Continue'
                  : 'Sign In to Admin Dashboard'}
              </button>
            </form>
          )}
        </div>

        <div className="flex items-center justify-center gap-6 text-xs text-slate-600">
          <Link to="/patient/auth" className="hover:text-teal-800 font-medium">
            Patient Sign In
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/doctor/login" className="hover:text-teal-800 font-medium">
            Doctor Login
          </Link>
        </div>
      </div>
    </div>
  );
}
