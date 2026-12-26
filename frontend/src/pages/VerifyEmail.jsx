import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/auth-context.js'
import { errorMessage } from '../lib/api.js'
import { Spinner } from '../ui/basics.jsx'
import { Field } from '../ui/forms.jsx'

/** Seconds left of `length`, counting down from the moment `start`. */
function useCountdown(start, length) {
  const [now, setNow] = useState(Date.now)
  // The clock only runs while there's something to count, so it can be behind when a new count starts
  const left = Math.min(length, Math.max(0, Math.ceil(length - (now - start) / 1000)))
  const isOver = left === 0

  useEffect(() => {
    if (isOver) return undefined
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [isOver, start])

  return left
}

/** Asks for the code that was emailed. `pending` is what the server sent back, with the time it arrived as `sentAt`. */
export default function VerifyEmail({ pending, isNew, onResent, onBack }) {
  const { verify, resendCode } = useAuth()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const input = useRef(null)
  // Only in development, when the backend has no SMTP settings
  const printed = pending.emailed === false
  const wait = useCountdown(pending.sentAt, pending.resendIn)

  useEffect(() => { input.current.focus() }, [])

  const run = async (from, action) => {
    setError('')
    setNotice('')
    setBusy(from)
    try {
      await action()
    } catch (failure) {
      // The account was taken while the code was on its way, so only the form can help now
      if (failure.response?.status === 409) return onBack(errorMessage(failure))
      setError(errorMessage(failure))
      setCode('')
    }
    setBusy('')
    input.current?.focus()
  }

  const submit = (value) => run('code', () => verify({ id: pending.id, code: value }))

  const onChange = (event) => {
    // Codes get pasted with spaces around or inside them
    const value = event.target.value.replace(/\D/g, '').slice(0, 6)
    setCode(value)
    if (value.length === 6 && !busy) submit(value)
  }

  const onSubmit = (event) => {
    event.preventDefault()
    if (busy) return
    if (code.length < 6) setError('The code has 6 digits.')
    else submit(code)
  }

  const onResend = () => run('resend', async () => {
    onResent(await resendCode(pending.id))
    setCode('')
    setNotice(`${printed ? 'There’s' : 'We’ve sent'} a new code. The old one no longer works.`)
  })

  return (
    <form onSubmit={onSubmit} aria-busy={Boolean(busy)} noValidate>
      <h1 className="display-2">{printed ? 'Check the terminal' : 'Check your email'}</h1>
      <p className="lead">{printed ? 'No mail server is set up yet, so the backend’s terminal shows the 6-digit code for' : 'We sent a 6-digit code to'} <strong>{pending.email}</strong>. Type it here to {isNew ? 'create your account' : 'confirm the address is yours'}.</p>

      <Field label="Code" id="code" hint={`It works for ${pending.minutes} minutes.${printed ? '' : ' If you can’t see the email, look in spam.'}`} error={error}>
        <input ref={input} className="code" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={onChange} readOnly={Boolean(busy)} />
      </Field>
      <button className="btn btn-big btn-wide" disabled={Boolean(busy)}>{busy === 'code' && <Spinner />}{isNew ? 'Create account' : 'Log in'}</button>

      <div className="code-help">
        <p role="status">{notice}</p>
        <button type="button" className="btn-text" disabled={wait > 0 || Boolean(busy)} onClick={onResend}>{wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}</button>
        <button type="button" className="btn-text" disabled={Boolean(busy)} onClick={() => onBack()}>Use a different email</button>
      </div>
    </form>
  )
}
