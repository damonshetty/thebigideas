import Link from 'next/link'
export const ExampleBanner = () => (
  <div className="banner example" role="note"><strong>EXAMPLE entry for layout only.</strong> This is not real data. No facts, scores or sources on this page are real.</div>)
export const DraftMethodBanner = ({ version }: { version?: string }) => (
  <div className="banner warn" role="note"><strong>Draft, awaiting approval.</strong> Method {version ? `v${version} ` : ''}weights are placeholders until Damon approves them. Nothing here is final.</div>)
export function IdeaRow({ idea, right }: { idea: any; right?: React.ReactNode }) {
  return (<li><div style={{ flex: 1 }}>
    <h3><Link href={`/idea/${idea.slug}`}>{idea.title}</Link> {idea.isExample && <span className="tag example">Example</span>}</h3>
    {idea.summary && <p className="muted small" style={{ margin: 0 }}>{idea.summary}</p>}
  </div>{right}</li>)
}
export const Empty = ({ children }: { children: React.ReactNode }) => <div className="empty">{children}</div>
