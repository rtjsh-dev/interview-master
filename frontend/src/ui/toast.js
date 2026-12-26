import { createContext, useContext } from 'react'

export const ToastContext = createContext(() => {})

// kind is 'success' or 'error'
export const useToast = () => useContext(ToastContext)
