import { useSyncExternalStore } from 'react'
import { calm } from './motion.js'

const listeners = new Set()

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const currentTheme = () => document.documentElement.dataset.theme
// There's no window during the build
const themeInBuild = () => 'light'

function apply(theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem('theme', theme)
  } catch {
    // storage blocked, the theme still works for this visit
  }
  listeners.forEach((listener) => listener())
}

function setTheme(theme) {
  if (!document.startViewTransition || calm()) return apply(theme)
  // Ignore the error when a new transition interrupts this one
  return document.startViewTransition(() => apply(theme)).ready.catch(() => {})
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, currentTheme, themeInBuild)
  return { theme, setTheme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }
}
