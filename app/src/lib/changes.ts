/** Public change log (/changes). Entries come from app/content/changes.json, each tied to the commits it describes (tests check the dates against git). */
import raw from '../../content/changes.json'
export type Change = { date: string; kind: 'method' | 'site' | 'correction'; title: string; text: string; commits: string[]; method?: string }
export const KIND_LABEL: Record<Change['kind'], string> = { method: 'Method', site: 'Site', correction: 'Correction' }
export function validChanges(list: any[]): string[] {
  const errs: string[] = []
  list.forEach((c, n) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c?.date ?? '') || Number.isNaN(Date.parse(c.date))) errs.push(`#${n}: bad date`)
    if (!(c?.kind in KIND_LABEL)) errs.push(`#${n}: bad kind`)
    if (!c?.title || !c?.text) errs.push(`#${n}: missing text`)
    if (!Array.isArray(c?.commits) || !c.commits.length || c.commits.some((h: any) => !/^[0-9a-f]{7,40}$/.test(h))) errs.push(`#${n}: needs commits`)
    if (n && c.date > list[n - 1].date) errs.push(`#${n}: not newest first`)
  })
  return errs
}
export const changes = raw as Change[]
