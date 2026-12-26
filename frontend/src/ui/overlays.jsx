import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Ellipsis, X } from 'lucide-react'
import { Spinner } from './basics.jsx'

export function Dialog({ title, onClose, isWide, children }) {
  const ref = useRef(null)
  const titleId = useId()

  // A layout effect closes the dialog while it's still on the page, which hands focus back to its opener
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={isWide ? 'dialog is-wide' : 'dialog'}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="dialog-body">
        <header>
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close"><X size={22} /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function ConfirmDialog({ title, children, confirmLabel, keepLabel = 'Cancel', busy, onConfirm, onClose }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{children}</p>
      <div className="actions actions-end">
        <button type="button" className="btn btn-line" onClick={onClose}>{keepLabel}</button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>{busy && <Spinner />}{confirmLabel}</button>
      </div>
    </Dialog>
  )
}

/** Actions that don't need a button of their own. Closes on Escape, on a choice, or when focus leaves. */
export function Menu({ label, items }) {
  const [open, setOpen] = useState(false)
  const button = useRef(null)

  return (
    <div
      className="menu"
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        setOpen(false)
        button.current.focus()
      }}
    >
      <button type="button" ref={button} className="btn-icon btn-icon-line" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}><Ellipsis size={22} /></button>
      {open && (
        <ul>
          {items.map(({ label: name, icon: Icon, danger, onSelect }) => (
            <li key={name}>
              <button
                type="button"
                className={danger ? 'is-danger' : undefined}
                onClick={() => {
                  // Back to the button first, so a dialog knows where to return focus
                  button.current.focus()
                  setOpen(false)
                  onSelect()
                }}
              ><Icon size={20} aria-hidden="true" />{name}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
