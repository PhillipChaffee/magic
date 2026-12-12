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

git checkout -q -b share-links
cp -R "$F/share/." .
at "2026-12-09T15:40:00+01:00"
git add -A
git commit -q -F - <<'MSG'
Add share links so clients can see an invoice without an account

Clients keep asking for a PDF. A link they can open in the browser is
simpler. Share links skip the per-account rate limit: clients have no
account id, so they all landed in the "anonymous" bucket and got 429s.
MSG

test "$(git rev-parse --abbrev-ref HEAD)" = "share-links"
test -f src/share.js
grep -q "share" README.md
