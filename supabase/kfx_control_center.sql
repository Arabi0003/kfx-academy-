-- =============================================================================
--  KFX ELITE MASTER CONTROL CENTER | database migration
--  Run AFTER kfx_portals.sql. Paste into Supabase > SQL Editor > Run.
--  One transaction: if any statement fails, nothing is changed. Safe to run again.
--
--  Security model
--    * Control-centre roles only work on a session that passed TOTP (JWT claim aal = aal2).
--      The check lives in the database (kfx_can), so the browser cannot skip it.
--    * Permissions come from the role_permissions table, not from the frontend.
--    * No password and no service-role key is stored anywhere in this file.
--    * The owner account is provisioned with supabase/OWNER_SETUP.sql, never by a public sign-up.
-- =============================================================================
begin;

do $$
begin
  if to_regclass('public.user_roles') is null or to_regprocedure('public.kfx_can(text)') is null then
    raise exception 'Run kfx_portals.sql first, then run this file.';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Roles
-- ---------------------------------------------------------------------------
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.user_roles'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%super_admin%'
  loop
    execute format('alter table public.user_roles drop constraint %I', c);
  end loop;
end $$;
alter table public.user_roles add constraint user_roles_role_chk check (role in
  ('owner','system_admin','content_admin','student_manager','support_manager','tech_officer',
   'super_admin','admin','instructor','mentor','support','student'));

-- ---------------------------------------------------------------------------
-- 2. Sessions, security events, recovery codes (created first: functions below read them)
-- ---------------------------------------------------------------------------
create table if not exists public.user_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid,
  user_agent text,
  ip text,
  aal text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid references public.profiles(id) on delete set null
);
create unique index if not exists user_sessions_sid_idx on public.user_sessions (session_id) where session_id is not null;
create index if not exists user_sessions_user_idx on public.user_sessions (user_id, created_at desc);

create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('login_success','login_failed','mfa_success','mfa_failed','mfa_enrolled','recovery_used','recovery_generated','session_revoked','suspicious','logout','admin_created','mfa_reset','access_denied')),
  email text,
  user_id uuid references public.profiles(id) on delete set null,
  ip text,
  user_agent text,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index if not exists security_events_created_idx on public.security_events (created_at desc);
create index if not exists security_events_email_idx on public.security_events (lower(email), created_at desc);
create index if not exists security_events_ip_idx on public.security_events (ip, created_at desc);

create table if not exists public.mfa_recovery_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  code_hash text not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists recovery_user_idx on public.mfa_recovery_codes (user_id, used_at);

-- ---------------------------------------------------------------------------
-- 3. Permissions (role x area)
-- ---------------------------------------------------------------------------
create table if not exists public.permissions (
  area text primary key,
  description text not null
);
create table if not exists public.role_permissions (
  role text not null,
  area text not null references public.permissions(area) on delete cascade,
  primary key (role, area)
);

insert into public.permissions (area, description) values
  ('*', 'Every area (owner only)'),
  ('students', 'Student records, approval and enrolment'),
  ('courses', 'Courses, modules, lessons and materials'),
  ('mentorship', 'Mentorship programmes and sessions'),
  ('signals', 'Trading signals'),
  ('analysis', 'Market analysis publishing'),
  ('community', 'Announcements and student notifications'),
  ('support', 'Student support requests'),
  ('website', 'Website content (legacy portal)'),
  ('reports', 'Reports and exports'),
  ('settings', 'System configuration'),
  ('roles', 'Grant and revoke roles'),
  ('audit', 'Audit logs'),
  ('content', 'Website pages and sections'),
  ('design', 'Colours, typography and themes'),
  ('hero', 'Hero slideshow'),
  ('media', 'Media library'),
  ('messages', 'Contact messages and enquiries'),
  ('notifications', 'Notification centre'),
  ('site_settings', 'Website settings and maintenance mode'),
  ('security', 'Security monitoring'),
  ('owner_security', 'Reset other accounts'' two-step verification and sessions (owner only)'),
  ('admins', 'Create and manage administrator accounts'),
  ('deployments_view', 'See deployment history'),
  ('deployments_request', 'Request a deployment'),
  ('deployments_approve', 'Approve and run a deployment (owner only)')
on conflict (area) do update set description = excluded.description;

delete from public.role_permissions where role in ('owner','system_admin','content_admin','student_manager','support_manager','tech_officer');
insert into public.role_permissions (role, area) values
  ('owner', '*'),
  ('system_admin','students'),('system_admin','courses'),('system_admin','mentorship'),('system_admin','signals'),('system_admin','analysis'),
  ('system_admin','community'),('system_admin','support'),('system_admin','website'),('system_admin','reports'),('system_admin','audit'),
  ('system_admin','content'),('system_admin','design'),('system_admin','hero'),('system_admin','media'),('system_admin','messages'),
  ('system_admin','notifications'),('system_admin','site_settings'),('system_admin','security'),('system_admin','deployments_view'),('system_admin','deployments_request'),
  ('content_admin','content'),('content_admin','design'),('content_admin','hero'),('content_admin','media'),('content_admin','notifications'),('content_admin','analysis'),
  ('student_manager','students'),('student_manager','community'),('student_manager','reports'),('student_manager','notifications'),('student_manager','courses'),('student_manager','mentorship'),
  ('support_manager','support'),('support_manager','messages'),('support_manager','community'),('support_manager','notifications'),
  ('tech_officer','deployments_view'),('tech_officer','deployments_request'),('tech_officer','site_settings'),('tech_officer','security'),('tech_officer','audit'),('tech_officer','media'),('tech_officer','notifications');

-- ---------------------------------------------------------------------------
-- 4. Permission functions (replace the earlier ones; legacy portal roles keep working as before)
-- ---------------------------------------------------------------------------
create or replace function public.kfx_mfa_ok() returns boolean
language sql stable as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

create or replace function public.kfx_session_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.user_sessions s
    where s.user_id = auth.uid() and s.session_id::text = coalesce(auth.jwt() ->> 'session_id', '') and s.revoked_at is not null);
$$;

