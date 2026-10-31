import Link from 'next/link'
import AuthForm from '../AuthForm'
export const metadata = { title: 'Sign in' }
export default function Login() {
  return (<div className="auth"><h1>Sign in</h1>
    <AuthForm endpoint="/api/users/login" submit="Sign in" success="Signed in." redirect="/"
      fields={[{ name: 'email', label: 'Email', type: 'email', autoComplete: 'email' }, { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' }]} />
    <p><Link href="/forgot-password">Forgotten your password?</Link></p>
    <p>New here? <Link href="/signup">Join</Link></p></div>)
}
