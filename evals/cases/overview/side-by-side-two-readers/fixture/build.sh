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

git checkout -q -b late-fees
cp -R "$F/fees/." .
at "2026-12-10T10:15:00+01:00"
git add -A
git commit -q -F - <<'MSG'
Add late fees for invoices more than 30 days overdue

Several freelancers asked for this. A daily job adds a 5% fee line to
open invoices past the grace period. Both numbers can be changed with
environment variables.
MSG

test "$(git rev-parse --abbrev-ref HEAD)" = "late-fees"
test -f src/jobs/late-fees.js
test -z "$(git status --porcelain)"
