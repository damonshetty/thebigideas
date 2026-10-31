import AuthForm from '../AuthForm'
export const metadata = { title: 'Reset your password' }
export default function Forgot() {
  return (<div className="auth"><h1>Reset your password</h1>
    <p className="muted">Enter your email. If it matches an account, we will send a reset link.</p>
    <AuthForm endpoint="/actions/forgot-password" submit="Send reset link" success="If that email has an account, a reset link is on its way (local preview: see app/.mail)."
      fields={[{ name: 'email', label: 'Email', type: 'email', autoComplete: 'email' }]} /></div>)
}
