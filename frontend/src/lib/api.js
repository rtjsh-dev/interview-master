import axios from 'axios'
import { today } from './format.js'

const api = axios.create({
  baseURL: `${(import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')}/api`,
  withCredentials: true
})

// Streaks and plans follow the user's calendar day, which the server can't know.
api.interceptors.request.use((config) => {
  config.headers.set('x-local-day', today())
  return config
})

/** Runs `handler` whenever the server says the session has ended. */
export function onSessionEnd(handler) {
  const id = api.interceptors.response.use(undefined, (error) => {
    if (error.response?.status === 401) handler()
    return Promise.reject(error)
  })
  return () => api.interceptors.response.eject(id)
}

export function errorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message
  if (error.request && !error.response) return 'We can’t reach the server. Check your connection and try again.'
  return 'Something went wrong. Please try again.'
}

export default api
