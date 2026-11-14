# Confirmation checklist (14 November 2026, Europe/London)

A tick list for Damon to confirm the facts in the 32 sourced shortlist records. Nothing is confirmed yet: every `confirmed_by` and `confirmed_at` is blank. Ideas come in order of fewest blockers first.

Blockers for an idea are counted as the sum of:

- empty bands;
- sources that are part-read or metadata only;
- bands that rest on one source;
- bands marked not confirmable;
- the bot’s band calls still awaiting review;
- open questions that name Damon.

Each idea first lists what Damon needs to decide: the bot’s band calls, bands that are not yet confirmable, and questions that name Damon. These come straight from the record and are not tick boxes. Then come the facts to tick.

How to use it:

1. Open the link, or the Wayback snapshot if one is shown.
2. Check that the page says what the claim says. The exact quote is in the record, `research/ideas/<slug>.json`.
3. Tick the box.
4. Record the tick by filling `confirmed_by` and `confirmed_at` for that source in the record, or ask the bot to do it.

What the flags mean:

- **part-read** or **metadata only**: only part of the text, or only the catalogue record, was read. Read the rest before ticking.
- **single source for its band**: nothing else backs that band.
- **not confirmable on this source**: the band is a draft, and this source alone is not enough to confirm it.
- **operator’s own source**: the organisation that runs the idea reports on itself, so the fact is not independent.
- **context only** and **downside note**: these fill no band. Ticking them confirms only that the source says this.
- **band is empty**: the source is recorded but scores nothing.
- **no Wayback snapshot**: there is no saved copy, so check the live page.

Leads (pages that were blocked, or not opened) are not listed; they hold no facts.

## 1. World Wide Web (draft 12.3–92): 4 blockers

Blockers: 4 empty bands, 0 part-read or metadata-only sources, 0 single-source bands, 0 not-confirmable bands, 0 band calls to review and 0 questions for Damon. Record: `research/ideas/world-wide-web.json`.

- [ ] **Originality** (primary): Original 1989/1990 CERN proposal for what became the Web. Checked on 6 Nov 2026. Link: https://www.w3.org/History/1989/proposal.html — snapshot: https://web.archive.org/web/20261106145751/https://www.w3.org/History/1989/proposal.html
- [ ] **Originality** (official): W3C biography stating invention at CERN in 1989 and first client and server in 1990. Checked on 6 Nov 2026. Link: https://www.w3.org/People/Berners-Lee/ — snapshot: https://web.archive.org/web/20261106145741/https://www.w3.org/People/Berners-Lee/
- [ ] **Longevity** (official): CERN still hosts a page for the first website. Checked on 6 Nov 2026. Link: https://info.cern.ch/ — snapshot: https://web.archive.org/web/20261106145802/https://info.cern.ch/
- [ ] **Context** (official): World share of people using the Internet (context only; not the Web). Checked on 6 Nov 2026. Flags: context only, fills no band. Link: https://api.worldbank.org/v2/country/WLD/indicator/IT.NET.USER.ZS?format=json&mrnev=1 — snapshot: https://web.archive.org/web/20261106145818/https://api.worldbank.org/v2/country/WLD/indicator/IT.NET.USER.ZS?format=json&mrnev=1

## 2. Comparative advantage (draft 18.3–94): 6 blockers

Blockers: 4 empty bands, 0 part-read or metadata-only sources, 1 single-source band, 0 not-confirmable bands, 1 band call to review and 0 questions for Damon. Record: `research/ideas/comparative-advantage.json`.

For Damon to decide (no tick until decided):

- Band call, enabling 41–60: One documented follow-on use: the WTO’s case for open trade rests on the principle of comparative advantage (the WTO page shows no date).

Facts to tick:

- [ ] **Longevity** (official): WTO World Trade Report 2008: Ricardo presented his model in 1817 (origin date). Checked on 14 Nov 2026. Link: https://www.wto.org/english/res_e/booksp_e/anrep_e/wtr08-2c_e.pdf — snapshot: https://web.archive.org/web/20261114144524/https://www.wto.org/english/res_e/booksp_e/anrep_e/wtr08-2c_e.pdf
- [ ] **Longevity** (official): WTO “The case for open trade”: the WTO explains trade policy today with Ricardo’s principle of comparative advantage (current use) (page shows no date). Checked on 14 Nov 2026. Link: https://www.wto.org/english/thewto_e/whatis_e/tif_e/fact3_e.htm — snapshot: https://web.archive.org/web/20261114144456/https://www.wto.org/english/thewto_e/whatis_e/tif_e/fact3_e.htm
- [ ] **Enabling** (official): WTO: the principle of comparative advantage is the basis of its case for open trade (page shows no date). Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.wto.org/english/thewto_e/whatis_e/tif_e/fact3_e.htm — snapshot: https://web.archive.org/web/20261114144456/https://www.wto.org/english/thewto_e/whatis_e/tif_e/fact3_e.htm
- [ ] **Context** (official): WTO World Trade Report 2008: early contributions still relevant but not enough; newer theories built since. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.wto.org/english/res_e/booksp_e/anrep_e/wtr08-2c_e.pdf — snapshot: https://web.archive.org/web/20261114144524/https://www.wto.org/english/res_e/booksp_e/anrep_e/wtr08-2c_e.pdf
- [ ] **Downside** (official): WTO World Trade Report 2008: the case that trade benefits a whole country assumes income can be redistributed. Checked on 14 Nov 2026. Flags: downside note, not scored. Link: https://www.wto.org/english/res_e/booksp_e/anrep_e/wtr08-2c_e.pdf — snapshot: https://web.archive.org/web/20261114144524/https://www.wto.org/english/res_e/booksp_e/anrep_e/wtr08-2c_e.pdf

## 3. Internet Protocol / TCP (draft 12.3–92): 6 blockers

Blockers: 4 empty bands, 1 part-read or metadata-only source, 0 single-source bands, 0 not-confirmable bands, 0 band calls to review and 1 question for Damon. Record: `research/ideas/internet-protocol-tcp.json`.

For Damon to decide (no tick until decided):

- Question: Reach: every Internet user’s traffic travels over IP, so the World Bank/ITU 73.6% figure may arguably measure IP’s reach. It is held as context only in this draft. That is a conservative draft hold, the same treatment as in the World Wide Web record (Internet users are not Web users), not a final ruling that the figure cannot count. Damon or the reviewer to decide.

Facts to tick:

- [ ] **Originality** (primary): Cerf and Kahn 1974 paper describing a protocol for packet network intercommunication. Checked on 10 Nov 2026. Flags: metadata only, paper not read; no Wayback snapshot. Link: https://doi.org/10.1109/TCOM.1974.1092259
- [ ] **Longevity** (primary): RFC 791, Internet Protocol, September 1981 (origin date of the IP specification). Checked on 10 Nov 2026. Link: https://www.rfc-editor.org/rfc/rfc791.txt — snapshot: https://web.archive.org/web/20261110142153/https://www.rfc-editor.org/rfc/rfc791.txt
- [ ] **Longevity** (official): RFC Editor: RFC 791 is still an Internet Standard (STD 5), not obsoleted. Checked on 10 Nov 2026. Link: https://www.rfc-editor.org/rfc/rfc791.json — snapshot: https://web.archive.org/web/20261110141651/https://www.rfc-editor.org/rfc/rfc791.json
- [ ] **Context** (primary): RFC 793, Transmission Control Protocol, September 1981. Checked on 10 Nov 2026. Flags: context only, fills no band. Link: https://www.rfc-editor.org/rfc/rfc793.txt — snapshot: https://web.archive.org/web/20261110142205/https://www.rfc-editor.org/rfc/rfc793.txt
- [ ] **Context** (official): RFC 9293 (August 2022) replaces RFC 793 as the current TCP standard. Checked on 10 Nov 2026. Flags: context only, fills no band. Link: https://www.rfc-editor.org/rfc/rfc9293.html — snapshot: https://web.archive.org/web/20261110142219/https://www.rfc-editor.org/rfc/rfc9293.html
- [ ] **Context** (official): World share of people using the Internet (context only). Checked on 10 Nov 2026. Flags: context only, fills no band. Link: https://api.worldbank.org/v2/country/WLD/indicator/IT.NET.USER.ZS?format=json&mrnev=1 — snapshot: https://web.archive.org/web/20261110141703/https://api.worldbank.org/v2/country/WLD/indicator/IT.NET.USER.ZS?format=json&mrnev=1

## 4. Powered aeroplane flight (draft 33.5–93): 6 blockers

Blockers: 2 empty bands, 1 part-read or metadata-only source, 2 single-source bands, 0 not-confirmable bands, 0 band calls to review and 1 question for Damon. Record: `research/ideas/powered-aeroplane-flight.json`.

For Damon to decide (no tick until decided):

- Question: Enabling is 61–80, now on two official sources (NASM and NPS). “Foundation of aeronautical engineering” / “launched the aviation age” might support 81–100 (a whole field); Damon or staff to decide.

Facts to tick:

- [ ] **Originality** (primary): US patent 821,393, “Flying-Machine”, O. and W. Wright: application filed 23 March 1903, patented 22 May 1906. Checked on 10 Nov 2026. Flags: part-read; single source for its band. Link: https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/0821393 — snapshot: https://web.archive.org/web/20261110144225/https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/0821393
- [ ] **Longevity** (official): NASM: first powered aeroplane flights, Kitty Hawk, 17 December 1903 (origin date). Checked on 10 Nov 2026. Link: https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000 — snapshot: https://web.archive.org/web/20261110144120/https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000
- [ ] **Enabling** (official): NASM: the Wrights’ work established the foundation of aeronautical engineering. Checked on 10 Nov 2026. Link: https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000 — snapshot: https://web.archive.org/web/20261110144120/https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000
- [ ] **Longevity** (official): World Bank (ICAO data): air passengers carried worldwide, 2023 (evidence of current use). Checked on 10 Nov 2026. Link: https://api.worldbank.org/v2/country/WLD/indicator/IS.AIR.PSGR?format=json&mrnev=1 — snapshot: https://web.archive.org/web/20261110144405/https://api.worldbank.org/v2/country/WLD/indicator/IS.AIR.PSGR?format=json&mrnev=1
- [ ] **Context** (official): Air passengers carried, 2023: about 4.27 billion (context only for reach). Checked on 10 Nov 2026. Flags: context only, fills no band. Link: https://api.worldbank.org/v2/country/WLD/indicator/IS.AIR.PSGR?format=json&mrnev=1 — snapshot: https://web.archive.org/web/20261110144405/https://api.worldbank.org/v2/country/WLD/indicator/IS.AIR.PSGR?format=json&mrnev=1
- [ ] **Recognition** (official): Congressional Gold Medal to the Wright Brothers, 4 March 1909, for demonstrating the potential of aerial navigation. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://history.house.gov/Institution/Gold-Medal/Gold-Medal-Recipients/ — snapshot: https://web.archive.org/web/20261110144343/https://history.house.gov/Institution/Gold-Medal/Gold-Medal-Recipients/
- [ ] **Context** (official): Smithsonian: as many as a dozen people have claimed to have flown before the Wrights (disputed first). Checked on 10 Nov 2026. Flags: context only, fills no band. Link: https://airandspace.si.edu/newsroom/press-releases/did-gustave-whitehead-beat-wright-brothers — snapshot: https://web.archive.org/web/20261110144320/https://airandspace.si.edu/newsroom/press-releases/did-gustave-whitehead-beat-wright-brothers
- [ ] **Downside** (official): European Commission: aviation produced 2% of global CO2 emissions in 2022. Checked on 10 Nov 2026. Flags: downside note, not scored. Link: https://climate.ec.europa.eu/areas-action/transport-decarbonisation/reducing-emissions-aviation_en — snapshot: https://web.archive.org/web/20261110144420/https://climate.ec.europa.eu/areas-action/transport-decarbonisation/reducing-emissions-aviation_en
- [ ] **Longevity** (official): NPS: four powered flights on 17 December 1903, reported by telegram the same afternoon (origin date, independent of NASM). Checked on 14 Nov 2026. Link: https://www.nps.gov/articles/wright-brothers-national-memorial-site-of-the-first-controlled-powered-flight-teaching-with-historic-places.htm — snapshot: https://web.archive.org/web/20261114135452/https://www.nps.gov/articles/wright-brothers-national-memorial-site-of-the-first-controlled-powered-flight-teaching-with-historic-places.htm
- [ ] **Enabling** (official): NPS: the 17 December 1903 flight “effectively launched the aviation age”. Checked on 14 Nov 2026. Link: https://www.nps.gov/articles/wright-brothers-national-memorial-site-of-the-first-controlled-powered-flight-teaching-with-historic-places.htm — snapshot: https://web.archive.org/web/20261114135452/https://www.nps.gov/articles/wright-brothers-national-memorial-site-of-the-first-controlled-powered-flight-teaching-with-historic-places.htm

## 5. Smallpox vaccination and eradication (draft 26.4–98): 6 blockers

Blockers: 4 empty bands, 0 part-read or metadata-only sources, 2 single-source bands, 0 not-confirmable bands, 0 band calls to review and 0 questions for Damon. Record: `research/ideas/smallpox-vaccination-and-eradication.json`.

- [ ] **Depth** (official): WHO declared smallpox eradicated; only infectious disease to achieve this. Checked on 6 Nov 2026. Flags: single source for its band. Link: https://www.who.int/health-topics/smallpox — snapshot: https://web.archive.org/web/20261106145550/https://www.who.int/health-topics/smallpox
- [ ] **Originality** (official): WHO statement that Jenner created the first successful vaccine in 1796. Checked on 6 Nov 2026. Flags: single source for its band. Link: https://www.who.int/health-topics/smallpox — snapshot: https://web.archive.org/web/20261106145550/https://www.who.int/health-topics/smallpox
- [ ] **Longevity** (official): Last known natural case, and dates of the intensified campaign and certification — historical timeline only. Checked on 6 Nov 2026. Flags: band is empty, so this fills nothing. Link: https://www.who.int/health-topics/smallpox — snapshot: https://web.archive.org/web/20261106145550/https://www.who.int/health-topics/smallpox

## 6. Solar photovoltaic electricity (draft 29.7–77): 6 blockers

Blockers: 2 empty bands, 1 part-read or metadata-only source, 2 single-source bands, 0 not-confirmable bands, 0 band calls to review and 1 question for Damon. Record: `research/ideas/solar-photovoltaic-electricity.json`.

For Damon to decide (no tick until decided):

- Question: Originality is 41–60: the DOE timeline shows earlier photovoltaic cells (1839, 1883), so the 1954 cell is a major improvement rather than a first. 61–80 would treat it as an original record with shared credit; Damon or staff to decide.

Facts to tick:

