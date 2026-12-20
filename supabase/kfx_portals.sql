-- =============================================================================
--  KFX ELITE TRADING ACADEMY | Administrator + Student portals | database schema
--  Run ONCE in Supabase: SQL Editor -> New query -> paste everything -> Run.
--  It is wrapped in a transaction: if any statement fails, NOTHING is changed.
--  Safe to run again later (idempotent where possible).
--
--  What it does:
--    * creates every table, constraint, index, trigger, function and policy
--    * enables Row Level Security on every table (server-side permission enforcement)
--    * creates the storage buckets and storage policies
--    * REPLACES the earlier "approved_students" sign-up block: students may now register
--      freely, but start as PENDING and see nothing until an administrator approves them
--    * NEVER stores a password and NEVER creates the administrator account.
--      The administrator account is provisioned with supabase/ADMIN_SETUP.sql
-- =============================================================================
begin;

-- ---------------------------------------------------------------------------
-- 0. Remove the earlier sign-up block (public registration now creates PENDING students)
-- ---------------------------------------------------------------------------
drop trigger if exists kfx_block_signup on auth.users;
drop trigger if exists kfx_new_user on auth.users;
drop function if exists public.enforce_approved_signup();
drop function if exists public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 1. Core identity tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists status text not null default 'pending';
alter table public.profiles add column if not exists community_access boolean not null default true;
alter table public.profiles add column if not exists notify_email boolean not null default true;
alter table public.profiles add column if not exists notify_inapp boolean not null default true;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
alter table public.profiles drop constraint if exists profiles_status_chk;
alter table public.profiles drop constraint if exists profiles_role_chk;
alter table public.profiles add constraint profiles_status_chk check (status in ('pending','active','suspended','rejected'));
create index if not exists profiles_status_idx on public.profiles (status);
create index if not exists profiles_created_idx on public.profiles (created_at desc);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('super_admin','admin','instructor','mentor','support','student')),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
create index if not exists user_roles_user_idx on public.user_roles (user_id);

-- carry over administrators created with the earlier profiles.role column, then drop it
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'role') then
    insert into public.user_roles (user_id, role)
      select id, 'admin' from public.profiles where role = 'admin'
      on conflict do nothing;
    alter table public.profiles drop column role;
  end if;
end $$;

-- accounts that already existed before this schema are kept and treated as approved students
insert into public.profiles (id, full_name, email, status)
  select u.id, coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(u.email, '@', 1)), lower(u.email), 'active'
  from auth.users u
  on conflict (id) do nothing;
update public.profiles p set email = lower(u.email) from auth.users u where u.id = p.id and p.email is null;
insert into public.user_roles (user_id, role) select id, 'student' from public.profiles on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 2. Learning tables
-- ---------------------------------------------------------------------------
create table if not exists public.student_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  experience_level text check (experience_level in ('beginner','intermediate','advanced')),
  message text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);
create index if not exists applications_status_idx on public.student_applications (status, created_at desc);
create index if not exists applications_user_idx on public.student_applications (user_id);

create table if not exists public.course_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  slug text not null unique,
  summary text,
  description text,
  category_id uuid references public.course_categories(id) on delete set null,
  thumbnail_url text,
  level text not null default 'beginner' check (level in ('beginner','intermediate','advanced')),
  instructor_id uuid references public.profiles(id) on delete set null,
  instructor_name text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  open_enrolment boolean not null default false,
  featured boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists courses_status_idx on public.courses (status);
create index if not exists courses_category_idx on public.courses (category_id);

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  summary text,
  sort_order int not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists modules_course_idx on public.course_modules (course_id, sort_order);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules(id) on delete cascade,
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  kind text not null default 'text' check (kind in ('video','text','pdf')),
  video_url text,
  content text,
  file_path text,
  duration_minutes int check (duration_minutes is null or duration_minutes >= 0),
  sort_order int not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists lessons_module_idx on public.lessons (module_id, sort_order);
create index if not exists lessons_course_idx on public.lessons (course_id);

create table if not exists public.lesson_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  file_path text,
  external_url text,
  created_at timestamptz not null default now(),
  check (file_path is not null or external_url is not null)
);
create index if not exists resources_lesson_idx on public.lesson_resources (lesson_id);
create index if not exists resources_course_idx on public.lesson_resources (course_id);

