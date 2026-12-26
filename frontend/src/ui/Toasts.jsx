import { useCallback, useRef, useState } from 'react'
import { Check, TriangleAlert, X } from 'lucide-react'
import { ToastContext } from './toast.js'

// action: { label, onSelect }, e.g. Undo
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)

  // Slide out first, then remove
  const dismiss = useCallback((id) => {
    setToasts((current) => current.map((item) => item.id === id ? { ...item, leaving: true } : item))
  }, [])
  const remove = (id) => setToasts((current) => current.filter((item) => item.id !== id))

  const toast = useCallback((message, kind = 'success', action) => {
    const id = nextId.current++
    setToasts((current) => [...current.slice(-2), { id, message, kind, action }])
    // Errors stay until closed, and actions need time to click
    if (kind !== 'error') setTimeout(() => dismiss(id), action ? 8000 : 4000)
  }, [dismiss])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map(({ id, message, kind, action, leaving }) => (
          <div
            key={id}
            className={`toast is-${kind}${leaving ? ' is-leaving' : ''}`}
            role={kind === 'error' ? 'alert' : undefined}
            inert={leaving}
            onAnimationEnd={() => leaving && remove(id)}
          >
            {kind === 'error' ? <TriangleAlert size={20} aria-hidden="true" /> : <Check size={20} aria-hidden="true" />}
            <span>{message}</span>
            {action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  dismiss(id)
                  action.onSelect()
                }}
              >{action.label}</button>
            )}
            <button type="button" className="btn-icon" onClick={() => dismiss(id)} aria-label="Dismiss"><X size={18} /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
