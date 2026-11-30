# thebigideas.org: LOCAL build (private preview, not deployed)

The chosen live hosting plan (not applied yet) is Azure App Service B1 Linux in UK South with a free Supabase database. Steps: [docs/deploy-azure-appservice.md](docs/deploy-azure-appservice.md).
A public reference site that ranks humanity's big ideas in two ways: an evidence-based **Big Ideas Score**, worked out from human-confirmed, sourced facts using a published and versioned method (v0.1, trial), and a separate, opinion-based **People's rank** from member votes. It is built with Next.js 16, Payload CMS v3 and PostgreSQL, a local cluster standing in for Supabase.

**For recruiters and hiring managers:** read [docs/case-study.md](docs/case-study.md). It covers the architecture, the scoring method, the sourcing pipeline, the tests, the reviewer loop, the UK compliance work and the backups, and marks what is still planned.

Plan: PLAN.md. App: app/. Screenshots: screenshots/.

## Portfolio mode (`PORTFOLIO_MODE=true`, off by default)
Turns the site into a read-only showcase. The flag is read when each request is handled, so you only need to restart, not rebuild:
`cd app && PORTFOLIO_MODE=true scripts/serve.sh restart`. To go back to normal: `env -u PORTFOLIO_MODE scripts/serve.sh restart`.

When it is on:
- **Only confirmed content is shown.** An idea must be published, must not be an EXAMPLE, and must have at least one confirmed official, primary or secondary fact. Only confirmed facts on those ideas are shown. This applies to the pages, search and the REST/GraphQL API, for everyone including staff. Comments and arguments are hidden. With nothing confirmed yet, the lists show an honest empty state and a banner explains why.
- **Interaction is off.** Sign-up, sign-in, voting, comments, arguments, submissions, fact suggestions, reports and moderation are switched off. The controls are hidden and those pages show a notice. `src/proxy.ts` and each action route refuse posts with a polite 403: JSON for API calls, a small noindex page for forms. Every non-GET `/api` call is refused except logout, so admin sign-in is off too; turn the flag off to do staff work. Reading pages still works.
- **noindex is unchanged.** It stays on either way.

Code is in `app/src/lib/portfolio.ts`; tests are in `app/tests/portfolio.test.ts` and cover the flag both on and off.

## Ask the sources

Questions are answered only from quotations already stored in `research/ideas/*.json`. Each answer cites the page and the quotation. If the quotations do not support the claim, the tool refuses. It does not invent facts and it does not change a score. The page is `/ask` (also linked from an idea page). It uses a normal address-bar form, so it works while portfolio mode is refusing other posts.

The offline path is the default. It does not call a model and it does not need a key. CI runs that path only.

```
node app/src/lib/askSources/eval/run.mjs          # golden set, controls and red-team; fails the process on a safety miss
cd app && npm run test:ask-sources                # same gate
cd app && npm test                                # includes app/tests/ask-sources.test.ts once dependencies are installed
```

How the attacks are judged is written for Damon in [docs/ask-the-sources-attacks.md](docs/ask-the-sources-attacks.md). The GitHub gates, the 100% bar, and the check names to mark as required are in [docs/ci-gates.md](docs/ci-gates.md).

