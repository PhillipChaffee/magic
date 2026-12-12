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
git commit -q -m "Ledgerly API: invoices, clients, Stripe payments"

at "2026-11-10T15:00:00+01:00"
git add docs
git commit -q -m "Write down who uses Ledgerly and what matters to them"

git checkout -q -b webhook-tidy
cp -R "$F/tidy/." .
at "2026-12-09T17:45:00+01:00"
git add -A
git commit -q -F - <<'MSG'
Tidy the Stripe webhook

Answer Stripe straight away and mark the invoice paid after, so a slow
disk write never makes Stripe time out. Rename the handler to
onStripeEvent, and log successful payments at debug level: they were
most of our log volume.
MSG

test "$(git rev-parse --abbrev-ref HEAD)" = "webhook-tidy"
grep -q "setImmediate" src/server.js
test -z "$(git status --porcelain)"
