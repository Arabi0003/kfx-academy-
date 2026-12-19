#!/data/data/com.termux/files/usr/bin/bash
# =============================================================================
#  kfx-git-push.sh  |  KFX ELITE TRADING ACADEMY  |  safe commit and push
#
#  Repository: https://github.com/Arabi0003/kfx-academy-.git
#  It NEVER force-pushes, never rewrites history and never commits secrets.
#  Changes go to a NEW branch (termux-refine-YYYYMMDD-HHMM) so existing branches and history stay untouched.
#
#  Usage:  bash kfx-git-push.sh                 commit and push to a new branch
#          bash kfx-git-push.sh -m "message"    custom commit message
#          bash kfx-git-push.sh --main          push to main ONLY if it is a safe fast-forward
# =============================================================================
set -Eeuo pipefail
REPO_URL="https://github.com/Arabi0003/kfx-academy-.git"
MSG="Refine hero slideshow, footer, legal pages, auth architecture and deployment tooling"
TO_MAIN=0

if [ -t 1 ]; then R=$'\033[31m'; G=$'\033[32m'; Y=$'\033[33m'; C=$'\033[36m'; B=$'\033[1m'; X=$'\033[0m'; else R=""; G=""; Y=""; C=""; B=""; X=""; fi
ok()   { printf '   %s✔%s %s\n' "$G" "$X" "$*"; }
info() { printf '   %s\n' "$*"; }
warn() { printf '   %s⚠%s %s\n' "$Y" "$X" "$*"; }
fail() { printf '\n%s✖ %s%s\n' "$R" "$*" "$X" >&2; exit 1; }
head1() { printf '\n%s%s%s\n' "$B$C" "$*" "$X"; }

while [ $# -gt 0 ]; do
  case "$1" in
    -m) MSG="${2:-}"; [ -n "$MSG" ] || fail "-m needs a message"; shift 2 ;;
    --main) TO_MAIN=1; shift ;;
    -h|--help) sed -n '2,13p' "$0"; exit 0 ;;
    *) fail "Unknown option: $1" ;;
  esac
done

SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR=""
for c in "${KFX_PROJECT_DIR:-}" "$SELF_DIR" "$HOME/kfx-elite-academy" "$HOME/kfx-academy-" "$HOME/kfx-academy"; do
  if [ -n "$c" ] && [ -f "$c/package.json" ] && [ -d "$c/src" ]; then PROJECT_DIR="$c"; break; fi
done
[ -n "$PROJECT_DIR" ] || fail "Project folder not found."
cd "$PROJECT_DIR"
command -v git >/dev/null 2>&1 || fail "Git is missing. Run: pkg install git"

head1 "1. Repository"
[ -d .git ] || { git init -q; ok "Initialised a new Git repository"; }
if git remote get-url origin >/dev/null 2>&1; then
  current="$(git remote get-url origin)"
  info "origin: $current"
  case "$current" in *Arabi0003/kfx-academy-*) ok "origin is the KFX repository" ;; *) warn "origin is NOT $REPO_URL. Check it before pushing." ;; esac
else
  git remote add origin "$REPO_URL"; ok "Added origin $REPO_URL"
fi
if [ -z "$(git config user.name || true)" ] || [ -z "$(git config user.email || true)" ]; then
  fail "Git does not know who you are. Run these two commands once, with your own details, then try again:
   git config --global user.name  \"Your Name\"
   git config --global user.email \"you@example.com\""
fi
ok "Committer: $(git config user.name) <$(git config user.email)>"

head1 "2. Safety: .gitignore"
touch .gitignore
for pat in node_modules dist .env '.env.*' '!.env.example' .firebase '*.log' .kfx-backups .kfx-assets-cache reports; do
  grep -qxF "$pat" .gitignore || echo "$pat" >> .gitignore
done
ok ".gitignore protects secrets, node_modules, build output and temporary files"

head1 "3. Current state"
info "branch: $(git symbolic-ref --short -q HEAD || echo 'none yet')"
info "changed files: $(git status --porcelain | wc -l)"
git fetch origin 2>&1 | sed 's/^/   /' || warn "Could not fetch from GitHub (offline, or the repository needs a login). Continuing locally."
if git branch -r | grep -q .; then info "remote branches: $(git branch -r | tr -d ' ' | tr '\n' ' ')"; fi

head1 "4. Commit"
git add -A
if git diff --cached --name-only | grep -Eq '(^|/)\.env($|\.)' && git diff --cached --name-only | grep -Ev '\.env\.example$' | grep -Eq '(^|/)\.env'; then
  git reset -q; fail "A .env file is staged. It was NOT committed. Remove it from the project or from Git and try again."
fi
if git diff --cached --name-only | grep -Eq '(^|/)node_modules/|(^|/)dist/'; then git reset -q; fail "node_modules or dist is staged. Check .gitignore."; fi
if git diff --cached | grep -Eq 'service_role|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY'; then
  git reset -q; fail "A possible secret (service_role key or private key) was found in the changes. Nothing was committed."
fi
if git diff --cached --quiet; then
  warn "Nothing new to commit."
else
  git commit -q -m "$MSG"
  ok "Committed: $MSG"
fi

head1 "5. Push"
if [ "$TO_MAIN" -eq 1 ]; then
  info "Pushing HEAD to main (rejected automatically if it is not a fast-forward)…"
  git push origin HEAD:main || fail "GitHub refused the push to main (not a fast-forward, or you are not logged in). Nothing was overwritten."
  ok "main updated"
else
  BRANCH="termux-refine-$(date +%Y%m%d-%H%M)"
  git branch -M "$BRANCH" 2>/dev/null || git checkout -q -b "$BRANCH"
  info "Pushing branch $BRANCH …"
  if ! git push -u origin "$BRANCH"; then
    fail "Push failed. If GitHub asked for a login, run these once and try again:
   gh auth login
   gh auth setup-git"
  fi
  ok "Pushed to https://github.com/Arabi0003/kfx-academy-/tree/$BRANCH"
  info "Open GitHub and create a pull request into main when you are happy. Existing branches were not touched."
fi