- [ ] **Originality** (primary): Chapin, Fuller and Pearson 1954, silicon p-n junction photocell, Journal of Applied Physics 25(5):676–677. Checked on 10 Nov 2026. Flags: metadata only, paper not read; no Wayback snapshot. Link: https://doi.org/10.1063/1.1721711
- [ ] **Originality** (official): US DOE solar timeline: earlier photovoltaic work (Becquerel 1839, Fritts 1883) and the 1954 Bell Labs silicon cell. Checked on 10 Nov 2026. Link: https://www1.eere.energy.gov/solar/pdfs/solar_timeline.pdf — snapshot: https://web.archive.org/web/20261110145113/https://www1.eere.energy.gov/solar/pdfs/solar_timeline.pdf
- [ ] **Enabling** (official): US DOE: Bell Labs cells powered the first US satellite in 1958 and Telstar 1 in 1962. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.energy.gov/cmei/articles/display-smithsonian-shares-history-solar — snapshot: https://web.archive.org/web/20261110145128/https://www.energy.gov/cmei/articles/display-smithsonian-shares-history-solar
- [ ] **Depth** (official): IEA: cost decline of more than 80% made solar PV the most affordable electricity generation technology in many parts of the world. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.iea.org/reports/solar-pv-global-supply-chains/executive-summary — snapshot: https://web.archive.org/web/20261110145217/https://www.iea.org/reports/solar-pv-global-supply-chains/executive-summary
- [ ] **Longevity** (official): IEA Renewables 2025: adoption of solar PV is accelerating; installations above expectation in the EU (evidence of current use). Checked on 10 Nov 2026. Link: https://www.iea.org/reports/renewables-2025/executive-summary — snapshot: https://web.archive.org/web/20261110145153/https://www.iea.org/reports/renewables-2025/executive-summary
- [ ] **Downside** (official): IEA: China’s share of every solar panel manufacturing stage exceeds 80% (supply concentration). Checked on 10 Nov 2026. Flags: downside note, not scored. Link: https://www.iea.org/reports/solar-pv-global-supply-chains/executive-summary — snapshot: https://web.archive.org/web/20261110145217/https://www.iea.org/reports/solar-pv-global-supply-chains/executive-summary

## 7. Double-entry bookkeeping (draft 25.4–93): 7 blockers

Blockers: 3 empty bands, 0 part-read or metadata-only sources, 2 single-source bands, 0 not-confirmable bands, 2 band calls to review and 0 questions for Damon. Record: `research/ideas/double-entry-bookkeeping.json`.

For Damon to decide (no tick until decided):

- Band call, enabling 61–80: ICAEW calls it the foundation of modern accounting and says Pacioli’s section was the basis for bookkeeping manuals for at least a century.
- Band call, recognition 41–60: ICAEW Library lists Pacioli’s Summa, the first printed description, under “Highlights of the collection”, and calls it “the first great work on mathematics to be printed”.

Facts to tick:

- [ ] **Longevity** (official): ICAEW: early double-entry in the books of the commune of Genoa from about 1327 (origin date). Checked on 14 Nov 2026. Link: https://www.icaew.com/library/library-collection/historical-accounting-literature/earliest-books-on-bookkeeping — snapshot: https://web.archive.org/web/20261114144409/https://www.icaew.com/library/library-collection/historical-accounting-literature/earliest-books-on-bookkeeping
- [ ] **Context** (official): ICAEW: Pacioli did not invent double-entry; he recorded the Venetian system (earlier work, inventor unknown). Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.icaew.com/library/library-collection/historical-accounting-literature/earliest-books-on-bookkeeping — snapshot: https://web.archive.org/web/20261114144409/https://www.icaew.com/library/library-collection/historical-accounting-literature/earliest-books-on-bookkeeping
- [ ] **Longevity** (official): ICAEW: Pacioli’s Summa (Venice, 1494) set down the system of accounting that remains in use today. Checked on 14 Nov 2026. Link: https://www.icaew.com/library/library-collection/historical-accounting-literature/highlights-of-the-collection/summa-di-arithmetica — snapshot: https://web.archive.org/web/20261114144322/https://www.icaew.com/library/library-collection/historical-accounting-literature/highlights-of-the-collection/summa-di-arithmetica
- [ ] **Recognition** (official): ICAEW Library lists Pacioli’s Summa, with its double-entry section, under “Highlights of the collection” in its historical accounting literature. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.icaew.com/library/library-collection/historical-accounting-literature/highlights-of-the-collection/summa-di-arithmetica — snapshot: https://web.archive.org/web/20261114144322/https://www.icaew.com/library/library-collection/historical-accounting-literature/highlights-of-the-collection/summa-di-arithmetica
- [ ] **Enabling** (official): ICAEW: double-entry is the foundation of modern accounting; Pacioli’s section was the basis for bookkeeping manuals for at least a century. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.icaew.com/library/library-collection/historical-accounting-literature/pacioli — snapshot: https://web.archive.org/web/20261114144345/https://www.icaew.com/library/library-collection/historical-accounting-literature/pacioli
- [ ] **Longevity** (official): ICAEW: double-entry is still taught today, fundamentals largely unchanged for over 500 years (current use). Checked on 14 Nov 2026. Link: https://www.icaew.com/library/library-collection/historical-accounting-literature/pacioli — snapshot: https://web.archive.org/web/20261114144345/https://www.icaew.com/library/library-collection/historical-accounting-literature/pacioli
- [ ] **Longevity** (official): IRS Publication 583 (Rev. December 2024): explains double-entry bookkeeping to small businesses (current use). Checked on 14 Nov 2026. Link: https://www.irs.gov/publications/p583 — snapshot: https://web.archive.org/web/20261114144432/https://www.irs.gov/publications/p583

## 8. Germ theory (tuberculosis bacillus) (draft 32.5–92): 7 blockers

Blockers: 2 empty bands, 0 part-read or metadata-only sources, 3 single-source bands, 0 not-confirmable bands, 2 band calls to review and 0 questions for Damon. Record: `research/ideas/germ-theory-tuberculosis-bacillus.json`.

For Damon to decide (no tick until decided):

- Band call, enabling 41–60: DRAFT. WHO says the discovery opened the way towards diagnosing and curing TB: one documented follow-on area, band 41–60.
- Band call, originality 61–80: DRAFT. A primary record (Koch’s 1882 lecture, read in full in the RKI reproduction) shows the bacillus as the cause, but Koch himself credits earlier work by Villemin and others on transmission: earlier work by others, band 61–80.

Facts to tick:

- [ ] **Recognition** (official): Nobel Prize in Physiology or Medicine 1905: Robert Koch, for his work on tuberculosis. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/medicine/1905/summary/ — snapshot: https://web.archive.org/web/20261114140051/https://www.nobelprize.org/prizes/medicine/1905/summary/
- [ ] **Originality** (primary): Koch, “Die Ätiologie der Tuberkulose”, lecture of 24 March 1882 (Berliner klinische Wochenschrift 1882, Nr. 15): the bacilli are the cause of tuberculosis; credits Villemin’s earlier transmission work. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://edoc.rki.de/bitstream/handle/176904/5163/428-445.pdf — snapshot: https://web.archive.org/web/20261114140139/https://edoc.rki.de/bitstream/handle/176904/5163/428-445.pdf
- [ ] **Longevity** (primary): Koch’s lecture to the Physiological Society in Berlin, 24 March 1882 (origin date). Checked on 14 Nov 2026. Link: https://edoc.rki.de/bitstream/handle/176904/5163/428-445.pdf — snapshot: https://web.archive.org/web/20261114140139/https://edoc.rki.de/bitstream/handle/176904/5163/428-445.pdf
- [ ] **Context** (official): Robert Koch Institute repository record: “Die Ätiologie der Tuberkulose”, in Gesammelte Werke Robert Kochs, Band 1. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://edoc.rki.de/handle/176904/5163 — snapshot: https://web.archive.org/web/20261114140153/https://edoc.rki.de/handle/176904/5163
- [ ] **Context** (official): Nobel Prize site: Koch discovered and described the TB bacterium in 1882; tuberculin proved ineffective as a cure; he was not entirely correct about human and animal TB. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.nobelprize.org/prizes/medicine/1905/koch/facts/ — snapshot: https://web.archive.org/web/20261114140115/https://www.nobelprize.org/prizes/medicine/1905/koch/facts/
- [ ] **Enabling** (official): WHO: Koch’s 1882 announcement “opened the way towards diagnosing and curing” TB. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.who.int/campaigns/world-tb-day — snapshot: https://web.archive.org/web/20261114140356/https://www.who.int/campaigns/world-tb-day
- [ ] **Longevity** (official): WHO TB fact sheet (12 November 2026): TB is an infectious disease caused by bacteria, preventable and curable (current use). Checked on 14 Nov 2026. Link: https://www.who.int/news-room/fact-sheets/detail/tuberculosis — snapshot: https://web.archive.org/web/20261114140222/https://www.who.int/news-room/fact-sheets/detail/tuberculosis
- [ ] **Context** (official): WHO: global efforts against TB saved an estimated 86 million lives since 2000. Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://www.who.int/news-room/fact-sheets/detail/tuberculosis — snapshot: https://web.archive.org/web/20261114140222/https://www.who.int/news-room/fact-sheets/detail/tuberculosis
- [ ] **Context** (official): WHO: 1.13 million people died from TB in 2025. Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://www.who.int/news-room/fact-sheets/detail/tuberculosis — snapshot: https://web.archive.org/web/20261114140222/https://www.who.int/news-room/fact-sheets/detail/tuberculosis

## 9. Nuclear fission (draft 32.5–92): 7 blockers

Blockers: 2 empty bands, 2 part-read or metadata-only sources, 2 single-source bands, 0 not-confirmable bands, 0 band calls to review and 1 question for Damon. Record: `research/ideas/nuclear-fission.json`.

For Damon to decide (no tick until decided):

- Question: Enabling is 61–80 (the ceremony speech names atomic energy and the atomic bomb). Nuclear power plus weapons might support 81–100 (a whole class of technologies), but the speech is a 1940s expectation, not a record of what followed; Damon or staff to decide.

Facts to tick:

- [ ] **Recognition** (official): Nobel Prize in Chemistry 1944, official motivation naming fission. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/chemistry/1944/summary/ — snapshot: https://web.archive.org/web/20261110144802/https://www.nobelprize.org/prizes/chemistry/1944/summary/
- [ ] **Originality** (primary): Hahn and Strassmann, Die Naturwissenschaften 27(1):11–15, January 1939. Checked on 10 Nov 2026. Flags: metadata only, paper not read; no Wayback snapshot. Link: https://doi.org/10.1007/BF01488241
- [ ] **Originality** (primary): Meitner and Frisch, “Disintegration of Uranium by Neutrons: a New Type of Nuclear Reaction”, Nature 143:239–240, 11 February 1939. Checked on 10 Nov 2026. Flags: metadata only, paper not read; no Wayback snapshot. Link: https://doi.org/10.1038/143239a0
- [ ] **Enabling** (official): Nobel ceremony speech: the discovery opened the way to atomic energy and the atomic bomb. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/chemistry/1944/ceremony-speech/ — snapshot: https://web.archive.org/web/20261110144919/https://www.nobelprize.org/prizes/chemistry/1944/ceremony-speech/
- [ ] **Longevity** (official): IAEA: 413 operational nuclear power reactors at end 2025, 2,635.3 TWh produced in 2025 (evidence of current use). Checked on 10 Nov 2026. Link: https://www-pub.iaea.org/MTCD/publications/PDF/RDS-2_46web.pdf — snapshot: https://web.archive.org/web/20261110144942/https://www-pub.iaea.org/MTCD/publications/PDF/RDS-2_46web.pdf
- [ ] **Context** (official): IAEA nuclear electricity production 2025, in TWh (context only for reach). Checked on 10 Nov 2026. Flags: context only, fills no band. Link: https://www-pub.iaea.org/MTCD/publications/PDF/RDS-2_46web.pdf — snapshot: https://web.archive.org/web/20261110144942/https://www-pub.iaea.org/MTCD/publications/PDF/RDS-2_46web.pdf
- [ ] **Downside** (official): UNSCEAR: Chernobyl 1986 killed 30 workers within weeks; more than 6,000 thyroid cancers in people exposed as children. Checked on 10 Nov 2026. Flags: downside note, not scored. Link: https://www.unscear.org/unscear/en/areas-of-work/chernobyl.html — snapshot: https://web.archive.org/web/20261110145047/https://www.unscear.org/unscear/en/areas-of-work/chernobyl.html

## 10. Penicillin (draft 14.2–98): 7 blockers

Blockers: 4 empty bands, 1 part-read or metadata-only source, 2 single-source bands, 0 not-confirmable bands, 0 band calls to review and 0 questions for Damon. Record: `research/ideas/penicillin.json`.

- [ ] **Recognition** (official): Nobel Prize in Physiology or Medicine 1945, official motivation naming penicillin. Checked on 6 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/medicine/1945/summary/ — snapshot: https://web.archive.org/web/20261106145528/https://www.nobelprize.org/prizes/medicine/1945/summary/
- [ ] **Originality** (primary): Original 1940 Lancet paper showing penicillin as a chemotherapeutic agent. Checked on 6 Nov 2026. Flags: metadata only, paper not read; single source for its band; no Wayback snapshot. Link: https://doi.org/10.1016/S0140-6736(01)08728-1
- [ ] **Downside** (official): WHO figure for deaths associated with bacterial antimicrobial resistance (all antimicrobials, not penicillin alone). Checked on 6 Nov 2026. Flags: downside note, not scored. Link: https://www.who.int/news-room/fact-sheets/detail/antimicrobial-resistance — snapshot: https://web.archive.org/web/20261106145616/https://www.who.int/news-room/fact-sheets/detail/antimicrobial-resistance

## 11. Public-key cryptography (draft 30.5–90): 7 blockers

Blockers: 2 empty bands, 2 part-read or metadata-only sources, 2 single-source bands, 0 not-confirmable bands, 1 band call to review and 0 questions for Damon. Record: `research/ideas/public-key-cryptography.json`.

For Damon to decide (no tick until decided):

- Band call, enabling 61–80: DRAFT. GCHQ (official) says public-key cryptography “is now the basis for all secure transactions on the internet”: a whole class of later uses rests on it, band 61–80. Not 81–100, because this rests on one official source and depth is unsourced.

Facts to tick:

- [ ] **Originality** (primary): Diffie and Hellman 1976 paper “New directions in cryptography”. Checked on 10 Nov 2026. Flags: metadata only, paper not read; no Wayback snapshot. Link: https://doi.org/10.1109/TIT.1976.1055638
- [ ] **Context** (primary): Ellis 1970 GCHQ/CESG Research Report No. 3006, “The Possibility of Secure Non-Secret Digital Encryption”. Checked on 10 Nov 2026. Flags: metadata only, paper not read; context only, fills no band. Link: https://nsarchive.gwu.edu/document/21971-document-02 — snapshot: https://web.archive.org/web/20261110142449/https://nsarchive.gwu.edu/document/21971-document-02
- [ ] **Enabling** (official): GCHQ: public-key cryptography “is now the basis for all secure transactions on the internet”. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.gchq.gov.uk/person/james-ellis — snapshot: https://web.archive.org/web/20261110142402/https://www.gchq.gov.uk/person/james-ellis
- [ ] **Longevity** (official): GCHQ: Williamson’s key-exchange method “was, and is, universally used in internet security to this day”. Checked on 10 Nov 2026. Link: https://www.gchq.gov.uk/person/malcolm-williamson — snapshot: https://web.archive.org/web/20261110142425/https://www.gchq.gov.uk/person/malcolm-williamson
- [ ] **Recognition** (official): GCHQ: Ellis, Cocks and Williamson received an IEEE Milestone in 2010. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.gchq.gov.uk/person/malcolm-williamson — snapshot: https://web.archive.org/web/20261110142425/https://www.gchq.gov.uk/person/malcolm-williamson
- [ ] **Depth** (secondary): IEEE milestone citation: key distribution was a major impediment until these discoveries. Checked on 10 Nov 2026. Flags: band is empty, so this fills nothing. Link: https://ethw.org/Milestones:Invention_of_Public-key_Cryptography,_1969_-_1975 — snapshot: https://web.archive.org/web/20261110142544/https://ethw.org/Milestones:Invention_of_Public-key_Cryptography,_1969_-_1975