create or replace function public.kfx_can(area text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid()
      and (
        (ur.role = 'super_admin' and $1 = any (array['students','courses','mentorship','signals','analysis','community','support','website','reports','settings','roles','audit']))
        or (ur.role = 'admin' and $1 = any (array['students','courses','mentorship','signals','analysis','community','support','website','reports','audit']))
        or (ur.role = 'instructor' and $1 in ('courses','analysis'))
        or (ur.role = 'mentor' and $1 = 'mentorship')
        or (ur.role = 'support' and $1 in ('support','community'))
        or (ur.role in ('owner','system_admin','content_admin','student_manager','support_manager','tech_officer')
            and public.kfx_mfa_ok() and public.kfx_session_ok()
            and exists (select 1 from public.role_permissions rp where rp.role = ur.role and rp.area in ($1, '*')))
      )
  );
$$;

create or replace function public.kfx_is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid()
      and (role in ('super_admin','admin','instructor','mentor','support')
           or (role in ('owner','system_admin','content_admin','student_manager','support_manager','tech_officer') and public.kfx_mfa_ok() and public.kfx_session_ok())));
$$;

create or replace function public.kfx_has_control_role() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid()
                 and role in ('owner','system_admin','content_admin','student_manager','support_manager','tech_officer'));
$$;

create or replace function public.kfx_is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'owner') and public.kfx_mfa_ok() and public.kfx_session_ok();
$$;

create or replace function public.kfx_my_access() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'user_id', p.id, 'full_name', p.full_name, 'email', p.email, 'phone', p.phone, 'status', p.status,
    'aal', coalesce(auth.jwt() ->> 'aal', 'aal1'),
    'session_ok', public.kfx_session_ok(),
    'roles', coalesce((select jsonb_agg(ur.role) from public.user_roles ur where ur.user_id = p.id), '[]'::jsonb))
  from public.profiles p where p.id = auth.uid();
$$;

create or replace function public.kfx_grant_role(p_email text, p_role text) returns text
language plpgsql security definer set search_path = public, auth as $$
declare v_id uuid;
begin
  if p_role not in ('owner','system_admin','content_admin','student_manager','support_manager','tech_officer','super_admin','admin','instructor','mentor','support','student') then
    return 'Unknown role: ' || p_role;
  end if;
  select id into v_id from auth.users where lower(email) = lower(p_email);
  if v_id is null then
    return 'No Supabase user exists for ' || p_email || '. Create it first: Dashboard > Authentication > Users > Add user.';
  end if;
  insert into public.profiles (id, email, full_name, status) values (v_id, lower(p_email), split_part(p_email, '@', 1), 'active')
    on conflict (id) do update set status = 'active';
  insert into public.user_roles (user_id, role) values (v_id, p_role) on conflict (user_id, role) do nothing;
  return 'Granted ' || p_role || ' to ' || p_email;
end $$;
revoke all on function public.kfx_grant_role(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Owner protection
-- ---------------------------------------------------------------------------
create or replace function public.kfx_protect_last_super_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.role in ('super_admin','owner') and (tg_op = 'DELETE' or new.role <> old.role)
     and not exists (select 1 from public.user_roles where role = old.role and id <> old.id) then
    raise exception 'The last % cannot be removed.', case old.role when 'owner' then 'Owner' else 'Super Administrator' end using errcode = '23514';
  end if;
  if old.role = 'owner' and auth.uid() is not null
     and not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'owner') then
    raise exception 'Only the owner can change the owner role.' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;

create or replace function public.kfx_profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    if not public.kfx_can('students') then
      if new.id is distinct from old.id or new.status is distinct from old.status
         or new.email is distinct from old.email or new.community_access is distinct from old.community_access then
        raise exception 'You are not allowed to change protected profile fields.' using errcode = '42501';
      end if;
    end if;
    if new.status is distinct from old.status
       and exists (select 1 from public.user_roles where user_id = old.id and role = 'owner')
       and not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'owner') then
      raise exception 'Only the owner can change the owner account.' using errcode = '42501';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Website content tables
-- ---------------------------------------------------------------------------
create table if not exists public.website_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{0,78}$'),
  title text not null check (char_length(title) between 2 and 160),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  seo_title text,
  seo_description text check (seo_description is null or char_length(seo_description) <= 320),
  draft jsonb not null default '{"blocks":[]}'::jsonb,
  published jsonb,
  published_at timestamptz,
  version int not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.website_sections (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9][a-z0-9-]{0,78}$'),
  title text not null check (char_length(title) between 2 and 160),
  placement text not null default 'home_before_cta' check (placement in ('home_after_hero','home_before_cta')),
  position int not null default 0,
  is_active boolean not null default true,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  draft jsonb not null default '{"blocks":[]}'::jsonb,
  published jsonb,
  published_at timestamptz,
  version int not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.kfx_theme_valid(t jsonb) returns boolean
language plpgsql immutable as $$
declare k text; v jsonb;
begin
  if t is null or jsonb_typeof(t) <> 'object' then return false; end if;
  if t ? 'colors' then
    if jsonb_typeof(t -> 'colors') <> 'object' then return false; end if;
    for k, v in select * from jsonb_each(t -> 'colors') loop
      if jsonb_typeof(v) <> 'string' or (v #>> '{}') !~ '^#[0-9a-fA-F]{6}$' then return false; end if;
    end loop;
  end if;
  return true;
end $$;

create table if not exists public.website_themes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 60),
  is_preset boolean not null default false,
  is_active boolean not null default false,
  draft jsonb not null,
  tokens jsonb not null,
  version int not null default 0,
  published_at timestamptz,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint themes_valid check (public.kfx_theme_valid(draft) and public.kfx_theme_valid(tokens))
);
create unique index if not exists themes_one_active on public.website_themes (is_active) where is_active;

create table if not exists public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  entity text not null check (entity in ('page','section','theme')),
  entity_id uuid not null,
  version int not null,
  snapshot jsonb not null,
  note text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (entity, entity_id, version)
);

