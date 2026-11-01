# Launch indexing runbook (thebigideas.org)

**Status: NOT ACTIVE.** The site is noindex everywhere: `<meta name="robots" content="noindex, nofollow">` (app/src/app/(frontend)/layout.tsx), the `X-Robots-Tag: noindex, nofollow, noarchive` header (app/next.config.ts) and `Disallow: /` in robots.txt (app/src/app/robots.ts).
Do **nothing** in this file until Damon says, in his own words, that the site can be indexed. Do the steps in order, on a deploy that has already passed every check.

## 0. Before you start (gate)
- [ ] Damon's written go-ahead (quote it in the commit message).
- [ ] Legal pages final (operator name/address, ICO number, named responsible person); /about has the real operator instead of `[Operator name to be confirmed]` (`OPERATOR_PLACEHOLDER` in app/src/lib/seo.ts).
- [ ] Real published, non-EXAMPLE ideas exist, each with confirmed facts. Remove or unpublish EXAMPLE seed content (`isExample`) from the live DB.
- [ ] Method weights reviewed (still "Trial, to review" at v0.1) or clearly labelled.
- [ ] `NEXT_PUBLIC_SITE_URL` / `SITE` is `https://thebigideas.org` (canonicals, sitemap and JSON-LD use it).
- [ ] Backup taken and copied to Damon's PC with hash check; code pushed to GitHub.

## 1. Pages that stay noindex after launch
These already carry `robots: noindex, follow` via `pageMeta({ alwaysNoindex: true })` and must keep it:
- Search: `/search` and every `/search?q=…` (results pages are thin and endless).
- Auth and account: `/login`, `/signup`, `/verify`, `/forgot-password`, `/reset-password`, `/account`.
- Staff: `/moderation`, `/data-quality`, any `?preview=1` draft preview (drafts 404 for the public anyway).
- `/admin` and `/api` (Payload): block in robots.txt as well.
- Any future filter/sort/slider URL: canonical to the clean URL (e.g. `/ranking?sort=x` → `/ranking`, already done) and noindex,follow if it ever renders different content.
- `/submit` is indexable but kept out of the sitemap (a form, not content).

## 2. Thin category rule
- A category is "thin" if it has fewer than **3** published, non-EXAMPLE ideas (threshold to confirm with Damon; Carp uses `thin_page_min`).
- Thin categories: `noindex, follow` and left out of the sitemap. Empty categories: not linked from navigation either.
- The sitemap already omits categories with 0 real ideas. At launch, raise that to the agreed threshold in app/src/app/sitemap.ts and add the matching `robots` in the category page's `generateMetadata`.
- If filter chips are added later: show counts, hide zero-match chips, never index chip URLs.

## 3. Switch-on steps (in order)
1. **Remove the global noindex**: in layout.tsx change `robots` to `{ index: true, follow: true }` (pages with `alwaysNoindex` override it). Remove the `X-Robots-Tag` header rule in next.config.ts (or limit it to `/admin`, `/api`, the noindex pages).
2. **robots.txt** (app/src/app/robots.ts), replacing `Disallow: /`:
   ```
   User-agent: *
   Allow: /
   Disallow: /admin
   Disallow: /api/
   Disallow: /actions/
   Disallow: /account
   Disallow: /moderation
   Disallow: /data-quality
   Disallow: /search
   Sitemap: https://thebigideas.org/sitemap.xml
   ```
   Note: robots.txt blocking `/search` stops crawling; the noindex meta on /search is the backstop.
3. **Bot policy** (PLAN.md §9: allow citing AI search, block training scrapers). Confirm the list with Damon on the day, as names change:
   - Allow: Googlebot, Bingbot, DuckDuckBot, Applebot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User.
   - Block (`Disallow: /`): GPTBot, Google-Extended, Applebot-Extended, ClaudeBot, CCBot, Bytespider, meta-externalagent, Amazonbot, cohere-ai.
   - Also set Cloudflare's "AI Scrapers and Crawlers" / bot rules to match, so robots.txt is not the only control.
4. **Sitemap** (`/sitemap.xml`, app/src/app/sitemap.ts): only indexable pages, each with a real `lastmod`:
   - ideas → the idea's `updatedAt`; categories → the latest of the category and its ideas; home/ranking/people's rank/new ideas → latest idea update; /method → latest method version update; legal pages → file modified time.
   - Never set lastmod to "now" on every request; only change it when the content changes.
   - Excluded: /submit, noindex pages, EXAMPLE ideas, thin/empty categories, drafts.
5. **Caching**: public HTML is now `private, no-cache, no-store` because pages render dynamically. Before launch:
   - Public pages (home, ranking, people's rank, categories, ideas, method, about, legal): render with ISR (`export const revalidate = 300` or on-demand `revalidatePath` from Payload `afterChange` hooks) and send `Cache-Control: public, s-maxage=300, stale-while-revalidate=86400`.
   - Personalised bits (signed-in name, vote state) must move to small client fetches, or those pages stay dynamic. Never cache a response that contains a signed-in user's data.
   - Keep `no-store` on /account, /login, /signup, /verify, password pages, /moderation, /data-quality, `/actions/*`, `/api/*`.
   - Cloudflare: a Cache Rule "eligible for cache" on the public paths only, bypass when the Payload auth cookie is present; static assets (`/_next/static/*`) cached for a year (immutable).
   - Check: `curl -sI https://thebigideas.org/ranking | grep -i -E 'cache-control|cf-cache-status'` shows HIT on the second request.
6. **Google Search Console**: add a Domain property for `thebigideas.org`, verify with the DNS TXT record in Cloudflare, submit `https://thebigideas.org/sitemap.xml`, then use URL Inspection on the home page, /method and two idea pages. Check Page indexing a week later; fix "Duplicate without user-selected canonical" or "Crawled – currently not indexed" items.
7. **Bing Webmaster Tools**: import from Search Console (or verify by DNS), submit the sitemap. Optional: IndexNow key file plus a ping on publish.
8. **Rich results**: run the Rich Results Test on an idea page (Article + BreadcrumbList) and the home page (WebSite, Organization). No Rating/AggregateRating anywhere; the People's rank is opinion and must never be marked up as a rating.
9. **Share previews**: check og:image (`/og.png`) and the title/description with a social card validator.

## 4. After launch (monthly)
- `node app/scripts/linkcheck.mjs` → docs/reports/linkcheck-YYYYMMDD.md: dead links and facts with checkedOn older than 12 months, for a manual recheck. Never auto-delete.
- Search Console: coverage, Core Web Vitals, manual actions.
- Titles ≤ 60 characters, one ` | ` separator; one H1; unique descriptions (the e2e title test covers length and repeats).

## Rollback
Put back the `Disallow: /` robots.txt, the global noindex meta and the `X-Robots-Tag` header, redeploy, and use Search Console's Removals tool if something private was indexed.