## 12. Transistor (draft 14.2–98): 7 blockers

Blockers: 4 empty bands, 1 part-read or metadata-only source, 2 single-source bands, 0 not-confirmable bands, 0 band calls to review and 0 questions for Damon. Record: `research/ideas/transistor.json`.

- [ ] **Recognition** (official): Nobel Prize in Physics 1956, official motivation naming the transistor effect. Checked on 6 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/physics/1956/summary/ — snapshot: https://web.archive.org/web/20261106145637/https://www.nobelprize.org/prizes/physics/1956/summary/
- [ ] **Originality** (primary): Original 1948 Physical Review paper by Bardeen and Brattain. Checked on 6 Nov 2026. Flags: metadata only, paper not read; single source for its band; no Wayback snapshot. Link: https://doi.org/10.1103/PhysRev.74.230
- [ ] **Enabling** (secondary): IEEE History Center milestone citation on follow-on solid-state devices. Checked on 10 Nov 2026. Flags: band is empty, so this fills nothing. Link: https://ethw.org/Milestones:Invention_of_the_First_Transistor_at_Bell_Telephone_Laboratories,_Inc.,_1947 — snapshot: https://web.archive.org/web/20261110142520/https://ethw.org/Milestones:Invention_of_the_First_Transistor_at_Bell_Telephone_Laboratories,_Inc.,_1947

## 13. Evolution by natural selection (draft 24.4–92): 8 blockers

Blockers: 3 empty bands, 2 part-read or metadata-only sources, 1 single-source band, 0 not-confirmable bands, 2 band calls to review and 0 questions for Damon. Record: `research/ideas/evolution-by-natural-selection.json`.

For Damon to decide (no tick until decided):

- Band call, longevity 81–100: DRAFT. Origin 1858 (NHM and the Linnean Society record, 168 years). Current use: the Natural History Museum page (last updated January 2025) presents natural selection as current science, England’s national science curriculum requires pupils to be taught that variation “can drive natural selection”, and the National Academies (2008) call evolution the central organizing principle of modern biology: 100 years or more and still in core use, band 81–100.
- Band call, enabling 41–60: DRAFT. The National Academies name one documented follow-on use, in identifying and treating disease (tracking evolving infections to detect, treat and vaccinate): band 41–60.

Facts to tick:

- [ ] **Originality** (primary): Darwin & Wallace, “On the Tendency of Species to form Varieties; and on the Perpetuation of Varieties and Species by Natural Means of Selection.”, J. Proc. Linnean Soc. London, Zoology 3(9):45–62, August 1858. Checked on 14 Nov 2026. Flags: metadata only, paper not read; no Wayback snapshot. Link: https://doi.org/10.1111/j.1096-3642.1858.tb02500.x
- [ ] **Originality** (official): Natural History Museum: Darwin and Wallace are jointly credited with the theory, co-published in 1858. Checked on 14 Nov 2026. Link: https://www.nhm.ac.uk/discover/what-is-natural-selection.html — snapshot: https://web.archive.org/web/20261114140422/https://www.nhm.ac.uk/discover/what-is-natural-selection.html
- [ ] **Longevity** (official): Natural History Museum: theory co-published in 1858 (origin date). Checked on 14 Nov 2026. Link: https://www.nhm.ac.uk/discover/what-is-natural-selection.html — snapshot: https://web.archive.org/web/20261114140422/https://www.nhm.ac.uk/discover/what-is-natural-selection.html
- [ ] **Context** (official): Natural History Museum library: 478 editions of On the Origin of Species in 38 languages. Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://www.nhm.ac.uk/discover/what-is-natural-selection.html — snapshot: https://web.archive.org/web/20261114140422/https://www.nhm.ac.uk/discover/what-is-natural-selection.html
- [ ] **Longevity** (official): National Academies (2008): evolution is “the central organizing principle of modern biology” (current use). Checked on 14 Nov 2026. Link: https://www.nationalacademies.org/news/scientific-evidence-supporting-evolution-continues-to-grow-nonscientific-approaches-do-not-belong-in-science-classrooms — snapshot: https://web.archive.org/web/20261114140446/https://www.nationalacademies.org/news/scientific-evidence-supporting-evolution-continues-to-grow-nonscientific-approaches-do-not-belong-in-science-classrooms
- [ ] **Enabling** (official): National Academies (2008): understanding evolution is essential to identifying and treating disease; scientists track evolving infectious agents to detect, treat and vaccinate. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nationalacademies.org/news/scientific-evidence-supporting-evolution-continues-to-grow-nonscientific-approaches-do-not-belong-in-science-classrooms — snapshot: https://web.archive.org/web/20261114140446/https://www.nationalacademies.org/news/scientific-evidence-supporting-evolution-continues-to-grow-nonscientific-approaches-do-not-belong-in-science-classrooms
- [ ] **Context** (official): Royal Society: Darwin and Einstein are among notable Copley Medal winners (citation not shown). Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://royalsociety.org/medals-and-prizes/copley-medal/ — snapshot: https://web.archive.org/web/20261114140703/https://royalsociety.org/medals-and-prizes/copley-medal/
- [ ] **Longevity** (official): Natural History Museum (page last updated 6 January 2025): natural selection presented as current science (current use). Checked on 14 Nov 2026. Link: https://www.nhm.ac.uk/discover/what-is-natural-selection.html — snapshot: https://web.archive.org/web/20261114140422/https://www.nhm.ac.uk/discover/what-is-natural-selection.html
- [ ] **Longevity** (official): National curriculum in England (science): pupils must be taught that variation “can drive natural selection” (current use). Checked on 14 Nov 2026. Link: https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study — snapshot: https://web.archive.org/web/20261114142604/https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study
- [ ] **Context** (official): Royal Society archive: Darwin’s Fellow record lists “Copley Medal 1864; Royal Medal 1853” (no citation). Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://catalogues.royalsociety.org/CalMView/Record.aspx?id=NA8196&src=CalmView.Persons — snapshot: https://web.archive.org/web/20261114142449/https://catalogues.royalsociety.org/CalMView/Record.aspx?id=NA8196&src=CalmView.Persons
- [ ] **Context** (official): Royal Society archive: Darwin’s letter of 4 December 1864 to Sabine, who wished the Copley address had said more about the Origin. Checked on 14 Nov 2026. Flags: part-read; context only, fills no band. Link: https://catalogues.royalsociety.org/CalMView/Record.aspx?id=MS%2F257%2F2%2F6&src=CalmView.Catalog — snapshot: https://web.archive.org/web/20261114142513/https://catalogues.royalsociety.org/CalMView/Record.aspx?id=MS%2F257%2F2%2F6&src=CalmView.Catalog

## 14. Game theory (draft 32.5–92): 8 blockers

Blockers: 2 empty bands, 3 part-read or metadata-only sources, 0 single-source bands, 0 not-confirmable bands, 3 band calls to review and 0 questions for Damon. Record: `research/ideas/game-theory.json`.

For Damon to decide (no tick until decided):

- Band call, longevity 61–80: Origin 1926–1928 (primary), 98–99 years ago; current use shown by the Nobel 2005 press release and 2020 popular information.
- Band call, enabling 61–80: The Nobel Committee names major follow-ons built with game theory: matching and market design (2012) and auction formats used for frequency bands and other public assets (2020).
- Band call, originality 61–80: Primary record (von Neumann 1928, presented 1926) with earlier work by Borel (1921, official bibliography, title only) and shared credit with Morgenstern (Nobel 1994 press release).

Facts to tick:

- [ ] **Recognition** (official): Nobel economics prize 1994: Harsanyi, Nash and Selten, for equilibria in the theory of non-cooperative games. Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/economic-sciences/1994/summary/ — snapshot: https://web.archive.org/web/20261114143955/https://www.nobelprize.org/prizes/economic-sciences/1994/summary/
- [ ] **Recognition** (official): Nobel economics prize 2005: Aumann and Schelling, for game-theory analysis of conflict and cooperation. Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/economic-sciences/2005/summary/ — snapshot: https://web.archive.org/web/20261114144043/https://www.nobelprize.org/prizes/economic-sciences/2005/summary/
- [ ] **Originality** (official): Nobel Committee: von Neumann and Morgenstern’s 1944 book laid the foundations for game theory in economics (shared credit). Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/economic-sciences/1994/press-release/ — snapshot: https://web.archive.org/web/20261114144019/https://www.nobelprize.org/prizes/economic-sciences/1994/press-release/
- [ ] **Originality** (primary): von Neumann, “Zur Theorie der Gesellschaftsspiele”, Mathematische Annalen 100:295–320 (1928); presented to the Göttingen Mathematical Society on 7 December 1926. Checked on 14 Nov 2026. Flags: part-read. Link: https://gdz.sub.uni-goettingen.de/download/pdf/PPN235181684_0100/LOG_0013.pdf — snapshot: https://web.archive.org/web/20261114144219/https://gdz.sub.uni-goettingen.de/download/pdf/PPN235181684_0100/LOG_0013.pdf
- [ ] **Longevity** (primary): von Neumann’s paper: presented 7 December 1926, received 24 July 1927, published 1928 (origin date). Checked on 14 Nov 2026. Flags: part-read. Link: https://gdz.sub.uni-goettingen.de/download/pdf/PPN235181684_0100/LOG_0013.pdf — snapshot: https://web.archive.org/web/20261114144219/https://gdz.sub.uni-goettingen.de/download/pdf/PPN235181684_0100/LOG_0013.pdf
- [ ] **Context** (official): French Academy of Sciences list of Borel’s works: a 1921 note on the theory of games (earlier work). Checked on 14 Nov 2026. Flags: metadata only, paper not read; logged for the reasoning, fills no band. Link: https://www.academie-sciences.fr/pdf/dossiers/Borel/Borel_pubd1.htm — snapshot: https://web.archive.org/web/20261114144256/https://www.academie-sciences.fr/pdf/dossiers/Borel/Borel_pubd1.htm
- [ ] **Context** (primary): Nash, “Equilibrium Points in N-Person Games”, PNAS 36(1):48–49 (1950): every finite n-person game has an equilibrium point; builds on von Neumann and Morgenstern. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC1063129/ — snapshot: https://web.archive.org/web/20261114144232/https://pmc.ncbi.nlm.nih.gov/articles/PMC1063129/
- [ ] **Longevity** (official): Nobel Committee 2005: game theory is now the dominant approach to conflict and cooperation (current use). Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/economic-sciences/2005/press-release/ — snapshot: https://web.archive.org/web/20261114144108/https://www.nobelprize.org/prizes/economic-sciences/2005/press-release/
- [ ] **Longevity** (official): Nobel Committee 2020: auction formats built with game theory are increasingly used (current use). Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/economic-sciences/2020/popular-information/ — snapshot: https://web.archive.org/web/20261114144156/https://www.nobelprize.org/prizes/economic-sciences/2020/popular-information/
- [ ] **Enabling** (official): Nobel Committee 2020: new auction formats developed with game theory, used to sell frequency bands, electricity and natural resources. Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/economic-sciences/2020/popular-information/ — snapshot: https://web.archive.org/web/20261114144156/https://www.nobelprize.org/prizes/economic-sciences/2020/popular-information/
- [ ] **Enabling** (official): Nobel Committee 2012: cooperative game theory used to study matching methods (Gale-Shapley algorithm), leading to market design. Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/economic-sciences/2012/press-release/ — snapshot: https://web.archive.org/web/20261114144131/https://www.nobelprize.org/prizes/economic-sciences/2012/press-release/

## 15. Haber-Bosch nitrogen fixation (draft 47.8–87): 8 blockers

Blockers: 1 empty band, 0 part-read or metadata-only sources, 3 single-source bands, 0 not-confirmable bands, 3 band calls to review and 1 question for Damon. Record: `research/ideas/haber-bosch-nitrogen-fixation.json`.

For Damon to decide (no tick until decided):

- Band call, depth 61–80: Removed a fundamental barrier: the threatened exhaustion of Chilean saltpetre, the main source of fertiliser nitrogen (Haber, Nobel Lecture 1920).
- Band call, enabling 41–60: One documented follow-on: industrial high-pressure technology (BASF), recognised in the 1931 Nobel Prize to Bosch and Bergius.
- Band call, originality 61–80: Primary record (Haber’s Nobel lecture) naming earlier work: Deville, Ramsay and Young, and Le Chatelier (by 1901), who published only in a French patent.
- Question: Reach has no band (emptied after review, 14 Nov 2026). BASF’s “secures the food of billions of people” is an unquantified statement from the company that commercialised the process. The independent official estimate opened, a UNEP document (UNEP/GPA/IGR.4/INF/11, 2018, reproducing Our Nutrient World, 2013), says “nitrogen and other mineral fertilizer” is essential to feed around half of the world’s population; that covers all mineral fertiliser, not the process alone, so it is held as context. An FAO committee paper (CFS:2004/INF/11) repeats Smil’s academic estimate of 40 percent, which is secondary; Erisman et al. (2008) is a lead only. Open question for Damon: can the UNEP mineral-fertiliser estimate count as Haber-Bosch reach? If it supports 81–100 the draft range would be 68–87; at 61–80 it would be 63–82.

Facts to tick:

