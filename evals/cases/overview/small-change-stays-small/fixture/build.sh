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

git checkout -q -b net-30
cp -R "$F/net30/." .
at "2026-12-11T09:40:00+01:00"
git add -A
git commit -q -F - <<'MSG'
Default payment terms to 30 days

Most of our freelancers bill agencies that pay net 30, so with 14 days
nearly every invoice showed as overdue before the agency had looked at it.
MSG

test "$(git rev-parse --abbrev-ref HEAD)" = "net-30"
test "$(git diff --name-only main | wc -l | tr -d ' ')" = "1"
grep -q "dueInDays = 30 }" src/invoices.js
test -z "$(git status --porcelain)"