create table if not exists public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.learning_path_courses (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.learning_paths(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  sort_order int not null default 0,
  unique (path_id, course_id)
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active','completed','dropped')),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, course_id)
);
create index if not exists enrollments_user_idx on public.enrollments (user_id);
create index if not exists enrollments_course_idx on public.enrollments (course_id);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  course_id uuid references public.courses(id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);
create index if not exists progress_user_idx on public.lesson_progress (user_id, course_id);

-- ---------------------------------------------------------------------------
-- 3. Mentorship tables
-- ---------------------------------------------------------------------------
create table if not exists public.mentorship_programmes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  mentor_id uuid references public.profiles(id) on delete set null,
  mentor_name text,
  status text not null default 'draft' check (status in ('draft','open','active','closed')),
  starts_on date,
  ends_on date,
  capacity int check (capacity is null or capacity > 0),
  created_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

create table if not exists public.mentorship_enrollments (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.mentorship_programmes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected','completed')),
  note text,
  created_at timestamptz not null default now(),
  unique (programme_id, user_id)
);
create index if not exists mentorship_enr_user_idx on public.mentorship_enrollments (user_id);

create table if not exists public.mentorship_sessions (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.mentorship_programmes(id) on delete cascade,
  title text not null,
  description text,
  starts_at timestamptz not null,
  duration_minutes int not null default 60 check (duration_minutes > 0),
  meeting_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists sessions_start_idx on public.mentorship_sessions (starts_at);

create table if not exists public.mentorship_resources (
  id uuid primary key default gen_random_uuid(),
  programme_id uuid not null references public.mentorship_programmes(id) on delete cascade,
  title text not null,
  file_path text,
  external_url text,
  created_at timestamptz not null default now(),
  check (file_path is not null or external_url is not null)
);

create table if not exists public.session_attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.mentorship_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  attended boolean not null default false,
  created_at timestamptz not null default now(),
  unique (session_id, user_id)
);

-- ---------------------------------------------------------------------------
-- 4. Publishing tables
-- ---------------------------------------------------------------------------
create table if not exists public.trading_signals (
  id uuid primary key default gen_random_uuid(),
  instrument text not null,
  direction text not null check (direction in ('buy','sell')),
  entry_price numeric(18,5) not null check (entry_price > 0),
  stop_loss numeric(18,5) check (stop_loss is null or stop_loss > 0),
  take_profit_1 numeric(18,5) check (take_profit_1 is null or take_profit_1 > 0),
  take_profit_2 numeric(18,5) check (take_profit_2 is null or take_profit_2 > 0),
  take_profit_3 numeric(18,5) check (take_profit_3 is null or take_profit_3 > 0),
  status text not null default 'open' check (status in ('open','hit_tp','hit_sl','closed','cancelled')),
  audience text not null default 'students' check (audience in ('students','mentorship')),
  analysis_note text,
  is_published boolean not null default false,
  archived boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (stop_loss is null or take_profit_1 is null
         or (direction = 'buy'  and stop_loss < entry_price and take_profit_1 > entry_price)
         or (direction = 'sell' and stop_loss > entry_price and take_profit_1 < entry_price))
);
create index if not exists signals_pub_idx on public.trading_signals (is_published, created_at desc);

create table if not exists public.market_analyses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text not null default 'Forex',
  summary text,
  body text,
  image_url text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  featured boolean not null default false,
  published_at timestamptz,
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null default 'students' check (audience in ('all','students','staff')),
  pinned boolean not null default false,
  is_published boolean not null default false,
  show_on_homepage boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  kind text not null default 'account' check (kind in ('course','lesson','mentorship','announcement','signal','account')),
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, read_at, created_at desc);

-- ---------------------------------------------------------------------------
-- 5. Support, audit, settings
-- ---------------------------------------------------------------------------
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null check (char_length(subject) between 3 and 160),
  category text not null default 'general',
  priority text not null default 'normal' check (priority in ('low','normal','high')),
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tickets_user_idx on public.support_tickets (user_id);
create index if not exists tickets_status_idx on public.support_tickets (status, updated_at desc);

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  is_staff boolean not null default false,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists messages_ticket_idx on public.support_messages (ticket_id, created_at);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  table_name text not null,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_created_idx on public.audit_logs (created_at desc);

create table if not exists public.academy_settings (
  key text primary key,
  value jsonb not null default 'null'::jsonb,
  area text not null default 'website' check (area in ('website','system')),
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. Permission helper functions (the single source of truth for every policy)
-- ---------------------------------------------------------------------------
create or replace function public.kfx_can(area text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid()
      and (
        ur.role = 'super_admin'
        or (ur.role = 'admin' and area not in ('roles','settings'))
        or (ur.role = 'instructor' and area in ('courses','analysis'))
        or (ur.role = 'mentor' and area = 'mentorship')
        or (ur.role = 'support' and area in ('support','community'))
      )
  );
$$;

create or replace function public.kfx_is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('super_admin','admin','instructor','mentor','support'));
$$;

create or replace function public.kfx_is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'active');
$$;

create or replace function public.kfx_is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select public.kfx_is_active() or public.kfx_is_staff();
$$;

create or replace function public.kfx_is_open_account() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status in ('pending','active'));
$$;

create or replace function public.kfx_has_community() returns boolean
language sql stable security definer set search_path = public as $$
  select public.kfx_is_staff() or exists (select 1 from public.profiles where id = auth.uid() and status = 'active' and community_access);
$$;

create or replace function public.kfx_is_enrolled(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.kfx_can('courses') or exists (select 1 from public.enrollments where user_id = auth.uid() and course_id = p_course and status <> 'dropped');
$$;

create or replace function public.kfx_in_programme(p_programme uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.kfx_can('mentorship') or exists (select 1 from public.mentorship_enrollments where user_id = auth.uid() and programme_id = p_programme and status in ('approved','completed'));
$$;

create or replace function public.kfx_in_any_programme() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mentorship_enrollments where user_id = auth.uid() and status in ('approved','completed'));
$$;

-- kept for the earlier admin scripts: now backed by real roles instead of a profiles column
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.kfx_can('students');
$$;

-- ---------------------------------------------------------------------------
-- 7. Trigger functions
-- ---------------------------------------------------------------------------
create or replace function public.kfx_touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function public.kfx_handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_name text := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  v_phone text := nullif(trim(new.raw_user_meta_data->>'phone'), '');
begin
  insert into public.profiles (id, full_name, email, phone, status)
    values (new.id, v_name, lower(new.email), v_phone, 'pending') on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'student') on conflict do nothing;
  insert into public.student_applications (user_id, full_name, email, phone)
    values (new.id, v_name, lower(new.email), v_phone);
  return new;
