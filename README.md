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

## Members, moderation, anti-rigging (round 2)
- Sign-up /signup (age tick, minimum age from TBI_MIN_AGE, default 18, PENDING Damon), email confirm /verify, /login, sign out, /forgot-password -> /reset-password.
- Email goes to a local stub: app/.mail/*.json (nothing is sent).
- Comments: a member's first 3 comments are pre-moderated, then post-moderated. Staff queue at /moderation; every decision is logged in moderation-log.
- Report button on ideas, comments, submission-origin ideas -> reports queue.
- Votes fade (half-life 365 days), need accounts >= 24h old, People's rank shows after 5 ballots, anomaly flags in the queue. Rate limits per user/IP in src/lib/siteConfig.ts.
- Turnstile: stub, off unless TBI_TURNSTILE=on and TURNSTILE_SECRET set.
- Tests: npm test (unit), node scripts/e2e.mjs (full flow; leaves EXAMPLE items; --cleanup removes them), node scripts/screenshots.mjs.
