import { useEffect, useRef, useState } from 'react'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { Spinner } from './basics.jsx'

// Google asks for its logo to keep these colors and this shape
const GoogleLogo = () => (
  <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
)

/**
 * Google only signs people in through its own button, which sits in a frame that our styles can't reach.
 * So that button lies on top, see-through, and takes the clicks, and the one people see is drawn under it.
 */
export default function GoogleButton({ clientId, isNew, busy, onCredential, onError }) {
  const [script, setScript] = useState('loading')
  const [focused, setFocused] = useState(false)
  const box = useRef(null)

  // A frame sends no focus events and doesn't match :focus, but the window loses focus as it goes in.
  // Only the Tab key gets an outline. After a click it would just be in the way.
  useEffect(() => {
    let tabbing = false
    const onKey = (event) => { tabbing = event.key === 'Tab' }
    const onPointer = () => { tabbing = false }
    const check = () => setFocused(tabbing && Boolean(box.current?.contains(document.activeElement)))
    const listeners = [[document, 'keydown', onKey], [document, 'pointermove', onPointer], [window, 'blur', check], [window, 'focus', check], [document, 'focusin', check]]
    for (const [target, type, listener] of listeners) target.addEventListener(type, listener)
    return () => { for (const [target, type, listener] of listeners) target.removeEventListener(type, listener) }
  }, [])

  if (script === 'failed') return <p className="hint">Google sign-in didn’t load. An ad blocker may be stopping it. You can still use your email.</p>

  return (
    <div ref={box} className={`google${script === 'ready' && !busy ? '' : ' is-waiting'}${focused ? ' is-focused' : ''}`}>
      <span className="btn btn-line btn-big btn-wide" aria-hidden="true">
        {busy === 'google' ? <Spinner /> : <GoogleLogo />}
        {isNew ? 'Sign up with Google' : 'Sign in with Google'}
      </span>
      <div className="google-real" inert={Boolean(busy)}>
        <GoogleOAuthProvider clientId={clientId} locale="en" onScriptLoadSuccess={() => setScript('ready')} onScriptLoadError={() => setScript('failed')}>
          <GoogleLogin
            onSuccess={({ credential }) => onCredential(credential)}
            onError={onError}
            text={isNew ? 'signup_with' : 'signin_with'}
            width="400"
            locale="en"
          />
        </GoogleOAuthProvider>
      </div>
    </div>
  )
}
