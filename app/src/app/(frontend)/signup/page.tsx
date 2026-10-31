import Link from 'next/link'
import { siteConfig } from '@/lib/siteConfig'
import AuthForm from '../AuthForm'
export const metadata = { title: 'Join The Big Ideas' }
export default function Signup() {
  return (<div className="auth"><h1>Join</h1>
    <p className="muted">Members can vote, comment and submit new ideas. We will email you a link to confirm your address.</p>
    {siteConfig.minAgePending && <p className="tag draft">Minimum age {siteConfig.minAge}: pending Damon’s decision</p>}
    <AuthForm endpoint="/actions/signup" submit="Create account" success="Account created. Check your email for a confirmation link (local preview: see app/.mail)."
      fields={[{ name: 'displayName', label: 'Display name', autoComplete: 'nickname', hint: 'Shown next to your comments.' },
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', minLength: 10, hint: 'At least 10 characters.' }]}
      checks={[{ name: 'ageConfirmed', label: <>I confirm I am <strong>{siteConfig.minAge} or older</strong>.</> },
        { name: 'termsAccepted', label: <>I accept the <Link href="/legal/terms-of-service">Terms</Link> and have read the <Link href="/legal/privacy-policy">Privacy policy</Link>.</> }]} />
    {siteConfig.turnstileEnabled ? <div className="cf-turnstile" /> : <p className="small muted">Bot check (Cloudflare Turnstile) is switched off in this local preview.</p>}
    <p>Already a member? <Link href="/login">Sign in</Link></p></div>)
}
