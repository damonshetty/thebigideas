# thebigideas.org: LOCAL build (private preview, not deployed)
Plan: PLAN.md. App: app/. Screenshots: screenshots/.

## Run (on the box)
    cd /workspace/thebigideas
    export PATH=$PWD/.node/bin:$PATH            # Node 24 (Payload needs >=22), local to this folder
    /usr/lib/postgresql/17/bin/pg_ctl -D .pgdata/data -o "-p 5544 -k /tmp -c listen_addresses=127.0.0.1" -l .pgdata/log start
    cd app && npm run build && npx next start -p 3210     # or: npm run dev -- -p 3210
    open http://localhost:3210  (admin: /admin, credentials in app/.local-admin-credentials, chmod 600)
    npm test                 # scoring engine tests
    npm run seed             # idempotent: admin, 10 categories, method v0.1 (draft), 3 EXAMPLE ideas
    node scripts/screenshots.mjs   # UA contains "bot" so never counted
Postgres is a private cluster in .pgdata (port 5544), standing in for Supabase. Schema is auto-pushed by Payload in dev; generate migrations before any real deploy.
