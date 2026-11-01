#!/bin/bash
# Local DB backup: pg_dump (custom format) + <dump>.sha256 beside it. Keeps the newest $KEEP (default 14) dumps.
# Never prints the connection string. Unattended-safe: no prompts; non-zero exit on any failure.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); BIN=${PG_BIN:-/usr/lib/postgresql/17/bin}; KEEP=${KEEP:-14}
DBURL=${DATABASE_URL:-$(grep '^DATABASE_URL=' "$ROOT/app/.env" | cut -d= -f2-)}
OUT=${BACKUP_DIR:-$ROOT/backups}; mkdir -p "$OUT"; chmod 700 "$OUT"
export PGCONNECT_TIMEOUT=10
F="$OUT/thebigideas-$(date +%Y%m%d-%H%M%S).dump"
"$BIN/pg_dump" --no-password --format=custom --no-owner --no-privileges --dbname="$DBURL" --file="$F" </dev/null
chmod 600 "$F"; (cd "$OUT" && sha256sum "$(basename "$F")" > "$(basename "$F").sha256"); chmod 600 "$F.sha256"
# Rotation: newest $KEEP dumps by name (timestamped), each removed together with its .sha256.
mapfile -t OLD < <(ls -1 "$OUT"/thebigideas-*.dump 2>/dev/null | sort -r | tail -n +$((KEEP + 1)))
for o in "${OLD[@]}"; do rm -f -- "$o" "$o.sha256"; done
# Orphan .sha256 files (dump already gone)
for s in "$OUT"/thebigideas-*.dump.sha256; do [ -e "$s" ] && [ ! -e "${s%.sha256}" ] && rm -f -- "$s"; done
echo "backup: $F ($(du -h "$F" | cut -f1)) sha256 $(cut -d' ' -f1 "$F.sha256"); kept $(ls -1 "$OUT"/thebigideas-*.dump | wc -l) of max $KEEP, removed ${#OLD[@]}"
