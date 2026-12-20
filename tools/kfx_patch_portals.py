"""Wires the new portals into the existing project. Safe to run more than once."""
import re
from pathlib import Path

changed = []

def edit(path, fn):
    p = Path(path)
    if not p.exists():
        print(f"skip (missing): {path}")
        return
    s = p.read_text()
    t = fn(s)
    if t != s:
        p.write_text(t)
        changed.append(path)

# 1. sign-up input may carry a phone number
edit("src/app/authContext.ts", lambda s: s.replace(
    "signUp: (input: { name: string; email: string; password: string }) => Promise<AuthResult>;",
    "signUp: (input: { name: string; email: string; password: string; phone?: string }) => Promise<AuthResult>;"))

# 2. after login, go to the right dashboard
edit("src/components/forms/LoginForm.tsx", lambda s: s.replace("navigate('/account')", "navigate('/portal')"))

# 3. routes
def app(s):
    if "AdminPortal" in s:
        return s
    s = s.replace("import { lazy } from 'react';", "import { Suspense, lazy } from 'react';", 1)
    lazies = list(re.finditer(r"^const \w+ = lazy\(.*\);\s*$", s, flags=re.M))
    if not lazies:
        raise SystemExit("App.tsx: could not find the lazy page imports")
    add = (
        "\nconst AdminPortal = lazy(() => import('../features/admin/AdminPortal'));"
        "\nconst StudentPortal = lazy(() => import('../features/student/StudentPortal'));"
        "\nconst PortalRedirectPage = lazy(() => import('../pages/PortalRedirectPage'));"
        "\nconst ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'));"
    )
    s = s[: lazies[-1].end()] + add + s[lazies[-1].end():]
    wait = '<div className="route-wait" role="status">Loading…</div>'
    portal_routes = (
        f'      <Route path="admin/*" element={{<Suspense fallback={{{wait}}}><AdminPortal /></Suspense>}} />\n'
        f'      <Route path="student/*" element={{<Suspense fallback={{{wait}}}><StudentPortal /></Suspense>}} />\n'
        f'      <Route path="portal" element={{<Suspense fallback={{{wait}}}><PortalRedirectPage /></Suspense>}} />\n'
    )
    marker = "<Route element={<MainLayout />}>"
    if marker not in s:
        raise SystemExit("App.tsx: could not find the MainLayout route")
    idx = s.index(marker)
    line_start = s.rfind("\n", 0, idx) + 1
    s = s[:line_start] + portal_routes + s[line_start:]
    star = '<Route path="*" element={<NotFound />} />'
    if star not in s:
        raise SystemExit("App.tsx: could not find the 404 route")
    idx = s.index(star)
    line_start = s.rfind("\n", 0, idx) + 1
    s = s[:line_start] + '        <Route path="reset-password" element={<ResetPasswordPage />} />\n' + s[line_start:]
    return s
edit("src/app/App.tsx", app)

# 4. announcement bar on the public homepage
def home(s):
    if "SiteBanner" in s or "<Welcome />" not in s:
        return s
    imports = list(re.finditer(r"^import .*;\s*$", s, flags=re.M))
    s = s[: imports[-1].end()] + "\nimport SiteBanner from '../components/home/SiteBanner';" + s[imports[-1].end():]
    return s.replace("<Welcome />", "<SiteBanner />\n      <Welcome />", 1)
edit("src/pages/Home.tsx", home)

print("patched:", ", ".join(changed) if changed else "nothing (already up to date)")
