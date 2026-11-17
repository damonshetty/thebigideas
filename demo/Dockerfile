# The Big Ideas offline demo image (local only, never deploy). Built by docker compose from tbi-demo-app/.
FROM node:24-bookworm-slim
ENV NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production
WORKDIR /srv/app
COPY src/app/package.json src/app/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY src/app/ ./
COPY src/research/ /srv/research/
# NEXT_PUBLIC_* is baked in at build time. Build-only placeholders: no database is contacted during the build.
ARG NEXT_PUBLIC_SITE_URL=http://localhost:8090
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
RUN PAYLOAD_SECRET=build-only-not-secret DATABASE_URL=postgresql://build:build@127.0.0.1:1/none npm run build \
 && mkdir -p .mail && chown -R node:node /srv/app/.mail /srv/app/.next
USER node
EXPOSE 3000
CMD ["npm", "start"]
