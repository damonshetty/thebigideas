/** Pure mapping for the research CSV importer (no DB). Everything imported is a DRAFT for staff review; nothing is scored. */
import { createHash } from 'node:crypto'
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []; let row: string[] = [], f = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(f); f = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = '' }
    else f += c
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row) }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim() !== ''))
  return body.map((r) => Object.fromEntries(head.map((h, n) => [h.trim(), (r[n] ?? '').trim()])))
}
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
export const key = (...p: string[]) => createHash('sha256').update(p.join('\u0001')).digest('hex').slice(0, 32)
const CRIT = ['reach', 'depth', 'longevity', 'enabling', 'recognition', 'originality']
/** Facts flagged by the researcher as conflicting must not be imported as facts. */
export const isFlagged = (r: Record<string, string>) => /\bFLAG\b|\bCONFLICT/i.test(r.source_type ?? '')
/** Primary = the original document (paper, patent, archive record); everything else here is an official body. Never 'lead'. */
export const sourceKind = (t: string, url = ''): 'primary' | 'official' | 'secondary' =>
  /^https?:\/\/(www\.)?ethw\.org\//i.test(url) ? 'secondary' : /original paper|patent|archive|primary document/i.test(t) ? 'primary' : 'official'
const httpOk = (u: string) => /^https?:\/\//i.test(u)
export type FactIn = { idea: string; claim: string; value: string; criterion: string; source_url: string; source_type: string; checked_on: string }
export function mapFact(r: FactIn) {
  if (isFlagged(r as any)) return { skip: 'flagged conflict' as const }
  if (!httpOk(r.source_url) || !/^\d{4}-\d{2}-\d{2}$/.test(r.checked_on) || !r.claim) return { skip: 'missing source, date or claim' as const }
  const downside = r.criterion === 'downside'
  if (!downside && !CRIT.includes(r.criterion)) return { skip: 'unknown criterion' as const }
  return { data: {
    field: r.claim, value: r.value, kind: downside ? 'downside' : 'impact', supports: downside ? null : r.criterion,
    sourceUrl: r.source_url, sourceType: sourceKind(r.source_type, r.source_url), sourceNote: r.source_type, checkedOn: r.checked_on,
    status: 'unconfirmed', verifiedBy: 'Research pass 1 Nov 2026 (awaiting staff confirmation)', importKey: key('fact', r.idea, r.claim, r.source_url),
  } }
}
export const typeFor = (category: string) => (category === 'scientific-breakthroughs' ? 'scientific' : 'invention')
/** Shared credit only where an imported, sourced fact names the people. Keyed by idea title; each entry must match a fact URL. */
export const CREDIT_RULES: Record<string, { factUrl: string; name: string; role: string; contribution: string; sourceTitle: string }[]> = {
  'Public-key cryptography': [
    { factUrl: 'https://ethw.org/Milestones:Invention_of_Public-key_Cryptography,_1969_-_1975', name: 'James Ellis, Clifford Cocks and Malcolm Williamson (GCHQ)', role: 'team', contribution: 'Showed public-key cryptography was possible at GCHQ, 1969-75; kept secret until 1997', sourceTitle: 'IEEE Milestone citation' },
    { factUrl: 'https://doi.org/10.1109/TIT.1976.1055638', name: 'Whitfield Diffie and Martin Hellman', role: 'co-inventor', contribution: 'Published "New directions in cryptography" in 1976', sourceTitle: 'IEEE Trans. Inf. Theory (DOI)' },
  ],
  'AC electrical power transmission': [
    { factUrl: 'https://ethw.org/Milestones:Alternating_Current_Electrification,_1886', name: 'William Stanley', role: 'inventor', contribution: 'First practical AC lighting system with transformers, Great Barrington, March 1886', sourceTitle: 'IEEE Milestone citation' },
    { factUrl: 'https://patents.google.com/patent/US382280A', name: 'Nikola Tesla', role: 'inventor', contribution: 'US patent 382,280, Electrical Transmission of Power, issued 1888', sourceTitle: 'US patent 382,280 (patent text)' },
  ],
}
export function creditsFor(idea: string, facts: FactIn[]) {
  const rules = CREDIT_RULES[idea]; if (!rules) return null
  const ok = rules.map((r) => ({ r, f: facts.find((f) => f.idea === idea && f.source_url === r.factUrl && !isFlagged(f as any)) })).filter((x) => x.f)
  if (ok.length < 2) return null // shared credit needs at least two sourced originators
  return { creditType: 'shared', credits: ok.map(({ r, f }) => ({ name: r.name, role: r.role, contribution: r.contribution, sourceUrl: f!.source_url, sourceTitle: r.sourceTitle, checkedOn: f!.checked_on })) }
}
export function mapLead(r: Record<string, string>) {
  const outcome = ['confirmed', 'contradicted', 'unconfirmed'].includes(r.status) ? r.status : 'unconfirmed'
  return { note: r.lead_claim, url: r.lead_url, outcome, checkedAgainst: r['checked_against / note'] ?? '', checkedOn: /^\d{4}-\d{2}-\d{2}$/.test(r.checked_on) ? r.checked_on : null,
    importKey: key('lead', r.idea, r.lead_claim, r.lead_url) }
}
/** A flagged fact is kept as a contradicted LEAD so the conflict stays visible to staff. */
export const flaggedAsLead = (r: FactIn) => ({ note: `${r.claim}: ${r.value}`, url: r.source_url, outcome: 'contradicted', checkedAgainst: r.source_type, checkedOn: r.checked_on, importKey: key('flagged', r.idea, r.claim, r.source_url) })
