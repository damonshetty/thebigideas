# Idea records

Each launch idea has its own editable file in this folder, named `<slug>.json`, plus a listing in `index.csv`. These files are the working record outside the database. Staff can edit them, then load or check them against the local test site.

- `npm run import:idea-records` (from `app/`) loads records as unpublished drafts and unconfirmed facts. It never publishes an idea, never marks a fact confirmed, and never writes a score.
- `npm run check:idea-records` compares the database with these files and prints any differences.
- Pages that were not opened (`fetch_ok: false`) are kept in the file but are not loaded as facts.
- Wikipedia and similar pages, if listed, are `type: lead` only.
- `confirmed_by` and `confirmed_at` stay blank until a person confirms the fact.
- A `metadata_only` source must say in `metadata_surface` what was actually opened (for example Crossref, a PubMed Central record or an archive catalogue).
- Band changes made after a record is first sourced go in `scoring.edit_history` with the date, the old and new band, and why.
- Judgement-call bands made by The Big Ideas bot are logged in `scoring.edit_history` (with `band_from: null` when the record is first sourced) and tagged in the scoring reason. Only the three batch-2 calls of 10 Nov 2026 were made at Damon's request and say so; later calls say “Band judgement by The Big Ideas bot, <date>; Damon to review and can change.” Notes on a band that was questioned but kept use the same band in `band_from` and `band_to`.
- Backups now pack this `research/` folder beside the database dump, because these records are not stored in Postgres.

Shortlist ideas have a title, category, reason for picking them, and empty source lists. Only ideas marked `research_status: sourced` have been put through source checks (32 as of 14 Nov 2026).

`pnpm check:idea-records` also lists, for information only, draft ideas outside these records that still carry unconfirmed facts from the 1 Nov CSV pass (`research/candidates.csv`). They are kept as working notes and must get their own record, with sources re-opened, before any use.
