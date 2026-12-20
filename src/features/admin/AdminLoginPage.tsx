import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Notice } from '../../components/portal/ui';
import { LOGO } from '../../data/assets';
import { useAuth } from '../../hooks/useAuth';
import { useDocTitle } from '../../hooks/useDocTitle';
import { usePortal } from '../../hooks/usePortal';
import { fetchAccess } from '../../lib/access';
import { errorMessage } from '../../lib/db';
import { STAFF_ROLES } from '../../types/portal';

export default function AdminLoginPage() {
  useDocTitle('Administrator login');
  const { signIn, signOut, configured, user, ready } = useAuth();
  const portal = usePortal();
  const navigate = useNavigate();
  const location = useLocation();
  const expired = (location.state as { expired?: boolean } | null)?.expired === true;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (ready && !portal.loading && user && portal.hasRole(STAFF_ROLES)) return <Navigate to="/admin" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) return setError('Enter your email address and password.');
    setBusy(true);
    const result = await signIn(email.trim(), password);
    if (!result.ok) {
      setBusy(false);
      return setError(result.message);
    }
    try {
      // Role verification happens on the server. A valid password alone never opens the dashboard.
      const access = await fetchAccess();
      if (!access || !access.roles.some((r) => STAFF_ROLES.includes(r))) {
        await signOut();
        setBusy(false);
        return setError('This account is not authorised to use the administrator dashboard.');
      }
      portal.refresh();
      navigate('/admin', { replace: true });
    } catch (err) {
      await signOut();
      setBusy(false);
      setError(errorMessage(err));
    }
  }

  return (
    <div className="pt-login">
      <form className="pt-login__card" onSubmit={(e) => void submit(e)} noValidate>
        <img src={LOGO.small} alt={LOGO.alt} width={84} height={Math.round(84 / LOGO.aspect)} />
        <h1>Administrator login</h1>
        <p className="pt-login__lede">KFX Elite Trading Academy management dashboard. Authorised staff only.</p>
        {!configured ? <Notice kind="info">The account service is not connected yet. Add the Supabase settings to .env.local first.</Notice> : null}
        {expired ? <Notice kind="info">Your session expired. Please log in again.</Notice> : null}
        <div className="pt-field">
          <label htmlFor="al-email">Email address</label>
          <input id="al-email" className="pt-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} />
        </div>
        <div className="pt-field">
          <label htmlFor="al-pass">Password</label>
          <div className="pt-pw">
            <input id="al-pass" className="pt-input" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
            <button type="button" className="pt-iconbtn" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((v) => !v)}>
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        {error ? <Notice kind="error">{error}</Notice> : null}
        <button type="submit" className="pt-btn pt-btn--primary pt-btn--block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="pt-login__links">
          <Link to="/forgot-password">Forgot your password?</Link>
          <Link to="/">Back to the website</Link>
        </p>
      </form>
    </div>
  );
}
