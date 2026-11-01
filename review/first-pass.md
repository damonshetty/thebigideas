# The Big Ideas — first full review pass
Date: Sunday 1 Nov 2026, ~01:35–02:00 UK (GMT). Build: local, http://localhost:3210 (already running; not restarted). Reviewer: Grok Bot (independent). No app code or data was changed; browsing used UA `TBI-review-bot`.
Tools: curl, Playwright (Chromium) + axe-core (WCAG 2.0/2.1/2.2 A/AA rules), Lighthouse (desktop default, home page), source read-through.

## Summary
| Severity | Count |
|---|---|
| Blocker | 1 |
| High | 3 |
| Medium | 4 |
| Low | 4 |

What passed: all main routes 200; every page title ≤ 60 chars (longest `/method` = exactly 60); whole preview is `noindex, nofollow`; sitemap lists 19 public URLs and excludes account/moderation/auth; sign-up has 13+ tick + age-band radios, enforced server-side (signup/route.ts L10–11); unknown age band treated as minor; under-18 comments always pre-moderated; patent/IP warning + 4 declarations on /submit; People's rank clearly labelled OPINION, needs 5 ballots, and is kept out of the Big Ideas Score ranking; skip link is first focus stop with visible outline; no horizontal overflow at 375px except /method; Lighthouse home: Performance 100, Accessibility 96, Best practices 96, SEO 63 (SEO low only because of the intentional noindex), LCP 1.7 s, TBT 50 ms, CLS 0. All shown ideas are clearly marked EXAMPLE, so no invented facts are currently presented as real.

## Findings

### B1 — Blocker — Legal/compliance pages are drafts with placeholders
Steps: open /legal/privacy-policy, /legal/terms-of-service, /legal/online-safety-risk-assessment.
Expected (before launch): named controller, contact address, ICO registration number, approved text, complaints contact.
Actual: "DRAFT, not legal advice, not approved"; `[CONTACT ADDRESS: placeholder]`, `[ICO REGISTRATION NUMBER, PENDING]`, controller name placeholder. UK GDPR Art 13 notice and OSA complaints procedure not usable as-is. ICO fee/registration needed. Screenshot: screenshots/desk_legal_privacy-policy.png
(Fine for private preview; blocker for go-live.)

### H1 — High — A 13–17 member can likely change their own age band to "18+" and drop safeguards
Steps (source review, not live-exploited to avoid writing data): Users.ts `access.update` lets a member update their own record; `ageBand` field (and `ageConfirmedMin`, `ageConfirmedAt`, `termsVersion`) has no field-level `access.update`. So `PATCH /api/users/<own id>` with `{"ageBand":"18+"}` via Payload REST should succeed.
Expected: ageBand immutable by the member (staff-only, or changeable only with an audited process). Actual: no field guard. Undermines Children's Code / OSA children's safeguards (pre-moderation of all minor comments keys off ageBand). Verify with a throwaway account once allowed.

### H2 — High — Under-18 safeguards are thin beyond comment pre-moderation
Steps: grep `isMinor` — used only in lib/moderation.ts (comments). Privacy flags (publicProfile/DM/location/ads) are read-only false for everyone, which is good, but nothing else differs for minors (e.g. display name shown publicly on comments, vote/report behaviour, data export/retention, nudge/notification settings, parental info). Terms say 13–17 get "high-privacy settings that cannot be changed" — true only in the sense that no setting exists for anyone.
Expected: ICO Children's Code DPIA documenting each standard (age-appropriate application, detrimental use, profiling off, geolocation off, transparency in child-friendly language). Actual: no child-friendly privacy summary seen; no DPIA document found in /legal. Recommend a short "for under-18s" version of privacy info and a DPIA.

### H3 — High — Colour contrast failure on the primary "Submit an idea"/.btn button (every page)
Steps: run axe on any page (11/11 pages flagged `color-contrast`, serious, 1 node: header `a[href$="submit"]` / `.btn`).
Expected: ≥ 4.5:1 (WCAG 1.4.3). Actual: below threshold. Screenshot: screenshots/desk_.png (header, top right).

### M1 — Medium — /method overflows at 375px
Steps: open /method at 375px width. document scrollWidth = 512px → horizontal scroll (criteria table, 4 columns). WCAG 1.4.10 Reflow.
Expected: no horizontal page scroll (wrap table in scroll container or stack). Screenshot: screenshots/m375_method.png

### M2 — Medium — Ranking says "published method" while method v0.1 is a draft/trial
Steps: /ranking: "Ranked by the published method" + "Trial, to review"; README: method v0.1 (draft). Expected: wording consistent until a version is approved and dated. Screenshot: screenshots/desk_ranking.png

### M3 — Medium — Online-safety reporting/complaints not end-to-end verified with a real flow
Report button present on ideas ("Report this idea"); Turnstile off locally. Complaints procedure text has placeholder contact. OSA requires an easy-to-use complaints route with a working contact; currently none. Also no appeal route for moderation decisions seen.