end $$;
create trigger kfx_new_user after insert on auth.users for each row execute function public.kfx_handle_new_user();

create or replace function public.kfx_profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.kfx_can('students') then
    if new.id is distinct from old.id or new.status is distinct from old.status
       or new.email is distinct from old.email or new.community_access is distinct from old.community_access then
      raise exception 'You are not allowed to change protected profile fields.' using errcode = '42501';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists kfx_profiles_guard on public.profiles;
create trigger kfx_profiles_guard before update on public.profiles for each row execute function public.kfx_profiles_guard();

create or replace function public.kfx_protect_last_super_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.role = 'super_admin' and (tg_op = 'DELETE' or new.role <> 'super_admin')
     and not exists (select 1 from public.user_roles where role = 'super_admin' and id <> old.id) then
    raise exception 'The last Super Administrator cannot be removed.' using errcode = '23514';
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists kfx_last_super_admin on public.user_roles;
create trigger kfx_last_super_admin before update or delete on public.user_roles for each row execute function public.kfx_protect_last_super_admin();

create or replace function public.kfx_lesson_defaults() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select course_id into new.course_id from public.course_modules where id = new.module_id;
  return new;
end $$;
drop trigger if exists kfx_lesson_defaults on public.lessons;
create trigger kfx_lesson_defaults before insert or update of module_id on public.lessons for each row execute function public.kfx_lesson_defaults();

create or replace function public.kfx_resource_defaults() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select course_id into new.course_id from public.lessons where id = new.lesson_id;
  return new;
end $$;
drop trigger if exists kfx_resource_defaults on public.lesson_resources;
create trigger kfx_resource_defaults before insert or update of lesson_id on public.lesson_resources for each row execute function public.kfx_resource_defaults();

create or replace function public.kfx_progress_defaults() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select course_id into new.course_id from public.lessons where id = new.lesson_id;
  new.updated_at := now();
  if new.completed and new.completed_at is null then new.completed_at := now(); end if;
  if not new.completed then new.completed_at := null; end if;
  return new;
end $$;
drop trigger if exists kfx_progress_defaults on public.lesson_progress;
create trigger kfx_progress_defaults before insert or update on public.lesson_progress for each row execute function public.kfx_progress_defaults();

create or replace function public.kfx_sync_completion() returns trigger language plpgsql security definer set search_path = public as $$
declare v_total int; v_done int;
begin
  select count(*) into v_total from public.lessons where course_id = new.course_id and is_visible;
  select count(*) into v_done from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
    where lp.user_id = new.user_id and lp.course_id = new.course_id and lp.completed and l.is_visible;
  update public.enrollments
     set status = case when v_total > 0 and v_done >= v_total then 'completed' else 'active' end,
         completed_at = case when v_total > 0 and v_done >= v_total then coalesce(completed_at, now()) else null end
   where user_id = new.user_id and course_id = new.course_id and status in ('active','completed');
  return null;
end $$;
drop trigger if exists kfx_sync_completion on public.lesson_progress;
create trigger kfx_sync_completion after insert or update on public.lesson_progress for each row execute function public.kfx_sync_completion();

create or replace function public.kfx_signal_before() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if new.is_published and new.published_at is null then new.published_at := now(); end if;
  return new;
end $$;
drop trigger if exists kfx_signal_before on public.trading_signals;
create trigger kfx_signal_before before insert or update on public.trading_signals for each row execute function public.kfx_signal_before();

create or replace function public.kfx_analysis_before() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  return new;
end $$;
drop trigger if exists kfx_analysis_before on public.market_analyses;
create trigger kfx_analysis_before before insert or update on public.market_analyses for each row execute function public.kfx_analysis_before();

drop trigger if exists kfx_touch_courses on public.courses;
create trigger kfx_touch_courses before update on public.courses for each row execute function public.kfx_touch();
drop trigger if exists kfx_touch_tickets on public.support_tickets;
create trigger kfx_touch_tickets before update on public.support_tickets for each row execute function public.kfx_touch();
drop trigger if exists kfx_touch_settings on public.academy_settings;
create trigger kfx_touch_settings before update on public.academy_settings for each row execute function public.kfx_touch();

create or replace function public.kfx_message_before() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.sender_id := auth.uid();
    new.is_staff := public.kfx_can('support');
  end if;
  return new;
end $$;
drop trigger if exists kfx_message_before on public.support_messages;
create trigger kfx_message_before before insert on public.support_messages for each row execute function public.kfx_message_before();

create or replace function public.kfx_message_after() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.support_tickets
     set status = case
           when new.is_staff and status = 'open' then 'in_progress'
           when not new.is_staff and status in ('resolved','closed') then 'open'
           else status end,
         updated_at = now()
   where id = new.ticket_id;
  return null;
end $$;
drop trigger if exists kfx_message_after on public.support_messages;
create trigger kfx_message_after after insert on public.support_messages for each row execute function public.kfx_message_after();