- [ ] **Originality** (primary): Haber’s Nobel Lecture (1920): earlier workers (Deville, Ramsay and Young) saw that ammonia formation was reversible, and Le Chatelier had considered the effects of temperature and pressure by 1901 but gave up. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/uploads/2018/06/haber-lecture.pdf — snapshot: https://web.archive.org/web/20261114161521/https://www.nobelprize.org/uploads/2018/06/haber-lecture.pdf
- [ ] **Depth** (primary): Haber’s Nobel Lecture: Chilean saltpetre was running out, and the synthesis, with other fixation methods, relieves the world of that threat. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/uploads/2018/06/haber-lecture.pdf — snapshot: https://web.archive.org/web/20261114161521/https://www.nobelprize.org/uploads/2018/06/haber-lecture.pdf
- [ ] **Longevity** (official): BASF: the first ammonia synthesis plant went into operation at Oppau in 1913 (origin date only). Checked on 14 Nov 2026. Link: https://www.basf.com/global/en/who-we-are/history/chronology/1902-1924/1913 — snapshot: https://web.archive.org/web/20261114161537/https://www.basf.com/global/en/who-we-are/history/chronology/1902-1924/1913
- [ ] **Context** (official): BASF: to date, the Haber-Bosch process secures the food of billions of people. Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://www.basf.com/global/en/who-we-are/history/chronology/1902-1924/1913 — snapshot: https://web.archive.org/web/20261114161537/https://www.basf.com/global/en/who-we-are/history/chronology/1902-1924/1913
- [ ] **Enabling** (official): BASF: the process made BASF the first company to use high-pressure technology, which soon shaped the chemical industry. Checked on 14 Nov 2026. Link: https://www.basf.com/global/en/who-we-are/history/chronology/1902-1924/1913 — snapshot: https://web.archive.org/web/20261114161537/https://www.basf.com/global/en/who-we-are/history/chronology/1902-1924/1913
- [ ] **Recognition** (official): Nobel Prize in Chemistry 1918 to Fritz Haber “for the synthesis of ammonia from its elements”. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/chemistry/1918/summary/ — snapshot: https://web.archive.org/web/20261114161501/https://www.nobelprize.org/prizes/chemistry/1918/summary/
- [ ] **Enabling** (official): Nobel Prize in Chemistry 1931 to Carl Bosch and Friedrich Bergius for chemical high-pressure methods. Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/chemistry/1931/summary/ — snapshot: https://web.archive.org/web/20261114161601/https://www.nobelprize.org/prizes/chemistry/1931/summary/
- [ ] **Downside** (official): UNEP: excess reactive nitrogen, including from synthetic fertilizers, pollutes land, water and air, worsens climate change and depletes the ozone layer. Checked on 14 Nov 2026. Flags: downside note, not scored; no Wayback snapshot. Link: https://www.unep.org/news-and-stories/story/four-reasons-why-world-needs-limit-nitrogen-pollution
- [ ] **Longevity** (official): US Department of Energy (2024): the Haber-Bosch process is the standard approach to making ammonia (current use). Checked on 14 Nov 2026. Link: https://www.energy.gov/science/bes/articles/powering-enzymes-light-make-ammonia — snapshot: https://web.archive.org/web/20261114164710/https://www.energy.gov/science/bes/articles/powering-enzymes-light-make-ammonia
- [ ] **Context** (official): UNEP document UNEP/GPA/IGR.4/INF/11 (2018), reproducing Our Nutrient World (2013): nitrogen and other mineral fertilizer is estimated to be essential to feed around half of the world’s population. Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://apps1.unep.org/igr-meeting/sites/default/files/gpa_igr4_inf11_our_nutrient_world.pdf — snapshot: https://web.archive.org/web/20261114164732/https://apps1.unep.org/igr-meeting/sites/default/files/gpa_igr4_inf11_our_nutrient_world.pdf

## 16. Insulin (draft 46.6–98): 8 blockers

Blockers: 2 empty bands, 1 part-read or metadata-only source, 3 single-source bands, 0 not-confirmable bands, 1 band call to review and 1 question for Damon. Record: `research/ideas/insulin.json`.

For Damon to decide (no tick until decided):

- Band call, depth 81–100: DRAFT. WHO says insulin “turns a deadly disease into a manageable one” for nine million people with type 1 diabetes. That is life-saving for each person who gets it, at scale: band 81–100.
- Question: Depth 81–100 (bot call at Damon’s request, 10 Nov 2026) was questioned by the reviewer as a stretch of the rubric’s “prevents death at scale” wording and the lowest-band rule. Kept at 81–100 for now; Damon decides whether to keep it or drop it to 61–80 (range would go back to 41.6–93).

Facts to tick:

- [ ] **Recognition** (official): Nobel Prize in Physiology or Medicine 1923, official motivation naming insulin. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/medicine/1923/summary/ — snapshot: https://web.archive.org/web/20261110141444/https://www.nobelprize.org/prizes/medicine/1923/summary/
- [ ] **Originality** (primary): 1922 CMAJ paper reporting pancreatic extracts used to treat diabetes. Checked on 10 Nov 2026. Flags: metadata only, paper not read; single source for its band. Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC1524425/ — snapshot: https://web.archive.org/web/20261110141521/https://pmc.ncbi.nlm.nih.gov/articles/PMC1524425/
- [ ] **Depth** (official): WHO statement on what insulin does for people with type 1 diabetes. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.who.int/news/item/12-11-2021-new-who-report-maps-barriers-to-insulin-availability-and-suggests-actions-to-promote-universal-access — snapshot: https://web.archive.org/web/20261110141651/https://www.who.int/news/item/12-11-2021-new-who-report-maps-barriers-to-insulin-availability-and-suggests-actions-to-promote-universal-access
- [ ] **Longevity** (official): WHO report: human insulin on the Model List of Essential Medicines since the first list (1977), and still a priority in 2021. Checked on 10 Nov 2026. Link: https://iris.who.int/server/api/core/bitstreams/0e4435c6-9f8c-4246-80e1-b2e61a6ae036/content — snapshot: https://web.archive.org/web/20261110141640/https://iris.who.int/server/api/core/bitstreams/0e4435c6-9f8c-4246-80e1-b2e61a6ae036/content
- [ ] **Downside** (official): WHO: access gap for insulin (price and supply, not a harm of insulin itself). Checked on 10 Nov 2026. Flags: downside note, not scored. Link: https://iris.who.int/server/api/core/bitstreams/0e4435c6-9f8c-4246-80e1-b2e61a6ae036/content — snapshot: https://web.archive.org/web/20261110141640/https://iris.who.int/server/api/core/bitstreams/0e4435c6-9f8c-4246-80e1-b2e61a6ae036/content

## 17. mRNA vaccines (draft 24.5–88): 8 blockers

Blockers: 3 empty bands, 1 part-read or metadata-only source, 3 single-source bands, 0 not-confirmable bands, 1 band call to review and 0 questions for Damon. Record: `research/ideas/mrna-vaccines.json`.

For Damon to decide (no tick until decided):

- Band call, depth 41–60: DRAFT. Nobel Assembly reports protective effects of around 95% for the two base-modified mRNA vaccines: a strong, substantial measured improvement, band 41–60. Not raised, because the official sources opened give no per-person life-saving figure specific to mRNA vaccines. Revisit if one is found.

Facts to tick:

- [ ] **Recognition** (official): Nobel Prize in Physiology or Medicine 2023, official motivation naming mRNA vaccines. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/medicine/2023/summary/ — snapshot: https://web.archive.org/web/20261110141835/https://www.nobelprize.org/prizes/medicine/2023/summary/
- [ ] **Originality** (primary): 2005 Immunity paper on nucleoside modification suppressing RNA recognition. Checked on 10 Nov 2026. Flags: metadata only, paper not read; single source for its band; no Wayback snapshot. Link: https://doi.org/10.1016/j.immuni.2005.06.008
- [ ] **Depth** (official): Nobel Assembly: around 95% protection reported for the two base-modified mRNA COVID-19 vaccines. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/medicine/2023/press-release/ — snapshot: https://web.archive.org/web/20261110141948/https://www.nobelprize.org/prizes/medicine/2023/press-release/
- [ ] **Context** (official): Nobel Assembly: more than 13 billion COVID-19 doses of all vaccine types (context only). Checked on 10 Nov 2026. Flags: context only, fills no band. Link: https://www.nobelprize.org/prizes/medicine/2023/press-release/ — snapshot: https://web.archive.org/web/20261110141948/https://www.nobelprize.org/prizes/medicine/2023/press-release/
- [ ] **Context** (official): MHRA approval of the Pfizer/BioNTech COVID-19 vaccine on 2 December 2020 (dated record). Checked on 10 Nov 2026. Flags: context only, fills no band. Link: https://www.gov.uk/government/news/uk-medicines-regulator-gives-approval-for-first-uk-covid-19-vaccine — snapshot: https://web.archive.org/web/20261110142132/https://www.gov.uk/government/news/uk-medicines-regulator-gives-approval-for-first-uk-covid-19-vaccine
- [ ] **Downside** (official): FDA: increased risks of myocarditis and pericarditis after Comirnaty (an mRNA vaccine). Checked on 10 Nov 2026. Flags: downside note, not scored. Link: https://www.fda.gov/news-events/press-announcements/fda-approves-first-covid-19-vaccine — snapshot: https://web.archive.org/web/20261110142109/https://www.fda.gov/news-events/press-announcements/fda-approves-first-covid-19-vaccine

## 18. DNA double helix (draft 26.5–86): 9 blockers

Blockers: 2 empty bands, 3 part-read or metadata-only sources, 2 single-source bands, 0 not-confirmable bands, 2 band calls to review and 0 questions for Damon. Record: `research/ideas/dna-double-helix.json`.

For Damon to decide (no tick until decided):

- Band call, longevity 61–80: DRAFT. Origin 25 April 1953 (73 years) plus the NHGRI fact sheet still explaining DNA through the double helix and England’s national science curriculum requiring the DNA model to be taught: 50–99 years and still in use, band 61–80.
- Band call, enabling 21–40: DRAFT. NHGRI names the Human Genome Project as a major achievement, but does not state that it was enabled by the double helix: the rubric’s own example of a follow-on with no stated causal link, band 21–40.

Facts to tick:

- [ ] **Recognition** (official): Nobel Prize in Physiology or Medicine 1962: Crick, Watson and Wilkins, for the molecular structure of nucleic acids. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/medicine/1962/summary/ — snapshot: https://web.archive.org/web/20261114135907/https://www.nobelprize.org/prizes/medicine/1962/summary/
- [ ] **Originality** (primary): Watson & Crick, “Molecular Structure of Nucleic Acids: A Structure for Deoxyribose Nucleic Acid”, Nature 171:737–738, published 25 April 1953; notes an earlier structure by Pauling and Corey. Checked on 14 Nov 2026. Flags: metadata only, paper not read. Link: https://www.nature.com/articles/171737a0 — snapshot: https://web.archive.org/web/20261114140753/https://www.nature.com/articles/171737a0
- [ ] **Longevity** (primary): Watson & Crick double-helix paper published 25 April 1953 (origin date). Checked on 14 Nov 2026. Flags: metadata only, paper not read. Link: https://www.nature.com/articles/171737a0 — snapshot: https://web.archive.org/web/20261114140753/https://www.nature.com/articles/171737a0
- [ ] **Context** (primary): Franklin & Gosling, “Molecular Configuration in Sodium Thymonucleate”, Nature 171:740–741, 25 April 1953 (parallel X-ray work, same issue). Checked on 14 Nov 2026. Flags: metadata only, paper not read; logged for the reasoning, fills no band. Link: https://doi.org/10.1038/171740a0 — snapshot: https://web.archive.org/web/20261114140823/https://www.nature.com/articles/171740a0
- [ ] **Originality** (official): NHGRI: the double helix came from the work of Watson, Crick, Wilkins and Franklin (shared credit). Checked on 14 Nov 2026. Link: https://www.genome.gov/about-genomics/fact-sheets/Deoxyribonucleic-Acid-Fact-Sheet — snapshot: https://web.archive.org/web/20261114140000/https://www.genome.gov/about-genomics/fact-sheets/Deoxyribonucleic-Acid-Fact-Sheet
- [ ] **Longevity** (official): NHGRI fact sheet: the double-helix structure is still the basis of how DNA is explained (current use). Checked on 14 Nov 2026. Link: https://www.genome.gov/about-genomics/fact-sheets/Deoxyribonucleic-Acid-Fact-Sheet — snapshot: https://web.archive.org/web/20261114140000/https://www.genome.gov/about-genomics/fact-sheets/Deoxyribonucleic-Acid-Fact-Sheet
- [ ] **Enabling** (official): NHGRI: the Human Genome Project (1990–2003) produced the first human genome sequence, which has improved medicine (no stated link to the double helix). Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.genome.gov/human-genome-project — snapshot: https://web.archive.org/web/20261114140027/https://www.genome.gov/human-genome-project
- [ ] **Longevity** (official): National curriculum in England (science): pupils must be taught the DNA model and the part played by Watson, Crick, Wilkins and Franklin (current use). Checked on 14 Nov 2026. Link: https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study — snapshot: https://web.archive.org/web/20261114142604/https://www.gov.uk/government/publications/national-curriculum-in-england-science-programmes-of-study/national-curriculum-in-england-science-programmes-of-study

## 19. General relativity (draft 30.5–90): 9 blockers

Blockers: 2 empty bands, 2 part-read or metadata-only sources, 2 single-source bands, 0 not-confirmable bands, 3 band calls to review and 0 questions for Damon. Record: `research/ideas/general-relativity.json`.

For Damon to decide (no tick until decided):

- Band call, enabling 41–60: DRAFT. The Nobel Committee says gravitational waves, predicted by Einstein, are an entirely new way of observing space: one important documented follow-on, band 41–60.
- Band call, recognition 61–80: DRAFT. The Royal Society’s own archive records the 1925 Copley Medal awarded to Einstein “for his theory of relativity and for his contributions to quantum theory”: a major honour naming the idea, band 61–80. Held at 61–80 because the citation does not say general relativity specifically, and it is shared with quantum theory. Einstein’s Royal Society Fellow record (NA8213) also lists “Copley Medal 1925”, without a citation. His 1921 Nobel Prize was not for relativity.
- Band call, originality 61–80: DRAFT. A primary record (Einstein’s 25 November 1915 Academy paper, read in full) presents the completed theory, but a second primary record (Hilbert’s paper presented to the Göttingen academy on 20 November 1915, opened from the Göttingen library scan) derives gravitational field equations in parallel. Hilbert credits Einstein’s theory, but parallel work by another person appears in our sources, so the rubric gives band 61–80. Who wrote the final equations first is not settled by these records and does not change the band.

Facts to tick:

