import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { BriefcaseBusiness, CalendarCheck, LogOut, Mic, Moon, Plus, Settings, Sun } from 'lucide-react'
import RequireAuth from '../auth/RequireAuth.jsx'
import { useAuth } from '../auth/auth-context.js'
import { errorMessage } from '../lib/api.js'
import { useGlide } from '../lib/motion.js'
import { useTheme } from '../lib/theme.js'
import Watermark from '../ui/Watermark.jsx'
import { Logo, Mark } from '../ui/basics.jsx'
import { useToast } from '../ui/toast.js'

const LINKS = [
  { to: '/app', end: true, label: 'Today', icon: CalendarCheck },
  { to: '/app/reports', label: 'Jobs', icon: BriefcaseBusiness },
  { to: '/app/new', label: 'Add a job', icon: Plus, isNew: true },
  { to: '/app/mock', label: 'Mocks', icon: Mic },
  { to: '/app/settings', label: 'Settings', icon: Settings }
]

/** Moves focus to the new page after navigating, so a screen reader starts reading there. */
function usePageFocus() {
  const { pathname } = useLocation()
  const main = useRef(null)
  const shown = useRef(pathname)

  useEffect(() => {
    if (shown.current === pathname) return
    shown.current = pathname
    main.current.focus({ preventScroll: true })
  }, [pathname])

  return main
}

/** A rail beside the page on wide screens, and a bar along the bottom on small ones. */
function Rail() {
  const { logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const toast = useToast()
  const { pathname } = useLocation()
  // Adding a job has a color of its own
  const nav = useGlide('.active:not(.is-new) > span', pathname)
  const [leaving, setLeaving] = useState(false)

  const onLogout = async () => {
    setLeaving(true)
    try {
      await logout()
    } catch (error) {
      toast(errorMessage(error), 'error')
      setLeaving(false)
    }
  }

  return (
    <header className="rail">
      <Link to="/app" className="rail-logo" aria-label="Interview Master, today"><Mark size={44} /></Link>
      <nav className="glide" aria-label="Main" ref={nav}>
        {LINKS.map(({ to, end, label, icon: Icon, isNew }) => (
          <NavLink key={to} to={to} end={end} className={isNew ? 'rail-link is-new' : 'rail-link'}><span><Icon size={24} aria-hidden="true" /></span>{label}</NavLink>
        ))}
      </nav>
      <div className="rail-end">
        <button type="button" className="rail-link" onClick={toggleTheme}><span>{theme === 'dark' ? <Sun size={22} aria-hidden="true" /> : <Moon size={22} aria-hidden="true" />}</span>{theme === 'dark' ? 'Light' : 'Dark'}</button>
        <button type="button" className="rail-link" onClick={onLogout} disabled={leaving}><span><LogOut size={22} aria-hidden="true" /></span>Log out</button>
      </div>
    </header>
  )
}

function Frame() {
  const main = usePageFocus()
  return (
    <div className="shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <Watermark />
      <Rail />
      <div className="shell-top"><Logo to="/app" /></div>
      <main id="main" ref={main} tabIndex={-1}><Outlet /></main>
      <ScrollRestoration />
    </div>
  )
}

export default function Shell() {
  return <RequireAuth><Frame /></RequireAuth>
}
