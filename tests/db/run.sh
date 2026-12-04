#!/usr/bin/env bash
# Runs the storefront RLS tests against a throwaway local Postgres cluster.
# Needs `initdb`, `pg_ctl` and `psql` on PATH. Never touches Supabase.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TMP="$(mktemp -d)"
PORT="${PGTEST_PORT:-55432}"

cleanup() {
  pg_ctl -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap cleanup EXIT

initdb -D "$TMP/data" -U postgres --auth=trust >/dev/null
pg_ctl -D "$TMP/data" -o "-p $PORT -k $TMP -c listen_addresses=''" -l "$TMP/log" -w start >/dev/null

run() { PGOPTIONS="-c client_min_messages=warning" psql -h "$TMP" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }

run -f "$ROOT/tests/db/supabase-stub.sql"
run -o /dev/null -f "$ROOT/supabase/schema.sql"
run -f "$ROOT/supabase/migrations/004_creator_storefront.sql"
# Re-running must be safe (migrations are idempotent)
run -f "$ROOT/supabase/migrations/004_creator_storefront.sql"
run -o /dev/null -f "$ROOT/tests/db/storefront-rls.sql"
