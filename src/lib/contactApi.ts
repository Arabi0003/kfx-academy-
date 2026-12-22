import { AUTH_BASE, AUTH_CONFIGURED, AUTH_KEY } from './authApi';

/** Saves a website enquiry for the academy. Returns true only when the database confirmed it. Never throws. */
export async function saveContactMessage(input: { name: string; email: string; topic: string; message: string }): Promise<boolean> {
  if (!AUTH_CONFIGURED) return false;
  try {
    const res = await fetch(`${AUTH_BASE}/rest/v1/contact_messages`, {
      method: 'POST',
      headers: { apikey: AUTH_KEY, Authorization: `Bearer ${AUTH_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ name: input.name.slice(0, 120), email: input.email ? input.email.slice(0, 200) : null, topic: input.topic.slice(0, 80), message: input.message.slice(0, 4000) }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
