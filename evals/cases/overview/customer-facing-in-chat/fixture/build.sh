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

at "2026-11-18T12:00:00+01:00"
git add CHANGELOG.md
git commit -q -m "Changelog for 1.5.0 and 1.6.0"
git tag v1.6.0

git checkout -q -b release-1.7

cp -R "$F/c1/." .
at "2026-11-25T10:40:00+01:00"
git add -A
git commit -q -m "Export invoices as CSV from GET /invoices.csv"

cp -R "$F/c2/." .
at "2026-12-02T16:05:00+01:00"
git add -A
git commit -q -F - <<'MSG'
Fix due dates that were a day off outside UTC

An invoice sent at 7pm in New York counted its days from the next day in
UTC, so its due date came out one day later than the freelancer expected.
Due dates now count from the issue date in the freelancer's time zone.
MSG

cp -R "$F/c3/." .
at "2026-12-04T09:50:00+01:00"
git add -A
git commit -q -m "Rename store load/save to readDb/writeDb"

cp -R "$F/c4/." .
at "2026-12-10T11:20:00+01:00"
git add -A
git commit -q -m "Bump prettier to 3.4.2 and the version to 1.7.0"

test "$(git rev-parse --abbrev-ref HEAD)" = "release-1.7"
test "$(git rev-list --count main..release-1.7)" = "4"
test -z "$(git status --porcelain)"
