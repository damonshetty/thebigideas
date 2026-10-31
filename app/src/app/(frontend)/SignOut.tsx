'use client'
export default function SignOut() {
  return <button className="btn ghost" style={{ padding: '6px 12px' }} onClick={async () => { await fetch('/api/users/logout', { method: 'POST', credentials: 'include' }); location.href = '/' }}>Sign out</button>
}
