#!/bin/bash
# Local DB backup: pg_dump (custom format) + SHA-256 file. Never prints the connection string.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); BIN=${PG_BIN:-/usr/lib/postgresql/17/bin}
DBURL=${DATABASE_URL:-$(grep '^DATABASE_URL=' "$ROOT/app/.env" | cut -d= -f2-)}
OUT=${BACKUP_DIR:-$ROOT/backups}; mkdir -p "$OUT"; chmod 700 "$OUT"
F="$OUT/thebigideas-$(date +%Y%m%d-%H%M%S).dump"
"$BIN/pg_dump" --format=custom --no-owner --no-privileges --dbname="$DBURL" --file="$F"
chmod 600 "$F"; (cd "$OUT" && sha256sum "$(basename "$F")" > "$(basename "$F").sha256")
echo "backup: $F ($(du -h "$F" | cut -f1)) sha256 $(cut -c1-16 "$F.sha256")…"
