import AuthForm from '../AuthForm'
export const metadata = { title: 'Choose a new password' }
export default async function Reset({ searchParams }: any) {
  const { token = '' } = await searchParams
  return (<div className="auth"><h1>Choose a new password</h1>
    {!token ? <p className="err">This link is missing its token. Ask for a new reset email.</p> :
    <AuthForm endpoint="/api/users/reset-password" extra={{ token }} submit="Save new password" success="Password changed. You are signed in." redirect="/"
      fields={[{ name: 'password', label: 'New password', type: 'password', autoComplete: 'new-password', minLength: 10 }]} />}</div>)
}
