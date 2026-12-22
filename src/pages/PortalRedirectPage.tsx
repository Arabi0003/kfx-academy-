import { Navigate } from 'react-router-dom';
import PortalProvider from '../app/PortalProvider';
import { useAuth } from '../hooks/useAuth';
import { usePortal } from '../hooks/usePortal';
import { CONTROL_ROLES } from '../types/portal';

function Redirector() {
  const { user, ready } = useAuth();
  const portal = usePortal();
  if (!ready || portal.loading) {
    return (
      <div className="route-wait" role="status">
        Opening your dashboard…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  // Staff land in the administrator dashboard, everyone else in the student portal.
  if (portal.hasRole(CONTROL_ROLES)) return <Navigate to="/control" replace />;
  return <Navigate to={portal.isStaff ? '/admin' : '/student'} replace />;
}

/** Sends a signed-in person to the right dashboard. The role comes from the database. */
export default function PortalRedirectPage() {
  return (
    <PortalProvider>
      <Redirector />
    </PortalProvider>
  );
}
