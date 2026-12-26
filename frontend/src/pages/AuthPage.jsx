import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context.js'
import { errorMessage } from '../lib/api.js'
import GoogleButton from '../ui/GoogleButton.jsx'
import QuestionCard from '../ui/QuestionCard.jsx'
import { Logo, Spinner } from '../ui/basics.jsx'
import { ErrorSummary, Field, PasswordInput } from '../ui/forms.jsx'
import VerifyEmail from './VerifyEmail.jsx'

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
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  // Which button is being waited on: 'form', 'google' or neither
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  // The fields being complained about. Their messages follow the form, so a fixed field clears itself.
  const [flagged, setFlagged] = useState([])
  const [attempts, setAttempts] = useState(0)

  if (user) return <Navigate to={location.state?.from || (isNew ? '/app/new' : '/app')} replace />

  const pending = location.state?.pending
  const errors = Object.fromEntries(Object.entries(check(form, isNew)).filter(([name]) => flagged.includes(name)))

  const run = async (from, action) => {
    setError('')
    setBusy(from)
    try {
      const next = await action()
      // Kept in the browser's history, so a reload stays on the code and Back returns to the form
      if (next) {
        navigate(location.pathname, { state: { ...location.state, pending: next } })
        setBusy('')
      }
    } catch (failure) {
      setError(errorMessage(failure))
      setBusy('')
    }
  }

  const onSubmit = (event) => {
    event.preventDefault()
    const found = Object.keys(check(form, isNew))
    setFlagged(found)
    if (found.length === 1) document.getElementById(found[0]).focus()
    if (found.length) setAttempts(attempts + 1)
    else run('form', () => isNew ? register(form) : login({ email: form.email, password: form.password }))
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
        {pending ? (
          <VerifyEmail
            pending={pending}
            isNew={isNew}
            onResent={(next) => navigate(location.pathname, { replace: true, state: { ...location.state, pending: next } })}
            onBack={(message = '') => {
              setError(message)
              navigate(location.pathname, { replace: true, state: { ...location.state, pending: undefined } })
            }}
          />
        ) : (
          <form onSubmit={onSubmit} aria-busy={Boolean(busy)} noValidate>
            <h1 className="display-2">{isNew ? 'Create your account' : 'Log in'}</h1>
            <p className="lead">{isNew ? 'After this you’ll need a job post and your resume.' : 'Your jobs and practice are where you left them.'}</p>

            {Object.keys(errors).length > 1 && <ErrorSummary key={attempts} errors={errors} />}
            {isNew && <Field label="Username" id="username" error={errors.username}><input type="text" autoComplete="username" maxLength={40} {...bind('username')} /></Field>}
            <Field label="Email" id="email" error={errors.email}><input type="email" autoComplete="email" {...bind('email')} /></Field>
            <Field label="Password" id="password" hint={isNew ? 'At least 8 characters.' : undefined} error={errors.password}>
              <PasswordInput autoComplete={isNew ? 'new-password' : 'current-password'} {...bind('password')} />
            </Field>

            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="btn btn-big btn-wide" disabled={Boolean(busy)}>{busy === 'form' && <Spinner />}{isNew ? 'Create account' : 'Log in'}</button>

            {googleClientId && (
              <>
                <p className="or"><span>or</span></p>
                <GoogleButton
                  clientId={googleClientId}
                  isNew={isNew}
                  busy={busy}
                  onCredential={(credential) => run('google', () => googleLogin(credential))}
                  onError={() => setError('Google sign-in failed. Please try again.')}
                />
              </>
            )}

            <p className="auth-switch">
              {isNew ? 'Already have an account? ' : 'New here? '}
              <Link to={isNew ? '/login' : '/register'} state={location.state}>{isNew ? 'Log in' : 'Create an account'}</Link>
            </p>
          </form>
        )}
      </main>
    </div>
  )
}

/** Sign in and sign up. The key gives each its own form. */
export default function AuthPage() {
  const { pathname } = useLocation()
  return <AuthForm key={pathname} isNew={pathname === '/register'} />
}
