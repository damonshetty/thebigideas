#!/bin/bash
# Local backup: pg_dump (custom format) + a tarball of research/ (idea records live outside the database) + sha256 files beside each.
# Keeps the newest $KEEP (default 14) of each kind plus every file not yet verified on Damon's PC.
# Never prints the connection string. Unattended-safe: no prompts; non-zero exit on any failure.
# Skip-if-unchanged (Damon, 10 Nov 2026): if the database contents and research/ files match the
# fingerprint saved by the previous run, do not write another identical copy.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); BIN=${PG_BIN:-/usr/lib/postgresql/17/bin}; KEEP=${KEEP:-14}
DBURL=${DATABASE_URL:-$(grep '^DATABASE_URL=' "$ROOT/app/.env" | cut -d= -f2-)}
OUT=${BACKUP_DIR:-$ROOT/backups}; mkdir -p "$OUT"; chmod 700 "$OUT"
export PGCONNECT_TIMEOUT=10

# Fingerprint: ordered content hash of each public table (stable; not heap-order
# dependent) plus a sha256 of research/ file contents in sorted order.
# Excludes busy operational tables that change without new idea/research data.
FP_FILE="$OUT/last-fingerprint.txt"
compute_fingerprint() {
  local db_hash res_hash tmp tables t
  tmp=$(mktemp)
  tables=$("$BIN/psql" --no-password -X -At -v ON_ERROR_STOP=1 --dbname="$DBURL" </dev/null -c \
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' AND table_name NOT IN ('rate_limit_events','page_hits','users_sessions') ORDER BY table_name") || {
    echo "backup: FAILED: cannot list tables for fingerprint" >&2
    rm -f "$tmp"
    exit 1
  }
  : > "$tmp"
  while IFS= read -r t; do
    [ -n "$t" ] || continue
    case "$t" in
      *[!a-zA-Z0-9_]*) echo "backup: FAILED: unexpected table name" >&2; rm -f "$tmp"; exit 1 ;;
    esac
    "$BIN/psql" --no-password -X -At -v ON_ERROR_STOP=1 --dbname="$DBURL" </dev/null -c \
      "SELECT '${t}' || '=' || count(*) || ' ' || md5(coalesce(string_agg(q::text, E'\\n' ORDER BY q::text), '')) FROM public.${t} q" >> "$tmp" || {
      echo "backup: FAILED: cannot fingerprint table ${t}" >&2
      rm -f "$tmp"
      exit 1
    }
  done <<< "$tables"
  db_hash=$(sha256sum "$tmp" | awk '{print $1}')
  rm -f "$tmp"
  res_hash=$(cd "$ROOT" && find research -type f -print0 | sort -z | xargs -0 -r sha256sum | sha256sum | awk '{print $1}')
  printf 'db:%s\nresearch:%s\n' "$db_hash" "$res_hash"
}
NEW_FP=$(compute_fingerprint)
if [ -f "$FP_FILE" ] && [ "$(cat "$FP_FILE")" = "$NEW_FP" ]; then
  echo "backup: unchanged since last backup (database and research records), skipped"
  exit 0
fi

TS=$(date +%Y%m%d-%H%M%S)
F="$OUT/thebigideas-$TS.dump"
"$BIN/pg_dump" --no-password --format=custom --no-owner --no-privileges --dbname="$DBURL" --file="$F" </dev/null
chmod 600 "$F"; (cd "$OUT" && sha256sum "$(basename "$F")" > "$(basename "$F").sha256"); chmod 600 "$F.sha256"
# Idea records and other research files are not inside Postgres, so they are packed beside the dump.
RES="$OUT/thebigideas-research-$TS.tar.gz"
tar -czf "$RES" -C "$ROOT" research
chmod 600 "$RES"; (cd "$OUT" && sha256sum "$(basename "$RES")" > "$(basename "$RES").sha256"); chmod 600 "$RES.sha256"
# Rotation (Damon, 2 Nov 2026): keep the newest $KEEP files plus EVERY file not yet copied to and
# hash-verified on Damon's PC. Only names listed in copied-to-pc.txt may be removed beyond the newest $KEEP.
# When a pair is copied to the PC, list both the dump and the matching research tarball.
COPIED="$OUT/copied-to-pc.txt"; touch "$COPIED"; chmod 600 "$COPIED"
rotate() {
  local prefix="$1" ext="$2"
  local cand=() old=()
  mapfile -t cand < <(ls -1 "$OUT"/$prefix-*.$ext 2>/dev/null | sort -r | tail -n +$((KEEP + 1)))
  for o in "${cand[@]}"; do grep -qxF -- "$(basename "$o")" "$COPIED" && old+=("$o"); done
  for o in "${old[@]}"; do rm -f -- "$o" "$o.sha256"; done
  local s
  for s in "$OUT"/$prefix-*.$ext.sha256; do [ -e "$s" ] && [ ! -e "${s%.sha256}" ] && rm -f -- "$s"; done
  echo ${#old[@]}
}
REMOVED_D=$(rotate thebigideas dump)
REMOVED_R=$(rotate thebigideas-research tar.gz)
printf '%s\n' "$NEW_FP" > "$FP_FILE"
chmod 600 "$FP_FILE"
echo "backup: $F ($(du -h "$F" | cut -f1)) sha256 $(cut -d' ' -f1 "$F.sha256"); research $RES ($(du -h "$RES" | cut -f1)) sha256 $(cut -d' ' -f1 "$RES.sha256"); kept dumps $(ls -1 "$OUT"/thebigideas-*.dump | wc -l) (newest $KEEP + uncopied, removed $REMOVED_D PC-verified); kept research tarballs $(ls -1 "$OUT"/thebigideas-research-*.tar.gz 2>/dev/null | wc -l) (removed $REMOVED_R PC-verified)"
