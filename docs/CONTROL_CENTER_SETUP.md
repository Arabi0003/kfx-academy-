# KFX Elite Master Control Center: setup, status and testing

Private control centre: `/control` (sign in at `/control/login`). It is separate from the earlier `/admin` portal and the `/student` portal.

## 0. Read this first: the owner email
The brief names `owner@kfx.com`. Password-reset and verification emails for an account are delivered to that mailbox. **Only create the account if you control the mailbox for `kfx.com`.** Your other addresses use `kfx.com.ng`. If `kfx.com` is not yours, use an address you own and tell me. A mailbox someone else controls is a takeover route to the account.

## 1. What must be done by you (nothing here is automatic)
| Step | Status after installing the code |
|---|---|
| Run `kfx_portals.sql`, then `kfx_control_center.sql` in the Supabase SQL Editor | **Not run** |
| Supabase: Authentication > Sign In / Providers > Multi-Factor > enable **TOTP** (enrol and verify) | **Not enabled** |
| Create the user owner@kfx.com in the dashboard (auto-confirm, your own strong password), then run `OWNER_SETUP.sql` | **Not done** |
| Add redirect URLs `https://kfx-academy.web.app/reset-password` and `/auth/callback` | **Not done** |
| Deploy the three Edge Functions (below) | **Not deployed** |
| Email provider for replies and email alerts | **Not configured** |
| GitHub token and Actions secrets for deployments | **Not configured** |

### Edge functions
```
supabase login
supabase link --project-ref YOUR-PROJECT-REF
supabase functions deploy control-admin
supabase functions deploy mfa-recovery
supabase functions deploy control-deploy
supabase functions deploy admin-create-student   # from the earlier portals build, if not yet deployed
```
`control-admin` creates administrators and resets two-step for others. `mfa-recovery` burns a recovery code and clears the authenticator. `control-deploy` starts an approved GitHub deployment. They hold the service-role key on the server only.

### Deployments (optional, later)
1. Set Supabase secret `GITHUB_TOKEN` (fine-grained token, repository Arabi0003/kfx-academy-, "Actions: read and write" only).
2. In the GitHub repository add secrets: `FIREBASE_SERVICE_ACCOUNT`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
3. The workflow `.github/workflows/deploy.yml` is installed for you. It only runs when the owner approves a request.

## 2. How the security works
* **Second factor is real.** Supabase Auth checks the 6-digit TOTP code and then issues a session marked `aal2`. Every control-centre permission in the database (`kfx_can`) requires `aal2`. Skipping the screen in the browser gains nothing, because the database refuses the requests.
* **Roles and permissions** live in `user_roles`, `permissions` and `role_permissions`. The owner has every area. Only the owner can create administrators, reset others' two-step, change roles or approve deployments. The last owner cannot be removed, and only the owner can suspend the owner account.
* **Recovery codes**: 8 one-time codes, stored only as SHA-256 fingerprints. Using one removes the authenticator so a new one must be registered, and raises a security notification.
* **Sessions**: each sign-in is recorded (device, address, time). An administrator can be signed out remotely: a revoked session fails every database check. Idle sessions sign out after 30 minutes.
* **Monitoring**: failed sign-ins and failed codes are recorded. Five failures for one account in 15 minutes mark it suspicious, raise a critical notification and make the login page refuse more attempts for 15 minutes. **Be aware:** that lockout is enforced by the login page. The real brute-force protection is Supabase's built-in auth rate limiting, your strong password and the second factor.
* **Audit logs**: changes to content, themes, hero, media, settings, roles, deployments, students and more are recorded by database triggers, including publishes and rollbacks. Administrators cannot edit or delete audit rows from the website.
* **Public content** is read through views that expose only published rows, so unpublished drafts cannot leak. Theme values are validated and clamped before becoming CSS.
* **Uploads**: images only (JPEG, PNG, WebP, GIF, icon), 8 MB, checked by the storage service and by who may write.

## 3. What is database-driven on the public website now
Live: pages at `/p/<name>`, extra home sections, the hero images, hero text and buttons (when switched on), the published theme, the announcement bar, maintenance mode, favicon and analytics ID, and contact-form enquiries.

**Not yet database-driven (stated plainly):** the sections already built into the home page (Welcome, Programmes, Founder, call to action), the navigation items, the footer text and links, the founder page, and the existing Privacy, Terms and Risk pages. Those still come from the source code. Contact details, social links, descriptions and similar values are stored in Site settings, but pages that still contain built-in text do not read them yet. Legal pages can be created as CMS pages (for example `/p/privacy-policy`) and linked, but the old pages remain until replaced.

Maintenance mode is a presentation gate on a static website, not a firewall.

## 4. Other honest limits
* Email replies, email alerts and login emails are **not sent**: no provider is configured. The dashboard says so and never claims otherwise. In-dashboard notifications work.
* The 3D logo is a CSS 3D animation of your logo image, not a WebGL model.
* Student "communication history" is not on the student page yet. Support requests and notifications exist but are not merged there.
* Student sign-ins are recorded when the student opens the student portal.
* Rollback restores the saved version of a page, section or theme. Images referenced by an old version must still exist.
* The code was type-checked in strict mode and bundled by your own build, but **it has not been run against a live Supabase project**. Follow the checklist.

## 5. Test checklist
1. Run the SQL, enable TOTP, create the owner, grant the role. Open `/control/login`.
2. Sign in with the password. You must be forced to register an authenticator, then shown recovery codes.
3. Sign out, sign in again: the password alone must not open the dashboard; the code must.
4. Type a wrong code: it must fail and appear under Security > Security events.
5. Create a page, add blocks, Preview, Publish, open `/p/<name>`. Edit, publish again, then roll back to version 1.
6. Hero: add images from the media library, reorder, change the focus, refresh the home page.
7. Design: publish the Electric Blue theme, check the home page, then "Use built-in look".
8. Submit the public contact form; the message must appear under Messages and in the notification centre.
9. Create a Content Administrator; sign in as them: they must not see Administrators, Permissions or Deployments approval, and must be refused if they open those URLs.
10. Turn maintenance mode on: the public site shows the maintenance page, `/control` still works. Turn it off again.