- [ ] **Originality** (primary): Einstein, “Die Feldgleichungen der Gravitation”, Sitzungsberichte der Königlich Preußischen Akademie der Wissenschaften 1915, pp. 844–847, session of 25 November 1915: the general theory of relativity completed and explaining Mercury’s perihelion motion. Checked on 14 Nov 2026. Link: https://d-nb.info/1379427029/34 — snapshot: https://web.archive.org/web/20261114140510/https://d-nb.info/1379427029/34
- [ ] **Longevity** (primary): Einstein’s field equations presented on 25 November 1915 (origin date). Checked on 14 Nov 2026. Link: https://d-nb.info/1379427029/34 — snapshot: https://web.archive.org/web/20261114140510/https://d-nb.info/1379427029/34
- [ ] **Context** (official): Max Planck Institute for the History of Science: Einstein’s earlier Academy papers on general relativity (1914 and 1915). Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://einstein-annalen.mpiwg-berlin.mpg.de/related_texts/sitzungsberichte — snapshot: https://web.archive.org/web/20261114140730/https://einstein-annalen.mpiwg-berlin.mpg.de/related_texts/sitzungsberichte
- [ ] **Context** (primary): Einstein, “Die Grundlage der allgemeinen Relativitätstheorie”, Annalen der Physik 354(7):769–822, 1916 (full account). Checked on 14 Nov 2026. Flags: metadata only, paper not read; logged for the reasoning, fills no band; no Wayback snapshot. Link: https://doi.org/10.1002/andp.19163540702
- [ ] **Longevity** (official): NASA: Gravity Probe B (launched 20 April 2004) tested two predictions of general relativity (current use). Checked on 14 Nov 2026. Link: https://science.nasa.gov/mission/gravity-probe-b/ — snapshot: https://web.archive.org/web/20261114140534/https://science.nasa.gov/mission/gravity-probe-b/
- [ ] **Enabling** (official): Nobel Prize in Physics 2017: first observation of gravitational waves predicted by Einstein, “an entirely new way of observing” space. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/physics/2017/press-release/ — snapshot: https://web.archive.org/web/20261114140559/https://www.nobelprize.org/prizes/physics/2017/press-release/
- [ ] **Context** (official): Nobel Prize in Physics 1921: Einstein, for theoretical physics and especially the photoelectric effect (not relativity). Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://www.nobelprize.org/prizes/physics/1921/summary/ — snapshot: https://web.archive.org/web/20261114140639/https://www.nobelprize.org/prizes/physics/1921/summary/
- [ ] **Context** (official): Royal Society: Einstein is among notable Copley Medal winners (citation not shown). Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://royalsociety.org/medals-and-prizes/copley-medal/ — snapshot: https://web.archive.org/web/20261114140703/https://royalsociety.org/medals-and-prizes/copley-medal/
- [ ] **Originality** (primary): Hilbert, “Die Grundlagen der Physik (Erste Mitteilung)”, Nachrichten von der Gesellschaft der Wissenschaften zu Göttingen, Math.-phys. Klasse 1915, pp. 395–408 (pages as given by EuDML), presented 20 November 1915: gravitational field equations derived in parallel with Einstein. Checked on 14 Nov 2026. Flags: part-read. Link: https://gdz.sub.uni-goettingen.de/download/pdf/PPN252457811_1915/LOG_0050.pdf — snapshot: https://web.archive.org/web/20261114142316/https://gdz.sub.uni-goettingen.de/download/pdf/PPN252457811_1915/LOG_0050.pdf
- [ ] **Context** (official): Göttingen State and University Library (GDZ): digitised volume Nachrichten … Math.-phys. Klasse 1915 (PPN252457811_1915). Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://gdz.sub.uni-goettingen.de/id/PPN252457811_1915 — snapshot: https://web.archive.org/web/20261114142330/https://gdz.sub.uni-goettingen.de/id/PPN252457811_1915
- [ ] **Recognition** (official): Royal Society archive: letter of 5 November 1925 awarding Einstein the Copley Medal “for his theory of relativity and for his contributions to quantum theory”. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://catalogues.royalsociety.org/CalMView/Record.aspx?id=NLB%2F68%2F816&src=CalmView.Catalog — snapshot: https://web.archive.org/web/20261114142425/https://catalogues.royalsociety.org/CalMView/Record.aspx?id=NLB%2F68%2F816&src=CalmView.Catalog
- [ ] **Context** (official): Royal Society archive: Einstein’s Fellow record lists “Copley Medal 1925” in its Royal Society activity field (no citation). Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://catalogues.royalsociety.org/CalMView/Record.aspx?id=NA8213&src=CalmView.Persons — snapshot: https://web.archive.org/web/20261114142537/https://catalogues.royalsociety.org/CalMView/Record.aspx?id=NA8213&src=CalmView.Persons

## 20. Geneva Conventions (draft 35.5–95): 9 blockers

Blockers: 2 empty bands, 0 part-read or metadata-only sources, 2 single-source bands, 0 not-confirmable bands, 4 band calls to review and 1 question for Damon. Record: `research/ideas/geneva-conventions.json`.

For Damon to decide (no tick until decided):

- Band call, longevity 81–100: Origin 22 August 1864 (Convention text, primary), 162 years ago; in core use: the four 1949 Conventions have been universally ratified and are largely customary law binding on all states (Swiss FDFA).
- Band call, enabling 61–80: Named major follow-ons: the 1899, 1906, 1907 and 1929 conventions, the four 1949 Conventions and the Additional Protocols of 1977 and 2005 (Swiss FDFA); the ICRC says they are at the core of international humanitarian law.
- Band call, recognition 81–100: Top prize with the idea in the citation: Nobel Peace Prize 1963 to the ICRC and the League of Red Cross Societies “for promoting the principles of the Geneva Convention and cooperation with the UN”.
- Band call, originality 61–80: Primary record (the 1864 Convention), with a named earlier step (the 1863 Geneva Conference) known only from a lead that has not been read.
- Question: Open question for Damon (method call): reach has no band. The four 1949 Conventions are universally ratified (Swiss FDFA), so they bind every state, but they protect people caught up in armed conflict and no official source counts how many people that is. Whether universal ratification counts as reach is a method decision for Damon. If it counts as 81–100, the draft range would become 55.8–95; until he decides, reach stays empty and the range stays 35.5–95.

Facts to tick:

- [ ] **Originality** (primary): Geneva Convention of 22 August 1864: military hospitals and medical staff are neutral, wounded soldiers of every nation are to be cared for, and a red cross on a white ground marks them. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://ihl-databases.icrc.org/public/treaties/120-IHL-GC1864-EN.pdf — snapshot: https://web.archive.org/web/20261114154554/https://ihl-databases.icrc.org/public/treaties/120-IHL-GC1864-EN.pdf
- [ ] **Longevity** (primary): Geneva Convention signed 22 August 1864 (origin date). Checked on 14 Nov 2026. Link: https://ihl-databases.icrc.org/public/treaties/120-IHL-GC1864-EN.pdf — snapshot: https://web.archive.org/web/20261114154554/https://ihl-databases.icrc.org/public/treaties/120-IHL-GC1864-EN.pdf
- [ ] **Longevity** (official): Swiss Federal Department of Foreign Affairs (depositary): the four Geneva Conventions of 1949 have been universally ratified and are largely customary law binding on all states. Checked on 14 Nov 2026. Link: https://www.eda.admin.ch/en/geneva-conventions — snapshot: https://web.archive.org/web/20261114154610/https://www.eda.admin.ch/en/geneva-conventions
- [ ] **Enabling** (official): Swiss FDFA: after 1864, conferences in 1899, 1906, 1907 and 1929 adopted further conventions, then the four Geneva Conventions of 1949, with Additional Protocols in 1977 and 2005. Checked on 14 Nov 2026. Link: https://www.eda.admin.ch/en/geneva-conventions — snapshot: https://web.archive.org/web/20261114154610/https://www.eda.admin.ch/en/geneva-conventions
- [ ] **Context** (official): Swiss FDFA: Henry Dunant, after seeing the Battle of Solferino in 1859, started the first measures to protect people in conflict, which led to the founding of the ICRC. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.eda.admin.ch/en/geneva-conventions — snapshot: https://web.archive.org/web/20261114154610/https://www.eda.admin.ch/en/geneva-conventions
- [ ] **Enabling** (official): ICRC: the Geneva Conventions and their Additional Protocols are at the core of international humanitarian law and protect civilians, medics, aid workers, the wounded and prisoners of war. Checked on 14 Nov 2026. Link: https://www.icrc.org/en/law-and-policy/geneva-conventions-and-their-commentaries — snapshot: https://web.archive.org/web/20261114154633/https://www.icrc.org/en/law-and-policy/geneva-conventions-and-their-commentaries
- [ ] **Recognition** (official): Nobel Peace Prize 1963 to the ICRC and the League of Red Cross Societies “for promoting the principles of the Geneva Convention and cooperation with the UN”. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/peace/1963/summary/ — snapshot: https://web.archive.org/web/20261114154703/https://www.nobelprize.org/prizes/peace/1963/summary/
- [ ] **Context** (official): Nobel Peace Prize 1901, half to Henry Dunant “for his humanitarian efforts to help wounded soldiers and create international understanding”. Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://www.nobelprize.org/prizes/peace/1901/summary/ — snapshot: https://web.archive.org/web/20261114154727/https://www.nobelprize.org/prizes/peace/1901/summary/

## 21. Intermodal shipping container (draft 34.7–82): 9 blockers

Blockers: 2 empty bands, 1 part-read or metadata-only source, 2 single-source bands, 1 not-confirmable band, 3 band calls to review and 0 questions for Damon. Record: `research/ideas/intermodal-shipping-container.json`.

For Damon to decide (no tick until decided):

- Band call, depth 41–60 (not confirmable yet): The Port Authority states a measured cost improvement: loading $5.86 a ton loose against 16 cents by container in 1956. Not confirmable on these figures: the Port Authority article is unsourced (and its “39-fold” is about 36.6-fold by its own numbers), and the Federal Reserve Bank of Richmond’s $5.83 and 15.8 cents come from McLean’s experts via Levinson’s book. A cited official cost series is needed.
- Band call, enabling 61–80: The Port Authority names major follow-ons: the redesign of trucks, ships, rail cars and cranes, and the first all-container port (1962), copied by other ports.
- Band call, originality 61–80: Primary record (McLean’s US patent 2,853,968, filed 1954), with earlier work acknowledged in the patent itself and by the Port Authority (metal cargo boxes used for decades).

Facts to tick:

- [ ] **Originality** (primary): McLean, US Patent 2,853,968, “Apparatus for Shipping Freight”, filed 26 August 1954, patented 30 September 1958; says carrying truck-trailer bodies by ship had already been proposed. Checked on 14 Nov 2026. Flags: part-read. Link: https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/2853968 — snapshot: https://web.archive.org/web/20261114150534/https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/2853968
- [ ] **Longevity** (official): Port Authority of NY & NJ: Ideal X sailed from Port Newark on 26 April 1956 with 58 containers (origin date). Checked on 14 Nov 2026. Link: https://portfolio.panynj.gov/2015/06/23/the-world-in-a-box-a-quick-story-about-shipping/ — snapshot: https://web.archive.org/web/20261114150547/https://portfolio.panynj.gov/2015/06/23/the-world-in-a-box-a-quick-story-about-shipping/
- [ ] **Originality** (official): Port Authority of NY & NJ: McLean was not the inventor of the shipping container; many companies had used metal cargo boxes for decades (earlier work). Checked on 14 Nov 2026. Link: https://portfolio.panynj.gov/2015/06/23/the-world-in-a-box-a-quick-story-about-shipping/ — snapshot: https://web.archive.org/web/20261114150547/https://portfolio.panynj.gov/2015/06/23/the-world-in-a-box-a-quick-story-about-shipping/
- [ ] **Depth** (official): Port Authority of NY & NJ: in 1956 loading cost $5.86 a ton loose against 16 cents a ton by container (a 39-fold saving). Checked on 14 Nov 2026. Flags: single source for its band; not confirmable on this source. Link: https://portfolio.panynj.gov/2015/06/23/the-world-in-a-box-a-quick-story-about-shipping/ — snapshot: https://web.archive.org/web/20261114150547/https://portfolio.panynj.gov/2015/06/23/the-world-in-a-box-a-quick-story-about-shipping/
- [ ] **Enabling** (official): Port Authority of NY & NJ: containers triggered a redesign of trucks, ships, rail cars and cranes, and the first all-container port (Elizabeth, 1962), which other ports copied. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://portfolio.panynj.gov/2015/06/23/the-world-in-a-box-a-quick-story-about-shipping/ — snapshot: https://web.archive.org/web/20261114150547/https://portfolio.panynj.gov/2015/06/23/the-world-in-a-box-a-quick-story-about-shipping/
- [ ] **Longevity** (official): Port Authority of NY & NJ (2016): ever-larger container ships continue to this day, carrying 20,000 containers and more. Checked on 14 Nov 2026. Link: https://portfolio.panynj.gov/2016/04/27/port-newarkmalcom-mcleans-box-changes-the-world/ — snapshot: https://web.archive.org/web/20261114150611/https://portfolio.panynj.gov/2016/04/27/port-newarkmalcom-mcleans-box-changes-the-world/
- [ ] **Longevity** (official): UNCTAD Review of Maritime Transport 2025: 6,033 container ships with 30.3 million TEU of capacity in April 2025 (current use). Checked on 14 Nov 2026. Link: https://unctad.org/system/files/official-document/rmt2025_en.pdf — snapshot: https://web.archive.org/web/20261114150632/https://unctad.org/system/files/official-document/rmt2025_en.pdf
- [ ] **Context** (official): Federal Reserve Bank of Richmond, Region Focus (Second/Third Quarter 2012): loose cargo cost $5.83 a ton to load; McLean’s experts put the Ideal-X’s loading cost at 15.8 cents a ton, according to Marc Levinson. Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://www.richmondfed.org/-/media/RichmondFedOrg/publications/research/econ_focus/2012/q2-3/pdf/economic_history.pdf — snapshot: https://web.archive.org/web/20261114153204/https://www.richmondfed.org/-/media/RichmondFedOrg/publications/research/econ_focus/2012/q2-3/pdf/economic_history.pdf

## 22. Lithium-ion battery (draft 39.8–79): 9 blockers

Blockers: 1 empty band, 3 part-read or metadata-only sources, 4 single-source bands, 0 not-confirmable bands, 0 band calls to review and 1 question for Damon. Record: `research/ideas/lithium-ion-battery.json`.

For Damon to decide (no tick until decided):

- Question: Depth is 41–60 (measured gains: about four volts, hundreds of cycles). The Academy’s “revolutionised our lives” might support 61–80; Damon or staff to decide.

Facts to tick:

- [ ] **Recognition** (official): Nobel Prize in Chemistry 2019, official motivation naming lithium-ion batteries. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/chemistry/2019/summary/ — snapshot: https://web.archive.org/web/20261110144443/https://www.nobelprize.org/prizes/chemistry/2019/summary/
- [ ] **Originality** (primary): US patent 4,668,595, “Secondary Battery”, Yoshino et al., Asahi Kasei; Japanese priority 10 May 1985; granted 26 May 1987. Checked on 10 Nov 2026. Flags: part-read; single source for its band. Link: https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/4668595 — snapshot: https://web.archive.org/web/20261110144531/https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/4668595
- [ ] **Context** (primary): Whittingham 1976, “Electrical Energy Storage and Intercalation Chemistry”, Science 192(4244):1126–1127. Checked on 10 Nov 2026. Flags: metadata only, paper not read; context only, fills no band; no Wayback snapshot. Link: https://doi.org/10.1126/science.192.4244.1126
- [ ] **Context** (primary): Mizushima, Jones, Wiseman and Goodenough 1980, LixCoO2 cathode, Materials Research Bulletin 15(6):783–789. Checked on 10 Nov 2026. Flags: metadata only, paper not read; context only, fills no band; no Wayback snapshot. Link: https://doi.org/10.1016/0025-5408(80)90012-4
- [ ] **Enabling** (official): Royal Swedish Academy: lithium-ion batteries enabled long-range electric cars and storage of solar and wind power. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/chemistry/2019/press-release/ — snapshot: https://web.archive.org/web/20261110144507/https://www.nobelprize.org/prizes/chemistry/2019/press-release/
- [ ] **Depth** (official): Royal Swedish Academy: about four volts and hundreds of charge cycles. Checked on 10 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/chemistry/2019/press-release/ — snapshot: https://web.archive.org/web/20261110144507/https://www.nobelprize.org/prizes/chemistry/2019/press-release/
- [ ] **Longevity** (official): Royal Swedish Academy: first commercially viable lithium-ion battery 1985; on the market from 1991 (origin date). Checked on 10 Nov 2026. Link: https://www.nobelprize.org/prizes/chemistry/2019/press-release/ — snapshot: https://web.archive.org/web/20261110144507/https://www.nobelprize.org/prizes/chemistry/2019/press-release/
- [ ] **Longevity** (official): UK OPSS 2025 fire report: e-bikes and e-scooters use lithium-ion batteries (evidence of current use). Checked on 10 Nov 2026. Link: https://www.gov.uk/government/publications/fires-in-e-bikes-and-e-scooters/fires-in-e-bikes-and-e-scooters-2025 — snapshot: https://web.archive.org/web/20261110144544/https://www.gov.uk/government/publications/fires-in-e-bikes-and-e-scooters/fires-in-e-bikes-and-e-scooters-2025
- [ ] **Downside** (official): UK statutory guidelines: lithium-ion e-bike batteries can cause serious fires; at least 10 deaths in the UK in 2023. Checked on 10 Nov 2026. Flags: downside note, not scored. Link: https://www.gov.uk/guidance/statutory-guidelines-on-lithium-ion-battery-safety-for-e-bikes — snapshot: https://web.archive.org/web/20261110144649/https://www.gov.uk/guidance/statutory-guidelines-on-lithium-ion-battery-safety-for-e-bikes