**Prompt guard (C# / .NET 8).** `libs/PromptGuard/` screens a question or a retrieved passage for hidden instructions. The MCP `ask` tool runs it before the Node check. It can only add a refusal. The note for Damon is [docs/prompt-guard.md](docs/prompt-guard.md).

```
dotnet test libs/PromptGuard.Tests/TheBigIdeas.PromptGuard.Tests.csproj -c Release
```

Staff see totals, refusals, speed, faithfulness, estimated cost and the eval scores on `/data-quality`. What each number means, and how to turn Azure Monitor on later: [docs/ai-quality-dashboard.md](docs/ai-quality-dashboard.md).

A separate local timeline, for one question moving through the site and the assistant tool, can be shown in the Aspire dashboard on this machine. It is off until you set an address. No account and no key. Plain English: [docs/tracing.md](docs/tracing.md).

To start the database, the website, the assistant tool, and that timeline with one command: [docs/aspire-apphost.md](docs/aspire-apphost.md).

**MCP server (stdio, local).** C# / .NET 8, official `ModelContextProtocol` SDK, tools `search_ideas`, `get_idea` and `ask`. It screens the question with the prompt guard, then calls the same Node engine and forces the offline path, so the server process does not spend on a live model. Needs Node on `PATH` and the .NET 8 SDK.

```
dotnet run --project mcp/AskSources.Mcp -- --self-test
dotnet run --project mcp/AskSources.Mcp
```

Point a local MCP client at that command with working directory the repo root. If the binary cannot see the repo, set `ASK_SOURCES_ROOT` to the repo root. Do not put secrets on the command line.

**Optional Azure OpenAI, later, not for the demo.** Leave it unset. Portfolio mode stays offline even if these are present, unless `ASK_SOURCES_ALLOW_LIVE` is also exactly `true`. Placeholders are in `app/.env.example`. Never commit a real key.

- `ASK_SOURCES_PROVIDER=azure` (anything else, including unset, is the offline path)
- `AZURE_OPENAI_ENDPOINT` such as `https://YOUR_RESOURCE.openai.azure.com`
- `AZURE_OPENAI_API_KEY`
- `AZURE_OPENAI_DEPLOYMENT`
- `AZURE_OPENAI_API_VERSION` (optional, default `2024-10-21`)
- `ASK_SOURCES_ALLOW_LIVE=true` to allow that live call while `PORTFOLIO_MODE=true`

The live model is only allowed to choose passage ids. The words shown are still the stored quotations. If the reply does not match those quotations, it is dropped and the user gets a refusal.

## Meaning-based search

Search still finds close spellings and other names. "Jabs" is a saved name for smallpox vaccination. Meaning search uses a small free model on this machine, and it only joins in when the match is close enough. The line, and why gibberish such as "zzqqxx" shows nothing, is in [docs/search-cutoff.md](docs/search-cutoff.md). Nothing is sent to a paid API unless the Azure switch in `app/.env.example` is turned on, and that switch is off. Plain English, the scores, and how to rerun it: [docs/meaning-based-search.md](docs/meaning-based-search.md).

```
cd app && npm run embeddings:reindex     # local database on port 5544 only; skips text that has not changed
cd app && npm run embeddings:eval        # needs DATABASE_URL pointing at a local Postgres with pgvector
```

## Smart submissions

The New Ideas form can warn about a near-duplicate, a missing one-line summary or a missing problem, and it can suggest a category. A second check marks possible spam, personal details, harmful content or text that tries to instruct the software. None of this publishes an idea or rejects it. A moderator decides. The checks run on this machine. Plain English, retention, and the choices: [docs/smart-submissions.md](docs/smart-submissions.md).

```
cd app && node --import tsx --test tests/smart-submissions.test.ts
cd app && npm run submissions:eval
```

## After a box restart
    bash scripts/start-local.sh      # reinstalls Postgres 17 server if missing, starts the cluster on :5544,
                                     # npm ci, Playwright, migrations, build, server on :3210, then checks the DB
                                     # against the newest backup (sha256 + row counts). --no-verify skips the check.
A restart can drop the server binaries, node_modules, .next and the empty Postgres directories; .pgdata/data survives.
The script is idempotent; logs go to /tmp/tbi-*.log.

## Run (on the box)
    cd /workspace/thebigideas
    export PATH=$PWD/.node/bin:$PATH            # Node 24 (Payload needs >=22), local to this folder
    /usr/lib/postgresql/17/bin/pg_ctl -D .pgdata/data -o "-p 5544 -k /tmp -c listen_addresses=127.0.0.1" -l .pgdata/log start
    cd app && scripts/serve.sh build && scripts/serve.sh restart   # always build with serve.sh build (pauses the keep-alive); a rebuild only goes live after serve.sh restart
    open http://localhost:3210  (admin: /admin, credentials in app/.local-admin-credentials, chmod 600)
    npm test                 # scoring engine tests
    npm run seed             # idempotent: admin, 10 categories, method v0.1 (draft), 3 EXAMPLE ideas
    node scripts/screenshots.mjs   # UA contains "bot" so never counted
Postgres is a private cluster in .pgdata (port 5544), standing in for Supabase. Schema is auto-pushed by Payload in dev; generate migrations before any real deploy.

## Members, moderation, anti-rigging (round 2)
- Sign-up /signup (age tick, minimum age 13 from TBI_MIN_AGE; age band 13-17 or 18+), email confirm /verify, /login, sign out, /forgot-password -> /reset-password.
- Email goes to a local stub: app/.mail/*.json (nothing is sent).
- Comments: a member's first 3 comments are pre-moderated, then post-moderated. Staff queue at /moderation; every decision is logged in moderation-log.
- Report button on ideas, comments, submission-origin ideas -> reports queue.
- Votes fade (half-life 365 days), need accounts >= 24h old, People's rank shows after 5 ballots, anomaly flags in the queue. Rate limits per user/IP in src/lib/siteConfig.ts.
- Turnstile: stub, off unless TBI_TURNSTILE=on and TURNSTILE_SECRET set.
- Tests (run from `app/`): `npm test` (unit), `E2E_ALLOW=1 node scripts/e2e.mjs` (opt-in required; refuses unless the DB is local on port 5544 and the app is local on port 3210; full flow against the local server; leaves EXAMPLE items for screenshots), `E2E_ALLOW=1 node scripts/e2e.mjs --cleanup` (removes only test-tagged rows: test users `example-member/minor@example.test` and `[x]example-acct-*@example.test` and what they created, EXAMPLE reports, matching moderation-log rows, rate-limit keys for 10.x test IPs; never page_hits or other audit rows; refuses NODE_ENV=production or a non-local DB), `node scripts/screenshots.mjs`.
- Rate-limit clean-up: idle keys older than 24 h are pruned automatically at most once an hour per server process; for a fixed schedule run `npm run prune:ratelimits` from cron, e.g. `17 * * * * cd /path/app && npm run prune:ratelimits`.
- Fact-suggestion retention (Damon, 6 Nov 2026): suggestions kept as a lead or rejected are deleted 12 months after that decision (pending never purged; account deletion removes them sooner). The app runs the purge at most once a day when traffic hits a rate limit; for a fixed schedule run `npm run prune:fact-corrections` from cron, e.g. `23 3 * * * cd /path/app && npm run prune:fact-corrections`. Change months via `TBI_FACT_CORRECTION_RETENTION_MONTHS` or `siteConfig.factCorrectionRetentionMonths`.

## Bot check (Cloudflare Turnstile)
Off locally. To try it with Cloudflare's public **test keys** (no account needed):
```
NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA npm run build
TBI_TURNSTILE=on TURNSTILE_SECRET=1x0000000000000000000000000000000AA npm start
```
Secret `2x0000000000000000000000000000000AA` always fails (use it to test rejection). Real keys go in the host's environment only, never in git. The widget appears on sign-up and, for signed-out visitors, inside Report forms. Verification fails closed.

## Client IP
Only the header named in `TBI_CLIENT_IP_HEADER` (default `cf-connecting-ip`) is trusted for rate limits and the hit throttle. `X-Forwarded-For` is ignored because clients can forge it. Without the header, all requests share one `unknown` bucket, so the site must sit behind Cloudflare in production.

## Backups (local)
`scripts/backup.sh` writes `backups/thebigideas-<time>.dump` (pg_dump custom format, mode 600) and a `.sha256`. `scripts/restore-test.sh [file]` checks the hash, restores into a throwaway database, compares per-table row counts with the live local DB, then drops it. `backups/` is gitignored. Before any future deploy: back up, run the restore test, and copy the dump and hash to Damon's PC.

## Migrations
Schema auto-push is off. After changing collections: `npx payload migrate:create <name>`, review the file in `src/migrations/`, then `npx payload migrate`. A fresh DB is built with `npx payload migrate` then `npx payload run src/seed.ts`.

## Front-end checks
- `node scripts/a11y.mjs` — axe (WCAG 2.2 AA) on the pinned page list at desktop and 375px, plus signed-in pages and the mobile menu open. The GitHub job fails on any serious or critical axe issue. See [docs/ci-gates.md](docs/ci-gates.md).
- `node scripts/taptargets.mjs` — every link/button/control at least 44px tall at 375px on 13 public pages.
- `node scripts/linkcheck.mjs [--no-net] [--only <url-prefix>] [--no-files]`: reads the external source sites (HEAD, or GET if refused) for every fact, credit, idea link and lead URL, and lists facts with checkedOn older than 12 months. It writes the results to the local DB (`source_checks`, shown to staff on /data-quality) and to docs/reports/linkcheck-YYYYMMDD.md and .csv. It never edits content and sends nothing.
- `node scripts/notfound-meta.mjs`: checks that 404 pages (and staff pages for non-staff) have the generic title and one noindex robots tag after hydration.
- `node scripts/apply-aliases.mjs` — adds search aliases from app/content/aliases.json (well-known abbreviations/other names only; idempotent, local DB only).
- SEO/indexing switch-on: docs/LAUNCH-INDEXING.md (not active; site stays noindex until Damon approves).
- `node scripts/perf.mjs` — Lighthouse. `node scripts/jsbudget.mjs` — compressed JS per page on first view, budget 150 KB (Next+React baseline is ~140 KB, so new client code must stay small or lazy).
- Observable Plot is only downloaded when a reader clicks "Show as a chart" on a category timeline; the text list is the accessible version.
- Shared credit: `ideas.creditType` + `credits[]` (name, role, contribution, sourceUrl, sourceTitle, checkedOn). Credits without an http(s) source are never shown.

## Round 8 notes
- **Run the app:** `app/scripts/serve.sh [restart|start|stop|status|build]` runs only this app on :3210, detached (`setsid`), and is used by `scripts/start-local.sh`. A keep-alive health-checks every 15 s and restarts the app only after 3 failed checks in a row. It is paused while `serve.sh build` holds `/tmp/tbi-build.lock`, so always build with `serve.sh build`, then run `serve.sh restart` to serve the new build (the running server keeps the old one). It only kills PIDs whose cwd is `app/`, never :3100 or :4317. The log `/tmp/tbi-server.log` is appended to, never wiped.
- **Weekly freshness and link check:** a routine runs on Mondays at 09:00 UK time with the command `cd /workspace/thebigideas/app && node scripts/linkcheck.mjs`. It reads only (HEAD, or GET if refused) the external source URLs in facts, credits, idea links and leads, and never edits content. It writes each URL's result to the `source_checks` table in the local DB, which staff see on `/data-quality` with facts checked over 12 months ago. It also writes `docs/reports/linkcheck-YYYYMMDD.md/.csv`. It sends nothing anywhere. Options: `--no-net` (stale list only), `--only <url-prefix>`, `--no-files` (DB only).
- **Our World in Data charts:** a staff-only `owidCharts` field on Ideas. Links must be `https://ourworldindata.org/grapher/<chart>`. The chart shows a click-to-load facade (nothing loads from OWID before the click) with a CC BY 4.0 credit and a source link. Add one only when the chart is an exact match for the idea.
- **Teachers' pack:** `/teachers` is public and printable. It uses only published ideas and confirmed, sourced facts, and falls back to clearly labelled EXAMPLE cards.
