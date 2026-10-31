import { siteConfig } from '@/lib/siteConfig'
export default function PeoplesBadge({ p }: { p?: { ballots: number; weighted: number; shown: boolean } }) {
  if (!p) return null
  return p.shown
    ? <span className="small"><strong>{p.weighted}</strong> <span className="muted">weighted · {p.ballots} ballots</span></span>
    : <span className="small muted">Not enough votes yet ({p.ballots} of {siteConfig.minBallots})</span>
}
