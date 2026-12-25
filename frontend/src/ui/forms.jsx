import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useGlide } from '../lib/motion.js'

/** A labelled control. Its hint and error are read out with it. */
export function Field({ label, hint, error, children, id }) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  const props = { id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {isValidElement(children) ? cloneElement(children, props) : children}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}

export function PasswordInput(props) {
  const [shown, setShown] = useState(false)
  return (
    <div className="password">
      <input {...props} type={shown ? 'text' : 'password'} />
      <button type="button" className="btn-icon" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'}>
        {shown ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </div>
  )
}

/** What stopped a form from going through, with a link to each field. Takes focus when it appears. */
export function ErrorSummary({ errors }) {
  const ref = useRef(null)
  const entries = Object.entries(errors)

  useEffect(() => { ref.current?.focus() }, [])

  return (
    <div className="error-summary" role="alert" tabIndex={-1} ref={ref}>
      <h2>{entries.length} things to fix</h2>
      <ul>
        {entries.map(([id, message]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              onClick={(event) => {
                event.preventDefault()
                document.getElementById(id)?.focus()
              }}
            >{message}</a>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** One choice out of a few, all in view. */
export function Choice({ label, options, value, onChange, showLabel }) {
  const name = useId()
  const box = useGlide('input:checked + span', value)
  return (
    <fieldset className="choice">
      <legend className={showLabel ? undefined : 'sr-only'}>{label}</legend>
      <div className="glide" ref={box}>
        {options.map((option) => (
          <label key={option.id}>
            <input type="radio" name={name} checked={value === option.id} onChange={() => onChange(option.id)} />
            <span>{option.icon}{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Check({ checked, onChange, children }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span><span className="check-text">{children}</span></span>
    </label>
  )
}
