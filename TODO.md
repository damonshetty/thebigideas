# thebigideas.org: open items (local build)
Updated 1 Nov 2026. Nothing is deployed.

## Damon to supply / decide
- [ ] Legal operator name and address (placeholders in every legal page).
- [ ] ICO registration (data protection fee) and the ICO reference shown in the Privacy Policy.
- [ ] Named person responsible for the Online Safety Act assessments.
- [ ] Review the trial method weights (v0.1, labelled "Trial, to review").
- [ ] Submission Licence withdrawal period ([X] days) and IP terms sign-off.

## Build before any launch
- [x] Search across ideas: close spellings, accents, aliases (pg_trgm + unaccent), /search.
- [ ] Cloudflare Turnstile real keys (integration done and checked with Cloudflare test keys; `TBI_TURNSTILE=on`).
- [ ] Email provider account (adapter interface done: file stub default, Resend ready) for confirm/reset emails, with SPF/DKIM/DMARC (local dev stub writes to app/.mail).
- [x] Shared rate-limit / hit-throttle store in Postgres; only CF-Connecting-IP trusted (configurable).
- [x] Payload migrations (push off; baseline + incremental in app/src/migrations). Never overwrite the live DB.
- [x] Member account delete and data export (/account; JSON export; anonymises replied-to comments).
- [ ] Children's DPIA; check against Ofcom Protection of Children Codes and ICO Children's Code.
- [ ] Supabase project (Postgres/Auth) decision: keep Payload auth or move to Supabase Auth.
- [ ] Backups before every deploy, copied to Damon's PC with hash check; push to GitHub first.
- [ ] Second stats tracker for cross-checking; bot-UA exclusion stays.
- [ ] Real content via the fact-check workflow (no real ideas/scores/facts exist yet; only EXAMPLE seeds).
