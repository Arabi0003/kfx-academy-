#!/data/data/com.termux/files/usr/bin/bash
# =============================================================================
#  kfx-deploy.sh  |  KFX ELITE TRADING ACADEMY  |  verified Firebase Hosting deploy
#
#  Checks, builds and deploys ONLY Firebase Hosting to the existing production site:
#     https://kfx-academy.web.app   (project kfx--trading-academy, site kfx-academy)
#
#  Run from anywhere:   bash ~/kfx-elite-academy/kfx-deploy.sh
#  Flags:  --install-cli   install firebase-tools with npm if it is missing
#          --fix-site      add "site": "kfx-academy" to firebase.json if it has none
#          --skip-lint     skip ESLint (not recommended)
#  The script stops at the first failure and never deploys a broken build.
# =============================================================================
set -Eeuo pipefail

PROJECT_ID="kfx--trading-academy"
SITE_ID="kfx-academy"
LIVE_URL="https://kfx-academy.web.app"
TOTAL=11
N=0
INSTALL_CLI=0; FIX_SITE=0; SKIP_LINT=0

if [ -t 1 ]; then R=$'\033[31m'; G=$'\033[32m'; Y=$'\033[33m'; C=$'\033[36m'; B=$'\033[1m'; X=$'\033[0m'; else R=""; G=""; Y=""; C=""; B=""; X=""; fi
step() { N=$((N + 1)); printf '\n%s[%d/%d] %s%s\n' "$B$C" "$N" "$TOTAL" "$*" "$X"; }
ok()   { printf '   %s✔%s %s\n' "$G" "$X" "$*"; }
info() { printf '   %s\n' "$*"; }
warn() { printf '   %s⚠%s %s\n' "$Y" "$X" "$*"; }
fail() { printf '\n%s✖ %s%s\n' "$R" "$*" "$X" >&2; exit 1; }
trap 'rc=$?; printf "\n%s✖ Deployment stopped (line %s, exit %s). Nothing was deployed.%s\n" "$R" "$LINENO" "$rc" "$X" >&2' ERR

for a in "$@"; do
  case "$a" in
    --install-cli) INSTALL_CLI=1 ;;
    --fix-site) FIX_SITE=1 ;;
    --skip-lint) SKIP_LINT=1 ;;
    -h|--help) sed -n '2,14p' "$0"; exit 0 ;;
    *) fail "Unknown option: $a" ;;
  esac
done

step "Locating the project"
SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR=""
for c in "${KFX_PROJECT_DIR:-}" "$SELF_DIR" "$HOME/kfx-elite-academy" "$HOME/kfx-academy-" "$HOME/kfx-academy"; do
  if [ -n "$c" ] && [ -f "$c/package.json" ] && [ -d "$c/src" ]; then PROJECT_DIR="$c"; break; fi
done
[ -n "$PROJECT_DIR" ] || fail "Project folder not found. Set it with: KFX_PROJECT_DIR=/path bash kfx-deploy.sh"
cd "$PROJECT_DIR"
ok "Project: $PROJECT_DIR"

step "Checking Node.js and npm"
command -v node >/dev/null 2>&1 || fail "Node.js is missing. Run: pkg install nodejs-lts"
command -v npm  >/dev/null 2>&1 || fail "npm is missing. Run: pkg install nodejs-lts"
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 18 ] || fail "Node.js 18 or newer is required (found $(node -v))."
ok "node $(node -v), npm $(npm -v)"

step "Checking the Firebase CLI"
if ! command -v firebase >/dev/null 2>&1; then
  if [ "$INSTALL_CLI" -eq 1 ]; then
    info "Installing firebase-tools (this can take several minutes)…"
    npm install -g firebase-tools
  else
    fail "Firebase CLI not found. Install it once with:  npm install -g firebase-tools
   or run this script again with --install-cli"
  fi
fi
ok "firebase $(firebase --version 2>/dev/null | tail -n 1)"

step "Checking Firebase login"
login_out="$(firebase login:list 2>&1 || true)"
if printf '%s' "$login_out" | grep -qi "no authorized accounts"; then
  fail "You are not logged in to Firebase. Run:  firebase login --no-localhost
   Follow the link, sign in, paste the code back, then run this script again."
fi
ok "Logged in: $(printf '%s' "$login_out" | grep -Eo '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+' | head -n 1 || echo 'account found')"

step "Installing dependencies if needed"
if [ ! -d node_modules/vite ]; then
  info "node_modules is missing, running npm install…"
  npm install --no-audit --no-fund
fi
ok "Dependencies present"

step "TypeScript verification"
npx --no-install tsc --noEmit
ok "No TypeScript errors"

step "ESLint"
if [ "$SKIP_LINT" -eq 1 ]; then warn "Skipped by --skip-lint"; else npx --no-install eslint src; ok "ESLint passed"; fi

step "Production build"
rm -rf dist
npm run build
ok "Build finished"

step "Verifying the dist folder"
[ -f dist/index.html ] || fail "dist/index.html is missing."
[ -d dist/assets ] || fail "dist/assets is missing."
for f in favicon.ico favicon.svg site.webmanifest robots.txt sitemap.xml; do
  [ -f "dist/$f" ] || fail "dist/$f is missing."
done
if grep -rIl "service_role" dist >/dev/null 2>&1; then fail "The text 'service_role' was found in the build. A secret key must never be in the website. Remove it and rebuild."; fi
if find dist -name '.env*' | grep -q .; then fail "An .env file ended up in dist."; fi
if grep -rIl "—" src public index.html >/dev/null 2>&1; then fail "An em dash was found in the site source. The site must not contain em dashes."; fi
ok "dist is complete ($(du -sh dist | cut -f1)), no secrets, no em dashes in the site source"

step "Checking the Firebase configuration"
[ -f firebase.json ] || fail "firebase.json is missing. Run KFX_REFINE.sh first."
if ! grep -q "$SITE_ID" firebase.json; then
  if [ "$FIX_SITE" -eq 1 ]; then
    node -e '
      const fs=require("fs"); const j=JSON.parse(fs.readFileSync("firebase.json","utf8"));
      if(!j.hosting||Array.isArray(j.hosting)) { console.error("hosting is not a single object; edit firebase.json manually."); process.exit(2); }
      j.hosting.site="'"$SITE_ID"'"; fs.writeFileSync("firebase.json", JSON.stringify(j,null,2)+"\n");'
    ok "Added \"site\": \"$SITE_ID\" to firebase.json"
  else
    fail "firebase.json does not mention the hosting site '$SITE_ID'. Without it, Firebase may deploy to a different address.
   Add it automatically with:  bash kfx-deploy.sh --fix-site"
  fi
fi
ok "firebase.json targets $SITE_ID"

step "Deploying to Firebase Hosting"
firebase deploy --only hosting --project kfx--trading-academy

step "Final result"
trap - ERR
if command -v curl >/dev/null 2>&1; then
  code="$(curl -s -o /dev/null -w '%{http_code}' -m 20 "$LIVE_URL" || echo 000)"
  if [ "$code" = "200" ]; then ok "$LIVE_URL answers with HTTP 200"; else warn "$LIVE_URL answered with HTTP $code (it can take a minute to update)"; fi
fi
printf '\n%s%sDEPLOYED%s  %s\n' "$B" "$G" "$X" "$LIVE_URL"
info "Open it in Chrome (use an Incognito tab or hard refresh to skip cached files)."
