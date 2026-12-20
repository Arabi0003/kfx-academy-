import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { usePortal } from '../hooks/usePortal';
import type { Role } from '../types/portal';

interface Props {
  roles: Role[];
  loginPath: string;
  children: ReactNode;
}

/**
 * Route guard. It decides from the roles the DATABASE reports, so editing the browser cannot grant access.
 * (Every query is protected again by Row Level Security on the server.)
 */
export default function RequireRole({ roles, loginPath, children }: Props) {
  const { user, ready, signOut } = useAuth();
  const portal = usePortal();
  const location = useLocation();

  if (!ready || portal.loading) {
    return (
      <div className="route-wait" role="status">
        Checking your access…
      </div>
    );
  }
  if (!user) return <Navigate to={loginPath} replace state={{ from: location.pathname, expired: portal.expired }} />;

  if (portal.error || !portal.access) {
    return (
      <div className="pt-gate">
        <h1>We could not verify your account</h1>
        <p>{portal.error ?? 'No academy profile exists for this login yet. Run supabase/kfx_portals.sql in Supabase, then log in again.'}</p>
        <div className="pt-gate__actions">
          <button type="button" className="pt-btn pt-btn--primary" onClick={() => void signOut()}>
            Sign out
          </button>
          <Link className="pt-btn" to="/">
            Back to the website
          </Link>
        </div>
      </div>
    );
  }

  if (!portal.hasRole(roles)) {
    return (
      <div className="pt-gate">
        <h1>You are not authorised to view this area</h1>
        <p>Your account does not have the role required for this dashboard.</p>
        <div className="pt-gate__actions">
          <Link className="pt-btn pt-btn--primary" to="/portal">
            Go to my dashboard
          </Link>
          <button type="button" className="pt-btn" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
