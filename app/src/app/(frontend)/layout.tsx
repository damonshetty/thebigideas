import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import './styles.css'
import HitPing from './HitPing'
import { SITE } from '@/lib/payload'
import { currentUser } from '@/lib/data'
import { isStaff } from '@/lib/access'
import SignOut from './SignOut'
import SearchPalette from './SearchPalette'
import MenuToggle from './MenuToggle'
import { portfolioMode } from '@/lib/portfolio'
import { measurementIdFromEnv } from '@/lib/analyticsConsent'
import CookieConsent from './CookieConsent'
import { headers } from 'next/headers'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'The Big Ideas: the best ideas, ranked', template: '%s | The Big Ideas' },
  description: 'The best ideas in history, ranked by a published, sourced method, with a separate People’s rank.',
  openGraph: { siteName: 'The Big Ideas', locale: 'en_GB', type: 'website', images: [{ url: '/og.png', width: 1200, height: 630, alt: 'The Big Ideas: the best ideas, ranked' }] },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

const legalGroups: [string, [string, string][]][] = [
  ['Using the site', [['../about', 'About us'], ['terms-of-service', 'Terms'], ['community-guidelines', 'Community guidelines'], ['submission-licence', 'Submission Licence'], ['disclaimer', 'Disclaimer']]],
  ['Privacy', [['privacy-policy', 'Privacy'], ['young-people', 'Under 18?'], ['cookie-notice', 'Cookies'], ['childrens-code-assessment', 'Children’s Code'], ['dpia', 'DPIA (draft)']]],
  ['Safety and complaints', [['complaints', 'Complaints'], ['copyright-takedown', 'Copyright & takedown'], ['online-safety-risk-assessment', 'Online safety']]],
]

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const pf = portfolioMode()
  const nonce = (await headers()).get('x-nonce') ?? undefined
  const me = pf ? null : await currentUser()
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head><script nonce={nonce} dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js-menu')" }} /></head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {pf ? <aside className="preview-bar" aria-label="Portfolio notice">Portfolio mode: a read-only showcase, not indexed. Only ideas and facts the editor has confirmed are shown, and none are confirmed yet, so the lists are empty for now. Sign-up, sign-in, voting, comments and submissions are turned off.</aside>
          : <aside className="preview-bar" aria-label="Preview notice">Private local preview: not indexed, not live. Method weights are a trial, to review.</aside>}
        <header className="site"><div className="wrap">
          <Link href="/" className="brand">The Big <span>Ideas</span></Link>
          <SearchPalette />
          <MenuToggle />
          <nav className="main" id="main-nav" aria-label="Main"><ul>
            <li><Link href="/ranking">Big Ideas Score</Link></li>
            <li><Link href="/peoples-rank">People’s rank</Link></li>
            <li><Link href="/new-ideas">New Ideas</Link></li>
            <li><Link href="/method">Method</Link></li>
            <li><Link href="/about">About</Link></li>
            <li><Link href="/search">Search</Link></li>
            <li><Link href="/ask">Ask the sources</Link></li>
            {me && isStaff(me) && <li><Link href="/moderation">Moderation</Link></li>}
            {me && isStaff(me) && <li><Link href="/data-quality">Data quality</Link></li>}
            {pf ? null : me ? <li className="acct"><Link className="muted" href="/account">{me.displayName || me.email}</Link><SignOut /></li> : <li><Link href="/login">Sign in</Link></li>}
            {!pf && <li><Link href="/submit" className="btn">Submit an idea</Link></li>}
          </ul></nav>
        </div></header>
        <main id="main" className="wrap">{children}</main>
        <footer className="site"><div className="wrap">
          <nav aria-label="Legal" className="foot-groups">{legalGroups.map(([g, links]) => <div key={g}><h2 className="foot-h">{g}</h2>
            <ul>{links.map(([s, l]) => <li key={s}><Link href={s.startsWith('../') ? `/${s.slice(3)}` : `/legal/${s}`}>{l}</Link></li>)}</ul></div>)}</nav>
          <CookieConsent measurementId={measurementIdFromEnv()} nonce={nonce} />
          <p><Link href="/teachers">Teachers’ pack</Link> · <Link href="/score-vs-crowd">Score vs crowd</Link> · <Link href="/changes">What has changed</Link></p>
          <p>thebigideas.org is an unofficial, independent listing. People’s rank is opinion. Legal pages are drafts, not legal advice.</p>
        </div></footer>
        {!pf && <HitPing />}
      </body>
    </html>
  )
}
