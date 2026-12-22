// Supabase Edge Function: mfa-recovery
// Lets an owner or administrator who lost their authenticator use ONE recovery code.
// The caller must already be signed in with their password. A valid, unused code removes their
// authenticator factors (so they can enrol a new one) and is burned. Codes are stored only as SHA-256 hashes.
// Deploy:  supabase functions deploy mfa-recovery
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'Method not allowed.' });
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!url || !anon || !service || !authHeader) return reply(401, { error: 'Not signed in.' });

  const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: who } = await caller.auth.getUser();
  const user = who.user;
  if (!user) return reply(401, { error: 'Not signed in.' });

  let code = '';
  try {
    code = String(((await req.json()) as { code?: string }).code ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  } catch {
    return reply(400, { error: 'Invalid request.' });
  }
  if (code.length !== 12) return reply(400, { error: 'Enter the 12-character recovery code.' });

  const admin = createClient(url, service, { auth: { persistSession: false } });
  const email = (user.email ?? '').toLowerCase();

  // slow down guessing: at most 8 failed attempts in 15 minutes
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count } = await admin.from('security_events').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('kind', 'mfa_failed').gte('created_at', since);
  if ((count ?? 0) >= 8) return reply(429, { error: 'Too many attempts. Please wait 15 minutes.' });

  const hash = await sha256Hex(code);
  const { data: row } = await admin.from('mfa_recovery_codes').select('id').eq('user_id', user.id).eq('code_hash', hash).is('used_at', null).maybeSingle();
  if (!row) {
    await admin.from('security_events').insert({ kind: 'mfa_failed', email, user_id: user.id, detail: { method: 'recovery_code' } });
    return reply(400, { error: 'That recovery code is not valid or was already used.' });
  }

  await admin.from('mfa_recovery_codes').update({ used_at: new Date().toISOString() }).eq('id', row.id);
  const { data: factors } = await admin.auth.admin.mfa.listFactors({ userId: user.id });
  for (const f of factors?.factors ?? []) await admin.auth.admin.mfa.deleteFactor({ id: f.id, userId: user.id });
  await admin.from('security_events').insert({ kind: 'recovery_used', email, user_id: user.id, detail: {} });
  await admin.from('admin_notifications').insert({ category: 'security', severity: 'warning', title: 'A recovery code was used', body: `${email} used a recovery code and must register a new authenticator.`, link: '/control/security' });
  return reply(200, { ok: true });
});
