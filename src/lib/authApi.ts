/**
 * Thin client for an email + password account service that speaks the Supabase GoTrue REST API.
 * Without VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY the app stays honest: forms validate, nothing is
 * sent, and the user is told the account service is not connected yet.
 * The "anon" key is a public client key by design. Never put a secret / service-role key here.
 */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export type AuthResult = { ok: true; user: AuthUser | null; message?: string } | { ok: false; message: string };

interface Session {
  access_token: string;
  refresh_token: string;
  user: AuthUser;
}

const env = import.meta.env as Record<string, string | undefined>;
export const AUTH_BASE = (env.VITE_SUPABASE_URL ?? env.VITE_AUTH_URL ?? '').trim().replace(/\/+$/, '');
export const AUTH_KEY = (env.VITE_SUPABASE_ANON_KEY ?? env.VITE_AUTH_ANON_KEY ?? '').trim();
export const AUTH_CONFIGURED = AUTH_BASE.startsWith('https://') && AUTH_KEY.length > 20;
export const SESSION_EXPIRED_EVENT = 'kfx:session-expired';

const STORE = 'kfx-session';
const NOT_CONNECTED = 'The account service is not connected yet, so nothing was sent or saved. Please check back soon.';
const NETWORK = 'Could not reach the account service. Check your connection and try again.';

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORE);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function writeSession(session: Session | null): void {
  try {
    if (session) localStorage.setItem(STORE, JSON.stringify(session));
    else localStorage.removeItem(STORE);
  } catch {
    /* storage unavailable, the user simply has to log in again next visit */
  }
}

function toUser(raw: unknown): AuthUser | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string') return null;
  const meta = (typeof r.user_metadata === 'object' && r.user_metadata !== null ? r.user_metadata : {}) as Record<string, unknown>;
  const email = typeof r.email === 'string' ? r.email : '';
  const name = typeof meta.full_name === 'string' && meta.full_name ? meta.full_name : email.split('@')[0];
  return { id: r.id, email, name };
}

