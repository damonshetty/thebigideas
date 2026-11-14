import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import Link from 'next/link'
import { siteConfig } from '@/lib/siteConfig'
import { AGE_BANDS } from '@/lib/moderation'
import AuthForm from '../AuthForm'
import { portfolioMode } from '@/lib/portfolio'
export const dynamic = 'force-dynamic'
import PortfolioOff from '../PortfolioOff'
export const metadata = pageMeta({ path: '/signup', title: 'Join The Big Ideas', description: 'Join The Big Ideas to vote in the People’s rank, comment on ideas and submit your own. Open to ages 13 and over.', alwaysNoindex: true })
export default function Signup() {
  if (portfolioMode()) return <PortfolioOff what="Sign-up" />
  return (<div className="auth"><Breadcrumbs crumbs={[{ name: 'Join' }]} here='/signup' /><h1>Join</h1>
    <p className="muted">Members can vote, comment and submit new ideas. You need to be {siteConfig.minAge} or older. We will email you a link to confirm your address.</p>
    <div className="banner warn" role="note" style={{ fontSize: 15 }}><strong>Your privacy.</strong> We only show your display name. There are no public profiles, private messages or location sharing, and we never use your data for ads. If you are under 18, every comment you post is checked by a moderator first.</div>
    <AuthForm endpoint="/actions/signup" submit="Create account" success="Account created. Check your email for a confirmation link (local preview: see app/.mail)."
      fields={[{ name: 'displayName', label: 'Display name', autoComplete: 'nickname', hint: 'Shown next to your comments. Do not use your full real name if you would rather not.' },
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', minLength: 10, hint: 'At least 10 characters.' }]}
      radios={{ name: 'ageBand', legend: 'How old are you?', hint: 'We only keep your age group, not your date of birth.', options: AGE_BANDS }}
      botCheck={siteConfig.turnstileEnabled}
      checks={[{ name: 'ageConfirmed', label: <>I confirm I am <strong>{siteConfig.minAge} or older</strong>.</> },
        { name: 'termsAccepted', label: <>I accept the <Link href="/legal/terms-of-service">Terms</Link> and have read the <Link href="/legal/privacy-policy">Privacy policy</Link> (under 18? read <Link href="/legal/young-people">the version for young people</Link>).</> }]} />
    {siteConfig.turnstileEnabled ? null : <p className="small muted">Bot check (Cloudflare Turnstile) is switched off in this local preview.</p>}
    <p>Already a member? <Link href="/login">Sign in</Link></p></div>)
}
