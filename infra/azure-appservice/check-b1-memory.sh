#!/usr/bin/env bash
# Local memory check against the Azure App Service B1 limit (1.75 GiB).
# Builds the production image if needed, starts a throwaway Postgres on
# localhost, starts the app with a 1750m cap, hits the home page and search
# (which loads the local model), and records peak RSS.
# Does not sign in to Azure or GHCR, and does not spend money.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
IMAGE="${TBI_WEB_IMAGE:-thebigideas-web:memory-check}"
LIMIT_MB=1750
APP_PORT="${TBI_MEMORY_PORT:-13000}"
DB_PORT="${TBI_MEMORY_DB_PORT:-15544}"
OUT="${TBI_MEMORY_REPORT:-$ROOT/infra/azure-appservice/memory-check-last.txt}"

docker_cmd() {
  if docker info >/dev/null 2>&1; then
    docker "$@"
  elif sudo -n docker info >/dev/null 2>&1; then
    sudo -n docker "$@"
  else
    echo "check-b1-memory.sh: docker is not available." >&2
    exit 1
  fi
}

cleanup() {
  docker_cmd rm -f tbi-b1-mem-app tbi-b1-mem-db >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "check-b1-memory.sh: building $IMAGE (this can take several minutes)..."
docker_cmd build -f "$ROOT/app/Dockerfile" -t "$IMAGE" "$ROOT"

cleanup
DB_PASSWORD="memory-check-only"
docker_cmd run -d --name tbi-b1-mem-db \
  -e POSTGRES_DB=tbi -e POSTGRES_USER=tbi -e POSTGRES_PASSWORD="$DB_PASSWORD" \
  -p "127.0.0.1:${DB_PORT}:5432" \
  pgvector/pgvector:pg17 >/dev/null

echo "check-b1-memory.sh: waiting for Postgres..."
ready=0
for _ in $(seq 1 60); do
  if docker_cmd exec tbi-b1-mem-db pg_isready -U tbi -d tbi >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 2
done
if [[ "$ready" != 1 ]]; then
  echo "check-b1-memory.sh: Postgres did not become ready." >&2
  exit 1
fi

# Same as Damon's PC step: apply Payload migrations against this database
# before hitting pages. The production image does not run migrate on boot.
echo "check-b1-memory.sh: applying Payload migrations from the host app..."
if [[ ! -x "$ROOT/app/node_modules/.bin/payload" ]]; then
  echo "check-b1-memory.sh: installing app dependencies so payload migrate can run..."
  (cd "$ROOT/app" && npm ci --no-audit --no-fund)
fi
(
  cd "$ROOT/app"
  PAYLOAD_SECRET="memory-check-only-not-a-real-secret" \
  DATABASE_URL="postgresql://tbi:${DB_PASSWORD}@127.0.0.1:${DB_PORT}/tbi" \
  NEXT_PUBLIC_SITE_URL="http://127.0.0.1:${APP_PORT}" \
  npm run payload -- migrate
)

# Search skips the local model when the embeddings table is empty. One dummy
# row is enough for /search to load ONNX, which is the memory we need to measure.
echo "check-b1-memory.sh: inserting a dummy embedding so search loads the model..."
docker_cmd exec -e PGPASSWORD="$DB_PASSWORD" tbi-b1-mem-db \
  psql -U tbi -d tbi -v ON_ERROR_STOP=1 -c \
  "INSERT INTO search_embeddings (kind, doc_id, slug, title, body, content_hash, model, embedding)
   VALUES (
     'idea',
     'memory-check',
     'memory-check',
     'Memory check',
     '',
     'memory-check',
     'Xenova/all-MiniLM-L6-v2',
     (('[' || array_to_string(array_fill(0::double precision, ARRAY[384]), ',') || ']')::vector)
   );" >/dev/null

# Host networking plus 127.0.0.1 means the app treats Postgres as local and
# does not demand SSL, which this throwaway server does not offer.
docker_cmd run -d --name tbi-b1-mem-app --network host \
  --memory="${LIMIT_MB}m" --memory-swap="${LIMIT_MB}m" --pids-limit=256 \
  -e DATABASE_URL="postgresql://tbi:${DB_PASSWORD}@127.0.0.1:${DB_PORT}/tbi" \
  -e PAYLOAD_SECRET="memory-check-only-not-a-real-secret" \
  -e PORTFOLIO_MODE=true \
  -e PORT="$APP_PORT" \
  -e NEXT_PUBLIC_SITE_URL="http://127.0.0.1:${APP_PORT}" \
  -e TBI_CLIENT_IP_HEADER=x-forwarded-for \
  "$IMAGE" >/dev/null

echo "check-b1-memory.sh: waiting for the app..."
ok=0
for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null --max-time 5 "http://127.0.0.1:${APP_PORT}/" 2>/dev/null; then
    ok=1
    break
  fi
  if ! docker_cmd ps --filter name=tbi-b1-mem-app --filter status=running -q | grep -q .; then
    echo "check-b1-memory.sh: the container stopped. Last logs:" >&2
    docker_cmd logs --tail 80 tbi-b1-mem-app >&2 || true
    exit 1
  fi
  sleep 3
done
if [[ "$ok" != 1 ]]; then
  echo "check-b1-memory.sh: the home page did not respond in time. Last logs:" >&2
  docker_cmd logs --tail 80 tbi-b1-mem-app >&2 || true
  exit 1
fi

echo "check-b1-memory.sh: hitting /search so the process loads the local model..."
search_ok=0
search_code=""
for _ in $(seq 1 12); do
  search_code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 60 "http://127.0.0.1:${APP_PORT}/search?q=vaccine" || true)"
  if [[ "$search_code" == 200 ]]; then
    search_ok=1
    break
  fi
  if ! docker_cmd ps --filter name=tbi-b1-mem-app --filter status=running -q | grep -q .; then
    echo "check-b1-memory.sh: the container stopped during search. Last logs:" >&2
    docker_cmd logs --tail 80 tbi-b1-mem-app >&2 || true
    exit 1
  fi
  sleep 3
