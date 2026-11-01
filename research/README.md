# Content research (draft) - checked 1 Nov 2026
Live scored categories (app/src/seed.ts): medicine-and-health (11), communication-and-computing (11), energy-and-transport (10), scientific-breakthroughs (10) = 42 candidates. No scores assigned.

## Method
Only official/primary pages fetched this session, quoted verbatim, checked_on = 2026-11-01. Sources used:
- nobelprize.org prize summaries (recognition)
- original papers: publisher DOI records, with metadata read from api.crossref.org (originality, dates)
- patent offices: USPTO image PDFs (only the patent numbers could be checked, because the PDFs are images), DPMA DEPATISnet (Benz DE37435); patent dates came from the Google Patents copies of the patent texts
- archives: UK National Archives Discovery API (Watt draft, about 1769); W3C/CERN archive of the 1989 Web proposal
- statistics: WHO fact sheets, ITU press release, IEA report executive summaries, World Bank data API (ITU/ICAO-sourced indicators), WHO-ONT transplant observatory
Wikipedia used only as leads (leads.csv). Context stats that are not specific to an idea are flagged in source_type (e.g. "not jet-specific").

## Files
candidates.csv, facts.csv (98 facts: originality 36, recognition 28, reach 18, downside 8, depth 3, enabling 3, longevity 2), leads.csv (11: 8 confirmed, 3 unconfirmed, 0 contradicted).

## Remaining gaps
- Depth, Longevity, Enabling: very thin across all ideas; most science ideas have no reach measure by nature.
- Ideas with only one criterion: Telephone, Steam engine, Public-key crypto, Information theory, Evolution, General relativity, Integrated circuit, Mobile telephony, Radio, Quantum theory, Radioactivity.
- Downsides only for penicillin (AMR), X-ray/CT (radiation), IVF (access), smallpox/vaccination (access gap), fission (Chernobyl), petrol car (road deaths, air pollution: all-source figures).
- Unconfirmed leads: Diffie-Hellman Turing Award (ACM site behind Cloudflare), Origin of Species 1859 date, GR 1915 field equations.
- Patent dates for US174465, US821393, US382280 and GB347206 are from the Google Patents copies; the USPTO PDFs confirm the patent numbers but are images, so the dates could not be read from them; GB347206 not checked on Espacenet (JS/OPS needs key).
- IEA solar/nuclear pages are JS charts; no solar-only generation figure yet. COVID vaccine dose totals from WHO data were not used (not mRNA-specific; would need computation).
