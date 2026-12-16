import { useState } from 'react'
import { Link } from 'react-router'
import "../auth.form.scss"
import { useAuth } from '../hooks/useauth'
import { GoogleLogin } from '@react-oauth/google'
import { useNavigate } from 'react-router'
const Login = () => {

  const { loading, handleLogin, handleGoogleLogin } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    try {
      await handleLogin({ email, password })
      navigate("/")
    } catch (err) {
      setError(err.response?.data?.message || "Unable to sign in. Please try again.")
    }
  }

  const handleGoogleSuccess = async ({ credential }) => {
    setError("")
    try {
      await handleGoogleLogin(credential)
      navigate("/")
    } catch (err) {
      setError(err.response?.data?.message || "Google sign-in failed. Please try again.")
    }
  }

  return (
    <main aria-busy={loading}>
      <div className="form-container">
        <h1>Login</h1>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="email">Email</label>
            <input
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              type="email" name="email" placeholder='Enter your email' id="email" />
          </div>
          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              type="password" name="password" placeholder='Enter your password' id="password" />
          </div>
          <button className='button primary-button' disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
        {error && <p role="alert" className="auth-error">{error}</p>}
        <div className="auth-divider" aria-hidden="true"><span>or</span></div>
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={() => setError("Google sign-in failed. Please try again.")}
          text="signin_with"
          shape="rectangular"
          width="350"
        />
        <p>Don't have an account? <Link to={"/register"}>Register</Link></p>
      </div>
    </main>
  )
}

export default Login