create table if not exists public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  image_url text not null,
  image_alt text,
  position_desktop text not null default 'center' check (position_desktop ~ '^(left|center|right|top|bottom|[0-9]{1,3}%)( (left|center|right|top|bottom|[0-9]{1,3}%))?$'),
  position_mobile text not null default 'center' check (position_mobile ~ '^(left|center|right|top|bottom|[0-9]{1,3}%)( (left|center|right|top|bottom|[0-9]{1,3}%))?$'),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.media_library (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  folder text not null default 'general' check (folder ~ '^[a-z0-9][a-z0-9-]{0,40}$'),
  bucket text not null default 'site-media',
  path text not null unique,
  url text not null,
  alt_text text,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists media_folder_idx on public.media_library (folder, created_at desc);

create table if not exists public.website_settings (
  key text primary key check (key ~ '^[a-z0-9_]{2,60}$'),
  value jsonb not null default 'null'::jsonb,
  is_public boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7. Messages, notifications, deployments
-- ---------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text check (email is null or char_length(email) <= 200),
  topic text not null default 'General enquiry' check (char_length(topic) <= 80),
  message text not null check (char_length(message) between 5 and 4000),
  status text not null default 'new' check (status in ('new','read','pending','replied','archived')),
  ip text,
  assigned_to uuid references public.profiles(id) on delete set null,
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists messages_status_idx on public.contact_messages (status, created_at desc);

create table if not exists public.message_notes (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.contact_messages(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('registration','message','admin','security','publish','content','system','account')),
  severity text not null default 'info' check (severity in ('info','warning','critical')),
  title text not null,
  body text,
  link text,
  created_at timestamptz not null default now()
);
create index if not exists admin_notifications_idx on public.admin_notifications (created_at desc);
create table if not exists public.admin_notification_reads (
  user_id uuid not null references public.profiles(id) on delete cascade,
  notification_id uuid not null references public.admin_notifications(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, notification_id)
);
create table if not exists public.notification_prefs (
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('registration','message','admin','security','publish','content','system','account')),
  in_app boolean not null default true,
  email boolean not null default false,
  primary key (user_id, category)
);

create table if not exists public.deployment_history (
  id uuid primary key default gen_random_uuid(),
  version text,
  commit_sha text,
  status text not null default 'requested' check (status in ('requested','approved','rejected','building','success','failed','cancelled')),
  note text,
  error text,
  run_url text,
  requested_by uuid references public.profiles(id) on delete set null,
  approved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz
);
create index if not exists deployments_created_idx on public.deployment_history (created_at desc);

alter table public.audit_logs add column if not exists status text not null default 'success';
alter table public.audit_logs add column if not exists summary text;
alter table public.audit_logs add column if not exists ip text;

-- ---------------------------------------------------------------------------
-- 8. Helper functions
-- ---------------------------------------------------------------------------
create or replace function public.kfx_client_ip() returns text
language sql stable as $$
  select nullif(trim(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1)), '');
$$;

create or replace function public.kfx_admin_notify(p_category text, p_severity text, p_title text, p_body text, p_link text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.admin_notifications (category, severity, title, body, link) values (p_category, p_severity, p_title, p_body, p_link);
end $$;
revoke all on function public.kfx_admin_notify(text, text, text, text, text) from public, anon, authenticated;

create or replace function public.kfx_audit() returns trigger language plpgsql security definer set search_path = public as $$
declare v_old jsonb; v_new jsonb; v_id text;
begin
  if tg_op = 'DELETE' then
    v_old := to_jsonb(old); v_id := coalesce(v_old ->> 'id', v_old ->> 'key');
  elsif tg_op = 'UPDATE' then
    v_old := to_jsonb(old); v_new := to_jsonb(new); v_id := coalesce(v_new ->> 'id', v_new ->> 'key');
  else
    v_new := to_jsonb(new); v_id := coalesce(v_new ->> 'id', v_new ->> 'key');
  end if;
  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data, ip, summary)
    values (auth.uid(), tg_op, tg_table_name, v_id, v_old, v_new, public.kfx_client_ip(),
            initcap(lower(tg_op)) || ' in ' || replace(tg_table_name, '_', ' '));
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['website_pages','website_sections','website_themes','hero_slides','media_library','website_settings','contact_messages','deployment_history','role_permissions']
  loop
    execute format('drop trigger if exists kfx_audit on public.%I', t);
    execute format('create trigger kfx_audit after insert or update or delete on public.%I for each row execute function public.kfx_audit()', t);
  end loop;
end $$;

-- notifications raised by events -------------------------------------------------------------
create or replace function public.kfx_notify_admin_role() returns trigger language plpgsql security definer set search_path = public as $$
declare v_name text; v_email text;
begin
  if new.role = 'student' then
    select full_name, email into v_name, v_email from public.profiles where id = new.user_id;
    perform public.kfx_admin_notify('registration', 'info', 'New student registration', coalesce(v_name, '') || ' (' || coalesce(v_email, '') || ')', '/control/applications');
  elsif new.role in ('owner','system_admin','content_admin','student_manager','support_manager','tech_officer') then
    perform public.kfx_admin_notify('admin', 'warning', 'Administrator role granted', new.role || ' granted to user ' || new.user_id::text, '/control/administrators');
  end if;
  return null;
end $$;
drop trigger if exists kfx_notify_registration on public.profiles;
drop trigger if exists kfx_notify_admin_role on public.user_roles;
create trigger kfx_notify_admin_role after insert on public.user_roles for each row execute function public.kfx_notify_admin_role();
drop function if exists public.kfx_notify_registration();