-- audit trail ---------------------------------------------------------------
create or replace function public.kfx_audit() returns trigger language plpgsql security definer set search_path = public as $$
declare v_old jsonb; v_new jsonb; v_id text;
begin
  if tg_op = 'DELETE' then
    v_old := to_jsonb(old); v_id := coalesce(v_old->>'id', v_old->>'key');
  elsif tg_op = 'UPDATE' then
    v_old := to_jsonb(old); v_new := to_jsonb(new); v_id := coalesce(v_new->>'id', v_new->>'key');
  else
    v_new := to_jsonb(new); v_id := coalesce(v_new->>'id', v_new->>'key');
  end if;
  insert into public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
    values (auth.uid(), tg_op, tg_table_name, v_id, v_old, v_new);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','user_roles','student_applications','courses','course_modules','lessons','lesson_resources',
    'enrollments','mentorship_programmes','mentorship_enrollments','mentorship_sessions','trading_signals','market_analyses',
    'announcements','academy_settings','support_tickets','learning_paths']
  loop
    execute format('drop trigger if exists kfx_audit on public.%I', t);
    execute format('create trigger kfx_audit after insert or update or delete on public.%I for each row execute function public.kfx_audit()', t);
  end loop;
end $$;

-- automatic notifications ---------------------------------------------------
create or replace function public.kfx_notify_students(p_title text, p_body text, p_kind text, p_link text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, title, body, kind, link)
    select id, p_title, p_body, p_kind, p_link from public.profiles where status = 'active' and notify_inapp;
end $$;
revoke all on function public.kfx_notify_students(text, text, text, text) from public, anon, authenticated;

create or replace function public.kfx_notify_signal() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_published and (tg_op = 'INSERT' or not old.is_published) then
    perform public.kfx_notify_students('New trading signal: ' || new.instrument, 'Educational analysis only. Open Signals for the full details and risk notice.', 'signal', '/student/signals');
  end if;
  return null;
end $$;
drop trigger if exists kfx_notify_signal on public.trading_signals;
create trigger kfx_notify_signal after insert or update of is_published on public.trading_signals for each row execute function public.kfx_notify_signal();

create or replace function public.kfx_notify_announcement() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_published and new.audience in ('all','students') and (tg_op = 'INSERT' or not old.is_published) then
    perform public.kfx_notify_students(new.title, left(new.body, 200), 'announcement', '/student/community');
  end if;
  return null;
end $$;
drop trigger if exists kfx_notify_announcement on public.announcements;
create trigger kfx_notify_announcement after insert or update of is_published on public.announcements for each row execute function public.kfx_notify_announcement();

create or replace function public.kfx_notify_session() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_published and (tg_op = 'INSERT' or not old.is_published) then
    insert into public.notifications (user_id, title, body, kind, link)
      select me.user_id, 'New mentorship session: ' || new.title, 'Scheduled for ' || to_char(new.starts_at, 'DD Mon YYYY HH24:MI') || ' UTC.', 'mentorship', '/student/mentorship'
      from public.mentorship_enrollments me join public.profiles p on p.id = me.user_id
      where me.programme_id = new.programme_id and me.status = 'approved' and p.notify_inapp;
  end if;
  return null;
end $$;
drop trigger if exists kfx_notify_session on public.mentorship_sessions;
create trigger kfx_notify_session after insert or update of is_published on public.mentorship_sessions for each row execute function public.kfx_notify_session();

create or replace function public.kfx_notify_lesson() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_visible and new.course_id is not null and (tg_op = 'INSERT' or not old.is_visible) then
    insert into public.notifications (user_id, title, body, kind, link)
      select e.user_id, 'New lesson: ' || new.title, 'A new lesson was added to one of your courses.', 'lesson', '/student/learning/' || new.course_id::text
      from public.enrollments e join public.profiles p on p.id = e.user_id
      where e.course_id = new.course_id and e.status <> 'dropped' and p.notify_inapp;
  end if;
  return null;
end $$;
drop trigger if exists kfx_notify_lesson on public.lessons;
create trigger kfx_notify_lesson after insert or update of is_visible on public.lessons for each row execute function public.kfx_notify_lesson();

create or replace function public.kfx_notify_enrollment() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, title, body, kind, link)
    select new.user_id, 'You are enrolled: ' || c.title, 'Open My Learning to start.', 'course', '/student/learning/' || c.id::text
    from public.courses c where c.id = new.course_id;
  return null;
end $$;
drop trigger if exists kfx_notify_enrollment on public.enrollments;
create trigger kfx_notify_enrollment after insert on public.enrollments for each row execute function public.kfx_notify_enrollment();

create or replace function public.kfx_notify_account() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    insert into public.notifications (user_id, title, body, kind, link)
      values (new.id,
        case new.status when 'active' then 'Your account is active' when 'rejected' then 'Your application was not approved' when 'suspended' then 'Your account was deactivated' else 'Your account status changed' end,
        case new.status when 'active' then 'Welcome to KFX Elite Trading Academy. Your learning dashboard is now open.' else 'Please contact academy support if you have questions.' end,
        'account', '/student/profile');
  end if;
  return null;
end $$;
drop trigger if exists kfx_notify_account on public.profiles;
create trigger kfx_notify_account after update of status on public.profiles for each row execute function public.kfx_notify_account();

-- ---------------------------------------------------------------------------
-- 8. RPC functions called by the dashboards
-- ---------------------------------------------------------------------------
create or replace function public.kfx_my_access() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'user_id', p.id, 'full_name', p.full_name, 'email', p.email, 'phone', p.phone, 'status', p.status,
    'roles', coalesce((select jsonb_agg(ur.role) from public.user_roles ur where ur.user_id = p.id), '[]'::jsonb))
  from public.profiles p where p.id = auth.uid();
$$;

