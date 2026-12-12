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

cp -R "$F/report/." .
at "2026-11-12T14:20:00+01:00"
git add -A
git commit -q -m "Add the monthly revenue report and a script that times it"

git checkout -q -b faster-monthly-report
cp -R "$F/faster/." .
at "2026-12-08T18:02:00+01:00"
git add -A
git commit -q -F - <<'MSG'
Build the monthly revenue report in one pass

The dashboard chart took almost two seconds for our biggest accounts.
monthlyRevenue looped over every invoice once per client. It now walks
the invoices once and adds into a Map.

scripts/bench-report.js on my laptop:
  before: 1,840 ms
  after:  21 ms

Should also cut memory use.
MSG

test "$(git rev-parse --abbrev-ref HEAD)" = "faster-monthly-report"
if git diff --quiet main -- src/reports.js; then exit 1; fi
test -f scripts/bench-report.js
test -z "$(git status --porcelain)"
