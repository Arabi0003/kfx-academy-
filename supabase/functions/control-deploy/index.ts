// Supabase Edge Function: control-deploy
// Starts the approved GitHub Actions deployment. Only the owner (deployments_approve) can call it, and only for a request
// that is already in the "approved" state. The GitHub token lives in Supabase secrets, never in the browser.
// No shell commands are accepted: the function can only dispatch the one workflow named below.
//
// Secrets to set (Supabase Dashboard > Edge Functions > Secrets, or `supabase secrets set`):
//   GITHUB_TOKEN     fine-grained token with "Actions: read and write" on the repository only
//   GITHUB_REPO      optional, default Arabi0003/kfx-academy-
//   GITHUB_WORKFLOW  optional, default deploy.yml
//   GITHUB_REF       optional, default main
// Deploy:  supabase functions deploy control-deploy
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'Method not allowed.' });
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!url || !anon || !service || !authHeader) return reply(401, { error: 'Not signed in.' });

  const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: allowed } = await caller.rpc('kfx_can', { area: 'deployments_approve' });
  if (allowed !== true) return reply(403, { error: 'Only the owner can start a deployment.' });

  const token = Deno.env.get('GITHUB_TOKEN') ?? '';
  if (!token) return reply(501, { error: 'GitHub deployment is not configured yet. Set the GITHUB_TOKEN secret (see docs/CONTROL_CENTER_SETUP.md).' });
  const repo = Deno.env.get('GITHUB_REPO') ?? 'Arabi0003/kfx-academy-';
  const workflow = Deno.env.get('GITHUB_WORKFLOW') ?? 'deploy.yml';
  const ref = Deno.env.get('GITHUB_REF') ?? 'main';

  let id = '';
  try {
    id = String(((await req.json()) as { id?: string }).id ?? '');
  } catch {
    return reply(400, { error: 'Invalid request.' });
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return reply(400, { error: 'Invalid request.' });

  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data: dep } = await admin.from('deployment_history').select('id,status').eq('id', id).single();
  if (!dep || dep.status !== 'approved') return reply(409, { error: 'This deployment has not been approved.' });

  const res = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/${workflow}/dispatches`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref, inputs: { deployment_id: id } }),
  });
  if (res.status !== 204) {
    await admin.from('deployment_history').update({ status: 'failed', error: `GitHub answered ${res.status}`, finished_at: new Date().toISOString() }).eq('id', id);
    return reply(502, { error: `GitHub refused the request (${res.status}). Check the token and the workflow name.` });
  }
  await admin.from('deployment_history').update({ status: 'building', started_at: new Date().toISOString() }).eq('id', id);
  return reply(200, { ok: true });
});
