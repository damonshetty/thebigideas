#!/usr/bin/env python3
"""Generate docs/launch-ideas/confirm-checklist.md from the idea records in research/ideas/*.json.

The JSON records are the master; never edit confirm-checklist.md by hand. Run from the repository root:
    python3 scripts/gen-confirm-checklist.py           # rewrite the document
    python3 scripts/gen-confirm-checklist.py --check   # exit 1 if the document is out of date
"""
import sys, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import json,glob,re
recs={}
for f in glob.glob('research/ideas/*.json'):
    r=json.load(open(f))
    if 'slug' in r and r.get('research_status')=='sourced': recs[r['slug']]=r
assert len(recs)==32
PART=re.compile(r'(?i)(paper text itself was not read|paper text not read|so the full paper was not read|report text was not read|the rest was not|only the (first page|opening paragraph|header)|only (printed )?pages? [0-9]|partial transcript|parts of (two )?text pages|was not re|scan itself was not read|full text not opened|full text returned|front page was read|pages? [0-9][0-9–, and]* (were |was )?read|printed pages? [0-9]|text page 1, read|read from the page image|page [0-9]+, read|[0-9]+ of [0-9]+ pages|only the opening pages were read|catalogue description only|pages [0-9]+ \([^)]*\)( and|,) [0-9]+)')
def partset(r):
    return {x['url'] for x in r['sources'] if x.get('metadata_only') or PART.search(x.get('source_note',''))}
NC=re.compile(r'(?i)not confirmable|cannot be confirmed')
def flags(r,s):
    c=r['scoring']['criteria']; f=[]
    if s.get('metadata_only'): f.append('metadata only, paper not read')
    elif s['url'] in partset(r): f.append('part-read')
    if re.search('Operator’s own source',s.get('source_note','')): f.append('operator’s own source (not independent)')
    if s.get('context_only'): f.append('context only, fills no band')
    if s.get('supports')=='downside': f.append('downside note, not scored')
    k=s.get('supports')
    if k in c and c[k]['band'] and s['url'] in c[k]['evidence_urls']:
        if len(set(c[k]['evidence_urls']))==1: f.append('single source for its band')
        if (NC.search(c[k]['reason']) and len(set(c[k]['evidence_urls']))==1) or NC.search(s.get('source_note','')): f.append('not confirmable on this source')
    elif k in c and not c[k]['band'] and not s.get('context_only'):
        f.append('band is empty, so this fills nothing')
    if not k and not s.get('context_only'): f.append('logged for the reasoning, fills no band')
    if not s.get('archive_url'): f.append('no Wayback snapshot')
    return f
def blockers(r):
    c=r['scoring']['criteria']
    empty=sum(1 for k in c if not c[k]['band'])
    single=sum(1 for k in c if c[k]['band'] and len(set(c[k]['evidence_urls']))==1)
    srcs=[s for s in r['sources'] if s['type']!='lead' and s.get('fetch_ok')]
    ps=partset(r); part=sum(1 for s in srcs if s['url'] in ps)
    nc=sum(1 for k in c if c[k]['band'] and NC.search(c[k]['reason']))
    calls=set(h['criterion'] for h in r['scoring'].get('edit_history',[]) if re.search(r'Band (chosen|judgement) by The Big Ideas bot',h['edited_why']) and c[h['criterion']]['band'])
    dq=sum(1 for q in r['open_questions'] if 'Damon' in q)
    return dict(empty=empty,single=single,part=part,nc=nc,calls=len(calls),dq=dq,total=empty+single+part+nc+len(calls)+dq)