async function call(path: string, init: RequestInit & { token?: string } = {}): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const { token, ...rest } = init;
  const res = await fetch(`${AUTH_BASE}${path}`, {
    ...rest,
    headers: {
      apikey: AUTH_KEY,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* empty body */
  }
  return { ok: res.ok, status: res.status, data };
}

function errorText(data: Record<string, unknown>, fallback: string): string {
  for (const k of ['msg', 'error_description', 'message', 'error']) {
    const v = data[k];
    if (typeof v === 'string' && v) return v;
  }
  return fallback;
}

function sessionFrom(data: Record<string, unknown>): Session | null {
  const user = toUser(data.user);
  if (typeof data.access_token === 'string' && typeof data.refresh_token === 'string' && user) {
    return { access_token: data.access_token, refresh_token: data.refresh_token, user };
  }
  return null;
}

function tokenExpiresInSeconds(token: string): number {
  try {
    const part = token.split('.')[1] ?? '';
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const exp = (JSON.parse(json) as { exp?: number }).exp;
    return typeof exp === 'number' ? exp - Math.floor(Date.now() / 1000) : 0;
  } catch {
    return 0;
  }
}

export async function signUp(input: { name: string; email: string; password: string; phone?: string }): Promise<AuthResult> {
  if (!AUTH_CONFIGURED) return { ok: false, message: NOT_CONNECTED };
  try {
    const redirect = encodeURIComponent(`${window.location.origin}/auth/callback`);
    const res = await call(`/auth/v1/signup?redirect_to=${redirect}`, {
      method: 'POST',
      body: JSON.stringify({ email: input.email, password: input.password, data: { full_name: input.name, phone: input.phone ?? '' } }),
    });
    if (!res.ok) return { ok: false, message: errorText(res.data, 'Could not create the account.') };
    const session = sessionFrom(res.data);
    if (session) {
      writeSession(session);
      return { ok: true, user: session.user };
    }
    return { ok: true, user: null, message: 'Account created. Check your email to confirm it, then log in. An administrator will then review your application.' };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (!AUTH_CONFIGURED) return { ok: false, message: NOT_CONNECTED };
  try {
    const res = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (!res.ok) {
      if (res.status === 400) {
        const text = errorText(res.data, '');
        return { ok: false, message: /confirm/i.test(text) ? 'Please confirm your email address first. Check your inbox for the link.' : 'Incorrect email or password.' };
      }
      return { ok: false, message: errorText(res.data, 'Could not log in.') };
    }
    const session = sessionFrom(res.data);
    if (!session) return { ok: false, message: 'Could not log in.' };
    writeSession(session);
    return { ok: true, user: session.user };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  if (!AUTH_CONFIGURED) return { ok: false, message: NOT_CONNECTED };
  try {
    const redirect = encodeURIComponent(`${window.location.origin}/reset-password`);
    const res = await call(`/auth/v1/recover?redirect_to=${redirect}`, { method: 'POST', body: JSON.stringify({ email }) });
    if (!res.ok && res.status >= 500) return { ok: false, message: errorText(res.data, 'Could not send the reset email.') };
    return { ok: true, user: null, message: 'If an account exists for that email address, a reset link has been sent.' };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

export async function signOut(): Promise<void> {
  const session = readSession();
  writeSession(null);
  if (!AUTH_CONFIGURED || !session) return;
  try {
    await call('/auth/v1/logout', { method: 'POST', token: session.access_token });
  } catch {
    /* already signed out locally */
  }
}

let refreshing: Promise<Session | null> | null = null;

async function refreshSession(): Promise<Session | null> {
  const session = readSession();
  if (!session) return null;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: session.refresh_token }) });
        const next = res.ok ? sessionFrom(res.data) : null;
        if (next) writeSession(next);
        return next;
      } catch {
        return null;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

/** Returns a valid access token, refreshing it first when it is about to expire. */
export async function getAccessToken(forceRefresh = false): Promise<string | null> {
  const session = readSession();
  if (!session) return null;
  if (!forceRefresh && tokenExpiresInSeconds(session.access_token) > 60) return session.access_token;
  const next = await refreshSession();
  return next ? next.access_token : null;
}

/** Called when the saved session can no longer be refreshed. */
export function expireSession(): void {
  writeSession(null);
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

export async function restoreSession(): Promise<AuthUser | null> {
  if (!AUTH_CONFIGURED) return null;
  const session = readSession();
  if (!session) return null;
  try {
    const me = await call('/auth/v1/user', { method: 'GET', token: session.access_token });
    if (me.ok) return toUser(me.data) ?? session.user;
    const next = await refreshSession();
    if (next) return next.user;
    writeSession(null);
    return null;
  } catch {
    return session.user; // offline: keep the saved identity until the next successful check
  }
}

/** Change the password of the signed-in user after re-checking the current password. */
export async function changePassword(email: string, current: string, next: string): Promise<AuthResult> {
  if (!AUTH_CONFIGURED) return { ok: false, message: NOT_CONNECTED };
  const check = await signIn(email, current);
  if (!check.ok) return { ok: false, message: 'Your current password is not correct.' };
  try {
    const token = await getAccessToken();
    if (!token) return { ok: false, message: 'Your session has expired. Please log in again.' };
    const res = await call('/auth/v1/user', { method: 'PUT', token, body: JSON.stringify({ password: next }) });
    if (!res.ok) return { ok: false, message: errorText(res.data, 'Could not change the password.') };
    return { ok: true, user: null, message: 'Your password was changed.' };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

/** Finish a password recovery using the temporary token from the emailed link. */
export async function completeRecovery(accessToken: string, newPassword: string): Promise<AuthResult> {
  if (!AUTH_CONFIGURED) return { ok: false, message: NOT_CONNECTED };
  try {
    const res = await call('/auth/v1/user', { method: 'PUT', token: accessToken, body: JSON.stringify({ password: newPassword }) });
    if (!res.ok) return { ok: false, message: errorText(res.data, 'This reset link has expired. Please request a new one.') };
    return { ok: true, user: null, message: 'Your password was changed. You can now log in.' };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

// ---------------------------------------------------------------------------------------------
// Two-step verification (TOTP). The second factor is validated by the authentication backend:
// the code is checked by Supabase Auth, which then issues a new session marked "aal2".
// ---------------------------------------------------------------------------------------------
export interface MfaFactor {
  id: string;
  factor_type: string;
  status: string;
}

function claim(name: string): unknown {
  const session = readSession();
  if (!session) return undefined;
  try {
    const part = session.access_token.split('.')[1] ?? '';
    return (JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))) as Record<string, unknown>)[name];
  } catch {
    return undefined;
  }
}

/** The authentication level of the saved session: aal1 = password only, aal2 = password + authenticator. */
export function currentAal(): string {
  const v = claim('aal');
  return typeof v === 'string' ? v : 'aal1';
}

export function currentSessionId(): string {
  const v = claim('session_id');
  return typeof v === 'string' ? v : '';
}

export async function listFactors(): Promise<MfaFactor[]> {
  const token = await getAccessToken();
  if (!token) return [];
  const res = await call('/auth/v1/user', { method: 'GET', token });
  const raw = res.ok && Array.isArray(res.data.factors) ? (res.data.factors as unknown[]) : [];
  return raw
    .map((f) => (typeof f === 'object' && f !== null ? (f as Record<string, unknown>) : {}))
    .filter((f) => typeof f.id === 'string')
    .map((f) => ({ id: String(f.id), factor_type: String(f.factor_type ?? ''), status: String(f.status ?? '') }));
}

export type EnrollResult = { ok: true; factorId: string; qr: string; secret: string } | { ok: false; message: string };

/** Start registering an authenticator app. Abandoned, unfinished registrations are removed first. */
export async function enrollTotp(): Promise<EnrollResult> {
  if (!AUTH_CONFIGURED) return { ok: false, message: NOT_CONNECTED };
  try {
    const token = await getAccessToken();
    if (!token) return { ok: false, message: 'Your session has expired. Please sign in again.' };
    for (const f of await listFactors()) {
      if (f.factor_type === 'totp' && f.status !== 'verified') await call(`/auth/v1/factors/${f.id}`, { method: 'DELETE', token });
    }
    const res = await call('/auth/v1/factors', { method: 'POST', token, body: JSON.stringify({ factor_type: 'totp', friendly_name: `KFX ${Date.now()}`, issuer: 'KFX Elite Control Center' }) });
    const totp = (typeof res.data.totp === 'object' && res.data.totp !== null ? res.data.totp : {}) as Record<string, unknown>;
    if (!res.ok || typeof res.data.id !== 'string' || typeof totp.qr_code !== 'string') {
      return { ok: false, message: errorText(res.data, 'Could not start the authenticator setup. Two-step verification may not be enabled in Supabase (Authentication > Sign In / Providers > Multi-Factor).') };
    }
    return { ok: true, factorId: res.data.id, qr: totp.qr_code, secret: typeof totp.secret === 'string' ? totp.secret : '' };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

/** Check a 6-digit code. On success the saved session is replaced by the new two-step (aal2) session. */
export async function verifyTotp(factorId: string, code: string): Promise<AuthResult> {
  if (!AUTH_CONFIGURED) return { ok: false, message: NOT_CONNECTED };
  try {
    const token = await getAccessToken();
    if (!token) return { ok: false, message: 'Your session has expired. Please sign in again.' };
    const challenge = await call(`/auth/v1/factors/${factorId}/challenge`, { method: 'POST', token, body: '{}' });
    if (!challenge.ok || typeof challenge.data.id !== 'string') return { ok: false, message: errorText(challenge.data, 'Could not start the verification. Please try again.') };
    const res = await call(`/auth/v1/factors/${factorId}/verify`, { method: 'POST', token, body: JSON.stringify({ challenge_id: challenge.data.id, code }) });
    if (!res.ok) return { ok: false, message: 'That code is not correct or has expired. Check your authenticator app and try again.' };
    const session = sessionFrom(res.data);
    if (!session) return { ok: false, message: 'Verification succeeded but no session was returned. Please sign in again.' };
    writeSession(session);
    return { ok: true, user: session.user };
  } catch {
    return { ok: false, message: NETWORK };
  }
}
