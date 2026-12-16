import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { useAuth } from '../hooks/useauth'
import { GoogleLogin } from '@react-oauth/google'
import "../auth.form.scss"

const Register = () => {
  const navigate = useNavigate()
  const { loading, handleRegister, handleGoogleLogin } = useAuth()
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    try {
      await handleRegister({ username, email, password })
      navigate("/")
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create your account. Please try again.")
    }
  }

  const handleGoogleSuccess = async ({ credential }) => {
    setError("")
    try {
      await handleGoogleLogin(credential)
      navigate("/")
    } catch (err) {
      setError(err.response?.data?.message || "Google sign-up failed. Please try again.")
    }
  }

  return (
    <main aria-busy={loading}>
      <div className="form-container">
        <h1>Register</h1>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="username">Username</label>
            <input
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              type="text" name="username" placeholder='Enter your username' id="username" />
          </div>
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
            {loading ? "Creating account..." : "Register"}
          </button>
        </form>
        {error && <p role="alert" className="auth-error">{error}</p>}
        <div className="auth-divider" aria-hidden="true"><span>or</span></div>
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={() => setError("Google sign-up failed. Please try again.")}
          text="signup_with"
          shape="rectangular"
          width="350"
        />
        <p>Already have an account? <Link to="/login">Login</Link></p>
      </div>
    </main>
  )
}

export default Register