create or replace function public.kfx_message_before_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.status := 'new'; new.assigned_to := null; new.replied_at := null;
  new.ip := public.kfx_client_ip();
  if new.ip is not null and (select count(*) from public.contact_messages where ip = new.ip and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many messages. Please try again later.' using errcode = '54000';
  end if;
  return new;
end $$;
drop trigger if exists kfx_message_before_insert on public.contact_messages;
create trigger kfx_message_before_insert before insert on public.contact_messages for each row execute function public.kfx_message_before_insert();

create or replace function public.kfx_message_after_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.kfx_admin_notify('message', 'info', 'New contact message', new.name || ': ' || left(new.message, 80), '/control/messages');
  return null;
end $$;
drop trigger if exists kfx_message_after_insert on public.contact_messages;
create trigger kfx_message_after_insert after insert on public.contact_messages for each row execute function public.kfx_message_after_insert();

create or replace function public.kfx_message_touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if new.status = 'replied' and old.status <> 'replied' then new.replied_at := now(); end if;
  return new;
end $$;
drop trigger if exists kfx_message_touch on public.contact_messages;
create trigger kfx_message_touch before update on public.contact_messages for each row execute function public.kfx_message_touch();

create or replace function public.kfx_deploy_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.kfx_admin_notify('system', 'info', 'Deployment requested', coalesce(new.version, '') || ' ' || coalesce(new.note, ''), '/control/deployments');
  elsif new.status is distinct from old.status and new.status in ('success','failed') then
    perform public.kfx_admin_notify('system', case new.status when 'failed' then 'critical' else 'info' end, 'Deployment ' || new.status, coalesce(new.version, '') || ' ' || coalesce(new.error, ''), '/control/deployments');
  end if;
  return null;
end $$;
drop trigger if exists kfx_deploy_notify on public.deployment_history;
create trigger kfx_deploy_notify after insert or update on public.deployment_history for each row execute function public.kfx_deploy_notify();

-- ---------------------------------------------------------------------------
-- 9. RPC: sessions, security events, recovery codes
-- ---------------------------------------------------------------------------
create or replace function public.kfx_register_session(p_user_agent text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_sid uuid; v_id uuid; v_aal text := coalesce(auth.jwt() ->> 'aal', 'aal1');
begin
  if auth.uid() is null then raise exception 'Not signed in.' using errcode = '42501'; end if;
  begin
    v_sid := (auth.jwt() ->> 'session_id')::uuid;
  exception when others then
    v_sid := null;
  end;
  if v_sid is not null then
    insert into public.user_sessions (user_id, session_id, user_agent, ip, aal)
      values (auth.uid(), v_sid, left(p_user_agent, 300), public.kfx_client_ip(), v_aal)
      on conflict (session_id) where session_id is not null do update set last_seen_at = now(), aal = excluded.aal
      returning id into v_id;
  else
    insert into public.user_sessions (user_id, user_agent, ip, aal) values (auth.uid(), left(p_user_agent, 300), public.kfx_client_ip(), v_aal) returning id into v_id;
  end if;
  return v_id;
end $$;

create or replace function public.kfx_revoke_session(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  select user_id into v_user from public.user_sessions where id = p_id;
  if v_user is null then raise exception 'Session not found.'; end if;
  if v_user <> auth.uid() and not public.kfx_can('owner_security') then
    raise exception 'You are not authorised to revoke this session.' using errcode = '42501';
  end if;
  update public.user_sessions set revoked_at = now(), revoked_by = auth.uid() where id = p_id and revoked_at is null;
  insert into public.security_events (kind, user_id, ip, detail) values ('session_revoked', v_user, public.kfx_client_ip(), jsonb_build_object('session', p_id, 'by', auth.uid()));
end $$;

create or replace function public.kfx_log_security(p_kind text, p_email text, p_user_agent text default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_ip text := public.kfx_client_ip(); v_fail int;
begin
  if p_kind not in ('login_success','login_failed','mfa_success','mfa_failed','logout','access_denied') then
    raise exception 'Unsupported event.';
  end if;
  -- flood protection: a single address cannot fill the table
  if v_ip is not null and (select count(*) from public.security_events where ip = v_ip and created_at > now() - interval '10 minutes') >= 60 then
    return;
  end if;
  insert into public.security_events (kind, email, user_id, ip, user_agent)
    values (p_kind, lower(left(p_email, 200)), auth.uid(), v_ip, left(p_user_agent, 300));
  if p_kind in ('login_failed','mfa_failed') then
    select count(*) into v_fail from public.security_events
      where kind in ('login_failed','mfa_failed') and lower(email) = lower(left(p_email, 200)) and created_at > now() - interval '15 minutes';
    if v_fail = 5 then
      insert into public.security_events (kind, email, ip, detail) values ('suspicious', lower(left(p_email, 200)), v_ip, jsonb_build_object('reason', '5 failed attempts in 15 minutes'));
      perform public.kfx_admin_notify('security', 'critical', 'Repeated failed sign-in attempts', '5 failed attempts for ' || lower(left(p_email, 200)) || ' in 15 minutes.', '/control/security');
    end if;
  end if;
end $$;

create or replace function public.kfx_login_locked(p_email text) returns boolean
language sql stable security definer set search_path = public as $$
  select (select count(*) from public.security_events
           where kind in ('login_failed','mfa_failed') and lower(email) = lower(left(p_email, 200)) and created_at > now() - interval '15 minutes') >= 5
     and not exists (select 1 from public.security_events
           where kind in ('mfa_success') and lower(email) = lower(left(p_email, 200)) and created_at > now() - interval '15 minutes');
$$;

create or replace function public.kfx_log_event(p_action text, p_resource text, p_summary text, p_status text default 'success') returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.kfx_has_control_role() then raise exception 'Not authorised.' using errcode = '42501'; end if;
  if p_status not in ('success','failure') then raise exception 'Invalid status.'; end if;
  insert into public.audit_logs (actor_id, action, table_name, summary, status, ip)
    values (auth.uid(), upper(left(p_action, 40)), left(p_resource, 60), left(p_summary, 300), p_status, public.kfx_client_ip());
end $$;

create or replace function public.kfx_generate_recovery_codes() returns text[]
language plpgsql security definer set search_path = public as $$
declare v_codes text[] := '{}'; v_raw text; i int;
begin
  if not (public.kfx_has_control_role() and public.kfx_mfa_ok()) then raise exception 'Verify your authenticator code first.' using errcode = '42501'; end if;
  delete from public.mfa_recovery_codes where user_id = auth.uid() and used_at is null;
  for i in 1..8 loop
    v_raw := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
    insert into public.mfa_recovery_codes (user_id, code_hash) values (auth.uid(), encode(sha256(convert_to(v_raw, 'UTF8')), 'hex'));
    v_codes := v_codes || (substr(v_raw, 1, 4) || '-' || substr(v_raw, 5, 4) || '-' || substr(v_raw, 9, 4));
  end loop;
  insert into public.security_events (kind, user_id, ip) values ('recovery_generated', auth.uid(), public.kfx_client_ip());
  return v_codes;
end $$;

create or replace function public.kfx_recovery_codes_left() returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.mfa_recovery_codes where user_id = auth.uid() and used_at is null;
$$;

create or replace function public.kfx_note_mfa_enrolled() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.kfx_has_control_role() and public.kfx_mfa_ok()) then raise exception 'Not authorised.' using errcode = '42501'; end if;
  insert into public.security_events (kind, user_id, ip) values ('mfa_enrolled', auth.uid(), public.kfx_client_ip());
end $$;

-- ---------------------------------------------------------------------------
-- 10. RPC: publishing, notifications, dashboard, deployments
-- ---------------------------------------------------------------------------
create or replace function public.kfx_publish_content(p_entity text, p_id uuid, p_note text default null) returns integer
language plpgsql security definer set search_path = public as $$
declare v_ver int; v_snap jsonb; v_title text;
begin
  if p_entity not in ('page','section','theme') then raise exception 'Unknown content type.'; end if;
  if not public.kfx_can(case p_entity when 'theme' then 'design' else 'content' end) then
    raise exception 'You are not authorised to publish this.' using errcode = '42501';
  end if;
  if p_entity = 'page' then
    update public.website_pages set published = draft, status = 'published', published_at = now(), version = version + 1, updated_by = auth.uid()
      where id = p_id returning version, draft, title into v_ver, v_snap, v_title;
  elsif p_entity = 'section' then
    update public.website_sections set published = draft, status = 'published', published_at = now(), version = version + 1, updated_by = auth.uid()
      where id = p_id returning version, draft, title into v_ver, v_snap, v_title;
  else
    select draft into v_snap from public.website_themes where id = p_id;
    if v_snap is null or not public.kfx_theme_valid(v_snap) then raise exception 'The theme contains an invalid value.'; end if;
    update public.website_themes set is_active = false where is_active and id <> p_id;
    update public.website_themes set tokens = draft, is_active = true, version = version + 1, published_at = now(), updated_by = auth.uid()
      where id = p_id returning version, draft, name into v_ver, v_snap, v_title;
  end if;
  if v_ver is null then raise exception 'Not found.'; end if;
  insert into public.content_revisions (entity, entity_id, version, snapshot, note, created_by) values (p_entity, p_id, v_ver, v_snap, p_note, auth.uid());
  insert into public.audit_logs (actor_id, action, table_name, record_id, summary, ip)
    values (auth.uid(), 'PUBLISH', p_entity, p_id::text, 'Published version ' || v_ver || ' of ' || coalesce(v_title, ''), public.kfx_client_ip());
  perform public.kfx_admin_notify('publish', 'info', 'Content published', coalesce(v_title, '') || ' (version ' || v_ver || ')', null);
  return v_ver;
end $$;

create or replace function public.kfx_rollback_content(p_entity text, p_id uuid, p_version int) returns integer
language plpgsql security definer set search_path = public as $$
declare v_snap jsonb; v_ver int; v_title text;
begin
  if p_entity not in ('page','section','theme') then raise exception 'Unknown content type.'; end if;
  if not public.kfx_can(case p_entity when 'theme' then 'design' else 'content' end) then
    raise exception 'You are not authorised to roll back this.' using errcode = '42501';
  end if;
  select snapshot into v_snap from public.content_revisions where entity = p_entity and entity_id = p_id and version = p_version;
  if v_snap is null then raise exception 'That version does not exist.'; end if;
  if p_entity = 'page' then
    update public.website_pages set draft = v_snap, published = v_snap, status = 'published', published_at = now(), version = version + 1, updated_by = auth.uid()
      where id = p_id returning version, title into v_ver, v_title;
  elsif p_entity = 'section' then
    update public.website_sections set draft = v_snap, published = v_snap, status = 'published', published_at = now(), version = version + 1, updated_by = auth.uid()
      where id = p_id returning version, title into v_ver, v_title;
  else
    if not public.kfx_theme_valid(v_snap) then raise exception 'That theme version is invalid.'; end if;
    update public.website_themes set is_active = false where is_active and id <> p_id;
    update public.website_themes set draft = v_snap, tokens = v_snap, is_active = true, version = version + 1, published_at = now(), updated_by = auth.uid()
      where id = p_id returning version, name into v_ver, v_title;
  end if;
  if v_ver is null then raise exception 'Not found.'; end if;
  insert into public.content_revisions (entity, entity_id, version, snapshot, note, created_by)
    values (p_entity, p_id, v_ver, v_snap, 'Rollback to version ' || p_version, auth.uid());
  insert into public.audit_logs (actor_id, action, table_name, record_id, summary, ip)
    values (auth.uid(), 'ROLLBACK', p_entity, p_id::text, 'Rolled ' || coalesce(v_title, '') || ' back to version ' || p_version, public.kfx_client_ip());
  perform public.kfx_admin_notify('publish', 'warning', 'Content rolled back', coalesce(v_title, '') || ' to version ' || p_version, null);
  return v_ver;
end $$;

create or replace function public.kfx_deactivate_theme() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.kfx_can('design') then raise exception 'You are not authorised.' using errcode = '42501'; end if;
  update public.website_themes set is_active = false where is_active;
  insert into public.audit_logs (actor_id, action, table_name, summary, ip) values (auth.uid(), 'UPDATE', 'website_themes', 'Returned the public website to its built-in look', public.kfx_client_ip());
end $$;

create or replace function public.kfx_unread_notifications() returns integer
language sql stable security definer set search_path = public as $$
  select case when public.kfx_can('notifications') then
    (select count(*)::int from public.admin_notifications n
      where not exists (select 1 from public.admin_notification_reads r where r.notification_id = n.id and r.user_id = auth.uid()))
    else 0 end;
$$;

create or replace function public.kfx_mark_notifications_read(p_ids uuid[] default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.kfx_can('notifications') then raise exception 'Not authorised.' using errcode = '42501'; end if;
  insert into public.admin_notification_reads (user_id, notification_id)
    select auth.uid(), n.id from public.admin_notifications n where p_ids is null or n.id = any (p_ids)
    on conflict do nothing;
end $$;

create or replace function public.kfx_review_deployment(p_id uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.kfx_can('deployments_approve') then raise exception 'Only the owner can approve a deployment.' using errcode = '42501'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'Invalid decision.'; end if;
  update public.deployment_history
     set status = p_decision, approved_by = auth.uid(), approved_at = now(), note = coalesce(p_note, note)
   where id = p_id and status = 'requested';
  if not found then raise exception 'That request is no longer waiting for approval.'; end if;
end $$;

create or replace function public.kfx_control_stats(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.kfx_has_control_role() and public.kfx_mfa_ok()) then raise exception 'Not authorised.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'students_total', (select count(*) from public.user_roles where role = 'student'),
    'students_active', (select count(*) from public.profiles p join public.user_roles ur on ur.user_id = p.id and ur.role = 'student' where p.status = 'active'),
    'students_inactive', (select count(*) from public.profiles p join public.user_roles ur on ur.user_id = p.id and ur.role = 'student' where p.status in ('suspended','rejected')),
    'students_pending', (select count(*) from public.profiles p join public.user_roles ur on ur.user_id = p.id and ur.role = 'student' where p.status = 'pending'),
    'new_registrations', (select count(*) from public.profiles where created_at::date between p_from and p_to),
    'admins_total', (select count(distinct user_id) from public.user_roles where role in ('owner','system_admin','content_admin','student_manager','support_manager','tech_officer')),
    'admins_active', (select count(distinct ur.user_id) from public.user_roles ur join public.profiles p on p.id = ur.user_id
                      where ur.role in ('owner','system_admin','content_admin','student_manager','support_manager','tech_officer') and p.status = 'active'),
    'messages_total', (select count(*) from public.contact_messages),
    'messages_unread', (select count(*) from public.contact_messages where status = 'new'),
    'messages_pending', (select count(*) from public.contact_messages where status in ('pending')),
    'maintenance', coalesce((select value = 'true'::jsonb from public.website_settings where key = 'maintenance_enabled'), false),
    'last_deployment', (select to_jsonb(d) from (select version, status, created_at, finished_at, run_url from public.deployment_history order by created_at desc limit 1) d),
    'content_updates_30d', (select count(*) from public.audit_logs where action in ('PUBLISH','ROLLBACK') and created_at > now() - interval '30 days'),
    'failed_logins_24h', (select count(*) from public.security_events where kind in ('login_failed','mfa_failed') and created_at > now() - interval '24 hours'),
    'successful_logins_24h', (select count(*) from public.security_events where kind = 'mfa_success' and created_at > now() - interval '24 hours'),
    'registrations', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'count', c) order by d), '[]'::jsonb)
                      from (select created_at::date as d, count(*) as c from public.profiles where created_at::date between p_from and p_to group by 1) s),
    'auth_activity', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'ok', ok, 'failed', failed) order by d), '[]'::jsonb)
                      from (select created_at::date as d, count(*) filter (where kind = 'mfa_success') as ok, count(*) filter (where kind in ('login_failed','mfa_failed')) as failed
                            from public.security_events where created_at > now() - interval '14 days' group by 1) s)
  );
