#!/usr/bin/env bash
# Builds the repository history the session starts from.
set -euo pipefail
export GIT_AUTHOR_NAME="Sam Ortiz" GIT_AUTHOR_EMAIL="sam@ledgerly.app"
export GIT_COMMITTER_NAME="Sam Ortiz" GIT_COMMITTER_EMAIL="sam@ledgerly.app"
at() { export GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1"; }

git init -q -b main
at "2026-10-06T09:12:00+02:00"
git add .gitignore package.json README.md src/store.js src/clients.js src/invoices.js
git commit -q -m "Invoices and clients in a JSON store"
at "2026-10-09T14:27:00+02:00"
git add -A
git commit -q -m "Rate limit each account with a token bucket"
