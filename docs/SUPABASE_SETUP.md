# Supabase setup for KFX Elite Trading Academy

Status: the login, sign up, forgot password and account screens are built and tested as an interface.
The real Supabase backend is NOT activated yet. Until it is, the forms validate input and clearly tell the
visitor that the account service is not connected. Nothing is sent or saved.

## How the code is organised

- `src/lib/authApi.ts` is the only file that talks to the account service. It uses the Supabase Auth (GoTrue)
  REST API with the public anon key. To switch to `@supabase/supabase-js` later, replace this one file.
- `src/app/AuthProvider.tsx` and `src/app/authContext.ts` hold the session state for the whole site.
- `src/hooks/useAuth.ts` is what components call.
- `src/app/RequireAuth.tsx` protects routes. `/account` is already protected.
- `src/lib/validation.ts` holds the Zod rules for every form.
- Forms live in `src/components/forms/`.

## Steps to activate

1. Create a project at https://supabase.com (the free plan is enough to start).
2. Authentication, Providers: keep Email enabled.
3. Authentication, URL Configuration:
   - Site URL: `https://kfx-academy.web.app`
   - Redirect URLs: `https://kfx-academy.web.app/**` and `http://localhost:5173/**`
4. Project Settings, API: copy the Project URL and the `anon` public key.
5. In the project folder create `.env.local` (see `.env.example`):

   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```

6. Rebuild and deploy. Vite reads these values at BUILD time, so run `bash kfx-deploy.sh` on the same device
   that holds `.env.local`.
7. Decide whether new users must confirm their email (Authentication, Providers, Email). The site handles both.

## Security rules

- Never put the `service_role` key in this project, in `.env.local`, or in Git. The deploy script refuses to
  deploy if it finds the text `service_role` in the build.
- The anon key is designed to be public. Protect data with Row Level Security instead.
- `.env.local` is listed in `.gitignore`.

## Optional profile table (run in the Supabase SQL editor)

```sql
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy "Users read their own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users update their own profile" on public.profiles for update using (auth.uid() = id);
```
