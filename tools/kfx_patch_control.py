"""Connects the Master Control Center to the existing public site. Safe to run more than once."""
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

# ---- routes, maintenance gate, runtime effects, CMS pages -----------------------------------
def app(s):
    if "ControlPortal" in s:
        return s
    s = s.replace("import Home from '../pages/Home';", "import Home from '../pages/Home';\nimport MaintenanceGate from '../site/MaintenanceGate';\nimport RuntimeEffects from '../site/RuntimeEffects';", 1)
    anchor = "const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'));"
    if anchor not in s:
        raise SystemExit("App.tsx: install the portals first (KFX_PORTALS_BUILD.sh), then run this again.")
    s = s.replace(anchor, anchor + "\nconst ControlPortal = lazy(() => import('../features/control/ControlPortal'));\nconst CmsPage = lazy(() => import('../site/CmsPage'));", 1)
    wait = '<div className="route-wait" role="status">Loading…</div>'
    marker = "<Route element={<MainLayout />}>"
    if marker not in s:
        raise SystemExit("App.tsx: could not find the MainLayout route")
    idx = s.index(marker)
    line_start = s.rfind("\n", 0, idx) + 1
    s = s[:line_start] + f'      <Route path="control/*" element={{<Suspense fallback={{{wait}}}><ControlPortal /></Suspense>}} />\n' + s[line_start:]
    s = s.replace(marker, "<Route element={<MaintenanceGate><MainLayout /></MaintenanceGate>}>", 1)
    reset = '<Route path="reset-password" element={<ResetPasswordPage />} />'
    if reset not in s:
        raise SystemExit("App.tsx: could not find the reset-password route")
    s = s.replace(reset, '<Route path="p/:slug" element={<CmsPage />} />\n        ' + reset, 1)
    if "<RuntimeEffects />" not in s:
        s = s.replace("  return (\n    <Routes>", "  return (\n    <>\n    <RuntimeEffects />\n    <Routes>", 1)
        s = s.replace("    </Routes>\n  );", "    </Routes>\n    </>\n  );", 1)
    return s
edit("src/app/App.tsx", app)

# ---- home page: managed hero text, managed sections -----------------------------------------
def home(s):
    if "HeroGate" in s:
        return s
    imports = list(re.finditer(r"^import .*;\s*$", s, flags=re.M))
    add = "\nimport HeroGate from '../site/HeroGate';\nimport DynamicSections from '../site/DynamicSections';"
    s = s[: imports[-1].end()] + add + s[imports[-1].end():]
    s = s.replace("<Hero />", "<HeroGate />", 1)
    s = s.replace("<SiteBanner />", "<SiteBanner />\n      <DynamicSections placement=\"home_after_hero\" />", 1) if "<SiteBanner />" in s else s.replace("<HeroGate />", "<HeroGate />\n      <DynamicSections placement=\"home_after_hero\" />", 1)
    s = s.replace("<FinalCta />", "<DynamicSections placement=\"home_before_cta\" />\n      <FinalCta />", 1)
    # Hero is now only used inside HeroGate: keep the import only if still referenced
    if "<Hero " not in s and "<Hero/>" not in s:
        s = re.sub(r"^import Hero from '[^']*';\s*\n", "", s, flags=re.M)
    return s
edit("src/pages/Home.tsx", home)

# ---- hero slideshow: use managed slides when there are active ones ---------------------------
def slideshow(s):
    if "useHeroSlides" in s:
        return s
    s = s.replace("import { HERO_SLIDES } from '../../data/heroSlides';", "import { HERO_SLIDES } from '../../data/heroSlides';\nimport { useHeroSlides } from '../../site/useHeroSlides';\nimport type { HeroSlideShape } from '../../site/useHeroSlides';", 1)
    s = s.replace("const SLIDE_MS = 7000;\n", "", 1)
    s = s.replace("export default function HeroSlideshow() {", "function HeroSlideshowInner({ slides, slideMs, transition }: { slides: readonly HeroSlideShape[]; slideMs: number; transition: string }) {", 1)
    s = s.replace("HERO_SLIDES.length", "slides.length").replace("HERO_SLIDES.map(", "slides.map(")
    s = s.replace("}, SLIDE_MS);", "}, slideMs);")
    s = s.replace("[reduce, ready, count, shown, target, next, loaded, tick]", "[reduce, ready, count, shown, target, next, loaded, tick, slideMs]")
    s = s.replace('<div className="hero__slides" aria-hidden="true">', '<div className="hero__slides" aria-hidden="true" data-transition={transition}>', 1)
    s += """
/** Uses the images managed in the control centre when there are active ones, otherwise the images built into the site. */
export default function HeroSlideshow() {
  const { slides, intervalMs, transition, source } = useHeroSlides(HERO_SLIDES);
  return <HeroSlideshowInner key={source} slides={slides} slideMs={intervalMs} transition={transition} />;
}
"""
    return s
edit("src/components/hero/HeroSlideshow.tsx", slideshow)

# ---- contact form: also record the enquiry for the academy -----------------------------------
def contact(s):
    if "saveContactMessage" in s:
        return s
    imports = list(re.finditer(r"^import .*;\s*$", s, flags=re.M))
    s = s[: imports[-1].end()] + "\nimport { saveContactMessage } from '../../lib/contactApi';" + s[imports[-1].end():]
    old = "    setDraft(text);\n    setNotice(null);\n  };"
    if old not in s:
        raise SystemExit("ContactForm.tsx: could not find where the message is prepared")
    new = ("    setDraft(text);\n    setNotice(null);\n"
           "    void saveContactMessage({ name: v.name, email: v.email ?? '', topic: v.topic, message: v.message }).then((saved) => {\n"
           "      if (saved) setNotice({ kind: 'success', text: 'Your message was received by the academy. For a faster reply you can also send it through WhatsApp or Telegram below.' });\n"
           "    });\n  };")
    return s.replace(old, new, 1)
edit("src/components/forms/ContactForm.tsx", contact)

print("patched:", ", ".join(changed) if changed else "nothing (already up to date)")
