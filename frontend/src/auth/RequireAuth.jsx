import { Navigate, useLocation } from 'react-router'
import { ErrorState, PageLoader } from '../ui/basics.jsx'
import { useAuth } from './auth-context.js'

export default function RequireAuth({ children }) {
  const { user, status, error, retry } = useAuth()
  const location = useLocation()

  if (user) return children
  if (status === 'loading') return <PageLoader />
  if (status === 'offline') return <main className="alone"><ErrorState message={error} onRetry={retry} /></main>
  if (status === 'left') return <Navigate to="/" replace />
  return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
}
