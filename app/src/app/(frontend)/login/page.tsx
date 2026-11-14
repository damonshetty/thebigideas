import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import Link from 'next/link'
import AuthForm from '../AuthForm'
import { portfolioMode } from '@/lib/portfolio'
export const dynamic = 'force-dynamic'
import PortfolioOff from '../PortfolioOff'
export const metadata = pageMeta({ path: '/login', title: 'Sign in', description: 'Sign in to The Big Ideas to vote in the People’s rank, comment and submit new ideas.', alwaysNoindex: true })
export default function Login() {
  if (portfolioMode()) return <PortfolioOff what="Sign-in" />
  return (<div className="auth"><Breadcrumbs crumbs={[{ name: 'Sign in' }]} here='/login' /><h1>Sign in</h1>
    <AuthForm endpoint="/api/users/login" submit="Sign in" success="Signed in." redirect="/"
      fields={[{ name: 'email', label: 'Email', type: 'email', autoComplete: 'email' }, { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' }]} />
    <p><Link href="/forgot-password">Forgotten your password?</Link></p>
    <p>New here? <Link href="/signup">Join</Link></p></div>)
}