create or replace function public.kfx_review_application(p_id uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  if not public.kfx_can('students') then raise exception 'You are not authorised to review applications.' using errcode = '42501'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'Invalid decision.'; end if;
  update public.student_applications
     set status = p_decision, reviewed_by = auth.uid(), reviewed_at = now(), review_note = p_note
   where id = p_id returning user_id into v_user;
  if v_user is null then raise exception 'Application not found.'; end if;
  update public.profiles set status = case when p_decision = 'approved' then 'active' else 'rejected' end where id = v_user;
end $$;

create or replace function public.kfx_send_notification(p_audience text, p_user uuid, p_title text, p_body text, p_link text default null) returns integer
language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  if not public.kfx_can('community') then raise exception 'You are not authorised to send notifications.' using errcode = '42501'; end if;
  if char_length(coalesce(p_title, '')) < 3 then raise exception 'A title of at least 3 characters is required.'; end if;
  if p_audience = 'all' then
    insert into public.notifications (user_id, title, body, kind, link)
      select id, p_title, p_body, 'announcement', p_link from public.profiles where status = 'active';
    get diagnostics v_count = row_count;
  elsif p_audience = 'user' and p_user is not null then
    insert into public.notifications (user_id, title, body, kind, link) values (p_user, p_title, p_body, 'account', p_link);
    v_count := 1;
  else
    raise exception 'Choose all students or one student.';
  end if;
  insert into public.audit_logs (actor_id, action, table_name, record_id, new_data)
    values (auth.uid(), 'SEND_NOTIFICATION', 'notifications', coalesce(p_user::text, 'all'), jsonb_build_object('title', p_title, 'recipients', v_count));
  return v_count;
end $$;

create or replace function public.kfx_admin_stats(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.kfx_is_staff() then raise exception 'Not authorised.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'total_students', (select count(*) from public.user_roles where role = 'student'),
    'active_students', (select count(*) from public.profiles p join public.user_roles ur on ur.user_id = p.id and ur.role = 'student' where p.status = 'active'),
    'pending_applications', (select count(*) from public.student_applications where status = 'pending'),
    'total_courses', (select count(*) from public.courses where status <> 'archived'),
    'published_courses', (select count(*) from public.courses where status = 'published'),
    'active_mentorships', (select count(*) from public.mentorship_programmes where status in ('open','active')),
    'upcoming_classes', (select count(*) from public.mentorship_sessions where is_published and starts_at >= now()),
    'unread_messages', (select count(*) from public.support_tickets where status = 'open'),
    'new_in_range', (select count(*) from public.profiles where created_at::date between p_from and p_to),
    'registrations', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'count', c) order by d), '[]'::jsonb)
                      from (select created_at::date as d, count(*) as c from public.profiles where created_at::date between p_from and p_to group by 1) s)
  );
end $$;

