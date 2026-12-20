import { Navigate } from 'react-router-dom';

/** The old account page now leads to the real dashboards. */
export default function AccountPage() {
  return <Navigate to="/portal" replace />;
}
