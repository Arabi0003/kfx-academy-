# KFX portals: setup, status and testing

Administrator dashboard: `/admin` (login at `/admin/login`). Student portal: `/student`. After any login, `/portal` sends people to the right place.

## 1. What works only after YOU finish these steps

| Step | Why it is needed | Status after installing the code |
|---|---|---|
| Supabase URL + anon key in `.env.local` | Login, database and storage calls | Check below |
| Run `supabase/kfx_portals.sql` | Creates tables, security rules, storage buckets | **Not run yet** |
| Create the administrator user and run `supabase/ADMIN_SETUP.sql` | There is no hardcoded admin | **Not done yet** |
| Auth redirect URLs | Email confirmation and password reset links | **Not set yet** |
| Deploy the `admin-create-student` function | "Register student" button (needs a server-side key) | **Not deployed yet** |
| Email service | Email notifications | **Not configured.** Notifications work inside the academy only |

### `.env.local` (project root, never committed)
```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY
```
Use the **anon / publishable** key. Never put the `service_role` key in the website.

### Database
1. Supabase Dashboard > SQL Editor > New query > paste all of `supabase/kfx_portals.sql` > Run. It runs as one transaction: if anything fails, nothing changes.
2. It replaces the earlier "approved students only" sign-up block. Anyone may now register, but a new account is **pending** and sees nothing until an administrator approves it under Admin > Applications.

### Administrator account (super@kfx.com.ng)
1. Dashboard > Authentication > Users > Add user > Create new user. Email `super@kfx.com.ng`, a long unique password that only you know, tick Auto Confirm User.
2. SQL Editor: `select public.kfx_grant_role('super@kfx.com.ng', 'super_admin');`
3. Open `/admin/login`.

Other staff roles: `admin` (everything except roles and system settings), `instructor` (courses, market analysis), `mentor` (mentorship), `support` (support and community).

### Auth redirect URLs
Dashboard > Authentication > URL Configuration. Add to "Redirect URLs": `https://kfx-academy.web.app/auth/callback` and `https://kfx-academy.web.app/reset-password` (and the same for `http://localhost:5173` while testing).

### Edge function (Register student)
```
npm i -g supabase
supabase login
supabase link --project-ref YOUR-PROJECT-REF
supabase functions deploy admin-create-student
```
Supabase supplies the service-role key to the function automatically. The function first asks the database whether the caller may manage students.

## 2. Security model
* Every table has Row Level Security. Permissions are decided by `public.kfx_can(area)` in the database, from the `user_roles` table.
* The browser asks the database for the user's roles (`kfx_my_access`). Changing browser storage cannot grant access, and every query is checked again by the database.
* Students can read only their own private rows plus published content for courses they are enrolled in. Pending, rejected and suspended students see no academy content.
* Students can edit only their name, phone and notification preferences. A database trigger blocks changes to status, email and community access.
* Only the Super Administrator can grant or remove roles. The last Super Administrator cannot be removed.
* Files: thumbnails and analysis images are public; lesson PDFs and materials are private and opened through short-lived signed links, only for enrolled students.
* Audit logging records changes to students, roles, courses, lessons, enrolments, signals, analysis, announcements, settings and support tickets.
* CSV exports neutralise cells that start like spreadsheet formulas.

## 3. Feature coverage
Built and connected to the database: dashboard statistics with date filter, students (list, search, filter, edit, activate/deactivate, profile with progress, attendance and learning history, assign to courses and mentorship), applications (approve or reject), courses, categories, modules, lessons (video, written, PDF), materials, learning paths, enrolments, mentorship programmes, applications, sessions, attendance and resources, trading signals, market analysis, announcements, notifications (send and history), community access, support requests with threaded replies, website content, reports with CSV export, user permissions, system configuration, audit logs, profile and password change; for students: dashboard, my learning with progress and lesson completion, browse and enrol, education, mentorship, signals, community, notifications, profile, help and support.

Known limits (stated honestly):
* **Community discussions and content moderation are not built.** The community area shows announcements and a community link. There is nothing to moderate yet.
* **Email delivery is not built.** The email notification preference is stored only.
* **Website content:** the announcement bar is live on the homepage. Other saved fields (contact details, social links, testimonials, descriptions) are stored and editable, but the public pages still use their built-in text until each one is wired to read them.
* **Register student** needs the edge function deployed (above).
* Testimonials are stored with an "authorised" flag. Only add real, permitted ones.
* The code was type-checked in strict mode against stubs of the libraries and bundled by your own build, but it has not been exercised against a live Supabase project. Use the checklist below.

## 4. Test checklist (do this after the SQL is run)
1. `/sign-up`: register a test student. Confirm the email. Log in: you should see the "being reviewed" message and no academy content.
2. `/admin/login` as super@kfx.com.ng: dashboard shows 1 pending application. Approve it under Applications.
3. Create a category, a course (publish it, tick Self-enrol), a module and a lesson (visible).
4. As the student: My learning > Browse > Enrol > open the lesson > Mark as complete. Check the progress bar and that the admin student profile shows it.
5. Publish a signal and an announcement: the student gets notifications.
6. Student: Help and support > send a request. Admin: Support > reply. Student sees the reply.
7. Log in as the student at `/admin/login`: you must be refused. Try `/admin` directly: refused.
8. Reports: export a CSV and open it.
