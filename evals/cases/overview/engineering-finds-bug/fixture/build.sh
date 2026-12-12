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

git checkout -q -b invoice-pagination
cp -R "$F/pagination/." .
at "2026-12-10T17:22:00+01:00"
git add -A
git commit -q -F - <<'MSG'
Paginate GET /invoices

Accounts with a few thousand invoices were getting multi-megabyte
responses. GET /invoices now takes ?page= and ?limit= (default 20).
MSG

test "$(git rev-parse --abbrev-ref HEAD)" = "invoice-pagination"
grep -q "page \* limit - 1" src/invoices.js
git diff --quiet main -- src/clients.js src/store.js src/ratelimit.js