create or replace function public.kfx_report(p_kind text, p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.kfx_can('reports') then raise exception 'Not authorised.' using errcode = '42501'; end if;
  if p_kind = 'registrations' then
    select jsonb_build_object('columns', jsonb_build_array('Name','Email','Phone','Status','Registered'),
      'rows', coalesce(jsonb_agg(jsonb_build_array(p.full_name, p.email, p.phone, p.status, p.created_at::date) order by p.created_at desc), '[]'::jsonb))
      into v from public.profiles p join public.user_roles ur on ur.user_id = p.id and ur.role = 'student'
      where p.created_at::date between p_from and p_to;
  elsif p_kind = 'enrolments' then
    select jsonb_build_object('columns', jsonb_build_array('Student','Email','Course','Status','Enrolled'),
      'rows', coalesce(jsonb_agg(jsonb_build_array(p.full_name, p.email, c.title, e.status, e.enrolled_at::date) order by e.enrolled_at desc), '[]'::jsonb))
      into v from public.enrollments e join public.profiles p on p.id = e.user_id join public.courses c on c.id = e.course_id
      where e.enrolled_at::date between p_from and p_to;
  elsif p_kind = 'course_completion' then
    select jsonb_build_object('columns', jsonb_build_array('Course','Enrolled','Completed','Completion %'),
      'rows', coalesce(jsonb_agg(jsonb_build_array(t.title, t.enrolled, t.completed, case when t.enrolled = 0 then 0 else round(100.0 * t.completed / t.enrolled) end) order by t.title), '[]'::jsonb))
      into v from (select c.title, count(e.id) as enrolled, count(e.id) filter (where e.status = 'completed') as completed
                   from public.courses c left join public.enrollments e on e.course_id = c.id group by c.id, c.title) t;
  elsif p_kind = 'attendance' then
    select jsonb_build_object('columns', jsonb_build_array('Student','Session','Date','Attended'),
      'rows', coalesce(jsonb_agg(jsonb_build_array(p.full_name, s.title, s.starts_at::date, case when a.attended then 'Yes' else 'No' end) order by s.starts_at desc), '[]'::jsonb))
      into v from public.session_attendance a join public.mentorship_sessions s on s.id = a.session_id join public.profiles p on p.id = a.user_id
      where s.starts_at::date between p_from and p_to;
  elsif p_kind = 'mentorship' then
    select jsonb_build_object('columns', jsonb_build_array('Student','Programme','Status','Applied'),
      'rows', coalesce(jsonb_agg(jsonb_build_array(p.full_name, m.title, me.status, me.created_at::date) order by me.created_at desc), '[]'::jsonb))
      into v from public.mentorship_enrollments me join public.profiles p on p.id = me.user_id join public.mentorship_programmes m on m.id = me.programme_id
      where me.created_at::date between p_from and p_to;
  elsif p_kind = 'engagement' then
    select jsonb_build_object('columns', jsonb_build_array('Student','Lessons completed','Last activity'),
      'rows', coalesce(jsonb_agg(jsonb_build_array(t.full_name, t.done, t.last_at::date) order by t.done desc), '[]'::jsonb))
      into v from (select p.full_name, count(lp.id) filter (where lp.completed) as done, max(lp.updated_at) as last_at
                   from public.profiles p join public.user_roles ur on ur.user_id = p.id and ur.role = 'student'
                   left join public.lesson_progress lp on lp.user_id = p.id and lp.updated_at::date between p_from and p_to
                   group by p.id, p.full_name) t;
  elsif p_kind = 'activities' then
    select jsonb_build_object('columns', jsonb_build_array('When','Administrator','Action','Area','Record'),
      'rows', coalesce(jsonb_agg(jsonb_build_array(to_char(l.created_at, 'YYYY-MM-DD HH24:MI'), coalesce(p.full_name, 'System'), l.action, l.table_name, l.record_id) order by l.created_at desc), '[]'::jsonb))
      into v from (select * from public.audit_logs where created_at::date between p_from and p_to order by created_at desc limit 5000) l
      left join public.profiles p on p.id = l.actor_id;
  else
    raise exception 'Unknown report.';
  end if;
  return v;
end $$;

-- provisioning helper: NOT callable from the website. Run it from the SQL Editor only.
create or replace function public.kfx_grant_role(p_email text, p_role text) returns text
language plpgsql security definer set search_path = public, auth as $$
declare v_id uuid;
begin
  if p_role not in ('super_admin','admin','instructor','mentor','support','student') then return 'Unknown role: ' || p_role; end if;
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
revoke all on function public.kfx_review_application(uuid, text, text) from public, anon;
revoke all on function public.kfx_send_notification(text, uuid, text, text, text) from public, anon;
revoke all on function public.kfx_admin_stats(date, date) from public, anon;
revoke all on function public.kfx_report(text, date, date) from public, anon;
revoke all on function public.kfx_my_access() from public, anon;
grant execute on function public.kfx_review_application(uuid, text, text) to authenticated;
grant execute on function public.kfx_send_notification(text, uuid, text, text, text) to authenticated;
grant execute on function public.kfx_admin_stats(date, date) to authenticated;
grant execute on function public.kfx_report(text, date, date) to authenticated;
grant execute on function public.kfx_my_access() to authenticated;

create or replace view public.staff_directory with (security_invoker = true) as
  select distinct on (p.id) p.id, p.full_name, ur.role
  from public.profiles p join public.user_roles ur on ur.user_id = p.id
  where ur.role in ('super_admin','admin','instructor','mentor')
  order by p.id, ur.role;

-- ---------------------------------------------------------------------------
-- 9. Row Level Security
-- ---------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' and tablename in (
    'profiles','user_roles','student_applications','course_categories','courses','course_modules','lessons','lesson_resources',
    'learning_paths','learning_path_courses','enrollments','lesson_progress','mentorship_programmes','mentorship_enrollments',
    'mentorship_sessions','mentorship_resources','session_attendance','trading_signals','market_analyses','announcements',
    'notifications','support_tickets','support_messages','audit_logs','academy_settings')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','user_roles','student_applications','course_categories','courses','course_modules','lessons','lesson_resources',
    'learning_paths','learning_path_courses','enrollments','lesson_progress','mentorship_programmes','mentorship_enrollments',
    'mentorship_sessions','mentorship_resources','session_attendance','trading_signals','market_analyses','announcements',
    'notifications','support_tickets','support_messages','audit_logs','academy_settings']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- profiles
create policy kfx_profiles_select on public.profiles for select to authenticated using (id = auth.uid() or public.kfx_is_staff());
create policy kfx_profiles_update on public.profiles for update to authenticated using (id = auth.uid() or public.kfx_can('students')) with check (id = auth.uid() or public.kfx_can('students'));
-- roles: only the Super Administrator can grant or remove roles
create policy kfx_roles_select on public.user_roles for select to authenticated using (user_id = auth.uid() or public.kfx_is_staff());
create policy kfx_roles_insert on public.user_roles for insert to authenticated with check (public.kfx_can('roles'));
create policy kfx_roles_update on public.user_roles for update to authenticated using (public.kfx_can('roles')) with check (public.kfx_can('roles'));
create policy kfx_roles_delete on public.user_roles for delete to authenticated using (public.kfx_can('roles'));
-- applications
create policy kfx_apps_select on public.student_applications for select to authenticated using (user_id = auth.uid() or public.kfx_can('students'));
create policy kfx_apps_update on public.student_applications for update to authenticated using (public.kfx_can('students')) with check (public.kfx_can('students'));
-- courses
create policy kfx_cat_select on public.course_categories for select to authenticated using (public.kfx_is_member());
create policy kfx_cat_write on public.course_categories for all to authenticated using (public.kfx_can('courses')) with check (public.kfx_can('courses'));
create policy kfx_courses_select on public.courses for select to authenticated using (public.kfx_can('courses') or (status = 'published' and public.kfx_is_member()));
create policy kfx_courses_write on public.courses for all to authenticated using (public.kfx_can('courses')) with check (public.kfx_can('courses'));
create policy kfx_modules_select on public.course_modules for select to authenticated using (
  public.kfx_can('courses') or (is_visible and public.kfx_is_member() and exists (select 1 from public.courses c where c.id = course_id and c.status = 'published')));
