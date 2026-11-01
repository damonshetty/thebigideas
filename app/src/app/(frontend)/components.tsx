import Link from 'next/link'
export const ExampleBanner = () => (
  <div className="banner example" role="note"><strong>EXAMPLE entry for layout only.</strong> This is not real data. No facts, scores or sources on this page are real.</div>)
export const methodLabel = (s?: string) => s === 'trial' ? 'Trial, to review' : s === 'draft' ? 'Draft' : s === 'approved' ? 'Approved' : s ?? ''
export const isProvisional = (s?: string) => s === 'draft' || s === 'trial'
export const DraftMethodBanner = ({ version }: { version?: string }) => (
  <div className="banner warn" role="note"><strong>Trial, to review.</strong> Method {version ? `v${version} ` : ''}weights are being used as a trial and will be reviewed. Scores may change when the method is reviewed.</div>)
export function IdeaRow({ idea, right }: { idea: any; right?: React.ReactNode }) {
  return (<li><div style={{ flex: 1 }}>
    <h2 className="card-title"><Link href={`/idea/${idea.slug}`}>{idea.title}</Link> {idea.isExample && <span className="tag example">Example</span>}</h2>
    {idea.summary && <p className="muted small" style={{ margin: 0 }}>{idea.summary}</p>}
  </div>{right}</li>)
}
export const Empty = ({ children }: { children: React.ReactNode }) => <div className="empty">{children}</div>
export function ConfidenceMeter({ c, compact }: { c: { pct: number; level: string; label: string; text: string }; compact?: boolean }) {
  return (<span className={`conf conf-${c.level}${compact ? ' compact' : ''}`} title={c.text}>
    <span className="conf-bar" aria-hidden><i style={{ width: `${c.pct}%` }} /></span>
    <span className={compact ? 'small' : ''}>{compact ? `${c.label} confidence` : c.text}</span>
    {compact && <span className="sr-only">: {c.text}</span>}
  </span>)
}
export const TableWrap = ({ label, children }: { label: string; children: React.ReactNode }) =>
  <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>{children}</div>
