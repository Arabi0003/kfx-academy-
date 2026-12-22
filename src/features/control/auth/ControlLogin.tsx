import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { LOGO } from '../../../data/assets';
import { useAuth } from '../../../hooks/useAuth';
import { useDocTitle } from '../../../hooks/useDocTitle';
import { usePortal } from '../../../hooks/usePortal';
import { enrollTotp, listFactors, verifyTotp } from '../../../lib/authApi';
import { fetchAccess } from '../../../lib/access';
import { callFunction, errorMessage, rpc } from '../../../lib/db';
import { CONTROL_ROLES } from '../../../types/portal';

type Step = 'credentials' | 'enroll' | 'challenge' | 'recovery' | 'codes';
const UA = () => navigator.userAgent.slice(0, 300);

export default function ControlLogin() {
  useDocTitle('Owner sign in');
  const { signIn, signOut, user, ready, configured } = useAuth();
  const portal = usePortal();
  const navigate = useNavigate();
  const expired = (useLocation().state as { expired?: boolean } | null)?.expired === true;
  const [step, setStep] = useState<Step>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [code, setCode] = useState('');
  const [recovery, setRecovery] = useState('');
  const [factorId, setFactorId] = useState('');
  const [enroll, setEnroll] = useState<{ qr: string; secret: string } | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const resumed = useRef(false);

  const log = (kind: string, who: string, anon = false) => rpc('kfx_log_security', { p_kind: kind, p_email: who, p_user_agent: UA() }, anon).catch(() => undefined);

  async function startEnroll(): Promise<void> {
    const r = await enrollTotp();
    if (!r.ok) {
      setError(r.message);
      return;
    }
    setFactorId(r.factorId);
    setEnroll({ qr: r.qr, secret: r.secret });
    setStep('enroll');
  }

  async function beginSecondStep(): Promise<void> {
    const factors = await listFactors();
    const verified = factors.find((f) => f.factor_type === 'totp' && f.status === 'verified');
    if (verified) {
      setFactorId(verified.id);
      setStep('challenge');
    } else {
      await startEnroll();
    }
  }

  // Resume a half-finished sign-in (password accepted, authenticator pending) or leave if already fully signed in.
  useEffect(() => {
    if (!ready || portal.loading || resumed.current || !user || !portal.access) return;
    resumed.current = true;
    const a = portal.access;
    if (!a.roles.some((r) => CONTROL_ROLES.includes(r))) return;
    if (a.aal === 'aal2' && a.sessionOk) {
      navigate('/control', { replace: true });
      return;
    }
    setEmail(a.email);
    void beginSecondStep().catch((e: unknown) => setError(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, portal.loading, user, portal.access]);

  async function submitCredentials(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const mail = email.trim().toLowerCase();
    if (!mail || !password) return setError('Enter your email address and password.');
    setBusy(true);
    try {
      const locked = await rpc<boolean>('kfx_login_locked', { p_email: mail }, true).catch(() => false);
      if (locked) {
        setBusy(false);
        return setError('Too many failed attempts. Please wait 15 minutes before trying again.');
      }
      const res = await signIn(mail, password);
      if (!res.ok) {
        await log('login_failed', mail, true);
        setBusy(false);
        return setError(res.message);
      }
      const access = await fetchAccess();
      if (!access || !access.roles.some((r) => CONTROL_ROLES.includes(r))) {
        await log('access_denied', mail);
        await signOut();
        setBusy(false);
        return setError('This account is not authorised for the Master Control Center.');
      }
      await log('login_success', mail);
      resumed.current = true;
      await beginSecondStep();
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  }

  async function finish(enrolled: boolean): Promise<void> {
    const access = await fetchAccess();
    if (!access || access.aal !== 'aal2') throw new Error('The verification could not be confirmed by the server. Please try again.');
    await rpc('kfx_register_session', { p_user_agent: UA() });
    await log('mfa_success', access.email);
    if (enrolled) {
      await rpc('kfx_note_mfa_enrolled');
      setCodes(await rpc<string[]>('kfx_generate_recovery_codes'));
      setStep('codes');
    } else {
      portal.refresh();
      navigate('/control', { replace: true });
    }
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const clean = code.replace(/\s/g, '');
    if (!/^\d{6}$/.test(clean)) return setError('Enter the 6-digit code from your authenticator app.');
    setBusy(true);
    try {
      const r = await verifyTotp(factorId, clean);
      if (!r.ok) {
        await log('mfa_failed', email || portal.access?.email || '');
        setBusy(false);
        return setError(r.message);
      }
      await finish(step === 'enroll');
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  }

  async function submitRecovery(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await callFunction('mfa-recovery', { code: recovery });
      setInfo('Recovery code accepted. Register a new authenticator app to continue.');
      setRecovery('');
      await startEnroll();
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  }

  const download = () => {
    const blob = new Blob([`KFX Master Control Center recovery codes\nEach code works once. Keep them offline.\n\n${codes.join('\n')}\n`], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kfx-recovery-codes.txt';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const restart = async () => {
    await signOut();
    resumed.current = false;
    setStep('credentials');
    setPassword('');
    setCode('');
    setError(null);
    setInfo(null);
  };

  const stepNo = step === 'credentials' ? 1 : 2;

  return (
    <div className="cc-login">
      <div className="cc-login__bg" aria-hidden="true">
        <span className="cc-aurora cc-aurora--blue" />
        <span className="cc-aurora cc-aurora--gold" />
        <span className="cc-grid" />
      </div>
      <main className="cc-login__stage">
        <div className="cc-logo3d" aria-hidden="true">
          <span className="cc-logo3d__ring" />
          <img src={LOGO.src} alt="" width={150} height={Math.round(150 / LOGO.aspect)} />
        </div>
        <p className="cc-eyebrow">Private institutional access</p>
        <h1 className="cc-title">KFX ELITE <b>MASTER CONTROL CENTER</b></h1>

        <section className="cc-card" aria-label="Sign in">
          <ol className="cc-steps" aria-label="Sign-in progress">
            <li className={stepNo === 1 ? 'is-on' : 'is-done'}><span>1</span> Credentials</li>
            <li className={stepNo === 2 ? 'is-on' : ''}><span>2</span> Verification</li>
          </ol>
          {!configured ? <p className="cc-note cc-note--warn">The account service is not connected yet. Add the Supabase settings to .env.local.</p> : null}
          {expired && step === 'credentials' ? <p className="cc-note">Your session ended. Please sign in again.</p> : null}
          {info ? <p className="cc-note cc-note--ok" role="status">{info}</p> : null}
          {error ? <p className="cc-note cc-note--err" role="alert">{error}</p> : null}

          {step === 'credentials' ? (
            <form onSubmit={(e) => void submitCredentials(e)} noValidate>
              <label className="cc-field">
                <span>Email address</span>
                <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} />
              </label>
              <label className="cc-field">
                <span>Password</span>
                <div className="cc-pw">
                  <input type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
                  <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((v) => !v)}>
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>
              <button className="cc-btn" type="submit" disabled={busy}>
                {busy ? <span className="cc-spin" aria-hidden="true" /> : <KeyRound size={18} aria-hidden="true" />}
                {busy ? 'Checking…' : 'Continue'}
              </button>
              <p className="cc-links">
                <Link to="/forgot-password">Forgot your password?</Link>
                <Link to="/">Back to the website</Link>
              </p>
            </form>
          ) : null}

          {step === 'enroll' && enroll ? (
            <form onSubmit={(e) => void submitCode(e)} noValidate>
              <h2 className="cc-h2">Register your authenticator</h2>
              <p className="cc-p">Open Google Authenticator (or any TOTP app), scan this code, then enter the 6-digit code it shows.</p>
              <div className="cc-qr">
                <img src={enroll.qr} alt="QR code for your authenticator app" width={180} height={180} />
              </div>
              {enroll.secret ? <p className="cc-p cc-p--small">Cannot scan? Enter this key manually: <code>{enroll.secret}</code></p> : null}
              <label className="cc-field">
                <span>6-digit code</span>
                <input className="cc-code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} disabled={busy} />
              </label>
              <button className="cc-btn" type="submit" disabled={busy}>
                {busy ? <span className="cc-spin" aria-hidden="true" /> : <ShieldCheck size={18} aria-hidden="true" />}
                {busy ? 'Verifying…' : 'Verify and continue'}
              </button>
              <p className="cc-links"><button type="button" onClick={() => void restart()}>Use a different account</button></p>
            </form>
          ) : null}

          {step === 'challenge' ? (
            <form onSubmit={(e) => void submitCode(e)} noValidate>
              <h2 className="cc-h2">Two-step verification</h2>
              <p className="cc-p">Enter the 6-digit code from your authenticator app. The code is checked by the server.</p>
              <label className="cc-field">
                <span>6-digit code</span>
                <input className="cc-code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} disabled={busy} />
              </label>
              <button className="cc-btn" type="submit" disabled={busy}>
                {busy ? <span className="cc-spin" aria-hidden="true" /> : <ShieldCheck size={18} aria-hidden="true" />}
                {busy ? 'Verifying…' : 'Open the control center'}
              </button>
              <p className="cc-links">
                <button type="button" onClick={() => { setError(null); setStep('recovery'); }}>Use a recovery code</button>
                <button type="button" onClick={() => void restart()}>Cancel</button>
              </p>
            </form>
          ) : null}

          {step === 'recovery' ? (
            <form onSubmit={(e) => void submitRecovery(e)} noValidate>
              <h2 className="cc-h2">Recovery code</h2>
              <p className="cc-p">Enter one of your saved recovery codes. It works once, then you will register a new authenticator app.</p>
              <label className="cc-field">
                <span>Recovery code</span>
                <input className="cc-code" placeholder="xxxx-xxxx-xxxx" autoComplete="off" value={recovery} onChange={(e) => setRecovery(e.target.value)} disabled={busy} />
              </label>
              <button className="cc-btn" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Use this code'}</button>
              <p className="cc-links"><button type="button" onClick={() => { setError(null); setStep('challenge'); }}>Back to the authenticator code</button></p>
            </form>
          ) : null}

          {step === 'codes' ? (
            <div>
              <h2 className="cc-h2">Save your recovery codes</h2>
              <p className="cc-p">If you lose your phone, one of these codes lets you back in. Each works once. They are shown only now. Store them offline, not in your email.</p>
              <ul className="cc-codes">
                {codes.map((c) => (<li key={c}>{c}</li>))}
              </ul>
              <div className="cc-row">
                <button type="button" className="cc-btn cc-btn--ghost" onClick={() => void navigator.clipboard.writeText(codes.join('\n'))}>Copy</button>
                <button type="button" className="cc-btn cc-btn--ghost" onClick={download}>Download</button>
              </div>
              <label className="cc-check">
                <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> I have saved these codes somewhere safe
              </label>
              <button className="cc-btn" type="button" disabled={!saved} onClick={() => { portal.refresh(); navigate('/control', { replace: true }); }}>
                Enter the control center
              </button>
            </div>
          ) : null}
        </section>
        <p className="cc-foot">Access is monitored. Every sign-in and action is recorded.</p>
      </main>
    </div>
  );
}
