import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { useAuth } from '../auth/auth-context.js'
import { errorMessage } from '../lib/api.js'
import QuestionCard from '../ui/QuestionCard.jsx'
import { Logo, Spinner } from '../ui/basics.jsx'
import { ErrorSummary, Field, PasswordInput } from '../ui/forms.jsx'

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

function check(form, isNew) {
  const errors = {}
  if (isNew && form.username.trim().length < 3) errors.username = 'Choose a username with at least 3 characters.'
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = 'Enter your email address, like name@example.com.'
  if (!form.password) errors.password = 'Enter your password.'
  else if (isNew && form.password.length < 8) errors.password = 'Choose a password with at least 8 characters.'
  return errors
}

function AuthForm({ isNew }) {
  const { user, login, register, googleLogin } = useAuth()
  const location = useLocation()
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // The fields being complained about. Their messages follow the form, so a fixed field clears itself.
  const [flagged, setFlagged] = useState([])
  const [attempts, setAttempts] = useState(0)

  if (user) return <Navigate to={location.state?.from || (isNew ? '/app/new' : '/app')} replace />

  const errors = Object.fromEntries(Object.entries(check(form, isNew)).filter(([name]) => flagged.includes(name)))

  const run = async (action) => {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (failure) {
      setError(errorMessage(failure))
      setBusy(false)
    }
  }

  const onSubmit = (event) => {
    event.preventDefault()
    const found = Object.keys(check(form, isNew))
    setFlagged(found)
    if (found.length === 1) document.getElementById(found[0]).focus()
    if (found.length) setAttempts(attempts + 1)
    else run(() => isNew ? register(form) : login({ email: form.email, password: form.password }))
  }

  const bind = (name) => ({
    name,
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
    // Only once something has been typed: tabbing past an empty field isn't a mistake yet
    onBlur: () => form[name] && setFlagged((current) => [...new Set([...current, name])])
  })

  return (
    <div className="auth">
      <aside>
        <Logo />
        <QuestionCard type="behavioral" question={isNew ? 'Tell me about yourself.' : 'Where did we leave off?'} as="p" under={2} />
      </aside>
      <main>
        <form onSubmit={onSubmit} aria-busy={busy} noValidate>
          <h1 className="display-2">{isNew ? 'Create your account' : 'Log in'}</h1>
          <p className="lead">{isNew ? 'After this you’ll need a job post and your resume.' : 'Your jobs and practice are where you left them.'}</p>

          {Object.keys(errors).length > 1 && <ErrorSummary key={attempts} errors={errors} />}
          {isNew && <Field label="Username" id="username" error={errors.username}><input type="text" autoComplete="username" maxLength={40} {...bind('username')} /></Field>}
          <Field label="Email" id="email" error={errors.email}><input type="email" autoComplete="email" {...bind('email')} /></Field>
          <Field label="Password" id="password" hint={isNew ? 'At least 8 characters.' : undefined} error={errors.password}>
            <PasswordInput autoComplete={isNew ? 'new-password' : 'current-password'} {...bind('password')} />
          </Field>

          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn-big btn-wide" disabled={busy}>{busy && <Spinner />}{isNew ? 'Create account' : 'Log in'}</button>

          {googleClientId && (
            <>
              <p className="or"><span>or</span></p>
              <div className="google">
                <GoogleOAuthProvider clientId={googleClientId} locale="en">
                  <GoogleLogin
                    onSuccess={({ credential }) => run(() => googleLogin(credential))}
                    onError={() => setError('Google sign-in failed. Please try again.')}
                    text={isNew ? 'signup_with' : 'signin_with'}
                    shape="rectangular"
                    width={String(Math.min(320, window.innerWidth - 40))}
                    locale="en"
                  />
                </GoogleOAuthProvider>
              </div>
            </>
          )}

          <p className="auth-switch">
            {isNew ? 'Already have an account? ' : 'New here? '}
            <Link to={isNew ? '/login' : '/register'} state={location.state}>{isNew ? 'Log in' : 'Create an account'}</Link>
          </p>
        </form>
      </main>
    </div>
  )
}

/** Sign in and sign up. The key gives each its own form. */
export default function AuthPage() {
  const { pathname } = useLocation()
  return <AuthForm key={pathname} isNew={pathname === '/register'} />
}
