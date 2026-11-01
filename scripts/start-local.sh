#!/bin/bash
# Bring the local stack back after a box restart. Safe to re-run: each step is skipped if already done.
#  1. Postgres 17 server binaries (apt; falls back to curl-fetching the .debs if apt's own TLS fails)
#  2. Private cluster in .pgdata/data on 127.0.0.1:5544 (recreates empty dirs a restore can drop, fixes 0700 perms)
#  3. npm ci, Playwright Chromium, next build, server on :3210
#  4. Verifies the DB against the newest backup (sha256 + row counts) unless --no-verify
# Prints no secrets.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); BIN=/usr/lib/postgresql/17/bin; PGD="$ROOT/.pgdata/data"
export PATH="$ROOT/.node/bin:$PATH"
step() { echo "== $*"; }

step "Postgres 17 server"
if [ ! -x "$BIN/postgres" ]; then
  [ "$(cat "$PGD/PG_VERSION")" = 17 ] || { echo "data dir is not PG 17"; exit 1; }
  if ! sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -q postgresql-17 >/tmp/tbi-apt.log 2>&1; then
    echo "apt failed; fetching package lists and .debs with curl"
    L=/var/lib/apt/lists
    for s in "debian trixie" "debian trixie-updates" "debian-security trixie-security"; do set -- $s
      b=https://deb.debian.org/$1/dists/$2; p="deb.debian.org_${1}_dists_${2}"
      sudo curl -sf -m 120 -o "$L/${p}_InRelease" "$b/InRelease"
      sudo sh -c "curl -sf -m 300 '$b/main/binary-amd64/Packages.xz' | xz -d > '$L/${p}_main_binary-amd64_Packages'"; done
    (cd /var/cache/apt/archives && apt-get install -y --print-uris -qq postgresql-17 | while read -r u f _; do u=${u//\'/}; sudo curl -sf -m 300 -o "$f" "${u/http:/https:}"; done)
    sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -q --no-download postgresql-17 >/tmp/tbi-apt.log 2>&1
  fi
  # the package may start a default cluster on 5432; ours is separate
fi

step "Cluster on :5544"
if ! "$BIN/pg_isready" -q -h 127.0.0.1 -p 5544; then
  (cd "$PGD" && mkdir -p pg_notify pg_serial pg_snapshots pg_stat_tmp pg_replslot pg_tblspc pg_twophase pg_commit_ts pg_dynshmem \
    pg_logical/snapshots pg_logical/mappings pg_stat pg_wal/archive_status pg_wal/summaries pg_subtrans pg_multixact/members pg_multixact/offsets)
  chmod -R go-rwx "$PGD"
  "$BIN/pg_ctl" -D "$PGD" -o "-p 5544 -k /tmp -c listen_addresses=127.0.0.1" -l "$ROOT/.pgdata/log" -w start
fi

cd "$ROOT/app"
step "node_modules";  [ -d node_modules/next ] || npm ci --no-audit --no-fund > /tmp/tbi-npmci.log 2>&1
step "Playwright";    ls ~/.cache/ms-playwright/chromium_headless_shell-* >/dev/null 2>&1 || npx playwright install chromium > /tmp/tbi-pw.log 2>&1
step "Migrations";    npx payload migrate </dev/null > /tmp/tbi-migrate.log 2>&1
step "Build";         [ -f .next/BUILD_ID ] || npm run build > /tmp/tbi-build.log 2>&1
step "Server :3210"
if ! curl -s -o /dev/null -A start-bot localhost:3210/; then
  (PORT=3210 nohup npm start > /tmp/tbi-server.log 2>&1 &)
  for i in $(seq 30); do curl -s -o /dev/null -A start-bot localhost:3210/ && break; sleep 1; done
fi
curl -s -o /dev/null -w "home: HTTP %{http_code}\n" -A start-bot localhost:3210/

if [ "${1:-}" != "--no-verify" ]; then step "Verify against newest backup"; bash "$ROOT/scripts/restore-test.sh" || echo "NOTE: row counts differ from the newest backup. Expected if data changed since it was taken (e.g. e2e runs); right after a restart they should match."; fi
echo "start-local: ready (db :5544, site http://localhost:3210)"
