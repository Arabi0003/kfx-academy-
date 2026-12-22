-- =============================================================================
--  KFX | Provision the Owner (owner@kfx.com)
--
--  There is NO public sign-up for the owner and NO password in this repository.
--
--  STEP 1  Supabase Dashboard > Authentication > Users > Add user > Create new user
--          Email: owner@kfx.com   (the mailbox must be one YOU control: password reset and
--                                  email verification messages are delivered there)
--          Password: a long, unique password only you know. Tick "Auto Confirm User".
--  STEP 2  Run kfx_portals.sql, then kfx_control_center.sql, then the line below.
--  STEP 3  Open /control/login. On first sign-in the system makes you register an authenticator
--          app (Google Authenticator or compatible) and shows you 8 one-time recovery codes.
--          Save them offline. Without a valid authenticator code (or a recovery code) the
--          database refuses every control-centre request, even with the right password.
-- =============================================================================
select public.kfx_grant_role('owner@kfx.com', 'owner');

-- Subordinate accounts are created from the control centre (Administrators), not here.
