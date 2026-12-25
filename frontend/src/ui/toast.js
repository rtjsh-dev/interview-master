import { createContext, useContext } from 'react'

export const ToastContext = createContext(() => {})

/** Returns `toast(message, kind, action)`, where kind is 'success' or 'error'. */
export const useToast = () => useContext(ToastContext)
