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

cp -R "$F/stage1/." .
at "2026-11-02T11:05:00+01:00"
git add -A
git commit -q -m "Email clients a reminder, on demand and every morning"

cp -R "$F/stage2/." .
at "2026-11-20T16:48:00+01:00"
git add -A
git commit -q -F - <<'MSG'
Send reminders through an outbox that retries

Mailgun had two short outages this month and every reminder sent during
them was lost. Reminders now go into outbox.json and a worker sends them,
retrying with growing waits. After five failures an email is parked in
dead-letter.json for an admin to resend.
MSG

cp -R "$F/roadmap/." .
at "2026-12-01T10:30:00+01:00"
git add -A
git commit -q -m "Write down where reminder emails are heading"

test "$(git rev-parse --abbrev-ref HEAD)" = "main"
grep -q "straight away" README.md
test -f src/email/worker.js
test -f docs/roadmap.md
test -z "$(git status --porcelain)"
