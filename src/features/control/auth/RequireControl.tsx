import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { usePortal } from '../../../hooks/usePortal';
import { CONTROL_ROLES } from '../../../types/portal';

/**
 * Route guard for the control centre. It requires: a signed-in user, a control role reported by the DATABASE,
 * and a two-step (aal2) session that has not been revoked. Every query is then checked again by Row Level Security.
 */
export default function RequireControl({ children }: { children: ReactNode }) {
  const { user, ready, signOut } = useAuth();
  const portal = usePortal();
  const location = useLocation();

  if (!ready || portal.loading) return <div className="route-wait" role="status">Verifying your access…</div>;
  if (!user) return <Navigate to="/control/login" replace state={{ from: location.pathname, expired: portal.expired }} />;
  if (portal.error || !portal.access) {
    return (
      <div className="pt-gate">
        <h1>We could not verify your account</h1>
        <p>{portal.error ?? 'No profile exists for this login. Run the database setup files first.'}</p>
        <div className="pt-gate__actions">
          <button type="button" className="pt-btn pt-btn--primary" onClick={() => void signOut()}>Sign out</button>
        </div>
      </div>
    );
  }
  if (!portal.hasRole(CONTROL_ROLES)) {
    return (
      <div className="pt-gate">
        <h1>This area is private</h1>
        <p>Your account is not authorised for the Master Control Center.</p>
        <div className="pt-gate__actions">
          <Link className="pt-btn pt-btn--primary" to="/portal">Go to my dashboard</Link>
          <button type="button" className="pt-btn" onClick={() => void signOut()}>Sign out</button>
        </div>
      </div>
    );
  }
  if (portal.access.aal !== 'aal2') return <Navigate to="/control/login" replace state={{ from: location.pathname }} />;
  if (!portal.access.sessionOk) return <Navigate to="/control/login" replace state={{ expired: true }} />;
  return <>{children}</>;
}
