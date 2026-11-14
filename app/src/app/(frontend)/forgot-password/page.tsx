import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import AuthForm from '../AuthForm'
import { portfolioMode } from '@/lib/portfolio'
export const dynamic = 'force-dynamic'
import PortfolioOff from '../PortfolioOff'
export const metadata = pageMeta({ path: '/forgot-password', title: 'Reset your password', description: 'Request a link to reset the password for your The Big Ideas account.', alwaysNoindex: true })
export default function Forgot() {
  if (portfolioMode()) return <PortfolioOff what="Password reset" />
  return (<div className="auth"><Breadcrumbs crumbs={[{ name: 'Reset your password' }]} here='/forgot-password' /><h1>Reset your password</h1>
    <p className="muted">Enter your email. If it matches an account, we will send a reset link.</p>
    <AuthForm endpoint="/actions/forgot-password" submit="Send reset link" success="If that email has an account, a reset link is on its way (local preview: see app/.mail)."
      fields={[{ name: 'email', label: 'Email', type: 'email', autoComplete: 'email' }]} /></div>)
}
