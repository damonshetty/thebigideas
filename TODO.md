# thebigideas.org: open items (local build)
Updated 1 Nov 2026. Nothing is deployed.

## Damon to supply / decide
- [ ] Legal operator name and address (placeholders in every legal page).
- [ ] ICO registration (data protection fee) and the ICO reference shown in the Privacy Policy.
- [ ] Named person responsible for the Online Safety Act assessments.
- [ ] Review the trial method weights (v0.1, labelled "Trial, to review").
- [ ] Submission Licence withdrawal period ([X] days) and IP terms sign-off.

## Email authentication (needs a domain decision first)
- [ ] **Decide** the sending domain (e.g. thebigideas.org vs a subdomain such as mail.thebigideas.org) and the email provider. Nothing below can be set until then.
- [ ] SPF: one TXT record on the sending domain, e.g. `v=spf1 include:<provider> -all` (the provider gives the include). Only one SPF record per name.
- [ ] DKIM: add the provider's DKIM CNAME/TXT records in Cloudflare DNS; confirm the provider shows "verified".
- [ ] DMARC: start with `_dmarc` TXT `v=DMARC1; p=none; rua=mailto:<reports address>`; move to `p=quarantine` then `p=reject` once reports are clean.
- [ ] Set these up as soon as the domain is on Cloudflare, before the first real confirmation email. Test with a mail-tester service and the test inbox.

## SEO (local build done, switch-on waits for Damon)
- [x] Per-page meta descriptions, self-canonicals, Open Graph/Twitter, share image, JSON-LD (WebSite, Organization, BreadcrumbList, Article), /about.
- [x] Sitemap with lastmod; /submit and EXAMPLE-only categories removed.
- [x] Link checker + stale-fact report (`node app/scripts/linkcheck.mjs` -> docs/reports/).
- [ ] Indexing switch-on: follow docs/LAUNCH-INDEXING.md only after Damon approves.
- [x] Decide the "No sourced data" wording for unknowns (Damon decided 1 Nov 2026: "No sourced data"; optional fields hidden when empty).

## Privacy notice and DPIA: data flows (round 10)
- [x] Source or correction suggestions on facts (fact, account, optional URL, note, under-18 flag, date): privacy notice section, DPIA row and risk row, OSA assessment updated. Retention: Damon decided 6 Nov 2026 — kept for 12 months after dealt with (kept as a lead or rejected), then deleted, unless the account is deleted sooner; pending never purged. Purge on the test site (`npm run prune:fact-corrections` / daily in-app); months via `TBI_FACT_CORRECTION_RETENTION_MONTHS` / siteConfig.
- [x] Duplicate check on /submit: the typed title is sent to our own server only (rate-limited, not stored except the per-IP rate-limit key, pruned after 24 hours); returns published titles and links only.

## LAUNCH BLOCKERS (Damon only)
- [ ] Operator name: Damon alone, or with a partner. Also a contact email and a postal address (a PO box or registered-office service is fine). These go on the About, privacy, terms and complaints pages.
- [ ] ICO registration: Damon registers with the ICO. The fee is said to be £52/yr; check it on ico.org.uk. Put the registration number on the privacy page.

## Fact source links (before these facts are confirmed)
- [x] Fact 66 (Penzias & Wilson 1965, ApJ 142:419): DOI 10.1086/148307 resolves to a dead ADS address (HTTP 500). Replaced on 1 Nov 2026 with the NASA ADS page scan https://articles.adsabs.harvard.edu/pdf/1965ApJ...142..419P (title and authors checked). Still needs staff confirmation.
- [ ] Fact 75 (Hahn & Strassmann 1939, Naturwissenschaften 27:11-15): the link is unverified (DOI target returns 500 or a bot challenge). On 1 Nov 2026 it was moved to a staff-only lead: the DB source_type is 'lead', the row moved from facts.csv to research/leads.csv, and the lead import key matches. Once a working official or primary link is verified, re-add it as a fact.

## Decided 1 Nov 2026 (Damon)
- [x] A missing score input shows "No sourced data"; optional descriptive fields stay hidden when empty.
- [x] Secondary facts are shown with their label but do not count towards the Score for now (RUBRIC rule 1 and Q6, /method). Revisit later.

## Before every deploy
- [ ] Work through [docs/DEPLOY-CHECKLIST.md](docs/DEPLOY-CHECKLIST.md). Step 0 is backup, restore test, off-box copy to Damon's PC (`Documents\thebigideas-backup`) and git push.
- [ ] Supabase move: turn on daily backups or PITR (see the checklist).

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

- [ ] DECISION (Damon, open, 6 Nov 2026): whether to split "Energy and transport" into separate "Energy" and "Transport" categories. Damon wants to think about it; no change until he decides.
