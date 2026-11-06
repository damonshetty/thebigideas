# Content research (draft) - checked 1 Nov 2026
Live scored categories (app/src/seed.ts): medicine-and-health (11), communication-and-computing (11), energy-and-transport (10), scientific-breakthroughs (10) = 42 candidates. No scores assigned.

## Method
Only official/primary pages fetched this session, quoted verbatim, checked_on = 2026-11-01. Sources used:
- nobelprize.org prize summaries (recognition)
- original papers: publisher DOI records, with metadata read from api.crossref.org (originality, dates)
- patent offices: USPTO image PDFs (only the patent numbers could be checked, because the PDFs are images), DPMA DEPATISnet (Benz DE37435); patent dates came from the Google Patents copies of the patent texts
- archives: UK National Archives Discovery API (Watt draft, about 1769); W3C/CERN archive of the 1989 Web proposal
- statistics: WHO fact sheets, ITU press release, IEA report executive summaries, World Bank data API (ITU/ICAO-sourced indicators), WHO-ONT transplant observatory
Wikipedia used only as leads (leads.csv). IEEE History Center wiki (ethw.org) facts are imported as **secondary**: since 1 Nov 2026 (Damon's decision) they can be confirmed by staff and shown publicly with a "Secondary source" label; leads stay staff-only. Context stats that are not specific to an idea are flagged in source_type (e.g. "not jet-specific").

Pass 3 added: IEEE History Center Milestone citations (ethw.org), BIPM SI defining constants, NHM, NASA, CERN, ESA, NHGRI, FDA, CDC, WHO e-waste, IEA supply-chain pages, more National Archives Discovery records. Ember yearly CSV used only as a lead (independent, not official).

## Idea records (from 6 Nov 2026)
Each launch idea also has `research/ideas/<slug>.json` and a row in `research/ideas/index.csv`. See `research/ideas/README.md`. Those files are the editable record outside the database (sources, draft scores, summary history, open questions). Load them with `npm run import:idea-records`; compare them with `npm run check:idea-records`.

## Files
candidates.csv (42), facts.csv (136 facts: {'recognition': 29, 'longevity': 9, 'depth': 7, 'originality': 41, 'reach': 19, 'downside': 19, 'enabling': 12}), leads.csv (13: {'confirmed': 9, 'unconfirmed': 3, 'contradicted': 1}).

## Remaining gaps
- Every idea now has 2 or more criteria covered, but Depth, Longevity and Enabling are still thin.
- CONFLICT: World Bank says nuclear = 15.16% of world electricity (2025); Ember says 8.86%. Do not publish until resolved (IEA/IAEA PRIS pages are JS-rendered).
- No sourced downside yet (24): Insulin, Optical fibre communication, Wireless telegraphy (radio), Blue LED / efficient LED lighting, Photoelectric effect (basis of solar cells), DNA double helix, Quantum theory (energy quanta), Germ theory (tuberculosis bacillus), Cosmic microwave background (Big Bang evidence), Gravitational waves detection, Higgs mechanism, Discovery of the electron, CCD image sensor (digital imaging), Internet Protocol / TCP, Telephone, World Wide Web, Public-key cryptography, Powered aeroplane flight, AC electrical power transmission, Jet engine, Steam engine (separate condenser), Evolution by natural selection, General relativity, Information theory. Many are pure science discoveries where no official body states a harm - leave blank rather than invent. Aviation CO2 (IEA/ICAO pages JS-rendered) and Internet online harms (Ofcom) still to find.
- Credit nuance: IEEE Milestone credits GCHQ (Ellis, Cocks, Williamson, 1969-75) with public-key cryptography before Diffie-Hellman 1976; Stanley (1886) for the first practical AC system alongside Tesla's patent.
- Some context figures are not idea-specific (e-waste for all electronics, road deaths, air pollution, air passengers for jet engine); flagged in source_type.
- Unconfirmed leads: Turing Award 2015 (ACM blocked), GR 1915 field equations, Ember solar share.
- Patent dates for US174465, US821393, US382280 and GB347206 still come from the Google Patents copies; the USPTO PDFs are images, so they confirm only the patent numbers.
