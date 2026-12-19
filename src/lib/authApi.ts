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
const BASE = (env.VITE_SUPABASE_URL ?? env.VITE_AUTH_URL ?? '').trim().replace(/\/+$/, '');
const KEY = (env.VITE_SUPABASE_ANON_KEY ?? env.VITE_AUTH_ANON_KEY ?? '').trim();
export const AUTH_CONFIGURED = BASE.startsWith('https://') && KEY.length > 20;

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
  const res = await fetch(`${BASE}${path}`, {
    ...rest,
    headers: {
      apikey: KEY,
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

export async function signUp(input: { name: string; email: string; password: string }): Promise<AuthResult> {
  if (!AUTH_CONFIGURED) return { ok: false, message: NOT_CONNECTED };
  try {
    const res = await call('/auth/v1/signup', {
      method: 'POST',
      body: JSON.stringify({ email: input.email, password: input.password, data: { full_name: input.name } }),
    });
    if (!res.ok) return { ok: false, message: errorText(res.data, 'Could not create the account.') };
    const session = sessionFrom(res.data);
    if (session) {
      writeSession(session);
      return { ok: true, user: session.user };
    }
    return { ok: true, user: null, message: 'Account created. Check your email to confirm it, then log in.' };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (!AUTH_CONFIGURED) return { ok: false, message: NOT_CONNECTED };
  try {
    const res = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (!res.ok) {
      return { ok: false, message: res.status === 400 ? 'Incorrect email or password.' : errorText(res.data, 'Could not log in.') };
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
    const res = await call('/auth/v1/recover', { method: 'POST', body: JSON.stringify({ email }) });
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

export async function restoreSession(): Promise<AuthUser | null> {
  if (!AUTH_CONFIGURED) return null;
  const session = readSession();
  if (!session) return null;
  try {
    const me = await call('/auth/v1/user', { method: 'GET', token: session.access_token });
    if (me.ok) return toUser(me.data) ?? session.user;
    const refreshed = await call('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    const next = refreshed.ok ? sessionFrom(refreshed.data) : null;
    if (next) {
      writeSession(next);
      return next.user;
    }
    writeSession(null);
    return null;
  } catch {
    return session.user; // offline: keep the saved identity until the next successful check
  }
}