## 23. Mechanical refrigeration (draft 18.3–98): 9 blockers

Blockers: 4 empty bands, 3 part-read or metadata-only sources, 1 single-source band, 0 not-confirmable bands, 1 band call to review and 0 questions for Damon. Record: `research/ideas/mechanical-refrigeration.json`.

For Damon to decide (no tick until decided):

- Band call, originality 61–80: Primary record (Gorrie’s 1851 patent) that compares itself with earlier means of producing cold and disclaims its parts.

Facts to tick:

- [ ] **Originality** (primary): John Gorrie, US patent 8,080, dated 6 May 1851: a machine for the artificial production of ice and for general refrigeration; Gorrie claims his process, not the machine’s parts, and calls it the most comprehensive application of natural laws to producing cold yet devised. Checked on 14 Nov 2026. Flags: part-read; single source for its band. Link: https://patentimages.storage.googleapis.com/pdfs/US8080.pdf — snapshot: https://web.archive.org/web/20261114162600/https://patentimages.storage.googleapis.com/pdfs/US8080.pdf
- [ ] **Longevity** (primary): US patent 8,080, dated 6 May 1851 (origin date). Checked on 14 Nov 2026. Flags: part-read. Link: https://patentimages.storage.googleapis.com/pdfs/US8080.pdf — snapshot: https://web.archive.org/web/20261114162600/https://patentimages.storage.googleapis.com/pdfs/US8080.pdf
- [ ] **Longevity** (official): International Institute of Refrigeration (2019): roughly 5 billion refrigeration, air-conditioning and heat pump systems are in operation worldwide, using about 20% of the world’s electricity. Checked on 14 Nov 2026. Flags: part-read. Link: https://iifiir.org/en/fridoc/the-role-of-refrigeration-in-the-global-economy-2019-142028 — snapshot: https://web.archive.org/web/20261114162615/https://iifiir.org/en/fridoc/the-role-of-refrigeration-in-the-global-economy-2019-142028
- [ ] **Downside** (official): UNEP: cooling demand is surging; “the more we cool, the more we heat the planet”, and the world could avoid large emissions by moving away from super-polluting refrigerants. Checked on 14 Nov 2026. Flags: downside note, not scored; no Wayback snapshot. Link: https://www.unep.org/topics/energy/cooling
- [ ] **Context** (official): UNEP: 1.2 billion people are at high risk because they lack adequate access to cooling. Checked on 14 Nov 2026. Flags: context only, fills no band; no Wayback snapshot. Link: https://www.unep.org/topics/energy/cooling

## 24. National Health Service (draft 39.9–71): 9 blockers

Blockers: 1 empty band, 1 part-read or metadata-only source, 3 single-source bands, 0 not-confirmable bands, 3 band calls to review and 1 question for Damon. Record: `research/ideas/national-health-service.json`.

For Damon to decide (no tick until decided):

- Band call, depth 61–80: Removed a fundamental barrier: care became free and based on need rather than ability to pay, and many could get treatment previously beyond their means (The National Archives).
- Band call, recognition 41–60: Named in an agency history and institutional collection: The National Archives presents the founding records and calls the NHS “one of the most well-known and loved institutions in the country”.
- Band call, originality 61–80: Primary record (National Health Service Act 1946), following earlier work: the 1942 Beveridge Report, the 1944 white paper and earlier sickness insurance (The National Archives).
- Question: Depth is 61–80 as a band call (“removed a fundamental barrier”): The National Archives says care became free and based on need, not ability to pay, and many could get treatment previously beyond their means. 41–60 is the alternative if Damon wants a measured health gain rather than removal of a cost barrier; the measured figures (prescriptions rising from 7 million to 19 million a month) count use, not health.

Facts to tick:

- [ ] **Originality** (primary): National Health Service Act 1946, section 1: duty of the Minister of Health to promote a comprehensive health service for England and Wales, free of charge except where the Act provides for charges. Checked on 14 Nov 2026. Flags: part-read; single source for its band. Link: https://www.legislation.gov.uk/ukpga/Geo6/9-10/81/pdfs/ukpga_19460081_en.pdf — snapshot: https://web.archive.org/web/20261114154749/https://www.legislation.gov.uk/ukpga/Geo6/9-10/81/pdfs/ukpga_19460081_en.pdf
- [ ] **Longevity** (official): The National Archives: the NHS opened on 5 July 1948, “the appointed day”. Checked on 14 Nov 2026. Link: https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-foundation-of-the-nhs/ — snapshot: https://web.archive.org/web/20261114154804/https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-foundation-of-the-nhs/
- [ ] **Context** (official): The National Archives: the 1942 Beveridge Report said free healthcare would have to underlie its benefits plan, and the government promised a National Health Service in a 1944 white paper; sickness benefits and insurance existed before. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-foundation-of-the-nhs/ — snapshot: https://web.archive.org/web/20261114154804/https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-foundation-of-the-nhs/
- [ ] **Depth** (official): The National Archives: 95% of the population registered before launch, and many could now get doctor care and treatments previously beyond their means. Checked on 14 Nov 2026. Link: https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-foundation-of-the-nhs/ — snapshot: https://web.archive.org/web/20261114154804/https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-foundation-of-the-nhs/
- [ ] **Depth** (official): The National Archives teaching resource: before the NHS, healthcare rested on charity or insurance; the NHS made medical care free and based on need rather than ability to pay. Checked on 14 Nov 2026. Link: https://cdn.nationalarchives.gov.uk/documents/education/spotlight-on-beveridge-report.pdf — snapshot: https://web.archive.org/web/20261114154825/https://cdn.nationalarchives.gov.uk/documents/education/spotlight-on-beveridge-report.pdf
- [ ] **Reach** (official): NHS England: 62,878,777 patients registered at GP practices in England on 1 November 2026. Checked on 14 Nov 2026. Flags: single source for its band; no Wayback snapshot. Link: https://digital.nhs.uk/data-and-information/publications/statistical/patients-registered-at-a-gp-practice/november-2026
- [ ] **Longevity** (official): NHS England: monthly GP registration statistics for November 2026 (current use). Checked on 14 Nov 2026. Flags: no Wayback snapshot. Link: https://digital.nhs.uk/data-and-information/publications/statistical/patients-registered-at-a-gp-practice/november-2026
- [ ] **Context** (official): NHS Constitution for England (updated 17 August 2023): the NHS provides a comprehensive service, available to all, and its services are free of charge except in limited circumstances sanctioned by Parliament. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.gov.uk/government/publications/the-nhs-constitution-for-england/the-nhs-constitution-for-england — snapshot: https://web.archive.org/web/20261114154954/https://www.gov.uk/government/publications/the-nhs-constitution-for-england/the-nhs-constitution-for-england
- [ ] **Downside** (official): The National Archives: the NHS struggled with demand from the start, and its cost worried the government. Checked on 14 Nov 2026. Flags: downside note, not scored. Link: https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-foundation-of-the-nhs/ — snapshot: https://web.archive.org/web/20261114154804/https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-foundation-of-the-nhs/
- [ ] **Recognition** (official): The National Archives: the NHS is one of the most well-known and loved institutions in the country; its founding records are held at The National Archives. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-foundation-of-the-nhs/ — snapshot: https://web.archive.org/web/20261114154804/https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-foundation-of-the-nhs/

## 25. Randomized controlled trial (draft 25.5–85): 9 blockers

Blockers: 2 empty bands, 2 part-read or metadata-only sources, 2 single-source bands, 0 not-confirmable bands, 3 band calls to review and 0 questions for Damon. Record: `research/ideas/randomized-controlled-trial.json`.

For Damon to decide (no tick until decided):

- Band call, enabling 41–60: One documented follow-on use: adequate and well-controlled studies are the primary basis for US approval of new drugs (21 CFR 314.126).
- Band call, recognition 41–60: The MRC Clinical Trials Unit at UCL calls the 1948 trial “the first properly randomised controlled trial”.
- Band call, originality 61–80: Primary record (MRC 1948) of allocation by random sampling numbers, with an earlier controlled trial (1931) cited in the paper itself.

Facts to tick:

- [ ] **Originality** (primary): MRC, “Streptomycin Treatment of Pulmonary Tuberculosis”, BMJ 2(4582):769–782, 30 October 1948: allocation by random sampling numbers in sealed envelopes; cites an earlier controlled trial (1931). Checked on 14 Nov 2026. Flags: part-read; single source for its band. Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC2091872/ — snapshot: https://web.archive.org/web/20261114144538/https://pmc.ncbi.nlm.nih.gov/articles/PMC2091872/
- [ ] **Longevity** (primary): MRC streptomycin trial published 30 October 1948 (origin date). Checked on 14 Nov 2026. Flags: part-read. Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC2091872/ — snapshot: https://web.archive.org/web/20261114144538/https://pmc.ncbi.nlm.nih.gov/articles/PMC2091872/
- [ ] **Recognition** (official): MRC Clinical Trials Unit at UCL: the 1948 MRC streptomycin study was the first properly randomised controlled trial. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.innovative-ctu.ucl.ac.uk/news/news-stories/2014/may/material-world-talks-to-andrew-nunn-about-the-first-randomised-controlled-trial/ — snapshot: https://web.archive.org/web/20261114144633/https://www.innovative-ctu.ucl.ac.uk/news/news-stories/2014/may/material-world-talks-to-andrew-nunn-about-the-first-randomised-controlled-trial/
- [ ] **Enabling** (official): MRC CTU: the trial started a change to evidence-based medicine; randomised trials have since led to major breakthroughs in treatment. Checked on 14 Nov 2026. Link: https://www.innovative-ctu.ucl.ac.uk/news/news-stories/2014/may/material-world-talks-to-andrew-nunn-about-the-first-randomised-controlled-trial/ — snapshot: https://web.archive.org/web/20261114144633/https://www.innovative-ctu.ucl.ac.uk/news/news-stories/2014/may/material-world-talks-to-andrew-nunn-about-the-first-randomised-controlled-trial/
- [ ] **Enabling** (official): 21 CFR 314.126: adequate and well-controlled studies, usually randomised, are the primary basis for FDA findings that a new drug works. Checked on 14 Nov 2026. Link: https://www.ecfr.gov/current/title-21/chapter-I/subchapter-D/part-314/subpart-D/section-314.126 — snapshot: https://web.archive.org/web/20261114144602/https://www.ecfr.gov/current/title-21/chapter-I/subchapter-D/part-314/subpart-D/section-314.126
- [ ] **Longevity** (official): 21 CFR 314.126 (current 2026): randomisation is still part of the US standard for well-controlled drug trials (current use). Checked on 14 Nov 2026. Link: https://www.ecfr.gov/current/title-21/chapter-I/subchapter-D/part-314/subpart-D/section-314.126 — snapshot: https://web.archive.org/web/20261114144602/https://www.ecfr.gov/current/title-21/chapter-I/subchapter-D/part-314/subpart-D/section-314.126

## 26. Joint-stock limited liability company (draft 24.4–92): 10 blockers

Blockers: 3 empty bands, 2 part-read or metadata-only sources, 2 single-source bands, 0 not-confirmable bands, 2 band calls to review and 1 question for Damon. Record: `research/ideas/joint-stock-limited-liability-company.json`.

For Damon to decide (no tick until decided):

- Band call, enabling 41–60: One documented follow-on: Companies House says limited liability encourages investment and new businesses and that most UK companies would not exist without it.
- Band call, originality 61–80: Primary record (Limited Liability Act 1855), building on the 1844 registration Act and on earlier companies formed by royal charter or private Act (The National Archives; Act sections I and III).
- Question: Depth has no band: the same Companies House statement (“most of the companies … would not exist”) could support 61–80 (“removed a fundamental barrier”), but it is a chairman’s statement with no measurement. Damon to decide whether that is enough.

Facts to tick:

- [ ] **Originality** (primary): Limited Liability Act 1855 (18 & 19 Vict. c. 133), 14 August 1855: registered joint-stock companies may limit members’ liability; “Limited” must end the name; shareholders liable only for the unpaid part of their shares. Checked on 14 Nov 2026. Flags: part-read; single source for its band. Link: https://www.legislation.gov.uk/ukpga/Vict/18-19/133/pdfs/ukpga_18550133_en.pdf — snapshot: https://web.archive.org/web/20261114150351/https://www.legislation.gov.uk/ukpga/Vict/18-19/133/pdfs/ukpga_18550133_en.pdf
- [ ] **Longevity** (primary): Limited Liability Act 1855, dated 14 August 1855 (origin date). Checked on 14 Nov 2026. Flags: part-read. Link: https://www.legislation.gov.uk/ukpga/Vict/18-19/133/pdfs/ukpga_18550133_en.pdf — snapshot: https://web.archive.org/web/20261114150351/https://www.legislation.gov.uk/ukpga/Vict/18-19/133/pdfs/ukpga_18550133_en.pdf
- [ ] **Context** (official): The National Archives: before the 1844 Act, incorporation was only possible by royal charter or a private Act of Parliament (earlier forms of company). Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.nationalarchives.gov.uk/help-with-your-research/research-guides/companies-and-businesses/ — snapshot: https://web.archive.org/web/20261114150512/https://www.nationalarchives.gov.uk/help-with-your-research/research-guides/companies-and-businesses/
- [ ] **Longevity** (official): Companies Act 2006, section 3: the legal definition of a “limited company” limited by shares (current use). Checked on 14 Nov 2026. Link: https://www.legislation.gov.uk/ukpga/2006/46/section/3 — snapshot: https://web.archive.org/web/20261114150404/https://www.legislation.gov.uk/ukpga/2006/46/section/3
- [ ] **Longevity** (official): Companies House official statistics: 5,485,994 companies on the UK register at the end of September 2026 (current use). Checked on 14 Nov 2026. Link: https://www.gov.uk/government/statistics/incorporated-companies-in-the-uk-july-to-september-2026/incorporated-companies-in-the-uk-july-to-september-2026 — snapshot: https://web.archive.org/web/20261114150448/https://www.gov.uk/government/statistics/incorporated-companies-in-the-uk-july-to-september-2026/incorporated-companies-in-the-uk-july-to-september-2026
- [ ] **Enabling** (official): Companies House: limited liability encourages companies to invest and innovate and people to set up businesses; most UK companies would not exist without it. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.gov.uk/government/publications/companies-house-annual-report-and-accounts-2014-to-2015/companies-house-annual-report-201415 — snapshot: https://web.archive.org/web/20261114150426/https://www.gov.uk/government/publications/companies-house-annual-report-and-accounts-2014-to-2015/companies-house-annual-report-201415
- [ ] **Downside** (official): Companies House: limited liability lets failing companies pass their losses to suppliers, employees, customers, banks and the taxpayer. Checked on 14 Nov 2026. Flags: downside note, not scored. Link: https://www.gov.uk/government/publications/companies-house-annual-report-and-accounts-2014-to-2015/companies-house-annual-report-201415 — snapshot: https://web.archive.org/web/20261114150426/https://www.gov.uk/government/publications/companies-house-annual-report-and-accounts-2014-to-2015/companies-house-annual-report-201415

