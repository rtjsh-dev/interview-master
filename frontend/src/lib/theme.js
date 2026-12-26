import { useSyncExternalStore } from 'react'
import { calm } from './motion.js'

const listeners = new Set()

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const currentTheme = () => document.documentElement.dataset.theme
// While the home page is being built there's no visitor to ask
const themeInBuild = () => 'light'

function apply(theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem('theme', theme)
  } catch {
    // Storage can be blocked. The theme still applies for this visit.
  }
  listeners.forEach((listener) => listener())
}

/** Fades from one theme to the other, where the browser can. */
function setTheme(theme) {
  if (!document.startViewTransition || calm()) return apply(theme)
  // Switching again partway cuts the first fade short, which isn't an error
  return document.startViewTransition(() => apply(theme)).ready.catch(() => {})
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, currentTheme, themeInBuild)
  return { theme, setTheme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }
}
