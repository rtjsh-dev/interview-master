import { RouterProvider } from 'react-router'
import { AuthProvider } from './auth/AuthProvider.jsx'
import { router } from './router.js'
import { ToastProvider } from './ui/Toasts.jsx'

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ToastProvider>
  )
}
