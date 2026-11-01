# Front-end review & plan — 1 Nov 2026 (proposal; no code changed)

## 1. Usability review of current screenshots (screenshots/)
- **Home (01):** clear headline. Fixes: home has no actual top-ranked list — add "Top 10 by Big Ideas Score" above categories; only 4 category cards shown vs 10 planned (add "All categories"); "See the ranking"/"How we score" buttons differ in height; add search box (cmdk) in header.
- **Idea page (03):** good split score vs People's rank. Fixes: score number "51 / 100" small relative to title — add a short "why this score" line and confidence meter; sub-score table needs bars, not just numbers; "Range 51–51" reads oddly — say "Uncertainty: low"; People's rank card is mostly empty space — add vote count/trend; fact table "Supports" column should link to criterion; Comments box lacks character limit/guidance text; "Report this idea" as a `<details>` arrow looks like a bug — make it a small button.
- **Submit (05):** good warnings. Fixes: put sign-in prompt as a single blocking banner with button; add character counters and a live "similar ideas already listed" check; collapse the patent text with a "read more" but keep the required tick; group the four declarations in a fieldset with legend (a11y); submit button disabled state must explain why.
- **Global:** nav has 6+ items on mobile — needs a menu button; footer has 8 legal links — group under "Legal"; check colour contrast of grey helper text (looks <4.5:1); visible focus rings; skip-to-content link.

## 2. Libraries (shortlist in bold)
| Need | Pick | Why / trade-offs |
|---|---|---|
|UI primitives|**shadcn/ui + Radix**|Copy-in components, accessible by default, no runtime lock-in; tree-shakeable|
|Search / command palette|**cmdk**|Tiny, keyboard-accessible; pair with server search (Postgres FTS)|
|Motion|**Motion (Framer Motion)** with `LazyMotion`, respect `prefers-reduced-motion`|Good React DX; full bundle heavy so lazy-load features. GSAP: powerful timelines, but imperative and bigger; only for one hero piece. Skip Lenis (smooth scroll hijacking hurts a11y/perf)|
|Charts|**Observable Plot** (or visx for bespoke)|Plot: small API, SVG, good defaults for bars/timelines. visx: low-level, React-native, more work. ECharts: rich but large bundle; D3: use pieces (d3-scale) only|
|Family-tree graph|**Cytoscape.js** (lazy, client-only) — or react-force-graph for a 'wow' view|Cytoscape: layouts (dagre/tree), mature, OK a11y if we also render a plain list. Sigma: best for thousands of nodes (WebGL), overkill now. Always provide text list fallback|
|Timeline|**Build with Plot/CSS**|vis-timeline is heavy & dated styling; react-chrono fine for story timelines but limited data density|
|Maps (origin places)|MapLibre GL — later|Free, vector; heavy (~WebGL), load only on map page|
Rules: server components first; dynamic-import every chart/graph; budget ~150 KB JS per page; Lighthouse ≥90; text alternative for every visual.

## 3. What each page shows
- **Home:** one-line promise; Top 10 scored (score + confidence + category); Idea of the Week; categories grid; New Ideas top 5 (opinion label); method trust strip (version, last updated).
- **Category:** intro; sortable table (rank, idea, score, confidence, origin date, People's rank); filters; timeline toggle; "missing data" honesty note.
- **Idea:** title, summary, type/date/place (with precision); score + sub-score bars + confidence + method version; People's rank card; sourced facts with checked dates; Downsides; For/Against; Built-on tree; credits; changelog; cite/embed; comments; report.
- **People's rank:** opinion label; vote-age fading explained; threshold (5 votes); ranks; link to scored rank for contrast.
- **New Ideas:** votes-only ranking; "not scored" note; new/top tabs; submit CTA; moderation note.
- **Method:** weights (trial), criteria definitions, sources per criterion, uncertainty, version history/changelog, what is not counted (downsides, votes).
- **Submit:** sign-in gate; patent warning; similar-ideas & prior-art helper; fields with counters; declarations; what happens next (moderation timeline).

## 4. Front-end lessons reusable by other directory sites (fishing, golf, rankings)
1. Lead with the list people came for (top results on home), not marketing copy.
2. Every fact shows its source + checked-on date inline; missing = shown as missing.
3. Sortable, filterable table + card view; tables must work on mobile (stacked rows).
4. Mobile nav menu; ≤5 top-level items; legal links grouped.
5. Server-render content; lazy-load maps/charts; JS budget per page; Lighthouse ≥90.
6. Accessibility: contrast ≥4.5:1, focus rings, labelled fieldsets, text fallback for maps/graphs, reduced motion.
7. Header search with keyboard shortcut.
8. Clear labels for opinion vs evidence (reviews/votes vs official facts).
9. Forms: counters, inline validation, explain disabled buttons, say what happens next.
10. SEO: titles ≤60 chars, one canonical, noindex filter/slider pages, sitemap in sync.
