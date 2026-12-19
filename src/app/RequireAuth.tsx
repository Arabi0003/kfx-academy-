import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  if (!ready) return <div className="route-wait" role="status">Loading your account…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