## 27. Semi-dwarf wheat (draft 35.8–75): 10 blockers

Blockers: 1 empty band, 0 part-read or metadata-only sources, 4 single-source bands, 0 not-confirmable bands, 5 band calls to review and 0 questions for Damon. Record: `research/ideas/semi-dwarf-wheat.json`.

For Damon to decide (no tick until decided):

- Band call, depth 41–60: Substantial measured improvement: yields in general double or triple those of the best older tall-strawed varieties under good management (Borlaug, Nobel Lecture 1970).
- Band call, longevity 61–80: Origin 1954 (crosses begun, Borlaug’s Nobel lecture), 72 years ago; current use: CIMMYT germplasm on over 60 million hectares of wheat.
- Band call, enabling 41–60: One documented follow-on: Indian and Pakistani derivative varieties, which Borlaug calls the principal catalyst of the green revolution.
- Band call, recognition 61–80: A major honour naming the wider idea: the 1970 Nobel Peace Prize “for having given a well-founded hope - the green revolution”; the Nobel facts page credits Borlaug with developing dwarf wheat.
- Band call, originality 41–60: An improvement on earlier work: the dwarfness came from Norin 10, an existing Japanese dwarf wheat (Borlaug).

Facts to tick:

- [ ] **Originality** (primary): Borlaug’s Nobel Lecture (1970): the dwarfness came from Norin 10, a Japanese dwarf wheat, crossed into Mexican types from 1954. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/peace/1970/borlaug/lecture/ — snapshot: https://web.archive.org/web/20261114162007/https://www.nobelprize.org/prizes/peace/1970/borlaug/lecture/
- [ ] **Longevity** (primary): Borlaug’s Nobel Lecture: crosses to make dwarf Mexican wheats began in 1954 (origin date). Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/peace/1970/borlaug/lecture/ — snapshot: https://web.archive.org/web/20261114162007/https://www.nobelprize.org/prizes/peace/1970/borlaug/lecture/
- [ ] **Depth** (primary): Borlaug’s Nobel Lecture: with the new production methods the dwarf varieties yield in general double or triple the best older tall-strawed varieties. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/peace/1970/borlaug/lecture/ — snapshot: https://web.archive.org/web/20261114162007/https://www.nobelprize.org/prizes/peace/1970/borlaug/lecture/
- [ ] **Enabling** (primary): Borlaug’s Nobel Lecture: the Mexican dwarf wheats and their Indian and Pakistani derivatives were the principal catalyst of the green revolution; in 1969–70 they covered 55% of Pakistan’s and 35% of India’s wheat area. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/peace/1970/borlaug/lecture/ — snapshot: https://web.archive.org/web/20261114162007/https://www.nobelprize.org/prizes/peace/1970/borlaug/lecture/
- [ ] **Recognition** (official): Nobel Peace Prize 1970 to Norman Borlaug “for having given a well-founded hope - the green revolution”; the Nobel facts page says he developed dwarf wheat. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/peace/1970/borlaug/facts/ — snapshot: https://web.archive.org/web/20261114162031/https://www.nobelprize.org/prizes/peace/1970/borlaug/facts/
- [ ] **Context** (official): CIMMYT: the Mexican programme under Borlaug bred higher-yielding wheat that helped Mexico become self-sufficient in the 1950s and helped India and Pakistan stave off famine in the 1960s and 70s. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.cimmyt.org/about/our-history/ — snapshot: https://web.archive.org/web/20261114162056/https://www.cimmyt.org/about/our-history/
- [ ] **Longevity** (official): CIMMYT: its wheat germplasm is present in over 60 million hectares of wheat today. Checked on 14 Nov 2026. Link: https://www.cimmyt.org/work/wheat-research/ — snapshot: https://web.archive.org/web/20261114162200/https://www.cimmyt.org/work/wheat-research/
- [ ] **Context** (official): FAO (1996): within 20 years almost half the wheat and rice land in developing countries had the new high-yielding varieties; world cereal yields rose from 1.4 to 2.7 tonnes per hectare. Checked on 14 Nov 2026. Flags: context only, fills no band. Link: https://www.fao.org/4/x0262e/x0262e06.htm — snapshot: https://web.archive.org/web/20261114162538/https://www.fao.org/4/x0262e/x0262e06.htm
- [ ] **Downside** (official): FAO (1996): the green revolution’s bought seeds and costly inputs could exclude poor farmers, and reliance on a few high-yielding varieties risks losing traditional varieties. Checked on 14 Nov 2026. Flags: downside note, not scored. Link: https://www.fao.org/4/x0262e/x0262e06.htm — snapshot: https://web.archive.org/web/20261114162538/https://www.fao.org/4/x0262e/x0262e06.htm

## 28. Magna Carta (draft 33.5–93): 11 blockers

Blockers: 2 empty bands, 3 part-read or metadata-only sources, 3 single-source bands, 0 not-confirmable bands, 3 band calls to review and 0 questions for Damon. Record: `research/ideas/magna-carta.json`.

For Damon to decide (no tick until decided):

- Band call, enabling 61–80: Named major follow-ons: the US Constitution, the Bill of Rights and the Fifth Amendment’s due process clause, which the US National Archives calls a direct descendant.
- Band call, recognition 61–80: A major honour naming the idea: inscribed on UNESCO’s Memory of the World Register in 2009.
- Band call, originality 61–80: Primary record (the 1215 charter, in The National Archives’ translation) that also restated earlier customary practice and “ancient liberties” (UNESCO; US National Archives).

Facts to tick:

- [ ] **Originality** (primary): Magna Carta, 15 June 1215 (The National Archives’ English translation of the Salisbury Cathedral original): King John grants liberties to all free men; the charter says he had already granted the Church free elections by an earlier charter. Checked on 14 Nov 2026. Flags: part-read; single source for its band. Link: https://www.nationalarchives.gov.uk/education/teaching-resources/magna-carta-1214-1225/ — snapshot: https://web.archive.org/web/20261114155030/https://www.nationalarchives.gov.uk/education/teaching-resources/magna-carta-1214-1225/
- [ ] **Longevity** (official): The National Archives: Magna Carta is dated 15 June 1215 (origin date). Checked on 14 Nov 2026. Flags: part-read. Link: https://www.nationalarchives.gov.uk/education/teaching-resources/magna-carta-1214-1225/ — snapshot: https://web.archive.org/web/20261114155030/https://www.nationalarchives.gov.uk/education/teaching-resources/magna-carta-1214-1225/
- [ ] **Longevity** (primary): Magna Carta (1297), chapter XXIX, still on the statute book for England and Wales: no free man shall be imprisoned except by lawful judgment of his peers or the law of the land. Checked on 14 Nov 2026. Link: https://www.legislation.gov.uk/aep/Edw1cc1929/25/9 — snapshot: https://web.archive.org/web/20261114155015/https://www.legislation.gov.uk/aep/Edw1cc1929/25/9
- [ ] **Recognition** (official): UNESCO Memory of the World Register: Magna Carta, issued in 1215, inscribed in 2009. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.unesco.org/en/memory-world/magna-carta-issued-1215 — snapshot: https://web.archive.org/web/20261114155107/https://www.unesco.org/en/memory-world/magna-carta-issued-1215
- [ ] **Enabling** (official): US National Archives: American colonists built Magna Carta’s rights into state laws, the Constitution and the Bill of Rights; the Fifth Amendment’s due process clause is a direct descendant. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.archives.gov/exhibits/featured-documents/magna-carta — snapshot: https://web.archive.org/web/20261114155135/https://www.archives.gov/exhibits/featured-documents/magna-carta
- [ ] **Context** (official): US National Archives: Magna Carta’s primary purpose was restorative, to make King John recognise ancient liberties. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.archives.gov/exhibits/featured-documents/magna-carta/legacy.html — snapshot: https://web.archive.org/web/20261114155159/https://www.archives.gov/exhibits/featured-documents/magna-carta/legacy.html
- [ ] **Downside** (official): US National Archives: ten weeks after it was sealed, Pope Innocent III annulled the charter and England fell into civil war. Checked on 14 Nov 2026. Flags: downside note, not scored. Link: https://www.archives.gov/exhibits/featured-documents/magna-carta — snapshot: https://web.archive.org/web/20261114155135/https://www.archives.gov/exhibits/featured-documents/magna-carta
- [ ] **Downside** (official): US National Archives: Magna Carta was a feudal document meant to protect the rights and property of a few powerful families, not democracy or universal liberties. Checked on 14 Nov 2026. Flags: downside note, not scored. Link: https://www.archives.gov/exhibits/featured-documents/magna-carta/legacy.html — snapshot: https://web.archive.org/web/20261114155159/https://www.archives.gov/exhibits/featured-documents/magna-carta/legacy.html
- [ ] **Context** (official): The National Archives: in 1215 Magna Carta failed, but 13th-century kings were repeatedly forced to accept its restraints. Checked on 14 Nov 2026. Flags: part-read; logged for the reasoning, fills no band. Link: https://www.nationalarchives.gov.uk/education/teaching-resources/magna-carta-1214-1225/ — snapshot: https://web.archive.org/web/20261114155030/https://www.nationalarchives.gov.uk/education/teaching-resources/magna-carta-1214-1225/

## 29. Microcredit (draft 31.9–59): 11 blockers

Blockers: 1 empty band, 1 part-read or metadata-only source, 2 single-source bands, 1 not-confirmable band, 5 band calls to review and 1 question for Damon. Record: `research/ideas/microcredit.json`.

For Damon to decide (no tick until decided):

- Band call, reach 21–40: Grameen-only floor: Grameen Bank reports 10,673,129 members (October 2026). The national regulator (MRA, Annual Report 2025) gives 46.956 million borrowers and 69.826 million clients in Bangladesh in December 2025, which may double-count people using more than one lender. Both are one country, so 21–40 (“one country or region, or tens of millions”). The Grameen count is the operator’s own figure; the band also rests on the national regulator’s figure, which is independent of Grameen.
- Band call, depth 21–40: The 2019 Nobel committee reports rather small positive effects on investment and no effect on consumption in field experiments: a modest improvement. If Damon chooses depth 0–20 instead, the draft range becomes 26.7–54.
- Band call, longevity 61–80 (not confirmable yet): Origin 1976 (Grameen Bank), 50 years ago; Grameen’s October 2026 monthly report shows it still lending. Both facts come only from Grameen Bank, the operator’s own sources, so longevity is not confirmable on Grameen alone until an independent official source is opened.
- Band call, enabling 41–60: One documented follow-on: the Nobel Committee says Grameen was a source of ideas and models for microcredit institutions around the world.
- Band call, recognition 61–80: Nobel Peace Prize 2006 to Yunus and Grameen Bank; the press release names micro-credit, the citation does not.
- Question: Depth is 21–40: the 2019 Nobel committee reports rather small positive effects on investment and no effect on consumption in field experiments in several countries. That could also be read as 0–20; Damon to decide. If Damon picks 0–20, the draft range becomes 26.7–54.

Facts to tick:

- [ ] **Recognition** (official): Nobel Peace Prize 2006: Muhammad Yunus and Grameen Bank, for economic and social development from below. Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/peace/2006/summary/ — snapshot: https://web.archive.org/web/20261114150647/https://www.nobelprize.org/prizes/peace/2006/summary/
- [ ] **Recognition** (official): Nobel Committee press release 2006: micro-credit is one means out of poverty; Yunus developed it through Grameen Bank. Checked on 14 Nov 2026. Link: https://www.nobelprize.org/prizes/peace/2006/press-release/ — snapshot: https://web.archive.org/web/20261114150711/https://www.nobelprize.org/prizes/peace/2006/press-release/
- [ ] **Enabling** (official): Nobel Committee 2006: Grameen Bank has been a source of ideas and models for the many microcredit institutions around the world. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/peace/2006/press-release/ — snapshot: https://web.archive.org/web/20261114150711/https://www.nobelprize.org/prizes/peace/2006/press-release/
- [ ] **Longevity** (official): Grameen Bank: the project began in 1976 in Jobra village and became a bank in 1983 (origin date). Checked on 14 Nov 2026. Flags: operator’s own source (not independent); not confirmable on this source. Link: https://grameenbank.org.bd/about/introduction — snapshot: https://web.archive.org/web/20261114150807/https://grameenbank.org.bd/about/introduction
- [ ] **Context** (official): Grameen Bank: Yunus began a research project with a national commercial bank and the University of Chittagong, extending microcredit to the rural poor. Checked on 14 Nov 2026. Flags: operator’s own source (not independent); logged for the reasoning, fills no band. Link: https://grameenbank.org.bd/about/introduction — snapshot: https://web.archive.org/web/20261114150807/https://grameenbank.org.bd/about/introduction
- [ ] **Reach** (official): Grameen Bank monthly report, October 2026: 10,673,129 members (10,293,855 women) in Bangladesh. Checked on 14 Nov 2026. Flags: operator’s own source (not independent). Link: https://grameenbank.org.bd/archives/monthly/monthly-report-in-bdt-october26 — snapshot: https://web.archive.org/web/20261114151239/https://grameenbank.org.bd/archives/monthly/monthly-report-in-bdt-october26
- [ ] **Longevity** (official): Grameen Bank monthly report, October 2026: still lending, with over 10.6 million members (current use). Checked on 14 Nov 2026. Flags: operator’s own source (not independent); not confirmable on this source. Link: https://grameenbank.org.bd/archives/monthly/monthly-report-in-bdt-october26 — snapshot: https://web.archive.org/web/20261114151239/https://grameenbank.org.bd/archives/monthly/monthly-report-in-bdt-october26
- [ ] **Depth** (official): Nobel economics 2019 popular information: field experiments found rather small positive effects on investment and no effect on consumption or other development indicators. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/economic-sciences/2019/popular-information/ — snapshot: https://web.archive.org/web/20261114150735/https://www.nobelprize.org/prizes/economic-sciences/2019/popular-information/
- [ ] **Downside** (official): Nobel economics 2019: the measured effects of microcredit were smaller than the optimism around it. Checked on 14 Nov 2026. Flags: downside note, not scored. Link: https://www.nobelprize.org/prizes/economic-sciences/2019/popular-information/ — snapshot: https://web.archive.org/web/20261114150735/https://www.nobelprize.org/prizes/economic-sciences/2019/popular-information/
- [ ] **Reach** (official): Microcredit Regulatory Authority (Bangladesh), Annual Report 2025, Table 2 (December 2025): 69.826 million clients and 46.956 million borrowers across the microcredit sector; Grameen Bank 10.82 million clients. Checked on 14 Nov 2026. Flags: part-read. Link: https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-mra/2026/8/3133297f-1ac6-44af-ad32-80c9362e0fb9.pdf — snapshot: https://web.archive.org/web/20261114153227/https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-mra/2026/8/3133297f-1ac6-44af-ad32-80c9362e0fb9.pdf

