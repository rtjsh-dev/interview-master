import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { errorMessage, onSessionEnd } from '../lib/api.js'
import { AuthContext } from './auth-context.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // 'loading' until the first check settles, then 'ready', or 'offline' if the server didn't answer.
  // 'left' after the user chose to log out, which sends them home rather than to the login page.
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
      // The address has to be confirmed first, with a code that was just emailed
      if (data.verification) return { ...data.verification, sentAt: Date.now() }
      setUser(data.user)
      setStatus('ready')
      return null
    }
    const leave = () => {
      try {
        // An unfinished report can hold someone's resume, so it doesn't stay behind for the next person
        sessionStorage.removeItem('new-report')
      } catch {
        // Storage can be blocked, and then there's nothing saved in it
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
