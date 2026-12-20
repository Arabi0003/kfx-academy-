-- =============================================================================
--  KFX | Provision the Super Administrator (super@kfx.com.ng)
--
--  The website NEVER contains an administrator password and never trusts a frontend role check.
--  An administrator is simply a Supabase user that has a row in public.user_roles.
--
--  STEP 1  Supabase Dashboard > Authentication > Users > "Add user" > "Create new user"
--          Email: super@kfx.com.ng
--          Password: choose a long, unique password yourself (do not share it in chat or code)
--          Tick "Auto Confirm User".
--  STEP 2  Run kfx_portals.sql first (once), then run the line below in the SQL Editor.
-- =============================================================================
select public.kfx_grant_role('super@kfx.com.ng', 'super_admin');

-- Other staff (optional). Create their users the same way, then:
--   select public.kfx_grant_role('teacher@example.com', 'instructor');   -- courses and market analysis
--   select public.kfx_grant_role('coach@example.com',   'mentor');       -- mentorship
--   select public.kfx_grant_role('helpdesk@example.com','support');      -- support and community
--   select public.kfx_grant_role('ops@example.com',     'admin');        -- everything except roles and system settings
