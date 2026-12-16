import { useContext } from "react";
import { AuthContext } from "../auth.context";
import { login, register, logout, googleLogin } from "../services/auth.api"

export const useAuth = () => {
  const context = useContext(AuthContext)
  const { user, setUser, loading, setLoading } = context

  const handleLogin = async ({ email, password }) => {
    setLoading(true)
    try {
      const data = await login({ email, password })
      setUser(data.user)
    }
    catch (err) {
      console.log(err)
      throw err
    }
    finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async (credential) => {
    setLoading(true)
    try {
      const data = await googleLogin(credential)
      setUser(data.user)
      return data.user
    } catch (err) {
      console.error(err)
      throw err
    } finally {
      setLoading(false)
    }
  }
  const handleRegister = async ({ username, email, password }) => {
    setLoading(true)
    try {
      const data = await register({ username, email, password })
      setUser(data.user)
    }
    catch (err) {
      console.log(err);
      throw err
    }
    finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    setLoading(true)
    try {
      await logout()
      setUser(null)
    }
    catch (err) {
      console.log(err)
    }
    finally {
      setLoading(false)
    }
  }

  return { user, loading, handleRegister, handleLogin, handleGoogleLogin, handleLogout }
}