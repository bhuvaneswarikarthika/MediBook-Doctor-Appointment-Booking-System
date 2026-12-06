import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

export function ProtectedRoute({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: ReactNode;
}) {
  const { user, token } = useAuth();

  if (!user || !token) {
    const loginRoute =
      allowedRole === 'DOCTOR'
        ? '/doctor/login'
        : allowedRole === 'ADMIN'
        ? '/admin/login'
        : '/patient/auth';
    return <Navigate to={loginRoute} replace />;
  }

  if (user.role !== allowedRole) {
    const redirectPath =
      user.role === 'DOCTOR'
        ? '/doctor/dashboard'
        : user.role === 'ADMIN'
        ? '/admin/dashboard'
        : '/patient/dashboard';
    return <Navigate to={redirectPath} replace />;
  }

  return <>{children}</>;
}
