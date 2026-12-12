#!/usr/bin/env bash
# Builds the repository history the session starts from.
set -euo pipefail
F="$SKILL_EVALS_FIXTURE_DIR"
export GIT_AUTHOR_NAME="Sam Ortiz" GIT_AUTHOR_EMAIL="sam@ledgerly.app"
export GIT_COMMITTER_NAME="Sam Ortiz" GIT_COMMITTER_EMAIL="sam@ledgerly.app"
at() { export GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1"; }

git init -q -b main
at "2026-10-06T09:12:00+02:00"
git add .gitignore package.json README.md src
git commit -q -m "Ledgerly API: invoices, clients, rate limits"

at "2026-11-03T13:15:00+01:00"
git add site
git commit -q -m "Add the marketing homepage"

git checkout -q -b homepage-hero
cp -R "$F/hero/." .
at "2026-12-11T19:30:00+01:00"
git add -A
git commit -q -F - <<'MSG'
Homepage: lead with getting paid on time

Headline from the November customer calls. The button is green to match
the Paid badge, and a sample invoice sits next to the copy.
MSG

test "$(git rev-parse --abbrev-ref HEAD)" = "homepage-hero"
grep -q "Send your first invoice" site/index.html
test -z "$(git status --porcelain)"
