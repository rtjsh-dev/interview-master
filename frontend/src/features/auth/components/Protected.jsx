import { useAuth } from "../hooks/useauth";
import { Link, Navigate, useNavigate } from "react-router";
import React from 'react'
import './protected.scss'

const Protected = ({ children }) => {
  const { loading, user, handleLogout } = useAuth()
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = React.useState('')
  const [logoutLoading, setLogoutLoading] = React.useState(false)

  const onLogout = async () => {
    setLogoutError('')
    setLogoutLoading(true)
    try {
      await handleLogout()
      navigate('/login', { replace: true })
    } catch {
      setLogoutError('Unable to sign out. Please try again.')
    } finally {
      setLogoutLoading(false)
    }
  }

  if (loading) {
    return <main><h1>Loading...</h1></main>
  }
  if (!user) {
    return <Navigate to={"/login"} />
  }
  return (
    <div className="protected-layout">
      <header className="protected-header">
        <Link className="protected-brand" to="/" aria-label="Interview Master home">Interview<span>Master</span></Link>
        <div className="protected-account">
          <span className="protected-user">{user.username || user.name || user.email}</span>
          <button className="logout-button" type="button" onClick={onLogout} disabled={logoutLoading}>
            {logoutLoading ? 'Signing out…' : 'Log out'}
          </button>
        </div>
        {logoutError && <p className="logout-error" role="alert">{logoutError}</p>}
      </header>
      <div className="protected-content">{children}</div>
    </div>
  )
}

export default Protected