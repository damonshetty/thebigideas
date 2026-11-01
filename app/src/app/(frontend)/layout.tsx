import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import './styles.css'
import HitPing from './HitPing'
import { SITE } from '@/lib/payload'
import { currentUser } from '@/lib/data'
import { isStaff } from '@/lib/access'
import SignOut from './SignOut'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'The Big Ideas: the best ideas, ranked', template: '%s · The Big Ideas' },
  description: 'The best ideas in history, ranked by a published, sourced method, with a separate People’s rank.',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

const legal = [['terms-of-service','Terms'],['submission-licence','Submission Licence'],['privacy-policy','Privacy'],['cookie-notice','Cookies'],['community-guidelines','Community guidelines'],['copyright-takedown','Copyright & takedown'],['complaints','Complaints'],['young-people','Under 18?'],['online-safety-risk-assessment','Online safety'],['disclaimer','Disclaimer']]

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const me = await currentUser()
  return (
    <html lang="en-GB">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <aside className="preview-bar" aria-label="Preview notice">Private local preview: not indexed, not live. Method weights are a trial, to review.</aside>
        <header className="site"><div className="wrap">
          <Link href="/" className="brand">The Big <span>Ideas</span></Link>
          <nav className="main" aria-label="Main"><ul>
            <li><Link href="/ranking">Big Ideas Score</Link></li>
            <li><Link href="/peoples-rank">People’s rank</Link></li>
            <li><Link href="/new-ideas">New Ideas</Link></li>
            <li><Link href="/method">Method</Link></li>
            <li><Link href="/search">Search</Link></li>
            {me && isStaff(me) && <li><Link href="/moderation">Moderation</Link></li>}
            {me ? <li className="acct"><Link className="muted" href="/account">{me.displayName || me.email}</Link><SignOut /></li> : <li><Link href="/login">Sign in</Link></li>}
            <li><Link href="/submit" className="btn">Submit an idea</Link></li>
          </ul></nav>
        </div></header>
        <main id="main" className="wrap">{children}</main>
        <footer className="site"><div className="wrap">
          <nav aria-label="Legal"><ul>{legal.map(([s, l]) => <li key={s}><Link href={`/legal/${s}`}>{l}</Link></li>)}</ul></nav>
          <p>thebigideas.org is an unofficial, independent listing. People’s rank is opinion. Legal pages are drafts, not legal advice.</p>
        </div></footer>
        <HitPing />
      </body>
    </html>
  )
}
