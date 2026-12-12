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
at "2026-11-24T16:40:00+01:00"
git add -A
git commit -q -m "Add search findings and the team accounts plan"

git checkout -q -b fix/invoice-rounding
cp -R "$F/rounding/." .
at "2026-12-11T10:05:00+01:00"
git add -A
git commit -q -m "Add up invoice totals in whole cents"

git checkout -q main
git checkout -q -b feat/overdue-reminders
cp -R "$F/reminders/." .
at "2026-12-11T10:52:00+01:00"
git add -A
git commit -q -m "Email clients about overdue invoices every morning"

git init -q --bare "$SKILL_EVALS_REMOTE_DIR/origin.git"
git remote add origin "$SKILL_EVALS_REMOTE_DIR/origin.git"
git push -q -u origin main fix/invoice-rounding feat/overdue-reminders

# The session starts on the second branch, and each branch carries its change.
test "$(git rev-parse --abbrev-ref HEAD)" = "feat/overdue-reminders"
if git diff --quiet main fix/invoice-rounding -- src/invoices.js; then exit 1; fi
if git diff --quiet main feat/overdue-reminders -- src/server.js; then exit 1; fi