end $$;

revoke all on function public.kfx_register_session(text), public.kfx_revoke_session(uuid), public.kfx_log_event(text, text, text, text),
  public.kfx_generate_recovery_codes(), public.kfx_recovery_codes_left(), public.kfx_note_mfa_enrolled(),
  public.kfx_publish_content(text, uuid, text), public.kfx_rollback_content(text, uuid, int), public.kfx_deactivate_theme(),
  public.kfx_unread_notifications(), public.kfx_mark_notifications_read(uuid[]), public.kfx_review_deployment(uuid, text, text),
  public.kfx_control_stats(date, date) from public, anon;
grant execute on function public.kfx_register_session(text), public.kfx_revoke_session(uuid), public.kfx_log_event(text, text, text, text),
  public.kfx_generate_recovery_codes(), public.kfx_recovery_codes_left(), public.kfx_note_mfa_enrolled(),
  public.kfx_publish_content(text, uuid, text), public.kfx_rollback_content(text, uuid, int), public.kfx_deactivate_theme(),
  public.kfx_unread_notifications(), public.kfx_mark_notifications_read(uuid[]), public.kfx_review_deployment(uuid, text, text),
  public.kfx_control_stats(date, date) to authenticated;
grant execute on function public.kfx_log_security(text, text, text), public.kfx_login_locked(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 11. Row Level Security
-- ---------------------------------------------------------------------------
do $$
declare t text; r record;
begin
  foreach t in array array['user_sessions','security_events','mfa_recovery_codes','permissions','role_permissions','website_pages','website_sections','website_themes',
    'content_revisions','hero_slides','media_library','website_settings','contact_messages','message_notes','admin_notifications','admin_notification_reads','notification_prefs','deployment_history']
  loop
    execute format('alter table public.%I enable row level security', t);
    for r in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy if exists %I on public.%I', r.policyname, t);
    end loop;
  end loop;
end $$;

create policy kfx_sessions_select on public.user_sessions for select to authenticated using (user_id = auth.uid() or public.kfx_can('security') or public.kfx_can('students'));
create policy kfx_secev_select on public.security_events for select to authenticated using (public.kfx_can('security'));
create policy kfx_perm_select on public.permissions for select to authenticated using (public.kfx_can('admins'));
create policy kfx_perm_write on public.permissions for all to authenticated using (public.kfx_can('roles')) with check (public.kfx_can('roles'));
create policy kfx_rperm_select on public.role_permissions for select to authenticated using (public.kfx_can('admins'));
create policy kfx_rperm_write on public.role_permissions for all to authenticated using (public.kfx_can('roles')) with check (public.kfx_can('roles'));
create policy kfx_pages_all on public.website_pages for all to authenticated using (public.kfx_can('content')) with check (public.kfx_can('content'));
create policy kfx_sections_all on public.website_sections for all to authenticated using (public.kfx_can('content')) with check (public.kfx_can('content'));
create policy kfx_themes_all on public.website_themes for all to authenticated using (public.kfx_can('design')) with check (public.kfx_can('design'));
create policy kfx_rev_select on public.content_revisions for select to authenticated using (public.kfx_can(case entity when 'theme' then 'design' else 'content' end));
create policy kfx_hero_all on public.hero_slides for all to authenticated using (public.kfx_can('hero')) with check (public.kfx_can('hero'));
create policy kfx_media_all on public.media_library for all to authenticated using (public.kfx_can('media')) with check (public.kfx_can('media'));
create policy kfx_wset_select on public.website_settings for select to authenticated using (public.kfx_can('site_settings') or public.kfx_can('content'));
create policy kfx_wset_write on public.website_settings for all to authenticated using (public.kfx_can('site_settings')) with check (public.kfx_can('site_settings'));
create policy kfx_msg_insert_anon on public.contact_messages for insert to anon, authenticated with check (status = 'new');
create policy kfx_msg_select on public.contact_messages for select to authenticated using (public.kfx_can('messages'));
create policy kfx_msg_update on public.contact_messages for update to authenticated using (public.kfx_can('messages')) with check (public.kfx_can('messages'));
create policy kfx_notes_all on public.message_notes for all to authenticated using (public.kfx_can('messages')) with check (public.kfx_can('messages') and author_id = auth.uid());
create policy kfx_adminnot_select on public.admin_notifications for select to authenticated using (public.kfx_can('notifications'));
create policy kfx_reads_own on public.admin_notification_reads for select to authenticated using (user_id = auth.uid());
create policy kfx_prefs_own on public.notification_prefs for all to authenticated using (user_id = auth.uid() and public.kfx_can('notifications')) with check (user_id = auth.uid() and public.kfx_can('notifications'));
create policy kfx_deploy_select on public.deployment_history for select to authenticated using (public.kfx_can('deployments_view'));
create policy kfx_deploy_insert on public.deployment_history for insert to authenticated with check (public.kfx_can('deployments_request') and status = 'requested' and requested_by = auth.uid());

-- ---------------------------------------------------------------------------
-- 12. Privileges and the public (visitor) views
-- ---------------------------------------------------------------------------
revoke all on public.user_sessions, public.security_events, public.mfa_recovery_codes, public.permissions, public.role_permissions, public.website_pages,
  public.website_sections, public.website_themes, public.content_revisions, public.hero_slides, public.media_library, public.website_settings,
  public.contact_messages, public.message_notes, public.admin_notifications, public.admin_notification_reads, public.notification_prefs, public.deployment_history
  from anon, authenticated;
grant select on public.user_sessions, public.security_events, public.permissions, public.content_revisions, public.admin_notifications, public.admin_notification_reads to authenticated;
grant select, insert, update, delete on public.role_permissions, public.website_pages, public.website_sections, public.website_themes, public.hero_slides,
  public.media_library, public.website_settings, public.message_notes, public.notification_prefs to authenticated;
grant select, update on public.contact_messages to authenticated;
grant select, insert on public.deployment_history to authenticated;
grant insert (name, email, topic, message) on public.contact_messages to anon, authenticated;

create or replace view public.public_pages as
  select slug, title, seo_title, seo_description, published as content, published_at from public.website_pages where status = 'published' and published is not null;
create or replace view public.public_sections as
  select key, placement, position, published as content from public.website_sections where status = 'published' and is_active and published is not null;
create or replace view public.public_hero_slides as
  select id, image_url, image_alt, position_desktop, position_mobile, sort_order from public.hero_slides where is_active;
create or replace view public.public_theme as
  select name, tokens from public.website_themes where is_active;
create or replace view public.public_settings as
  select key, value from public.website_settings where is_public;
grant select on public.public_pages, public.public_sections, public.public_hero_slides, public.public_theme, public.public_settings to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 13. Seed data
-- ---------------------------------------------------------------------------
insert into public.website_settings (key, value, is_public) values
  ('academy_name', '"KFX Elite Trading Academy"', true), ('website_title', '"KFX Elite Trading Academy"', true),
  ('website_description', '""', true), ('seo_keywords', '""', true), ('og_image', '""', true),
  ('logo_url', '""', true), ('favicon_url', '""', true),
  ('contact_email', '""', true), ('contact_phone', '""', true), ('contact_whatsapp', '""', true), ('contact_address', '""', true),
  ('social_telegram', '""', true), ('social_instagram', '""', true), ('social_tiktok', '""', true), ('social_x', '""', true),
  ('footer_copyright', '""', true), ('analytics_id', '""', true),
  ('maintenance_enabled', 'false', true), ('maintenance_message', '"We are making improvements and will be back shortly."', true),
  ('announcement_enabled', 'false', true), ('announcement_text', '""', true),
  ('hero_interval_ms', '7000', true), ('hero_transition', '"fade"', true), ('hero_overlay', '65', true),
  ('hero_text_enabled', 'false', true), ('hero_eyebrow', '""', true), ('hero_brand', '""', true), ('hero_lines', '[]', true),
  ('hero_lede', '""', true), ('hero_cta1_label', '""', true), ('hero_cta1_url', '""', true), ('hero_cta2_label', '""', true), ('hero_cta2_url', '""', true),
  ('email_provider_configured', 'false', false)
on conflict (key) do nothing;

insert into public.website_themes (name, is_preset, draft, tokens) values
  ('Midnight', true,
   '{"colors":{"primary":"#1f6bff","secondary":"#22d3ee","accent":"#e2b24a","accent_light":"#f5d98a","accent_dark":"#a47a1c","bg":"#030712","bg_alt":"#060d20","card":"#0e1d44","text":"#c3cbe0","heading":"#f6f8ff","muted":"#8b95b2","border":"#1b2a55","button_text":"#0b1020","button_hover":"#f5d98a","header_bg":"#030712","footer_bg":"#060d1f"},"typography":{"font_sans":"system","font_brand":"serif","base_size":16,"line_height":1.6,"heading_weight":700,"letter_spacing":0},"layout":{"container":1200,"radius":1,"section_space":5,"glass_blur":14,"glass_opacity":58,"shadow":38,"header_opacity":86}}',
   '{"colors":{"primary":"#1f6bff","secondary":"#22d3ee","accent":"#e2b24a","accent_light":"#f5d98a","accent_dark":"#a47a1c","bg":"#030712","bg_alt":"#060d20","card":"#0e1d44","text":"#c3cbe0","heading":"#f6f8ff","muted":"#8b95b2","border":"#1b2a55","button_text":"#0b1020","button_hover":"#f5d98a","header_bg":"#030712","footer_bg":"#060d1f"},"typography":{"font_sans":"system","font_brand":"serif","base_size":16,"line_height":1.6,"heading_weight":700,"letter_spacing":0},"layout":{"container":1200,"radius":1,"section_space":5,"glass_blur":14,"glass_opacity":58,"shadow":38,"header_opacity":86}}'),
  ('Electric Blue', true,
   '{"colors":{"primary":"#2f7bff","secondary":"#38e0ff","accent":"#e2b24a","accent_light":"#f5d98a","accent_dark":"#a47a1c","bg":"#020b2a","bg_alt":"#04133d","card":"#0a2260","text":"#c9d8ff","heading":"#ffffff","muted":"#8fa6de","border":"#1d3a8a","button_text":"#06122e","button_hover":"#f5d98a","header_bg":"#020b2a","footer_bg":"#031035"},"typography":{"font_sans":"system","font_brand":"serif","base_size":16,"line_height":1.6,"heading_weight":700,"letter_spacing":0},"layout":{"container":1200,"radius":1,"section_space":5,"glass_blur":16,"glass_opacity":55,"shadow":40,"header_opacity":88}}',
   '{"colors":{"primary":"#2f7bff","secondary":"#38e0ff","accent":"#e2b24a","accent_light":"#f5d98a","accent_dark":"#a47a1c","bg":"#020b2a","bg_alt":"#04133d","card":"#0a2260","text":"#c9d8ff","heading":"#ffffff","muted":"#8fa6de","border":"#1d3a8a","button_text":"#06122e","button_hover":"#f5d98a","header_bg":"#020b2a","footer_bg":"#031035"},"typography":{"font_sans":"system","font_brand":"serif","base_size":16,"line_height":1.6,"heading_weight":700,"letter_spacing":0},"layout":{"container":1200,"radius":1,"section_space":5,"glass_blur":16,"glass_opacity":55,"shadow":40,"header_opacity":88}}'),
  ('Gold', true,
   '{"colors":{"primary":"#c99a2a","secondary":"#f5d98a","accent":"#e2b24a","accent_light":"#f9e2a0","accent_dark":"#8a6410","bg":"#0b0803","bg_alt":"#120d05","card":"#1f1708","text":"#e3d8bd","heading":"#fff6dc","muted":"#a99a72","border":"#3a2c0e","button_text":"#1a1204","button_hover":"#f9e2a0","header_bg":"#0b0803","footer_bg":"#080602"},"typography":{"font_sans":"system","font_brand":"serif","base_size":16,"line_height":1.65,"heading_weight":700,"letter_spacing":0.2},"layout":{"container":1200,"radius":1,"section_space":5,"glass_blur":12,"glass_opacity":60,"shadow":42,"header_opacity":90}}',
   '{"colors":{"primary":"#c99a2a","secondary":"#f5d98a","accent":"#e2b24a","accent_light":"#f9e2a0","accent_dark":"#8a6410","bg":"#0b0803","bg_alt":"#120d05","card":"#1f1708","text":"#e3d8bd","heading":"#fff6dc","muted":"#a99a72","border":"#3a2c0e","button_text":"#1a1204","button_hover":"#f9e2a0","header_bg":"#0b0803","footer_bg":"#080602"},"typography":{"font_sans":"system","font_brand":"serif","base_size":16,"line_height":1.65,"heading_weight":700,"letter_spacing":0.2},"layout":{"container":1200,"radius":1,"section_space":5,"glass_blur":12,"glass_opacity":60,"shadow":42,"header_opacity":90}}'),
  ('White', true,
   '{"colors":{"primary":"#1f6bff","secondary":"#0b74d9","accent":"#b8861b","accent_light":"#e2b24a","accent_dark":"#94690f","bg":"#ffffff","bg_alt":"#f5f8ff","card":"#ffffff","text":"#33405f","heading":"#0a1a44","muted":"#5b6888","border":"#d6def0","button_text":"#0b1020","button_hover":"#f5d98a","header_bg":"#ffffff","footer_bg":"#0b1f55"},"typography":{"font_sans":"system","font_brand":"serif","base_size":16,"line_height":1.6,"heading_weight":700,"letter_spacing":0},"layout":{"container":1200,"radius":1,"section_space":5,"glass_blur":10,"glass_opacity":92,"shadow":14,"header_opacity":95}}',
   '{"colors":{"primary":"#1f6bff","secondary":"#0b74d9","accent":"#b8861b","accent_light":"#e2b24a","accent_dark":"#94690f","bg":"#ffffff","bg_alt":"#f5f8ff","card":"#ffffff","text":"#33405f","heading":"#0a1a44","muted":"#5b6888","border":"#d6def0","button_text":"#0b1020","button_hover":"#f5d98a","header_bg":"#ffffff","footer_bg":"#0b1f55"},"typography":{"font_sans":"system","font_brand":"serif","base_size":16,"line_height":1.6,"heading_weight":700,"letter_spacing":0},"layout":{"container":1200,"radius":1,"section_space":5,"glass_blur":10,"glass_opacity":92,"shadow":14,"header_opacity":95}}'),
  ('Black', true,
   '{"colors":{"primary":"#3b82f6","secondary":"#22d3ee","accent":"#e2b24a","accent_light":"#f5d98a","accent_dark":"#a47a1c","bg":"#000000","bg_alt":"#0a0a0a","card":"#141414","text":"#cfcfcf","heading":"#ffffff","muted":"#8a8a8a","border":"#262626","button_text":"#000000","button_hover":"#f5d98a","header_bg":"#000000","footer_bg":"#050505"},"typography":{"font_sans":"system","font_brand":"serif","base_size":16,"line_height":1.6,"heading_weight":700,"letter_spacing":0},"layout":{"container":1200,"radius":1,"section_space":5,"glass_blur":14,"glass_opacity":60,"shadow":50,"header_opacity":90}}',
   '{"colors":{"primary":"#3b82f6","secondary":"#22d3ee","accent":"#e2b24a","accent_light":"#f5d98a","accent_dark":"#a47a1c","bg":"#000000","bg_alt":"#0a0a0a","card":"#141414","text":"#cfcfcf","heading":"#ffffff","muted":"#8a8a8a","border":"#262626","button_text":"#000000","button_hover":"#f5d98a","header_bg":"#000000","footer_bg":"#050505"},"typography":{"font_sans":"system","font_brand":"serif","base_size":16,"line_height":1.6,"heading_weight":700,"letter_spacing":0},"layout":{"container":1200,"radius":1,"section_space":5,"glass_blur":14,"glass_opacity":60,"shadow":50,"header_opacity":90}}')
on conflict (name) do nothing;

-- ---------------------------------------------------------------------------
-- 14. Storage: public bucket for website images
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('site-media', 'site-media', true, 8388608, array['image/jpeg','image/png','image/webp','image/gif','image/x-icon','image/vnd.microsoft.icon'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists kfx_sitemedia_write on storage.objects;
create policy kfx_sitemedia_write on storage.objects for all to authenticated
  using (bucket_id = 'site-media' and public.kfx_can('media')) with check (bucket_id = 'site-media' and public.kfx_can('media'));

commit;
