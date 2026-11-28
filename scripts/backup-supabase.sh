#!/bin/bash
# Dump the hosted Supabase database to a folder that is NOT this git repo.
# Uses MIGRATE_DATABASE_URL (direct connection or session pooler, port 5432).
# Never prints the URL. Does not upload anywhere. Copy the .dump and .sha256
# to %USERPROFILE%\Documents\thebigideas-backup and check the hash there.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
BIN=${PG_BIN:-pg_dump}
URL=${MIGRATE_DATABASE_URL:-}
OUT=${BACKUP_DIR:-}

if [ -z "$URL" ]; then echo "backup-supabase: set MIGRATE_DATABASE_URL (direct or session pooler, port 5432)" >&2; exit 1; fi
case "$URL" in
  *":6543"/*|*":6543"?*) echo "backup-supabase: port 6543 is the transaction pooler. Use the direct connection or the session pooler." >&2; exit 1 ;;
esac
if [ -z "$OUT" ]; then echo "backup-supabase: set BACKUP_DIR to a folder outside this repo (on the PC: %USERPROFILE%\\Documents\\thebigideas-backup)" >&2; exit 1; fi

case "$OUT" in
  "$ROOT"|"$ROOT"/*) echo "backup-supabase: BACKUP_DIR is inside the git repo. Refusing." >&2; exit 1 ;;
esac

mkdir -p "$OUT"
chmod 700 "$OUT" || true
TS=$(date +%Y%m%d-%H%M%S)
F="$OUT/thebigideas-$TS.dump"
"$BIN" --no-password --format=custom --no-owner --no-privileges --dbname="$URL" --file="$F" </dev/null
chmod 600 "$F"
(cd "$OUT" && sha256sum "$(basename "$F")" > "$(basename "$F").sha256")
chmod 600 "$F.sha256"
echo "backup-supabase: wrote $(basename "$F") and $(basename "$F").sha256"
echo "Copy both files only to %USERPROFILE%\\Documents\\thebigideas-backup. Do not put them in git, GitHub, or a cloud drive."