create policy kfx_modules_write on public.course_modules for all to authenticated using (public.kfx_can('courses')) with check (public.kfx_can('courses'));
create policy kfx_lessons_select on public.lessons for select to authenticated using (
  public.kfx_can('courses') or (is_visible and public.kfx_is_member() and public.kfx_is_enrolled(course_id)
    and exists (select 1 from public.courses c where c.id = course_id and c.status = 'published')));
create policy kfx_lessons_write on public.lessons for all to authenticated using (public.kfx_can('courses')) with check (public.kfx_can('courses'));
create policy kfx_res_select on public.lesson_resources for select to authenticated using (
  public.kfx_can('courses') or (public.kfx_is_member() and public.kfx_is_enrolled(course_id)));
create policy kfx_res_write on public.lesson_resources for all to authenticated using (public.kfx_can('courses')) with check (public.kfx_can('courses'));
create policy kfx_paths_select on public.learning_paths for select to authenticated using (public.kfx_can('courses') or (is_published and public.kfx_is_member()));
create policy kfx_paths_write on public.learning_paths for all to authenticated using (public.kfx_can('courses')) with check (public.kfx_can('courses'));
create policy kfx_pathc_select on public.learning_path_courses for select to authenticated using (public.kfx_is_member());
create policy kfx_pathc_write on public.learning_path_courses for all to authenticated using (public.kfx_can('courses')) with check (public.kfx_can('courses'));
-- enrolments and progress
create policy kfx_enr_select on public.enrollments for select to authenticated using (user_id = auth.uid() or public.kfx_can('students') or public.kfx_can('courses'));
create policy kfx_enr_insert on public.enrollments for insert to authenticated with check (
  public.kfx_can('students')
  or (user_id = auth.uid() and status = 'active' and public.kfx_is_active()
      and exists (select 1 from public.courses c where c.id = course_id and c.status = 'published' and c.open_enrolment)));
create policy kfx_enr_update on public.enrollments for update to authenticated using (public.kfx_can('students')) with check (public.kfx_can('students'));
create policy kfx_enr_delete on public.enrollments for delete to authenticated using (public.kfx_can('students'));
create policy kfx_prog_select on public.lesson_progress for select to authenticated using (user_id = auth.uid() or public.kfx_can('students') or public.kfx_can('courses'));
create policy kfx_prog_insert on public.lesson_progress for insert to authenticated with check (
  user_id = auth.uid() and exists (select 1 from public.lessons l where l.id = lesson_id and public.kfx_is_enrolled(l.course_id)));
create policy kfx_prog_update on public.lesson_progress for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- mentorship
create policy kfx_mp_select on public.mentorship_programmes for select to authenticated using (public.kfx_can('mentorship') or (status <> 'draft' and public.kfx_is_member()));
create policy kfx_mp_write on public.mentorship_programmes for all to authenticated using (public.kfx_can('mentorship')) with check (public.kfx_can('mentorship'));
create policy kfx_me_select on public.mentorship_enrollments for select to authenticated using (user_id = auth.uid() or public.kfx_can('mentorship') or public.kfx_can('students'));
create policy kfx_me_insert on public.mentorship_enrollments for insert to authenticated with check (
  public.kfx_can('mentorship') or (user_id = auth.uid() and status = 'pending' and public.kfx_is_active()
    and exists (select 1 from public.mentorship_programmes m where m.id = programme_id and m.status = 'open')));
create policy kfx_me_update on public.mentorship_enrollments for update to authenticated using (public.kfx_can('mentorship')) with check (public.kfx_can('mentorship'));
create policy kfx_me_delete on public.mentorship_enrollments for delete to authenticated using (public.kfx_can('mentorship'));
create policy kfx_ms_select on public.mentorship_sessions for select to authenticated using (public.kfx_can('mentorship') or (is_published and public.kfx_in_programme(programme_id)));
create policy kfx_ms_write on public.mentorship_sessions for all to authenticated using (public.kfx_can('mentorship')) with check (public.kfx_can('mentorship'));
create policy kfx_mr_select on public.mentorship_resources for select to authenticated using (public.kfx_can('mentorship') or public.kfx_in_programme(programme_id));
create policy kfx_mr_write on public.mentorship_resources for all to authenticated using (public.kfx_can('mentorship')) with check (public.kfx_can('mentorship'));
create policy kfx_att_select on public.session_attendance for select to authenticated using (user_id = auth.uid() or public.kfx_can('mentorship') or public.kfx_can('students'));
create policy kfx_att_write on public.session_attendance for all to authenticated using (public.kfx_can('mentorship')) with check (public.kfx_can('mentorship'));
-- publishing
create policy kfx_sig_select on public.trading_signals for select to authenticated using (
  public.kfx_can('signals') or (is_published and public.kfx_is_member() and (audience = 'students' or public.kfx_in_any_programme())));
