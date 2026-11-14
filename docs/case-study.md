# Case study: The Big Ideas (thebigideas.org)

A one-person build by Damon S, with AI agents as the build and review team. This page is for recruiters and hiring managers. Everything in it can be checked in this repo; anything not built yet is marked **planned**.

**Status (14 Nov 2026):** runs locally only. It is not deployed, every page is `noindex`, and the legal pages are drafts that haven't been approved. No real idea has a confirmed fact or a published score yet, so the public lists are empty apart from the clearly labelled EXAMPLE ideas.

## What the site is
A public reference site that ranks humanity's big ideas (penicillin, the shipping container, double-entry bookkeeping, and so on) in two separate ways:

- **The Big Ideas Score** is based on evidence. It is worked out from facts with sources, using a published, versioned method.
- **The People's rank** is opinion. Signed-in members vote.

Each idea page shows what the idea is, who gets credit (shared credit is supported), the facts with their sources and checked-on dates, its downsides (shown, never scored), and the score with a range when data is missing. Teachers get a printable pack at `/teachers`.

## Architecture
- **Next.js 16** (App Router) with **Payload CMS v3** in the same app (`app/`). Payload provides the admin UI at `/admin`, access control, hooks, and the REST and GraphQL APIs.
- **PostgreSQL 17**: a private local cluster on port 5544 standing in for Supabase. Migrations are written as files and auto-push is off (`app/src/migrations/`).
- `app/src/proxy.ts` (Next 16's name for middleware) checks CSRF on form posts and applies portfolio mode (see below).
- **Collections** (`app/src/collections/`): ideas, facts, leads, scores, method-versions, categories, idea-links, arguments, votes, comments, submissions, reports, fact-corrections, moderation-log, takedown-requests, page-hits, users, media.
- `app/scripts/serve.sh` runs the app on :3210 only, with a keep-alive. `scripts/start-local.sh` rebuilds the whole local stack after a box restart.

## Scoring method v0.1, kept separate from the People's rank
- The rubric is in `RUBRIC.md` and has six criteria: Reach 25%, Depth of impact 25%, Longevity 15%, Enabling power 15%, Recognition 10%, Originality 10%. Each fact puts an idea into a **band**, not an exact number.
- **Missing data means "unknown", not zero.** It widens the published range instead.
- v0.1 is published on `/method` with status **trial**, still awaiting Damon's approval.
- **Versions are frozen** (`app/src/collections/Method.ts`). Changing the weights of a trial, approved or retired version saves a *new* draft version, and a published version can't go back to draft. Every score records the method version it used (tested in `tests/method-version.test.ts`).
- **The evidence rule is enforced in code.** A sub-score for a real idea can't be saved unless it cites a confirmed official or primary fact on the same idea that supports that criterion. Such a fact can't then be deleted, unconfirmed or re-pointed while a score relies on it (`tests/score-evidence.test.ts`).
- **Why the People's rank is kept separate:** popularity isn't evidence. If votes fed into the Score, a campaign could buy or brigade a result, and the Score would stop meaning "what the sourced facts support". So votes never touch the Score. The two rankings appear on different pages, and `/score-vs-crowd` compares them openly.
- **Votes have their own protections.** Votes fade with a 365-day half-life. Accounts must be at least 24 hours old to vote. The People's rank only appears after 5 ballots. Rate limits apply, and anomaly flags go to the moderation queue (`tests/votes.test.ts`, `tests/ratelimit.test.ts`).

## Sourcing pipeline
1. **Leads.** Wikipedia and other aggregators are stored as `lead` only. They are never shown and never scored, and are used just to find the real source.
2. **Sources.** Each fact needs a source URL, a source type (official, primary or secondary), a checked-on date and a note on what was actually opened. Pages that couldn't be opened (`fetch_ok: false`) are kept in the record but not loaded as facts. A `metadata_only` source must say which surface was read, for example Crossref or an archive catalogue.
3. **Flags.** Facts start as `unconfirmed` and can be marked `contradicted`. Conflicting or doubtful facts are flagged in the record and don't count. Reliable secondary sources can be shown with a "Secondary source" label but don't count towards the Score.
4. **Human confirmation.** Only a person can set `confirmedBy` / `confirmedAt`. Agents never do. An idea can't be published while it still has unconfirmed facts (a hook on Ideas). The public can only read confirmed official, primary or secondary facts on published ideas.
5. **Freshness.** `app/scripts/linkcheck.mjs` runs as a weekly local routine. It only reads, checking every source URL, and lists facts checked more than 12 months ago. Staff see the results on `/data-quality`.

## Data model and research records
- The working record for each launch idea is a JSON file in `research/ideas/<slug>.json`, listed in `index.csv`. There are 32 records, all `research_status: sourced`, and none has a confirmed fact yet.
- Each record holds the sources, quotes or values, what each source supports, the criterion bands and the reasons for them, open questions, tie-break notes and an `edit_history` of band changes. Band judgements made by an agent are labelled as such for Damon to review.
- `docs/launch-ideas/confirm-checklist.md` and `status.md` are generated from the records (`scripts/gen-confirm-checklist.py`, `scripts/gen-launch-status.py`). Passing `--check` fails if a file has drifted from the records.
- Commands, run from `app/`:
  - `pnpm -s import:idea-records` loads the records as **unpublished drafts and unconfirmed facts**. It never publishes, confirms or scores anything.
  - `pnpm -s check:idea-records` compares the database with the files and prints any differences.

  Both ran cleanly on 14 Nov 2026: no validation errors, and the database matched the files.

## Tests and checks
There is no hosted CI. The checks are local scripts, and `check.sh` runs them in a CI-style order.
- **Unit and integration tests.** `npm test` uses Node's test runner over `app/tests/*.test.ts`. On 14 Nov 2026 it ran **121 tests in 29 files: 121 passed, 0 failed.** They cover scoring, evidence rules, method versions, votes, rate limits, moderation, accounts, search, SEO and noindex, Turnstile, the idea-record import, portfolio mode and more.
- **Type check.** `npx tsc --noEmit` passes.
- **End to end.** `E2E_ALLOW=1 node scripts/e2e.mjs` runs the full member, vote, comment, submission and moderation flow against the local server. It refuses to run unless the DB and app are local. It passed on 14 Nov 2026.
- **Front-end checks** (scripts in `app/scripts/`, not re-run for this write-up):
  - axe accessibility checks at WCAG 2.2 AA, on desktop and 375px;
  - 44px tap targets;
  - a link checker;
  - a 404 meta check;
  - Lighthouse;
  - a JS size budget of 150 KB compressed per page.

## Independent reviewer loop
The building agent doesn't mark its own work. A separate reviewer agent goes through each round and writes its findings with severities. The first full pass is `review/first-pass.md`: 1 blocker, 3 high, 4 medium and 4 low on 1 Nov 2026. Damon decides which findings to act on. The builder fixes them in commits that cite the findings, and the reviewer checks again. The later research batches went through the same loop. For example, on 14 Nov reviewer findings on the assembly-line, microcredit and Haber-Bosch records led to flagged facts and changed bands, and to the checklist being generated from the records so the two can't drift apart.

## UK compliance work (drafts, not legal advice, not approved)
`app/content/legal/` holds drafts of:
- the privacy policy (UK GDPR) and a DPIA;
- the cookie notice;
- the terms, community guidelines, complaints process, copyright takedown, submission licence and disclaimer;
- an **Online Safety Act** risk assessment;
- a **Children's Code** assessment, with a page for young people.

Built so far:
- minimum age 13, age bands 13–17 and 18+;
- pre-moderation of a member's first comments;
- report buttons and a moderation log;
- account data export and delete;
- a 12-month retention purge for fact suggestions;
- no third-party content loads before a click (OWID charts use a click-to-load facade).

**Planned** (`TODO.md`): ICO registration and showing its number, a named person responsible for the Online Safety Act assessments, a children's DPIA checked against Ofcom's Protection of Children Codes and the ICO Children's Code, and legal review of every draft.

The site stays `noindex` (robots meta, `X-Robots-Tag`, and `robots.txt` set to `Disallow: /`) until Damon approves launch (`docs/LAUNCH-INDEXING.md`).

## Backups and restore test
- `scripts/backup.sh` writes a `pg_dump` custom-format file with mode 600 and a `.sha256`, and packs `research/` beside it, since the records aren't in Postgres.
- `scripts/restore-test.sh [file]` checks the hash and restores the dump into a throwaway database. It then compares the row count of every table with the live local DB, and drops the throwaway copy.
- `scripts/start-local.sh` checks the DB against the newest backup after a restart.
- `backups/` is gitignored. The scripts were not re-run for this write-up.

## Portfolio mode
`PORTFOLIO_MODE=true` turns the site into a read-only showcase. See the README for exactly what it does. It was tested on the local server on 14 Nov 2026. With no confirmed facts yet, every list shows an honest empty state.

## Run it locally
See [README.md](../README.md#run-on-the-box).
