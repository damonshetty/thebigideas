export const Logo = () => (
  <div style={{ fontFamily: 'Iowan Old Style, Palatino, Georgia, serif', fontSize: 34, fontWeight: 700, letterSpacing: '-0.01em' }}>
    The Big <span style={{ color: '#1f4fd6' }}>Ideas</span>
    <div style={{ fontFamily: 'system-ui, sans-serif', fontSize: 13, fontWeight: 500, color: '#5b616b', marginTop: 4 }}>Admin · local preview</div>
  </div>)
export const Icon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" role="img" aria-label="The Big Ideas"><rect width="22" height="22" rx="5" fill="#1f4fd6" /><text x="11" y="15.5" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize="11" fill="#fff">BI</text></svg>)
export const Welcome = () => (
  <div style={{ background: '#14161a', color: '#fff', borderRadius: 12, padding: '22px 26px', margin: '8px 0 28px' }}>
    <div style={{ fontFamily: 'Iowan Old Style, Palatino, Georgia, serif', fontSize: 28, fontWeight: 700 }}>The Big <span style={{ color: '#8fb0ff' }}>Ideas</span> admin</div>
    <p style={{ margin: '6px 0 0', color: '#cfd3da' }}>Private local preview. Method v0.1 weights are drafts awaiting Damon’s approval. Only confirmed facts with sources reach public pages.
      {' '}<a href="/moderation" style={{ color: '#ffbf47' }}>Open the moderation queue →</a></p>
  </div>)
