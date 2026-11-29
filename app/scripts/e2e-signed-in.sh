#!/usr/bin/env bash
# Signed-in browser checks. Starts a throwaway Postgres container unless CI already did.
# Never reads app/.env. Never uses the database on port 5544.
set -euo pipefail
cd "$(dirname "$0")/.."

APP_PORT=3310
PORTFOLIO_PORT=3311
DB_PORT=54329
CONTAINER=tbi-e2e-pg

if [[ ! -d node_modules/@playwright/test ]]; then
  npm ci --no-audit --no-fund
fi

port_busy() { ss -ltn "( sport = :$1 )" | grep -q ":$1"; }

for p in "$APP_PORT" "$PORTFOLIO_PORT"; do
  if port_busy "$p"; then
    echo "Refusing to run: port ${p} is already in use. These checks use ${APP_PORT} and ${PORTFOLIO_PORT}, not the preview on 3210." >&2
    exit 1
  fi
done

STARTED_DB=0
cleanup() {
  local status=$?
  if [[ "$STARTED_DB" == 1 ]]; then
    "${DOCKER[@]}" rm -f "$CONTAINER" >/dev/null 2>&1 || true
  fi
  rm -f "${TBI_E2E_CREDENTIALS:-/tmp/tbi-e2e-credentials.json}"
  exit "$status"
}
trap cleanup EXIT

if [[ "${TBI_E2E_EXTERNAL_DB:-}" == "1" ]]; then
  if [[ -z "${DATABASE_URL:-}" || "${TBI_E2E_THROWAY:-}" != "1" ]]; then
    echo "Refusing to run: the external database was not marked as a throwaway container." >&2
    exit 1
  fi
else
  if [[ -n "${DATABASE_URL:-}" ]]; then
    echo "Refusing to run: DATABASE_URL is already set. Unset it and run this script again. It starts a temporary database and will not use one you have already chosen." >&2
    exit 1
  fi
  if port_busy "$DB_PORT"; then
    echo "Refusing to run: port ${DB_PORT} is already in use, so a throwaway database cannot be started safely." >&2
    exit 1
  fi
  if docker info >/dev/null 2>&1; then
    DOCKER=(docker)
  elif sudo docker info >/dev/null 2>&1; then
    DOCKER=(sudo docker)
  else
    echo "Docker is not running. Install Docker Desktop, start it, and run this script again." >&2
    exit 1
  fi
  STARTED_DB=1
  "${DOCKER[@]}" rm -f "$CONTAINER" >/dev/null 2>&1 || true
  "${DOCKER[@]}" run -d --name "$CONTAINER" \
    -e POSTGRES_USER=postgres \
    -e POSTGRES_HOST_AUTH_METHOD=trust \
    -e POSTGRES_DB=tbi_e2e \
    -p "127.0.0.1:${DB_PORT}:5432" \
    pgvector/pgvector:pg17 >/dev/null
  ready=0
  for _ in $(seq 1 60); do
    if "${DOCKER[@]}" exec "$CONTAINER" pg_isready -U postgres -d tbi_e2e >/dev/null 2>&1; then ready=1; break; fi
    sleep 1
  done
  if [[ "$ready" != 1 ]]; then
    echo "The temporary database did not start." >&2
    exit 1
  fi
  export DATABASE_URL="postgresql://postgres@127.0.0.1:${DB_PORT}/tbi_e2e?sslmode=disable"
  export TBI_E2E_THROWAY=1
fi

if [[ -z "${PAYLOAD_SECRET:-}" ]]; then
  PAYLOAD_SECRET=$(openssl rand -base64 32)
  export PAYLOAD_SECRET
fi
export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-http://localhost:3310}"
export NEXT_PUBLIC_GA_MEASUREMENT_ID="${NEXT_PUBLIC_GA_MEASUREMENT_ID:-}"
export NEXT_PUBLIC_TURNSTILE_SITE_KEY="${NEXT_PUBLIC_TURNSTILE_SITE_KEY:-}"
export TBI_E2E_BASE_URL="${TBI_E2E_BASE_URL:-http://localhost:${APP_PORT}}"
export TBI_E2E_PORTFOLIO_URL="${TBI_E2E_PORTFOLIO_URL:-http://localhost:${PORTFOLIO_PORT}}"
unset EMBEDDINGS_PROVIDER AZURE_OPENAI_EMBEDDINGS_API_KEY AZURE_OPENAI_API_KEY || true

node --import tsx/esm e2e/throwaway-db.ts
# Migrate and seed before Next starts. Playwright boots the server before its own setup hook.
node --import tsx/esm e2e/global-setup.ts
npx playwright install --with-deps chromium
npm run build
npm run test:e2e
