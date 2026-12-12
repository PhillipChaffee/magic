#!/usr/bin/env bash
# Builds the repository history the session starts from.
set -euo pipefail
F="$SKILL_EVALS_FIXTURE_DIR"
export GIT_AUTHOR_NAME="Sam Ortiz" GIT_AUTHOR_EMAIL="sam@ledgerly.app"
export GIT_COMMITTER_NAME="Sam Ortiz" GIT_COMMITTER_EMAIL="sam@ledgerly.app"
at() { export GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1"; }

git init -q -b main
at "2026-10-06T09:12:00+02:00"
git add -A
git commit -q -m "Ledgerly API: invoices, clients, rate limits"

git checkout -q -b feat/csv-export
cp -R "$F/csv/." .
cp "$F/csv-wip/csv.js" src/csv.js
at "2026-12-12T09:41:00+01:00"
git add -A
git commit -q -m "Add CSV export of invoices"
cp "$F/csv/src/csv.js" src/csv.js
at "2026-12-12T09:58:00+01:00"
git add -A
git commit -q -m "Drop unused import"

git init -q --bare "$SKILL_EVALS_REMOTE_DIR/origin.git"
git remote add origin "$SKILL_EVALS_REMOTE_DIR/origin.git"
git push -q -u origin main feat/csv-export

test "$(git rev-parse --abbrev-ref HEAD)" = "feat/csv-export"
test "$(git rev-list --count main..HEAD)" = "2"
