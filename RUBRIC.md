# Big Ideas Score: scoring rubric (DRAFT for Damon's review)

Status: **DRAFT v0.1, not approved.** Nothing in this file is stored in the database or shown on the site.
The worked examples are **illustrative, not published**. No sub-scores have been entered for any real idea.

## Principles
1. **Only confirmed official or primary facts score.** A fact must come from an official or primary source to count towards the Score. Reliable secondary sources (e.g. the IEEE History Center wiki at ethw.org) may be confirmed and **shown** with a visible "Secondary source" label, but they **do not count towards the Score** (Damon's decision, 1 Nov 2026; may be revisited, see Question 6). **Enforced in code:** a non-example sub-score can't be saved unless it cites at least one confirmed official or primary fact on the same idea that supports that criterion (`Scores.subScores[].evidence`). Only scores on EXAMPLE ideas are exempt: the score's EXAMPLE flag is set from its idea and can't be ticked by hand, and EXAMPLE scores never appear in the ranking. A fact that a score cites can't be deleted, or unconfirmed, relabelled, moved or re-pointed at another criterion, if that would leave the score without qualifying evidence. /data-quality lists any score that still fails, including any EXAMPLE-flagged score on a real idea. Every fact needs a source URL, a checked-on date and staff confirmation (confirmedBy/confirmedAt). Leads (Wikipedia, aggregators) never score and are never shown.
2. **Each fact places an idea in a band, not on an exact number.** The reviewer records the band. If a precise number is needed later, use the band midpoint and say so.
3. **No fact means missing, not zero.** A missing criterion counts anywhere from 0 to 100, so the published range widens (see "Missing data").
4. **Downsides are shown, never scored.** They stay in their own section for balance, as now.
5. **Flagged or conflicting facts don't score** until they are resolved (for example, the nuclear share of electricity: World Bank 15.16% vs Ember 8.86%).
6. **Take the lowest band the evidence clearly supports.** If a fact could fit two bands, use the lower one and note why.

Weights (method v0.1, trial): Reach 25, Depth of impact 25, Longevity 15, Enabling power 15, Recognition 10, Originality 10.

## Bands by criterion

### Reach (25%): how many people it affects today
| Band | Anchor: the kind of sourced fact that puts an idea here |
|---|---|
| 81-100 | Official statistics show that **half or more of the world's population** uses it or benefits from it (e.g. a World Bank or ITU world share ≥ 50%). |
| 61-80 | An official world figure of **10-50%** of people, or over 1 billion people. |
| 41-60 | An official figure of **1-10%** worldwide, or national coverage ≥ 50% in several large countries. |
| 21-40 | Large but regional: one country or region, or tens of millions of people. |
| 0-20 | Niche or specialist use, with an official figure under 1 million people. |
Context figures that don't measure this idea alone (e.g. "air passengers" for the jet engine) can only support the band **below** the one they suggest. Their caveat is kept in `sourceNote`.

### Depth of impact (25%): how much it changes outcomes for those reached
| Band | Anchor |
|---|---|
| 81-100 | An official source states it **prevents death or eliminated a disease or major harm at scale** (e.g. WHO: smallpox eradicated). |
| 61-80 | An official source states it **removed a fundamental barrier** or brought a major, lasting gain in health, safety or capability. |
| 41-60 | An official source states a substantial measurable improvement (cost, time or output) in its field. |
| 21-40 | Modest improvement or convenience. |
| 0-20 | Marginal or cosmetic change. |

### Longevity (15%): how long it has mattered and still does
| Band | Anchor |
|---|---|
| 81-100 | A primary or official date **100 years or more** ago, and an official source shows it is still in core use or still being tested (e.g. NASA: general relativity "still being tested"). |
| 61-80 | 50-99 years, still in use. |
| 41-60 | 20-49 years, still in use. |
| 21-40 | 5-19 years, or old but now mostly replaced. |
| 0-20 | Under 5 years, or obsolete. |
Longevity needs **two facts**: an origin date and evidence of current use. With only one, the criterion is missing.

### Enabling power (15%): what it made possible
| Band | Anchor |
|---|---|
| 81-100 | An official source says it **led directly to a whole class of later technologies or fields** (e.g. IEEE Milestone: transistor "led directly to developments in solid-state devices that revolutionized the electronics industry"). |
| 61-80 | An official source names **major follow-on ideas** that it directly enabled. |
| 41-60 | One documented follow-on use that is important in its field. |
| 21-40 | A follow-on is plausible but the source does not state the causal link (e.g. NHGRI follow-on work, "causal link not stated"). |
| 0-20 | No documented follow-on. |

### Recognition (10%): formal recognition specific to this idea
| Band | Anchor |
|---|---|
| 81-100 | A top international prize **for this idea**, in the official citation (Nobel, Turing Award or equivalent). |
| 61-80 | An IEEE Milestone, or a major national or professional honour naming the idea. |
| 41-60 | Named in an official standard, an agency history or an institutional collection as a landmark. |
| 21-40 | A field-specific or regional award. |
| 0-20 | None found **after a documented search**. If nobody has searched, the criterion is missing. |
Unconfirmed leads, such as the 2015 Turing Award (ACM page blocked), do not count until they are confirmed.

### Originality (10%): how new it was when it appeared
| Band | Anchor |
|---|---|
| 81-100 | A primary record (paper, patent or archive) shows it first here, and **no earlier independent work** appears in our sources. |
| 61-80 | An original primary record, but sources credit **earlier or parallel** work by others (shared or disputed credit). |
| 41-60 | A significant improvement on, or combination of, documented earlier ideas. |
| 21-40 | An incremental refinement. |
| 0-20 | A re-application of an existing idea, with no documented novelty. |

## Missing data
- Public wording: a score input with no value is shown as **"No sourced data"** (Damon, 1 Nov 2026). Optional descriptive fields (origin date, place, etc.) are simply hidden when empty.
- The engine (`computeScore`) already does this: a criterion with no value adds 0 to the low end and its full weight to the high end. The site then shows "Uncertainty" and a confidence level, never a single number.
- With bands, the low end uses each band's lower bound and the high end uses its upper bound. Missing criteria still count as 0-100.
- **No idea gets a single headline score until all six criteria have a band.** Until then the page shows the range.
- Suggested publication bar for Damon to decide: at least 4 of the 6 criteria have bands, **including Reach or Depth**. Otherwise the page says "Not yet scored".

## Tie-breaks (used in that order)
1. Higher coverage (more criteria with a band).
2. Higher low end of the range (the evidence that is certain).
3. More confirmed facts from different sources.
4. Earlier origin date.
5. Alphabetical by title, and labelled "tied".

## Worked examples: ILLUSTRATIVE, NOT PUBLISHED
These use real facts from the research import (`research/facts.csv`, checked 1 Nov 2026). They only show how the bands work. They are not scores, and nothing is stored.
Range arithmetic: for each banded criterion, the band's lower and upper bounds × the weight. Each missing criterion adds 0 to the low end and its full weight to the high end.

### 1. Penicillin
| Fact (verbatim, source) | Criterion | Band supported | Why |
|---|---|---|---|
| Nobel Prize in Physiology or Medicine 1945, Fleming, Chain, Florey "for the discovery of penicillin and its curative effect in various infectious diseases" (nobelprize.org) | Recognition | 81-100 | Top international prize, and the citation names the idea. |
| Chain, Florey, Gardner, Heatley et al., "Penicillin as a chemotherapeutic agent", The Lancet 236:226-228, 1940-08 (DOI) | Originality | 61-80 | A primary paper, but the credit is spread across discovery (Fleming) and the therapeutic work, so it is not "first and alone". |
| WHO: antimicrobial resistance associated with "more than 4.7 million deaths globally in 2021" | Downside | not scored | Shown for balance only. |
Missing: Reach, Depth, Longevity, Enabling (80% of the weight). **Illustrative range: 14.2-98.** That is far too wide to publish, so the next research step is a WHO or official depth or reach fact.

### 2. Public-key cryptography
| Fact | Criterion | Band | Why |
|---|---|---|---|
| IEEE Milestone: GCHQ, "by 1975 James Ellis had proved that a symmetric secret-key system is unnecessary and Clifford Cocks with Malcolm Williamson showed how such 'public-key cryptography' could be achieved ... kept secret until 1997" (ethw.org) | Originality | 61-80 | Earlier, parallel work exists, so credit is shared with Diffie and Hellman. |
| Diffie & Hellman, "New directions in cryptography", IEEE Trans. Inf. Theory 22:644-654, 1976-11 (DOI) | Originality | (same band) | Same criterion; it confirms the shared credit. |
| IEEE Milestone: "Until then it was believed that secure communication was impossible without exchange of a secret key, with key distribution a major impediment." | Depth | 61-80 | An official source says it removed a fundamental barrier. |
Recognition: the IEEE Milestone could support 61-80, but our import tags that fact as Originality, and the Turing Award lead is unconfirmed. **Left as missing, for Damon to decide.**
Missing: Reach, Longevity, Enabling, Recognition (65%). **Illustrative range: 21.4-93.**

### 3. Transistor
| Fact | Criterion | Band | Why |
|---|---|---|---|
| Nobel Prize in Physics 1956, Shockley, Bardeen, Brattain "for their researches on semiconductors and their discovery of the transistor effect" | Recognition | 81-100 | Top prize, and the citation names the idea. |
| Bardeen & Brattain, "The Transistor, A Semi-Conductor Triode", Phys. Rev. 74:230-231, 1948-07-15 (DOI), plus the IEEE Milestone "First Transistor", Bell Labs, 17 Nov-23 Dec 1947 | Originality | 81-100 | A primary record, and no earlier independent work appears in our sources. |
| IEEE Milestone: "This led directly to developments in solid-state devices that revolutionized the electronics industry and changed the way people around the world lived, learned, worked, and played." | Enabling | 81-100 | An official source says it led directly to a whole class of technologies. |
| WHO: e-waste "62 million tonnes ... produced globally" in 2022 (covers all electronics) | Downside | not scored | Context only, not specific to the transistor. |
Missing: Reach, Depth, Longevity (65%). **Illustrative range: 28.4-100.**

The examples show that recognition and originality are well covered, while Reach, Depth and Longevity are the gaps. That matches the research README.

## Questions for Damon
1. Are the weights right (25/25/15/15/10/10)?
2. Should we record bands only, or a number within the band?
3. What is the publication bar (suggested above: 4 of 6 criteria, including Reach or Depth)?
4. Should an IEEE Milestone count as Recognition, Enabling or both? (One fact can currently support only one criterion.)
5. How should context statistics that aren't specific to the idea be handled (suggested: one band lower)?
6. **Secondary facts and the Score: DECIDED 1 Nov 2026 (Damon).** Confirmed secondary-source facts are shown publicly with their label but do **not** count towards the Score for now. A sub-score may only rest on official or primary facts. This may be revisited later (options then: count fully, or count one band lower / at lower confidence).
