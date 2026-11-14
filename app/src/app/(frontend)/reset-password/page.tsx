import { pageMeta } from '@/lib/seo'
import { Breadcrumbs } from '../seo-ui'
import AuthForm from '../AuthForm'
import { portfolioMode } from '@/lib/portfolio'
export const dynamic = 'force-dynamic'
import PortfolioOff from '../PortfolioOff'
export const metadata = pageMeta({ path: '/reset-password', title: 'Choose a new password', description: 'Choose a new password for your The Big Ideas account.', alwaysNoindex: true })
export default async function Reset({ searchParams }: any) {
  if (portfolioMode()) return <PortfolioOff what="Password reset" />
  const { token = '' } = await searchParams
  return (<div className="auth"><Breadcrumbs crumbs={[{ name: 'Choose a new password' }]} here='/reset-password' /><h1>Choose a new password</h1>
    {!token ? <p className="err">This link is missing its token. Ask for a new reset email.</p> :
    <AuthForm endpoint="/api/users/reset-password" extra={{ token }} submit="Save new password" success="Password changed. You are signed in." redirect="/"
      fields={[{ name: 'password', label: 'New password', type: 'password', autoComplete: 'new-password', minLength: 10 }]} />}</div>)
}
