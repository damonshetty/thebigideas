#!/usr/bin/env bash
# Build the offline demo folder (box only). Usage: demo/make-demo.sh <backup.dump> <out-dir>
# - restores the dump into a throwaway postgres:17 container and sanitises it (one demo admin, fresh password,
#   no sessions, preferences or reset/verification tokens), then saves data/thebigideas-demo.dump
# - app + research source from git HEAD (git archive), so only committed code goes in
# - fresh random demo secrets in tbi-demo-app/.env and private/ (never the box's .env, never committed)
# Prints no secrets.
set -euo pipefail
DUMP=$(realpath "$1"); OUT=$(realpath -m "$2"); ROOT=$(cd "$(dirname "$0")/.." && pwd)
export PATH="$ROOT/.node/bin:$PATH"
[ -e "$OUT" ] && { echo "$OUT exists; remove it first"; exit 1; }
APP="$OUT/tbi-demo-app"; mkdir -p "$APP/data" "$APP/db-init" "$APP/src" "$OUT/private" "$OUT/demo" "$OUT/docs"
cp "$ROOT/demo/Dockerfile" "$ROOT/demo/.dockerignore" "$ROOT/demo/docker-compose.yml" "$APP/"
cp "$ROOT/demo/db-init/01-restore.sh" "$APP/db-init/"
cp "$ROOT/demo/start-demo.ps1" "$ROOT/demo/stop-demo.ps1" "$ROOT/demo/reset-demo.ps1" "$ROOT/demo/DEMO-GUIDE.md" "$ROOT/demo/README-DEMO.md" "$OUT/"
cp "$ROOT/docs/incidents/2026-11-16-postgres-package-missing.md" "$ROOT/docs/case-study.md" "$OUT/docs/"
git -C "$ROOT" archive HEAD app research | tar -x -C "$APP/src"
git -C "$ROOT" rev-parse --short HEAD > "$APP/SOURCE-COMMIT.txt"

rnd() { openssl rand -hex "$1"; }
DBPW=$(rnd 24); PSEC=$(rnd 32); ADMPW="Demo-$(rnd 8)"; ADMEMAIL=demo-admin@thebigideas.demo
umask 077
printf 'TBI_DEMO_DB_PASSWORD=%s\nTBI_DEMO_PAYLOAD_SECRET=%s\n' "$DBPW" "$PSEC" > "$APP/.env"
cp "$APP/.env" "$OUT/private/tbi-demo-app.env"
printf 'The Big Ideas offline demo admin (local demo only, not used anywhere else)\nURL:      http://localhost:8090/admin\nEmail:    %s\nPassword: %s\n' "$ADMEMAIL" "$ADMPW" > "$OUT/private/demo-admin.txt"
printf 'PRIVATE. Never share or commit.\n- demo-admin.txt: the demo-only admin login for http://localhost:8090/admin\n- tbi-demo-app.env: the demo database password and PAYLOAD_SECRET (the same file is inside demo/tbi-demo-app.zip as tbi-demo-app/.env)\nThese were freshly generated for the demo. The box .env, live keys and real accounts are NOT in this folder.\n' > "$OUT/private/README-PRIVATE.txt"
umask 022

read -r SALT HASH < <(PW="$ADMPW" node -e 'const c=require("crypto");const s=c.randomBytes(32).toString("hex");console.log(s, "pbkdf2-sha256-v1:"+c.pbkdf2Sync(process.env.PW,s,600000,32,"sha256").toString("hex"))')
C=tbi-make-demo-$$; trap 'docker rm -f $C >/dev/null 2>&1' EXIT
docker run -d --name $C -e POSTGRES_PASSWORD=scratch -e POSTGRES_DB=tbi postgres:17 >/dev/null
for i in $(seq 1 60); do docker exec $C pg_isready -h 127.0.0.1 -q && break; sleep 1; done
docker cp "$DUMP" $C:/tmp/in.dump
docker exec $C pg_restore -U postgres -d tbi --no-owner --no-privileges --exit-on-error /tmp/in.dump
docker exec -i $C psql -U postgres -d tbi -v ON_ERROR_STOP=1 -q -v salt="$SALT" -v hash="$HASH" -v email="$ADMEMAIL" <<'SQL'
BEGIN;
DELETE FROM users_sessions; DELETE FROM payload_preferences_rels; DELETE FROM payload_preferences;
CREATE TEMP TABLE adm AS SELECT min(u.id) AS id FROM users u JOIN users_roles r ON r.parent_id = u.id AND r.value = 'admin';
UPDATE users SET email = CASE WHEN users.id = (SELECT adm.id FROM adm) THEN :'email' ELSE 'demo-user-' || users.id || '@thebigideas.demo' END,
  display_name = CASE WHEN users.id = (SELECT adm.id FROM adm) THEN 'Demo admin' ELSE 'Demo user ' || users.id END,
  salt = :'salt', hash = :'hash', reset_password_token = NULL, reset_password_expiration = NULL, reset_password_requested_at = NULL,
  _verificationtoken = NULL, _verified = true, login_attempts = 0, lock_until = NULL;
COMMIT;
SQL
LEFT=$(docker exec $C psql -U postgres -d tbi -Atc "select count(*) from users where email not like '%@thebigideas.demo'")
[ "$LEFT" = 0 ] || { echo "sanitise check failed"; exit 1; }
docker exec $C pg_dump -U postgres -d tbi -Fc --no-owner --no-privileges -f /tmp/out.dump
docker cp $C:/tmp/out.dump "$APP/data/thebigideas-demo.dump"
echo "users: $(docker exec $C psql -U postgres -d tbi -Atc 'select count(*) from users'), sessions: $(docker exec $C psql -U postgres -d tbi -Atc 'select count(*) from users_sessions'), tables: $(docker exec $C psql -U postgres -d tbi -Atc "select count(*) from information_schema.tables where table_schema='public'")"
echo "source $(basename "$DUMP") -> data/thebigideas-demo.dump (sanitised); source commit $(cat "$APP/SOURCE-COMMIT.txt")"