done
if [[ "$search_ok" != 1 ]]; then
  echo "check-b1-memory.sh: /search did not return 200 (last HTTP ${search_code:-none}). Last logs:" >&2
  docker_cmd logs --tail 80 tbi-b1-mem-app >&2 || true
  exit 1
fi
curl -fsS -o /dev/null --max-time 15 "http://127.0.0.1:${APP_PORT}/" || true
sleep 2

# Sample a few times after the model is in memory and keep the highest usage.
usage=""
peak_mib=0
peak_usage=""
for _ in 1 2 3 4 5; do
  sample="$(docker_cmd stats --no-stream --format '{{.MemUsage}}' tbi-b1-mem-app)"
  mib="$(python3 -c "import re,sys; s=sys.argv[1].split('/',1)[0].strip(); m=re.match(r'([0-9.]+)([MiGi]+)', s);
v=float(m.group(1)); u=m.group(2); print(v*1024 if u.startswith('Gi') else v)" "$sample")"
  if python3 -c "import sys; sys.exit(0 if float(sys.argv[1])>float(sys.argv[2]) else 1)" "$mib" "$peak_mib"; then
    peak_mib="$mib"
    peak_usage="$sample"
  fi
  usage="$sample"
  sleep 1
done
usage="$peak_usage"
status="$(docker_cmd inspect -f '{{.State.Status}} {{.State.OOMKilled}}' tbi-b1-mem-app)"
size="$(docker_cmd image inspect -f '{{.Size}}' "$IMAGE")"
size_mb="$(python3 -c "print(round($size/1024/1024, 1))")"

{
  echo "B1 memory check"
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "image: $IMAGE"
  echo "image_size_bytes: $size"
  echo "image_size_mb: $size_mb"
  echo "memory_limit_mb: $LIMIT_MB"
  echo "search_http: $search_code"
  echo "model_probe: dummy embedding row present; /search returned 200"
  echo "docker_stats_memusage_peak: $usage"
  echo "container_status_oomkilled: $status"
} | tee "$OUT"

if [[ "$status" == *true ]]; then
  echo "check-b1-memory.sh: the container was killed for being out of memory. B1 may be too small." >&2
  exit 1
fi
echo "check-b1-memory.sh: finished. The app stayed within the 1.75 GiB cap during this check."
