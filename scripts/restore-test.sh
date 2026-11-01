#!/bin/bash
# Proves a backup is usable: checks SHA-256, restores into a throwaway DB, compares row counts with the live local DB, drops it.
# Usage: scripts/restore-test.sh [backup.dump]   (default: newest in backups/)
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); BIN=${PG_BIN:-/usr/lib/postgresql/17/bin}
DBURL=${DATABASE_URL:-$(grep '^DATABASE_URL=' "$ROOT/app/.env" | cut -d= -f2-)}
F=${1:-$(ls -t "$ROOT"/backups/*.dump | head -1)}
if ! (cd "$(dirname "$F")" && sha256sum --quiet -c "$(basename "$F").sha256"); then echo "sha256: MISMATCH, backup is corrupt or altered"; exit 1; fi; echo "sha256: OK"
TMP="tbi_restore_test_$$"; BASE=${DBURL%/*}; TMPURL="$BASE/$TMP"
psql -q "$DBURL" -c "CREATE DATABASE $TMP" ; trap 'psql -q "$DBURL" -c "DROP DATABASE IF EXISTS $TMP"' EXIT
"$BIN/pg_restore" --no-owner --no-privileges --exit-on-error --dbname="$TMPURL" "$F"
Q="select string_agg(table_name||'='||(xpath('/row/n/text()', query_to_xml('select count(*) n from public.'||quote_ident(table_name), false, true, '')))[1]::text, ' ' order by table_name) from information_schema.tables where table_schema='public' and table_type='BASE TABLE' and table_name <> 'rate_limit_events'"
A=$(psql -At "$DBURL" -c "$Q"); B=$(psql -At "$TMPURL" -c "$Q")
if [ "$A" = "$B" ]; then echo "restore: OK, $(echo "$B" | wc -w) tables, row counts match live"; else echo "restore: MISMATCH (live changed since backup?)"; diff <(tr ' ' '\n' <<<"$A") <(tr ' ' '\n' <<<"$B") || true; exit 1; fi
