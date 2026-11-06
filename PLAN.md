# thebigideas.org: build plan (DRAFT v0.1, for Damon's review)
Prepared 24 Oct 2026. Nothing here is approved, built or live. British English.
Reuses: /workspace/bestontheplanet/plan.md (BOTP v0.2), /workspace/aliarchive/legal/*, /workspace/directory-starter, /workspace/lessons-for-golf, the directory-listing-fact-check skill.

## 1. What it is
A ranked listing of the best ideas: inventions, concepts, business ideas, social ideas, scientific breakthroughs, plus user-submitted new ideas. Two ranks, always kept apart:
- **Big Ideas Score**: published, versioned method, computed from sourced facts only.
- **People's rank**: signed-in user votes and comments, labelled "Opinion" everywhere.
User-submitted new ideas have no track record, so they sit in a separate **New Ideas** section ranked by People's votes only, never mixed into the scored list (they can be promoted to the scored list once they have verifiable impact facts).

## 2. Data model (Supabase Postgres; Payload collections on the same DB)
- `categories` (admin-editable, data-driven like BOTP 4.10): id, slug, name, parent_id, description, objectivity rating, active_method_version_id, status (draft/live).
- `ideas`: id (never reused), slug, title, type (invention/concept/business/social/scientific/user_submitted), category_ids, summary (own words), origin_date (+precision), origin_place, status (draft/verified/published/hidden), wikidata_qid and other cross-ref IDs.
- `idea_aliases`: alternative names and spellings (searchable).
- `people_orgs` + `idea_credits`: who is credited (inventor, founder, team), role, source.
- `facts`: idea_id, field, value, unit, **source_url, source_type (official/primary/secondary/lead; secondary shown with a visible label but not scored (Damon, 1 Nov 2026), leads never), checked_on, verified_by, status (confirmed/contradicted/unconfirmed)**. Only staff-confirmed facts (confirmedBy/confirmedAt) reach pages or scores.
- `leads`: aggregator/Wikipedia pointers, logged confirmed/contradicted/unconfirmed (never published).
- `method_versions`: category or global, criteria, weights, parameters, version number, status (draft/approved), approved_by, approved_at, changelog note.
- `scores` / `score_snapshots`: idea_id, method_version_id, per-criterion sub-scores, total, uncertainty range, inputs hash, computed_at.
- `submissions`: submitter user_id, title, description, category, attachments, licence acceptance (terms version + timestamp), originality declaration, moderation_status, moderator notes.
- `votes` (one ballot/vote per user per category, fades with age), `comments` (threaded), `reports`, `moderation_log`, `takedown_requests`.
- `users` via Supabase Auth (magic link, optional Google/Apple); profile, age confirmation (13+ or 18+, decision), deletion on request.
- RLS: public read of published rows only; users write only their own votes/comments/submissions; admin/moderator roles via Payload.

## 3. Scoring criteria proposal: **DRAFT, for Damon's approval; weights are placeholders, not final**
Shared building blocks (as BOTP 4.2); each category picks which apply and its weights.
| Criterion | Measures | Example evidence (primary sources only) | Draft weight |
|---|---|---|---|
| Reach | How many people use/benefit | Official statistics bodies, company filings, UN/WHO/ITU data | 25% |
| Depth of impact | Size of benefit per person (lives saved, cost cut, time saved) | Peer-reviewed studies, official health/economic data | 25% |
| Longevity | How long it has delivered value and still does | Dated primary records | 15% |
| Enabling power | What else it made possible (follow-on inventions, citations, patents citing it) | Patent offices, citation databases with suitable licence (e.g. OpenAlex CC0) | 15% |
| Recognition | Major official honours | Prize bodies' own laureate lists (Nobel, IEEE, etc.) | 10% |
| Originality | First of its kind vs. incremental | Earliest primary record (patent, paper, filing) | 10% |
Rules: missing data shown as missing with wider uncertainty, never guessed; harms/negative effects flagged as a decision (option: a published "downsides" note, or a net-impact adjustment); every score shows version and uncertainty; changes only via public changelog; weighting sliders give "Custom ranking: opinion" (noindex).
No real scores or figures appear in this plan.

## 4. Starter categories (admin can add/edit; launch set is Damon's decision)
1. Inventions: everyday technology  2. Medicine and health  3. Communication and computing  4. Energy and transport  5. Scientific breakthroughs (theories/discoveries)  6. Concepts and ways of thinking (e.g. scientific method, zero; examples illustrative only)  7. Business ideas and models  8. Social and political ideas (public health systems, voting, etc.)  9. Food and agriculture  10. **New Ideas (user-submitted, People's rank only)**.
Suggested launch wedge: 3-4 categories with strong primary sources (Medicine, Computing, Energy/transport, Scientific breakthroughs) + New Ideas once moderation is ready.

## 5. Submission and moderation flow
1. Sign in (verified email, Turnstile) -> submission form: title, plain description, category, optional link/image, declarations.
2. Required ticks: I am the originator or have the right to submit; it contains no confidential/third-party material; I accept the Submission Licence (version stored).
3. **IP warning shown before submit**: "Publishing an idea publicly can stop you patenting it later (novelty). If you may want a patent, get advice before submitting." Ideas themselves are not protected by copyright, only the wording/images.
4. Default IP terms (DRAFT, Damon to choose): submitter **keeps all ownership**; grants thebigideas.org a non-exclusive, worldwide, royalty-free licence to host, display, format and promote the submission on the site and its social channels; can withdraw (removed from site within X days, archives/caches excepted). Site claims no rights to commercialise ideas; no confidentiality owed; similar ideas by others may already exist and won't be treated as infringement by the site.
5. Pre-moderation of every submission (and new users' first comments): spam, illegal content, defamation, IP/confidential material, personal data, duplicates. Outcomes: publish / request changes / reject (reason logged).
6. Published to New Ideas; voting and comments open; report button on everything; takedown routes (featured persons, rights holders, legal complaints) with a response target.
7. Moderation log kept privately; annual Online Safety Act risk review.

## 6. UK legal pack (adapt Ali Archive drafts, all marked not legal advice)
Terms of service + Submission Licence; Privacy policy (UK GDPR: lawful bases, retention, deletion/export, processors Supabase/Cloudflare/email); cookie notice (consent before any non-essential analytics; cookieless counter); community guidelines; copyright/IP takedown; **Online Safety Act** illegal-content risk assessment + children's access assessment + reporting/complaints procedure (from aliarchive/legal/06); disclaimer (unofficial, opinion labelled, no affiliation); corrections policy; ICO registration (fee); named operator details.

## 7. Stack (same as BOTP section 7)
Next.js (TS) + Payload v3 inside the app + Supabase (Postgres, Auth, RLS); scoring engine as tested code; private GitHub repo; Cloudflare (DNS, CDN, WAF, Turnstile); transactional email with SPF/DKIM/DMARC; nightly off-server backups + rebuild guide; private preview with noindex.

### Why Payload + Next.js + Postgres, not WordPress
**Decision note (6 Nov 2026).** Can be revisited before launch.

This was the recommended stack in the project brief — the same approach as bestontheplanet.org (BOTP section 7 above). The local build follows it: Next.js + Payload v3 + Postgres (a private cluster standing in for Supabase until that move).

**Why this fits the site better than WordPress**
- The data is highly structured and linked: ideas, a versioned scoring method, scores per method version, facts each with a source and a checked-on date, People's rank votes kept separate from the Score, and a staff-only corrections queue. That shape fits a proper relational database and typed Payload collections better than WordPress posts plus custom fields.
- Accounts for people aged 13+, children's safeguards, rate limits, moderation and retention purges are easier to build and test in our own code than by stitching together many third-party plugins.
- Fewer plugins means less attack surface and fewer update breakages.
- Automated tests (93 at the time of this note) cover the scoring engine, retention, accounts and the rest of the app logic.

**Trade-offs**
- Needs a Node host, not cheap IONOS shared WordPress hosting — launch hosting is still to decide.
- More custom code; only builders can change it.
- Fewer ready-made plugins.
- Damon and a partner are more familiar with the WordPress admin.
- We cannot reuse the Everything Carp / Golf WordPress themes.

**Before any deploy:** follow [docs/DEPLOY-CHECKLIST.md](docs/DEPLOY-CHECKLIST.md). Its required first step is backup, restore test, off-box copy and git push.

## 8. Phases to a noindex launch (no dates promised; each needs its exit check)
0. **Foundations**: repo, Supabase project, Payload admin with categories, schema + RLS, Cloudflare, backups, private preview, sitewide noindex + robots block. Exit: preview private, restore tested.
1. **Method**: scoring building blocks + tests, method page, versioning/changelog. Exit: Damon approves draft criteria/weights v1.0.
2. **Content**: research launch categories through the fact-check workflow (primary sources, checked-on dates, leads log); 30-50 rich idea pages. Exit: Damon approves sample pages and scores.
3. **Legal and trust**: legal pack, Submission Licence, OSA assessments, ICO, about/contact/corrections. Exit: all pages in preview with Damon's details.
4. **People's layer + submissions**: sign-in, votes, comments, submission form, moderation queue, anti-rigging (rate limits, account age, anomaly checks, minimum ballots). Exit: moderation tested end to end.
5. **Noindex launch**: public but noindex, Damon reviews live. Exit: Damon says go -> lift noindex, sitemap, Search Console/Bing/IndexNow (DNS verify).

## 9. Lessons carried over
Official sources only, checked date visible; aggregators as leads; hide unverified; code and content separate, live DB never overwritten; one canonical/sitemap system, noindex thin/filter/slider pages; titles <=60 chars; consent before analytics; robots policy (allow citing AI search, block training scrapers); check data licences before monetising; all outside messages drafted only for Damon to send.
