import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { errorMessage, onSessionEnd } from '../lib/api.js'
import { AuthContext } from './auth-context.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // loading, ready, offline (no answer from the server) or left (user logged out)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  const checkSession = useCallback(() => api.get('/auth/get-me')
    .then(({ data }) => {
      setUser(data.user)
      setStatus('ready')
    })
    .catch((failure) => {
      setUser(null)
      setError(errorMessage(failure))
      setStatus(failure.response?.status === 401 ? 'ready' : 'offline')
    }), [])

  useEffect(() => { checkSession() }, [checkSession])
  useEffect(() => onSessionEnd(() => setUser(null)), [])

  const value = useMemo(() => {
    const signIn = async (path, body) => {
      const { data } = await api.post(path, body)
      // Email isn't verified yet
      if (data.verification) return { ...data.verification, sentAt: Date.now() }
      setUser(data.user)
      setStatus('ready')
      return null
    }
    const leave = () => {
      try {
        // The draft can contain a resume, so clear it on logout
        sessionStorage.removeItem('new-report')
      } catch {
        // storage blocked, nothing to clear
      }
      setUser(null)
      setStatus('left')
    }
    return {
      user,
      status,
      error,
      setUser,
      leave,
      retry: () => {
        setStatus('loading')
        checkSession()
      },
      login: (body) => signIn('/auth/login', body),
      register: (body) => signIn('/auth/register', body),
      verify: (body) => signIn('/auth/verify', body),
      resendCode: (id) => signIn('/auth/verify/resend', { id }),
      googleLogin: (credential) => signIn('/auth/google', { credential }),
      logout: async () => {
        await api.post('/auth/logout')
        leave()
      }
    }
  }, [user, status, error, checkSession])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
