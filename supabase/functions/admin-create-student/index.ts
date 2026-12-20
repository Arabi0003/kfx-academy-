// Supabase Edge Function: admin-create-student
// Creates an already-approved student account. It needs the service-role key, which exists ONLY here on the
// server (Supabase injects it as SUPABASE_SERVICE_ROLE_KEY). The website never sees it.
//
// Deploy:  supabase functions deploy admin-create-student
// Check:   the caller must be signed in AND pass kfx_can('students') in the database.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'Method not allowed.' });

  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!url || !anon || !service || !authHeader) return reply(401, { error: 'Not signed in.' });

  // 1. Who is calling, and may they manage students? (checked by the database, as the caller)
  const asCaller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: allowed, error: permError } = await asCaller.rpc('kfx_can', { area: 'students' });
  if (permError || allowed !== true) return reply(403, { error: 'You are not allowed to register students.' });

  // 2. Validate the input
  let input: { full_name?: string; email?: string; phone?: string; password?: string };
  try {
    input = await req.json();
  } catch {
    return reply(400, { error: 'Invalid request.' });
  }
  const fullName = String(input.full_name ?? '').trim();
  const email = String(input.email ?? '').trim().toLowerCase();
  const phone = String(input.phone ?? '').trim();
  const password = String(input.password ?? '');
  if (fullName.length < 2 || !/^\S+@\S+\.\S+$/.test(email)) return reply(400, { error: 'A name and a valid email are required.' });
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return reply(400, { error: 'The password needs at least 8 characters with a letter and a number.' });

  // 3. Create the confirmed user, then approve the profile and application
  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone },
  });
  if (createError || !created.user) return reply(400, { error: createError?.message ?? 'The account could not be created.' });

  const id = created.user.id;
  await admin.from('profiles').update({ status: 'active' }).eq('id', id);
  await admin.from('student_applications').update({ status: 'approved', reviewed_at: new Date().toISOString() }).eq('user_id', id);
  return reply(200, { ok: true, id });
});