### M4 — Medium — Legal URLs in common forms 404
/legal/privacy, /legal/terms, /legal/complaints → 404 (real slugs are privacy-policy, terms-of-service; no standalone complaints page). Consider redirects and a dedicated /legal/complaints page (OSA). 

### L1 — Low — Stale admin description: "site minimum is PENDING Damon, default 18" (Users.ts) while siteConfig.minAge = 13 (decided). README also still says default 18.
### L2 — Low — Sitemap includes /submit and EXAMPLE-only categories; when going live, ensure only real, indexable pages are listed and noindex is removed from public pages only (keep on /signup, /login, /account, /search, /moderation).
### L3 — Low — Lighthouse best-practices 96 / accessibility 96 (contrast as H3); fix H3 to reach 100.
### L4 — Low — Data integrity: no real facts present yet (all EXAMPLE, "numbers below are made up"). Ensure EXAMPLE seed items are removed before launch (`node scripts/e2e.mjs --cleanup`; "EXAMPLE submitted idea (test)" from e2e is currently on the home page).

## Data integrity
No real idea/fact is displayed; every idea is labelled EXAMPLE and the idea page states "No confirmed facts yet". Nothing unsourced presented as real. Category descriptions are editorial (no sourcing needed). Re-audit when real facts are added (each needs official/primary source + checked-on date).

## Not tested / limits
- Live sign-up, email verify, voting, commenting, reporting, moderation queue and submission were NOT exercised: doing so writes accounts/rows into the DB, which the brief forbids ("never edit data"). Checked by form inspection + source instead. The repo's own `node scripts/e2e.mjs` covers these and could be run with Damon's OK.
- /moderation and /account not visible without staff/member login (404/307 when signed out, which is correct).
- H1 exploit not confirmed live (same reason).
- Lighthouse run on home page only; axe automated only (manual screen-reader test not done); keyboard check limited to first focus stop.
- Turnstile not tested (off locally, needs env change).
- Another worker was editing code until ~03:15 UK; results reflect the server state at ~01:40–02:00 UK.

## Screenshots
screenshots/desk_*.png (1280px) and screenshots/m375_*.png (375px) for: home, ranking, peoples-rank, method, new-ideas, submit, signup, login, idea/example-new-idea, legal/privacy-policy, category/medicine-and-health; plus screenshots/signup_form.png.

## Responses (executor, 1 Nov 2026, ~01:40–02:05 UK)
All local, committed; verified by `check.sh` (tsc, 32 unit tests, build, e2e), `scripts/a11y.mjs` (axe WCAG 2.2 AA + best-practice on 18 pages incl. signed-in, plus 375px reflow: **0 violations**) and `scripts/perf.mjs` (Lighthouse mobile, 7 key pages: **perf 100 / a11y 100 / best practices 100**).
- **H1, fixed.** `ageBand`, `ageConfirmedMin`, `ageConfirmedAt`, `termsVersion`, `deletionRequestedAt` are staff-only for create/update (`lockedForMembers`); privacy flags are locked for everyone; `roles`/`status` stay admin-only. The server sets them at sign-up with overrideAccess. e2e proves a 13–17 member's `PATCH /api/users/<own id>` with `ageBand: '18+'`, `roles: ['admin']`, privacy flags etc. changes nothing, and their next comment is still pre-moderated.
- **H2, addressed (docs + links).** New child-friendly page `/legal/young-people`; new `/legal/childrens-code-assessment` mapping all 15 ICO standards to what the build does and what is left; both linked from the footer ("Under 18?"), privacy policy, sign-up and OSA page. DPIA itself is still TODO (needs the operator). Under-18 functional differences remain: pre-moderation of every comment, display-name only for all; members can now download and delete their data (/account).
- **H3, fixed.** Header "Submit an idea" button now white on #1f4fd6 (≈6.3:1). Also fixed heading order (card titles h2) and the preview bar landmark.
- **M1, fixed.** /method tables in a focusable scroll region; on ≤600px all tables scroll inside themselves. Reflow check at 375px passes on all pages (it also caught and fixed /search, idea page, OSA and Children's Code tables).
- **M2, fixed.** /ranking now says "Ranked by method v0.1 (Trial, to review)" with the trial banner.
- **M3, partly.** New `/legal/complaints` (how to report, what can be complained about, timescales, appeals, under-18 help, Childline/Samaritans/999); OSA page links to it. Contact email/address remain placeholders (Damon's decision). Turnstile now integrated and checked with Cloudflare test keys.
- **M4, fixed.** `/legal/complaints` exists; permanent redirects: /legal/privacy, /legal/terms, /legal/cookies, /legal/guidelines, /legal/online-safety, /legal/childrens-code, /legal/under-18.
- **L1, fixed** (Users.ts description and README now say 13). **L2, open** for launch (sitemap/noindex split). **L3, fixed** (100s). **L4, open:** `node scripts/e2e.mjs` recreates the "EXAMPLE submitted idea (test)" for screenshots; run `--cleanup` before any launch (already in TODO).
- **B1, open by decision:** operator name/address/ICO number stay TODO.