## 30. Pasteurization (draft 30.6–82): 11 blockers

Blockers: 2 empty bands, 4 part-read or metadata-only sources, 3 single-source bands, 0 not-confirmable bands, 2 band calls to review and 0 questions for Damon. Record: `research/ideas/pasteurization.json`.

For Damon to decide (no tick until decided):

- Band call, depth 41–60: Substantial measured improvement: US milk-borne outbreaks fell from 25% of food- and water-borne outbreaks in 1938 to under 1% (FDA, Pasteurized Milk Ordinance 2023), with credit shared among many groups.
- Band call, originality 41–60: An improvement on earlier work: Pasteur calls his process a new application of Appert’s method, and says Appert first suggested heating wine.

Facts to tick:

- [ ] **Originality** (primary): Louis Pasteur, Études sur le vin (Paris, Imprimerie impériale, 1866), p. 174: Pasteur says heating wine to preserve it was “a new application of Appert’s method”, and that Appert was the first to point it out. Checked on 14 Nov 2026. Flags: part-read; single source for its band; no Wayback snapshot. Link: https://archive.org/details/bub_gb_87UvAQAAMAAJ
- [ ] **Longevity** (primary): Pasteur, Études sur le vin (1866), p. 133: to kill the germs of wine parasites it is enough to heat the wine for a few moments to 50–60 °C; experiments dated from March 1865. Checked on 14 Nov 2026. Flags: part-read; no Wayback snapshot. Link: https://archive.org/details/bub_gb_87UvAQAAMAAJ
- [ ] **Longevity** (official): CDC (31 Jan 2025): pasteurization heats milk to kill disease-causing germs; since the early 1900s it has greatly reduced milk-borne illness. Checked on 14 Nov 2026. Link: https://www.cdc.gov/food-safety/foods/raw-milk.html — snapshot: https://web.archive.org/web/20261114161740/https://www.cdc.gov/food-safety/foods/raw-milk.html
- [ ] **Depth** (official): FDA, Grade “A” Pasteurized Milk Ordinance, 2023 Revision: milk-borne outbreaks fell from 25% of food- and water-borne outbreaks in 1938 to under 1%. Checked on 14 Nov 2026. Flags: part-read; single source for its band; no Wayback snapshot. Link: https://www.fda.gov/media/180975/download
- [ ] **Recognition** (official): FDA: the Grade “A” Pasteurized Milk Ordinance, a US national milk safety standard, is named after pasteurization. Checked on 14 Nov 2026. Flags: part-read; single source for its band; no Wayback snapshot. Link: https://www.fda.gov/media/180975/download
- [ ] **Context** (official): FDA: pasteurization kills raw milk pathogens without any significant effect on milk’s nutritional quality. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.fda.gov/food/buy-store-serve-safe-food/raw-milk-misconceptions-and-danger-raw-milk-consumption — snapshot: https://web.archive.org/web/20261114161804/https://www.fda.gov/food/buy-store-serve-safe-food/raw-milk-misconceptions-and-danger-raw-milk-consumption
- [ ] **Context** (official): Institut Pasteur: Pasteur’s work on fermentation and pasteurization taught him that microbes shape the living world. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://www.pasteur.fr/en/institut-pasteur/history — snapshot: https://web.archive.org/web/20261114161945/https://www.pasteur.fr/en/about-us/our-dna/history

## 31. Universal Declaration of Human Rights (draft 32.5–92): 11 blockers

Blockers: 2 empty bands, 2 part-read or metadata-only sources, 2 single-source bands, 0 not-confirmable bands, 4 band calls to review and 1 question for Damon. Record: `research/ideas/universal-declaration-of-human-rights.json`.

For Damon to decide (no tick until decided):

- Band call, longevity 61–80: Origin 10 December 1948 (GA resolution 217 (III), primary), 77 years ago; the UN says the treaties it inspired are “applied today on a permanent basis”.
- Band call, enabling 61–80: Named major follow-ons: the UN says it inspired more than seventy human rights treaties (more than 80 treaties and declarations on another UN page), naming treaties on racial discrimination, torture, enforced disappearances, disabilities and the rights of women, children, migrants, minorities and indigenous peoples.
- Band call, recognition 81–100: Top prize with the idea in the citation: Nobel Peace Prize 1968 to René Cassin “for his struggle to ensure the rights of man as stipulated in the UN Declaration”.
- Band call, originality 61–80: Primary record (GA resolution 217 (III) A) whose preamble builds on the earlier human-rights pledges of the UN Charter.
- Question: Recognition is 81–100 as a band call: the 1968 Nobel citation names the UN Declaration, but the prize was for René Cassin’s struggle to secure the rights it sets out, not for drafting the text. 61–80 is the alternative if Damon reads it as an honour naming the idea rather than a prize for it.

Facts to tick:

- [ ] **Originality** (primary): UN General Assembly resolution 217 (III) A, 10 December 1948: the Assembly proclaims the Universal Declaration of Human Rights, whose preamble builds on the human-rights pledges in the UN Charter. Checked on 14 Nov 2026. Flags: part-read; single source for its band. Link: https://documents.un.org/doc/resolution/gen/nr0/043/88/pdf/nr004388.pdf — snapshot: https://web.archive.org/web/20261114154519/https://documents.un.org/doc/resolution/gen/nr0/043/88/pdf/nr004388.pdf
- [ ] **Longevity** (primary): UN General Assembly resolution 217 (III), adopted at the 183rd plenary meeting, 10 December 1948 (origin date). Checked on 14 Nov 2026. Flags: part-read. Link: https://documents.un.org/doc/resolution/gen/nr0/043/88/pdf/nr004388.pdf — snapshot: https://web.archive.org/web/20261114154519/https://documents.un.org/doc/resolution/gen/nr0/043/88/pdf/nr004388.pdf
- [ ] **Longevity** (official): United Nations: the Declaration was proclaimed in Paris on 10 December 1948 and has inspired more than seventy human rights treaties applied today. Checked on 14 Nov 2026. Flags: no Wayback snapshot. Link: https://www.un.org/en/about-us/universal-declaration-of-human-rights
- [ ] **Enabling** (official): United Nations: the UDHR inspired and paved the way for more than seventy human rights treaties, all referring to it in their preambles. Checked on 14 Nov 2026. Flags: no Wayback snapshot. Link: https://www.un.org/en/about-us/universal-declaration-of-human-rights
- [ ] **Enabling** (official): United Nations: the UDHR is the foundation of international human rights law and inspired more than 80 treaties and declarations, including treaties on racial discrimination, torture, disabilities and the rights of women and children. Checked on 14 Nov 2026. Flags: no Wayback snapshot. Link: https://www.un.org/en/about-us/udhr/foundation-of-international-human-rights-law
- [ ] **Context** (official): United Nations: all UN member states have ratified at least one of the nine core human rights treaties, and 80 percent have ratified four or more. Checked on 14 Nov 2026. Flags: context only, fills no band; no Wayback snapshot. Link: https://www.un.org/en/about-us/udhr/foundation-of-international-human-rights-law
- [ ] **Recognition** (official): Nobel Peace Prize 1968 to René Cassin “for his struggle to ensure the rights of man as stipulated in the UN Declaration”. Checked on 14 Nov 2026. Flags: single source for its band. Link: https://www.nobelprize.org/prizes/peace/1968/summary/ — snapshot: https://web.archive.org/web/20261114154533/https://www.nobelprize.org/prizes/peace/1968/summary/
- [ ] **Context** (official): United Nations: René Cassin composed the first draft; the Assembly adopted the Declaration with eight nations abstaining and none dissenting. Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band; no Wayback snapshot. Link: https://www.un.org/en/about-us/udhr/history-of-the-declaration
- [ ] **Context** (official): United Nations: the Declaration has been translated into over 500 languages. Checked on 14 Nov 2026. Flags: context only, fills no band; no Wayback snapshot. Link: https://www.un.org/en/about-us/universal-declaration-of-human-rights

## 32. Moving assembly line (draft 38.8–78): 12 blockers

Blockers: 1 empty band, 3 part-read or metadata-only sources, 2 single-source bands, 2 not-confirmable bands, 4 band calls to review and 0 questions for Damon. Record: `research/ideas/moving-assembly-line.json`.

For Damon to decide (no tick until decided):

- Band call, depth 41–60: Measured improvement in its field: a finished Model T every 93 minutes by early 1914, against 12½ hours with stationary assembly (The Henry Ford). Independent support: Ford’s own 1922 account (12 h 28 min to 1 h 33 min per chassis) and the Library of Congress (12.5 hours to 93 minutes).
- Band, longevity 81–100 (not confirmable yet): Origin about 1 April 1913 (Ford, My Life and Work, 1922, primary), 113 years ago; current use rests only on The Henry Ford (“many of the same foundational methods still in use today”, K-12 guide last updated 26 Feb 2026), so it cannot be confirmed until an independent official source is opened.
- Band call, enabling 41–60: One documented follow-on: manufacturers of every type adopted Ford’s production methods (The Henry Ford). Independent support: the Library of Congress says other major car makers later took it up.
- Band call, recognition 41–60 (not confirmable yet): The Henry Ford, a museum and archive, calls Ford’s 1913 line “the world’s most influential assembly line”. Rests only on The Henry Ford, so it cannot be confirmed until an independent official source is opened.
- Band call, originality 61–80: Primary record (Henry Ford, My Life and Work, 1922, Library of Congress scan) of the first moving line about 1 April 1913, with earlier work named by Ford himself (the Chicago packers’ overhead trolley) and by the Library of Congress (bakeries, mills, breweries and meat packing plants).

Facts to tick:

- [ ] **Longevity** (official): The Henry Ford: Ford’s moving assembly line began in stages at Highland Park around 1 April 1913 (origin date). Checked on 14 Nov 2026. Link: https://www.thehenryford.org/collections/explore/articles/ford-methods-and-the-ford-shops — snapshot: https://web.archive.org/web/20261114150920/https://www.thehenryford.org/collections/explore/articles/ford-methods-and-the-ford-shops
- [ ] **Depth** (official): The Henry Ford: by early 1914 a finished Model T every 93 minutes, against 12½ hours per car with stationary assembly. Checked on 14 Nov 2026. Link: https://www.thehenryford.org/collections/explore/articles/ford-methods-and-the-ford-shops — snapshot: https://web.archive.org/web/20261114150920/https://www.thehenryford.org/collections/explore/articles/ford-methods-and-the-ford-shops
- [ ] **Depth** (official): The Henry Ford artifact record (1915 photograph): a Model T assembled in a bit more than 1½ man-hours by mid-1914, against 12½ man-hours with station assembly. Checked on 14 Nov 2026. Link: https://www.thehenryford.org/collections/explore/artifact/156416?AssetId=THF91628 — snapshot: https://web.archive.org/web/20261114151008/https://www.thehenryford.org/collections/explore/artifact/156416?AssetId=THF91628
- [ ] **Recognition** (official): The Henry Ford: Ford created “the world’s most influential assembly line” in 1913. Checked on 14 Nov 2026. Flags: single source for its band; not confirmable on this source. Link: https://www.thehenryford.org/collections/explore/articles/ford-methods-and-the-ford-shops — snapshot: https://web.archive.org/web/20261114150920/https://www.thehenryford.org/collections/explore/articles/ford-methods-and-the-ford-shops
- [ ] **Originality** (official): The Henry Ford: Ford engineers adapted the “disassembly line” already used in slaughterhouses (earlier work). Checked on 14 Nov 2026. Link: https://askus.thehenryford.org/K12/faq/433848 — snapshot: https://web.archive.org/web/20261114150944/https://askus.thehenryford.org/K12/faq/433848
- [ ] **Enabling** (official): The Henry Ford: manufacturers of every type adopted Ford’s production methods. Checked on 14 Nov 2026. Link: https://askus.thehenryford.org/K12/faq/433848 — snapshot: https://web.archive.org/web/20261114150944/https://askus.thehenryford.org/K12/faq/433848
- [ ] **Longevity** (official): The Henry Ford: many of the same foundational methods are still in use today (current use). Checked on 14 Nov 2026. Flags: not confirmable on this source. Link: https://askus.thehenryford.org/K12/faq/433848 — snapshot: https://web.archive.org/web/20261114150944/https://askus.thehenryford.org/K12/faq/433848
- [ ] **Downside** (official): The Henry Ford: workers disliked the new assembly line so much that staff turnover was 380 percent by late 1913. Checked on 14 Nov 2026. Flags: downside note, not scored. Link: https://askus.thehenryford.org/K12/faq/433848 — snapshot: https://web.archive.org/web/20261114150944/https://askus.thehenryford.org/K12/faq/433848
- [ ] **Originality** (primary): Henry Ford, My Life and Work (1922), pp. 81–82: first assembly line tried about 1 April 1913 on the flywheel magneto; idea taken from the Chicago meat packers’ overhead trolley. Checked on 14 Nov 2026. Flags: part-read; single source for its band; no Wayback snapshot. Link: https://archive.org/details/mylifework01ford
- [ ] **Longevity** (primary): Henry Ford, My Life and Work (1922): the first assembly line was tried about 1 April 1913 (origin date). Checked on 14 Nov 2026. Flags: part-read; no Wayback snapshot. Link: https://archive.org/details/mylifework01ford
- [ ] **Depth** (primary): Henry Ford, My Life and Work (1922): chassis labour time fell from 12 hours 28 minutes (stationary) to 1 hour 33 minutes on the line. Checked on 14 Nov 2026. Flags: part-read; no Wayback snapshot. Link: https://archive.org/details/mylifework01ford
- [ ] **Depth** (official): Library of Congress research guide: what took workers 12.5 hours to assemble was reduced to 93 minutes. Checked on 14 Nov 2026. Link: https://guides.loc.gov/this-month-in-business-history/October/Ford — snapshot: https://web.archive.org/web/20261114153142/https://guides.loc.gov/this-month-in-business-history/October/Ford
- [ ] **Enabling** (official): Library of Congress: the moving assembly line was later taken up by other major car makers, reshaping how cars were made. Checked on 14 Nov 2026. Link: https://guides.loc.gov/this-month-in-business-history/October/Ford — snapshot: https://web.archive.org/web/20261114153142/https://guides.loc.gov/this-month-in-business-history/October/Ford
- [ ] **Context** (official): Library of Congress: Ford introduced the moving assembly line at Highland Park in October 1913, inspired by bakeries, mills, breweries and meat packing plants (earlier work). Checked on 14 Nov 2026. Flags: logged for the reasoning, fills no band. Link: https://guides.loc.gov/this-month-in-business-history/October/Ford — snapshot: https://web.archive.org/web/20261114153142/https://guides.loc.gov/this-month-in-business-history/October/Ford
- [ ] **Depth** (official): Ford Motor Company: the moving assembly line for cars was first run at Highland Park in October 1913; output rose from hundreds to thousands a day and the Model T price fell from $850 to $260. Checked on 14 Nov 2026. Link: https://corporate.ford.com/articles/history/highland-park/ — snapshot: https://web.archive.org/web/20261114153110/https://corporate.ford.com/articles/history/highland-park/
