# with-postgres

with-postgres

## Attributes

- **Database**: postgres
- **Storage Adapter**: localDisk

## Built on, For / Against, quick search
- `idea-links` (Built on family tree): only `confirmed` links with an http(s) source and checked-on date, between two published ideas, are ever public (`src/lib/relations.ts`, tested). Leads stay internal. The page shows a text list; a Cytoscape graph is downloaded only when "Show as a graph" is clicked.
- `arguments` (For / Against): `sourced` points need a confirmed fact or a source + checked-on date; `opinion` points come from members via `/actions/argument` (rate-limited, 10–280 chars), always start `pending`, and appear labelled Opinion only after a moderator approves them on /moderation. Opinion points are exported with the account and deleted with it.
- Quick search: Ctrl/Cmd+K or "/" opens a native `<dialog>` combobox using `/actions/similar` (60/min). The Search link remains the no-JS fallback.

## Research import (drafts only)
`npm run import:research` loads `../research/{candidates,facts,leads}.csv` (override with RESEARCH_DIR). Idempotent (ideas by slug, facts/leads by `importKey`), refuses NODE_ENV=production.
- Ideas are created as `draft` (staff-only); existing ideas are never republished or overwritten. No scores or sub-scores are created: the rubric awaits review.
- Facts keep the claim, verbatim value/quote, source URL, checked-on date, and the researcher's source caveat (`sourceNote`); `criterion` maps to `supports`, `downside` to kind downside. Public read of facts now also requires the idea to be published.
- Facts flagged as conflicting (e.g. nuclear share, World Bank vs Ember) are NOT imported as facts; they become a `contradicted` lead. leads.csv rows stay leads (staff-only).
- Shared credit is set only where imported sourced facts name the originators (Public-key cryptography: GCHQ team + Diffie & Hellman; AC transmission: Stanley + Tesla).
- Draft preview: staff open `/idea/<slug>?preview=1` (also the admin Preview button). Others get 404.
