// Supabase Edge Function: control-admin
// Owner-level account actions that need the service-role key (which exists ONLY on the server):
//   create          create a confirmed administrator account with a role
//   reset_mfa       remove another account's authenticator so it can enrol a new one
//   send_recovery   email a password-reset link to another account
// The caller must be signed in on a two-step (aal2) session. Permissions are checked by the database.
// Deploy:  supabase functions deploy control-admin
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const CREATABLE = ['system_admin', 'content_admin', 'student_manager', 'support_manager', 'tech_officer'];

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'Method not allowed.' });

  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const siteUrl = Deno.env.get('SITE_URL') ?? 'https://kfx-academy.web.app';
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!url || !anon || !service || !authHeader) return reply(401, { error: 'Not signed in.' });

  const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: who } = await caller.auth.getUser();
  if (!who.user) return reply(401, { error: 'Not signed in.' });

  let input: Record<string, unknown>;
  try {
    input = await req.json();
  } catch {
    return reply(400, { error: 'Invalid request.' });
  }
  const action = String(input.action ?? '');
  const admin = createClient(url, service, { auth: { persistSession: false } });

  const can = async (area: string) => {
    const { data, error } = await caller.rpc('kfx_can', { area });
    return !error && data === true;
  };
  const isOwner = async () => {
    const { data, error } = await caller.rpc('kfx_is_owner');
    return !error && data === true;
  };

  if (action === 'create') {
    if (!(await can('admins'))) return reply(403, { error: 'You are not allowed to create administrators.' });
    const fullName = String(input.full_name ?? '').trim();
    const email = String(input.email ?? '').trim().toLowerCase();
    const password = String(input.password ?? '');
    const role = String(input.role ?? '');
    if (fullName.length < 2 || !/^\S+@\S+\.\S+$/.test(email)) return reply(400, { error: 'A name and a valid email are required.' });
    if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return reply(400, { error: 'The temporary password needs at least 10 characters with a letter and a number.' });
    if (!CREATABLE.includes(role)) return reply(400, { error: 'Choose a valid role.' });

    const { data: created, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } });
    if (error || !created.user) return reply(400, { error: error?.message ?? 'The account could not be created.' });
    const id = created.user.id;
    await admin.from('user_roles').delete().eq('user_id', id).eq('role', 'student');
    await admin.from('student_applications').delete().eq('user_id', id);
    await admin.from('profiles').update({ status: 'active', full_name: fullName }).eq('id', id);
    await admin.from('user_roles').insert({ user_id: id, role });
    await admin.from('security_events').insert({ kind: 'admin_created', email, user_id: id, detail: { role, by: who.user.id } });
    return reply(200, { ok: true, id });
  }

  if (action === 'reset_mfa' || action === 'send_recovery') {
    if (!(await can('owner_security'))) return reply(403, { error: 'Only the owner can do this.' });
    const userId = String(input.user_id ?? '');
    if (!/^[0-9a-f-]{36}$/i.test(userId)) return reply(400, { error: 'Invalid user.' });
    const { data: target } = await admin.from('user_roles').select('role').eq('user_id', userId);
    const targetIsOwner = (target ?? []).some((r: { role: string }) => r.role === 'owner');
    if (targetIsOwner && !(await isOwner())) return reply(403, { error: 'Only the owner can change the owner account.' });

    if (action === 'reset_mfa') {
      const { data: factors } = await admin.auth.admin.mfa.listFactors({ userId });
      for (const f of factors?.factors ?? []) await admin.auth.admin.mfa.deleteFactor({ id: f.id, userId });
      await admin.from('mfa_recovery_codes').delete().eq('user_id', userId).is('used_at', null);
      await admin.from('security_events').insert({ kind: 'mfa_reset', user_id: userId, detail: { by: who.user.id } });
      return reply(200, { ok: true });
    }
    const { data: profile } = await admin.from('profiles').select('email').eq('id', userId).single();
    if (!profile?.email) return reply(404, { error: 'That account has no email address.' });
    const { error } = await admin.auth.resetPasswordForEmail(profile.email, { redirectTo: `${siteUrl}/reset-password` });
    if (error) return reply(400, { error: error.message });
    return reply(200, { ok: true });
  }

  return reply(400, { error: 'Unknown action.' });
});
