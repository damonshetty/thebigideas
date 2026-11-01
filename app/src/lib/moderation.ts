import { siteConfig } from './siteConfig'
export type AgeBand = '13-17' | '18+'
export const AGE_BANDS: { value: AgeBand; label: string }[] = [{ value: '13-17', label: '13 to 17' }, { value: '18+', label: '18 or over' }]
export const isMinor = (u?: { ageBand?: string | null } | null) => u?.ageBand !== '18+' // unknown band is treated as a minor (safer default)
/** Comment moderation mode. Under-18s: always pre-moderated. Adults: first N pre-moderated, then post. */
export function commentMode(u: { ageBand?: string | null }, approvedCount: number, staff = false, cfg = siteConfig): 'pre' | 'post' {
  if (staff) return 'post'
  if (isMinor(u) && cfg.preModerateAllMinorComments) return 'pre'
  return approvedCount >= cfg.preModerateFirstComments ? 'post' : 'pre'
}