order=sorted(recs.values(),key=lambda r:(blockers(r)['total'],r['title']))
L=["# Confirmation checklist (14 November 2026, Europe/London)","",
"A tick list for Damon to confirm the facts in the 32 sourced shortlist records. Nothing is confirmed yet: every `confirmed_by` and `confirmed_at` is blank. Ideas come in order of fewest blockers first.","",
"Blockers for an idea are counted as the sum of:","",
"- empty bands;",
"- sources that are part-read or metadata only;",
"- bands that rest on one source;",
"- bands marked not confirmable;",
"- the bot’s band calls still awaiting review;",
"- open questions that name Damon.","",
"Each idea first lists what Damon needs to decide: the bot’s band calls, bands that are not yet confirmable, and questions that name Damon. These come straight from the record and are not tick boxes. Then come the facts to tick.","",
"How to use it:","",
"1. Open the link, or the Wayback snapshot if one is shown.",
"2. Check that the page says what the claim says. The exact quote is in the record, `research/ideas/<slug>.json`.",
"3. Tick the box.",
"4. Record the tick by filling `confirmed_by` and `confirmed_at` for that source in the record, or ask the bot to do it.","",
"What the flags mean:","",
"- **part-read** or **metadata only**: only part of the text, or only the catalogue record, was read. Read the rest before ticking.",
"- **single source for its band**: nothing else backs that band.",
"- **not confirmable on this source**: the band is a draft, and this source alone is not enough to confirm it.",
"- **operator’s own source**: the organisation that runs the idea reports on itself, so the fact is not independent.",
"- **context only** and **downside note**: these fill no band. Ticking them confirms only that the source says this.",
"- **band is empty**: the source is recorded but scores nothing.",
"- **no Wayback snapshot**: there is no saved copy, so check the live page.","",
"Leads (pages that were blocked, or not opened) are not listed; they hold no facts.",""]
for i,r in enumerate(order,1):
    b=blockers(r); sc=r['scoring']; rg=sc['range']
    L.append(f"## {i}. {r['title']} (draft {rg['low']:g}–{rg['high']:g}): {b['total']} blockers")
    L.append("")
    def pl(n,a,b): return f"{n} {a if n==1 else b}"
    L.append("Blockers: "+", ".join([pl(b['empty'],'empty band','empty bands'),pl(b['part'],'part-read or metadata-only source','part-read or metadata-only sources'),pl(b['single'],'single-source band','single-source bands'),pl(b['nc'],'not-confirmable band','not-confirmable bands'),pl(b['calls'],'band call to review','band calls to review')])+" and "+pl(b['dq'],'question for Damon','questions for Damon')+f". Record: `research/ideas/{r['slug']}.json`.")
    L.append("")
    c=sc['criteria']; tagged={}
    for h in sc.get('edit_history',[]):
        if re.search(r'Band (chosen|judgement) by The Big Ideas bot',h['edited_why']) and c[h['criterion']]['band']: tagged[h['criterion']]=h
    ncb=[k for k in c if c[k]['band'] and NC.search(c[k]['reason'])]
    dq=[q for q in r['open_questions'] if 'Damon' in q]
    if tagged or dq or ncb:
        L.append("For Damon to decide (no tick until decided):")
        L.append("")
        for k in c:
            if not c[k]['band'] or (k not in tagged and k not in ncb): continue
            kind='Band call' if k in tagged else 'Band'
            note=' (not confirmable yet)' if k in ncb else ''
            why=re.sub(r'\s*Band (chosen|judgement) by The Big Ideas bot.*$','',c[k]['reason']).strip()
            L.append(f"- {kind}, {k} {c[k]['band'].replace('-','–')}{note}: {why}")
        for q in dq: L.append(f"- Question: {q}")
        L.append("")
        L.append("Facts to tick:")
        L.append("")
    for s in r['sources']:
        if s['type']=='lead' or not s.get('fetch_ok'): continue
        sup=s.get('supports') or 'context'
        f=flags(r,s)
        import datetime
        d=datetime.date.fromisoformat(s['checked_on']); ds=f"{d.day} {d.strftime('%b')} {d.year}"
        claim=s['what_it_supports'].strip().rstrip('.')
        line=f"- [ ] **{sup.capitalize()}** ({s['type']}): {claim}. Checked on {ds}."
        if f: line+=f" Flags: {'; '.join(f)}."
        line+=f" Link: {s['url']}"
        if s.get('archive_url'): line+=f" — snapshot: {s['archive_url']}"
        L.append(line)
    L.append("")
OUT='docs/launch-ideas/confirm-checklist.md'
_doc='\n'.join(L)
if '--check' in sys.argv:
    cur=open(OUT).read() if os.path.exists(OUT) else ''
    if cur!=_doc: print(OUT+' is out of date with research/ideas; rerun scripts/gen-confirm-checklist.py'); sys.exit(1)
    sys.exit(0)
open(OUT,'w').write(_doc)
if '--quiet' not in sys.argv: print([ (r['slug'],blockers(r)['total']) for r in order])