create policy kfx_sig_write on public.trading_signals for all to authenticated using (public.kfx_can('signals')) with check (public.kfx_can('signals'));
create policy kfx_an_select on public.market_analyses for select to authenticated using (public.kfx_can('analysis') or (status = 'published' and public.kfx_is_member()));
create policy kfx_an_write on public.market_analyses for all to authenticated using (public.kfx_can('analysis')) with check (public.kfx_can('analysis'));
create policy kfx_ann_select on public.announcements for select to authenticated using (public.kfx_can('community') or (is_published and audience in ('all','students') and public.kfx_has_community()));
create policy kfx_ann_write on public.announcements for all to authenticated using (public.kfx_can('community')) with check (public.kfx_can('community'));
create policy kfx_not_select on public.notifications for select to authenticated using (user_id = auth.uid() or public.kfx_can('community'));
create policy kfx_not_update on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy kfx_not_delete on public.notifications for delete to authenticated using (user_id = auth.uid());
-- support
create policy kfx_tk_select on public.support_tickets for select to authenticated using (user_id = auth.uid() or public.kfx_can('support'));
create policy kfx_tk_insert on public.support_tickets for insert to authenticated with check (user_id = auth.uid() and status = 'open' and public.kfx_is_open_account());
create policy kfx_tk_update on public.support_tickets for update to authenticated using (public.kfx_can('support')) with check (public.kfx_can('support'));
create policy kfx_msg_select on public.support_messages for select to authenticated using (
  exists (select 1 from public.support_tickets t where t.id = ticket_id and (t.user_id = auth.uid() or public.kfx_can('support'))));
create policy kfx_msg_insert on public.support_messages for insert to authenticated with check (
  exists (select 1 from public.support_tickets t where t.id = ticket_id and (t.user_id = auth.uid() or public.kfx_can('support'))));
-- audit and settings
create policy kfx_audit_select on public.audit_logs for select to authenticated using (public.kfx_can('audit'));
create policy kfx_set_anon on public.academy_settings for select to anon using (is_public);
create policy kfx_set_select on public.academy_settings for select to authenticated using (
  is_public or public.kfx_can(area) or (key like 'community\_%' and public.kfx_has_community()));
create policy kfx_set_write on public.academy_settings for all to authenticated using (public.kfx_can(area)) with check (public.kfx_can(area));

-- ---------------------------------------------------------------------------
-- 10. Table privileges (RLS above does the real filtering)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon;
grant select on public.academy_settings to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on public.audit_logs from authenticated;
revoke insert on public.notifications from authenticated;
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke insert, delete on public.profiles from authenticated;
revoke insert, delete on public.student_applications from authenticated;
grant select on public.staff_directory to authenticated;

-- ---------------------------------------------------------------------------
-- 11. Starter content
-- ---------------------------------------------------------------------------
insert into public.course_categories (name, slug, sort_order) values
  ('Forex Foundations', 'forex-foundations', 1),
  ('Technical Analysis', 'technical-analysis', 2),
  ('Risk Management', 'risk-management', 3),
  ('Trading Psychology', 'trading-psychology', 4)
on conflict (slug) do nothing;

insert into public.academy_settings (key, value, area, is_public) values
  ('home_banner_enabled', 'false'::jsonb, 'website', true),
  ('home_banner_text', '""'::jsonb, 'website', true),
  ('academy_description', '""'::jsonb, 'website', true),
  ('founder_profile', '""'::jsonb, 'website', true),
  ('contact_email', '""'::jsonb, 'website', true),
  ('contact_phone', '""'::jsonb, 'website', true),
  ('contact_whatsapp', '""'::jsonb, 'website', true),
  ('social_telegram', '""'::jsonb, 'website', true),
  ('social_instagram', '""'::jsonb, 'website', true),
  ('social_tiktok', '""'::jsonb, 'website', true),
  ('social_x', '""'::jsonb, 'website', true),
  ('testimonials', '[]'::jsonb, 'website', true),
  ('community_telegram', '""'::jsonb, 'website', false),
  ('community_notice', '""'::jsonb, 'website', false)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- 12. Storage buckets and policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('course-thumbnails', 'course-thumbnails', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('analysis-images', 'analysis-images', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('learning-materials', 'learning-materials', false, 52428800, array['application/pdf','image/jpeg','image/png','image/webp','video/mp4','application/zip','text/plain'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists kfx_thumb_write on storage.objects;
drop policy if exists kfx_analysis_img_write on storage.objects;
drop policy if exists kfx_materials_write on storage.objects;
drop policy if exists kfx_materials_read on storage.objects;
create policy kfx_thumb_write on storage.objects for all to authenticated
  using (bucket_id = 'course-thumbnails' and public.kfx_can('courses')) with check (bucket_id = 'course-thumbnails' and public.kfx_can('courses'));
create policy kfx_analysis_img_write on storage.objects for all to authenticated
  using (bucket_id = 'analysis-images' and public.kfx_can('analysis')) with check (bucket_id = 'analysis-images' and public.kfx_can('analysis'));
create policy kfx_materials_write on storage.objects for all to authenticated
  using (bucket_id = 'learning-materials' and (public.kfx_can('courses') or public.kfx_can('mentorship')))
  with check (bucket_id = 'learning-materials' and (public.kfx_can('courses') or public.kfx_can('mentorship')));
create policy kfx_materials_read on storage.objects for select to authenticated using (
  bucket_id = 'learning-materials' and (
    public.kfx_can('courses') or public.kfx_can('mentorship')
    or exists (select 1 from public.lesson_resources lr where lr.file_path = storage.objects.name and public.kfx_is_enrolled(lr.course_id))
    or exists (select 1 from public.lessons l where l.file_path = storage.objects.name and l.is_visible and public.kfx_is_enrolled(l.course_id))
    or exists (select 1 from public.mentorship_resources mr where mr.file_path = storage.objects.name and public.kfx_in_programme(mr.programme_id))));

commit;
