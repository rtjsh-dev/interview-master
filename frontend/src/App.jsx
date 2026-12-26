import { RouterProvider } from 'react-router'
import { AuthProvider } from './auth/AuthProvider.jsx'
import { ToastProvider } from './ui/Toasts.jsx'

export default function App({ router }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ToastProvider>
  )
}
