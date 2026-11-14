#!/usr/bin/env python3
"""Generate docs/launch-ideas/status.md from the idea records in research/ideas/*.json.

The JSON records are the master; never edit status.md by hand. Run from the repository root:
    python3 scripts/gen-launch-status.py           # rewrite the document
    python3 scripts/gen-launch-status.py --check   # exit 1 if the document is out of date
"""
import sys, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import json,glob,re,csv
recs={}
for f in glob.glob('research/ideas/*.json'):
    r=json.load(open(f))
    if 'slug' in r: recs[r['slug']]=r
# batch order from batch docs
batches=['first','second','third','fourth','fifth','sixth','seventh','eighth']
seq=[]
for i,b in enumerate(batches,1):
    t=open(f'docs/launch-ideas/{b}-batch.md').read()
    for s in re.findall(r'research/ideas/([a-z0-9-]+)\.json',t):
        if s in recs and s not in [x for x,_ in seq]: seq.append((s,i))
assert len(seq)==32, (len(seq), set(recs)-set(x for x,_ in seq))
NAMES={'reach':'reach','depth':'depth','longevity':'longevity','enabling':'enabling','recognition':'recognition','originality':'originality'}
READ=re.compile(r'(?i)^(Read |Open the original|Only )|has not been read|have not been opened|has not been opened|was read in translation|only Crossref')
def fmt(x): return ('%g'%x)
out=[]; damon=[]; TOT=[0]
for s,b in seq:
    r=recs[s]; sc=r['scoring']; c=sc['criteria']
    lo,hi=sc['range']['low'],sc['range']['high']
    empty=[k for k in c if not c[k]['band']]
    single=[k for k in c if c[k]['band'] and len(set(c[k]['evidence_urls']))==1]
    md=[x for x in r['sources'] if x.get('metadata_only')]
    reads=[q for q in r['open_questions'] if READ.search(q)]
    calls={}
    for h in sc.get('edit_history',[]):
        if re.search(r'Band (chosen|judgement) by The Big Ideas bot',h['edited_why']): calls[h['criterion']]=c[h['criterion']]['band']
    calls={k:v for k,v in calls.items() if v}
    dq=[q for q in r['open_questions'] if 'Damon' in q]
    lines=[f"### {r['title']} (batch {b}): draft {fmt(lo)}–{fmt(hi)}",'']
    lines.append(f"- Empty bands: {', '.join(empty) if empty else 'none'}.")
    rd=[]
    if md:
        t=f"{len(md)} source{'s' if len(md)>1 else ''} read as metadata only (flagged `metadata_only`)"
        if not reads: t+=': '+', '.join(x['url'] for x in md)
        rd.append(t)
    rd+= [(q[0].lower()+q[1:] if rd or True else q).rstrip('.') for q in reads]
    if rd: rd[0]=rd[0][0].upper()+rd[0][1:]
    lines.append('- Unread or part-read: '+('; '.join(rd)+'.' if rd else 'none recorded.'))
    lines.append(f"- Single-source bands: {', '.join(single) if single else 'none'}.")
    n=len(calls)+len(dq)
    lines.append(f"- Open questions for Damon: {n} (see the list below)." if n else "- Open questions for Damon: none.")
    out+=lines+['']
    TOT[0]+=n
    def lab(k,v):
        t=f"{k} {v.replace('-','–')}"
        if re.search(r'(?i)not confirmable|cannot be confirmed',c[k]['reason']): t+=' (kept as a draft band, but not confirmable on the sources opened)'
        return t
    if calls: damon.append(f"- **{r['title']}**: review the bot’s band calls: "+'; '.join(lab(k,v) for k,v in calls.items())+'.')
    for q in dq: damon.append(f"- **{r['title']}**: {q}")
hdr=f"""# Launch ideas: status (14 November 2026, Europe/London)

All 32 shortlist ideas have sourced draft records (method v0.1). None is confirmed: every `confirmed_by` and `confirmed_at` is blank, and no idea has a headline score. Ranges are draft low–high. An empty band adds 0 to the low end and its full weight to the high end, so wide ranges mostly mean empty bands.

For each idea this lists the main gaps blocking confirmation:

- empty bands;
- primary papers that are unread or only part-read;
- bands resting on a single source;
- how many open questions are for Damon.

The details are in each record’s `open_questions` in `research/ideas/<slug>.json` and in the batch write-ups (`first-batch.md` to `eighth-batch.md`).

| # | Idea | Batch | Draft range | Empty bands |
|---|---|---|---|---|
"""
rows=[]
for i,(s,b) in enumerate(seq,1):
    r=recs[s]; sc=r['scoring']; e=sum(1 for k in sc['criteria'] if not sc['criteria'][k]['band'])
    rows.append(f"| {i} | {r['title']} | {b} | {fmt(sc['range']['low'])}–{fmt(sc['range']['high'])} | {e} |")
doc=hdr+'\n'.join(rows)+'\n\n## Gaps by idea\n\n'+'\n'.join(out)
doc+=f"""## Every open question for Damon

Who made the band calls:

- **Batch 2:** Damon delegated three calls to the bot on 10 Nov 2026: insulin depth, mRNA vaccines depth and public-key cryptography enabling. They are tagged “Band chosen by The Big Ideas bot at Damon's request, 10 Nov 2026; Damon can change.”
- **Batches 3 to 6:** any calls were the bot’s own choice, tagged “Band judgement by The Big Ideas bot, 14 Nov 2026; Damon to review and can change.” Batch 3 has no tagged band calls; its four open questions that name Damon (one each for powered flight, the lithium-ion battery, nuclear fission and solar photovoltaic electricity) are in the list below.
- **From batch 7 on:** calls were made under the standing instruction Damon gave Big Ideas Reviewer on 14 Nov 2026, as relayed: “Yes, the bot can keep making the close scoring calls on future batches, and I’ll change any I disagree with”. They are tagged “Band judgement by The Big Ideas bot under Damon’s standing instruction of 14 Nov 2026; Damon to review and can change.”

All calls stand as drafts until Damon reviews them. The other items below are questions in the records that name Damon.

How the counts fit: the per-idea “Open questions for Damon” number above counts each band call and each Damon-named question separately, and they add up to {TOT[0]}. This list bundles all of an idea’s band calls into one bullet, so it has {len(damon)} bullets. The two totals measure different things and are not meant to match.

"""+'\n'.join(damon)+'\n'
OUT='docs/launch-ideas/status.md'
_doc=doc
if '--check' in sys.argv:
    cur=open(OUT).read() if os.path.exists(OUT) else ''
    if cur!=_doc: print(OUT+' is out of date with research/ideas; rerun scripts/gen-launch-status.py'); sys.exit(1)
    sys.exit(0)
open(OUT,'w').write(_doc)
print(len(damon))
