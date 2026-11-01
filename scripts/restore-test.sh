#!/bin/bash
# Proves a backup is usable: checks SHA-256, restores into a throwaway DB, compares row counts with the live local DB, drops it.
# Usage: scripts/restore-test.sh [backup.dump]   (default: newest in backups/)
# Unattended-safe: never prompts (no password prompt, stdin closed, connect timeout); exit 0 = OK, non-zero = FAILED.
#   STRICT_COUNTS=0 makes a row-count difference a warning (the live DB may have changed since the dump); default 1 = failure.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); BIN=${PG_BIN:-/usr/lib/postgresql/17/bin}
DBURL=${DATABASE_URL:-$(grep '^DATABASE_URL=' "$ROOT/app/.env" | cut -d= -f2-)}
export PGCONNECT_TIMEOUT=10
PSQL() { "$BIN/psql" --no-password -X -q -v ON_ERROR_STOP=1 "$@" </dev/null; }
fail() { echo "restore-test: FAILED: $*" >&2; exit 1; }
F=${1:-$(ls -1 "$ROOT"/backups/thebigideas-*.dump 2>/dev/null | sort | tail -1 || true)}
[ -n "$F" ] && [ -f "$F" ] || fail "no backup file found"
[ -f "$F.sha256" ] || fail "missing $(basename "$F").sha256"
(cd "$(dirname "$F")" && sha256sum --quiet -c "$(basename "$F").sha256") || fail "sha256 MISMATCH, backup is corrupt or altered"; echo "sha256: OK ($(basename "$F"))"
TMP="tbi_restore_test_$$"; TMPURL="${DBURL%/*}/$TMP"
PSQL "$DBURL" -c "CREATE DATABASE $TMP" || fail "cannot create scratch database"
trap 'PSQL "$DBURL" -c "DROP DATABASE IF EXISTS $TMP" || echo "warning: could not drop $TMP" >&2' EXIT
"$BIN/pg_restore" --no-password --no-owner --no-privileges --exit-on-error --dbname="$TMPURL" "$F" </dev/null || fail "pg_restore error"
Q="select string_agg(table_name||'='||(xpath('/row/n/text()', query_to_xml('select count(*) n from public.'||quote_ident(table_name), false, true, '')))[1]::text, ' ' order by table_name) from information_schema.tables where table_schema='public' and table_type='BASE TABLE' and table_name not in ('rate_limit_events','page_hits')"
A=$(PSQL -At "$DBURL" -c "$Q") || fail "cannot read live counts"; B=$(PSQL -At "$TMPURL" -c "$Q") || fail "cannot read restored counts"
[ -n "$B" ] || fail "restored database has no tables"
if [ "$A" = "$B" ]; then echo "restore: OK, $(echo "$B" | wc -w) tables, row counts match live"; exit 0; fi
diff <(tr ' ' '\n' <<<"$A") <(tr ' ' '\n' <<<"$B") || true
if [ "${STRICT_COUNTS:-1}" = 1 ]; then fail "row counts differ from live (live changed since backup? rerun with STRICT_COUNTS=0)"; fi
echo "restore: OK (restored cleanly; row counts differ from live, STRICT_COUNTS=0)"
