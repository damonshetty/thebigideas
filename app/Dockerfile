# Production image for Azure App Service Linux (B1) in UK South.
# Not the local demo image in demo/Dockerfile, which must not be deployed.
#
# Build from the repository root:
#   docker build -f app/Dockerfile -t ghcr.io/damonshetty/thebigideas-web:local .
#
# The image includes sharp, onnxruntime-node (Linux x64), the ask-corpus, and
# the baked Xenova/all-MiniLM-L6-v2 model so the site can search without a
# download on first request. Azure / live-model keys are not baked in.
# NEXT_PUBLIC_* values are fixed at build time.

# Node 22 matches the app engines field and CI.
# Digest recorded 30 November 2026 (linux/amd64 and the multi-arch index).
FROM node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb AS deps
WORKDIR /srv/app
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY app/package.json app/package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM deps AS bake
ENV EMBEDDINGS_CACHE_DIR=/srv/app/.cache/transformers \
    EMBEDDINGS_PROVIDER=local \
    EMBEDDINGS_ALLOW_LIVE= \
    EMBEDDINGS_OFFLINE=0 \
    HF_HUB_DISABLE_TELEMETRY=1
COPY app/src/lib/embeddings ./src/lib/embeddings
COPY app/scripts/bake-embeddings-model.mjs ./scripts/bake-embeddings-model.mjs
# Hugging Face only, for the public Apache-2.0 model. No Azure endpoint.
RUN node scripts/bake-embeddings-model.mjs

FROM deps AS build
ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production \
    EMBEDDINGS_CACHE_DIR=/srv/app/.cache/transformers
WORKDIR /srv/app
COPY app/ ./
COPY research/ideas /srv/research/ideas
COPY --from=bake /srv/app/.cache/transformers /srv/app/.cache/transformers
# Public URL and the optional Google measurement ID are baked into the client
# bundle. Leave the measurement ID empty unless Damon has asked for the tag.
ARG NEXT_PUBLIC_SITE_URL=https://thebigideas.org
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID=
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_GA_MEASUREMENT_ID=$NEXT_PUBLIC_GA_MEASUREMENT_ID
# Placeholders only: the build does not open a database.
RUN PAYLOAD_SECRET=build-only-not-secret \
    DATABASE_URL=postgresql://127.0.0.1:1/none \
    npm run build \
 && npm prune --omit=dev --no-audit --no-fund

FROM node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb AS runner
WORKDIR /srv/app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS=--no-deprecation \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    EMBEDDINGS_CACHE_DIR=/srv/app/.cache/transformers \
    EMBEDDINGS_PROVIDER=local \
    EMBEDDINGS_OFFLINE=1 \
    EMBEDDINGS_ALLOW_LIVE= \
    ASK_SOURCES_ALLOW_LIVE= \
    PORTFOLIO_MODE=true \
    HF_HUB_DISABLE_TELEMETRY=1
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /srv/app/.mail \
  && chown -R node:node /srv/app
COPY --from=build --chown=node:node /srv/app/package.json /srv/app/package-lock.json ./
COPY --from=build --chown=node:node /srv/app/node_modules ./node_modules
COPY --from=build --chown=node:node /srv/app/.next ./.next
COPY --from=build --chown=node:node /srv/app/public ./public
COPY --from=build --chown=node:node /srv/app/ask-corpus ./ask-corpus
COPY --from=build --chown=node:node /srv/app/content ./content
COPY --from=build --chown=node:node /srv/app/src ./src
COPY --from=build --chown=node:node /srv/app/next.config.ts ./next.config.ts
COPY --from=bake --chown=node:node /srv/app/.cache/transformers /srv/app/.cache/transformers
USER node
EXPOSE 3000
# Cheap check that does not need the database or the local model. App Service
# also uses /robots.txt as healthCheckPath in the Bicep template.
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/robots.txt').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Azure App Service sets WEBSITES_PORT to this same port. PORT may also be set.
CMD ["sh", "-c", "exec ./node_modules/.bin/next start -H 0.0.0.0 -p ${PORT:-3000}"]
