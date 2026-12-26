import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useAuth } from '../auth/auth-context.js'
import api, { errorMessage } from '../lib/api.js'
import { formatDate } from '../lib/format.js'
import { useTheme } from '../lib/theme.js'
import { Spinner } from '../ui/basics.jsx'
import { Choice, Field, PasswordInput } from '../ui/forms.jsx'
import { Dialog } from '../ui/overlays.jsx'
import ResumeViewer from '../ui/ResumeViewer.jsx'
import { useToast } from '../ui/toast.js'

const THEMES = [
  { id: 'light', label: 'Light', icon: <Sun size={20} aria-hidden="true" /> },
  { id: 'dark', label: 'Dark', icon: <Moon size={20} aria-hidden="true" /> }
]

/** Runs one save at a time and reports the result as a toast. */
function useSave() {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const save = async (request, message) => {
    setBusy(true)
    try {
      const { data } = await request()
      if (message) toast(message)
      return data
    } catch (failure) {
      toast(errorMessage(failure), 'error')
      return null
    } finally {
      setBusy(false)
    }
  }
  return [busy, save]
}

function Profile() {
  const { user, setUser } = useAuth()
  const [busy, save] = useSave()
  const [form, setForm] = useState({ name: user.name, username: user.username, about: user.about })
  const [viewing, setViewing] = useState(false)
  const bind = (name) => ({ value: form[name], onChange: (event) => setForm({ ...form, [name]: event.target.value }) })

  const onSubmit = async (event) => {
    event.preventDefault()
    const data = await save(() => api.patch('/auth/me', form), 'Profile saved.')
    if (data) setUser(data.user)
  }

  const onRemoveResume = async () => {
    const data = await save(() => api.patch('/auth/me', { removeSavedResume: true }), 'Saved resume removed.')
    if (data) setUser(data.user)
  }

  return (
    <section>
      <div><h2>Profile</h2><p className="hint">Signed in as {user.email}</p></div>
      <form className="stack" onSubmit={onSubmit}>
        <div className="field-row">
          <Field label="Name" id="name"><input type="text" autoComplete="name" maxLength={80} {...bind('name')} /></Field>
          <Field label="Username" id="username"><input type="text" autoComplete="username" required minLength={3} maxLength={40} {...bind('username')} /></Field>
        </div>
        <Field label="About you" id="about" hint="Filled in for you each time you add a job."><textarea rows={5} maxLength={5000} {...bind('about')} /></Field>
        <div className="actions"><button className="btn" disabled={busy}>{busy && <Spinner />}Save profile</button></div>
      </form>
      <div>
        <h2>Saved resume</h2>
        <p className="hint">{user.savedResume ? 'Offered each time you add a job.' : 'Tick “Remember my resume” when you add a job to keep one here.'}</p>
      </div>
      {user.savedResume ? (
        <div className="saved-line">
          <p><strong>{user.savedResume.name}</strong> saved {formatDate(user.savedResume.savedAt)}</p>
          <div className="actions">
            <button type="button" className="btn btn-line" onClick={() => setViewing(true)}>View resume</button>
            <button type="button" className="btn btn-line" disabled={busy} onClick={onRemoveResume}>Remove it</button>
          </div>
          {viewing && <ResumeViewer path="/interview/resume/saved" onClose={() => setViewing(false)} />}
        </div>
      ) : <p>None saved.</p>}
    </section>
  )
}

function Password() {
  const { user, setUser } = useAuth()
  const [busy, save] = useSave()
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' })
  const bind = (name) => ({ required: true, value: form[name], onChange: (event) => setForm({ ...form, [name]: event.target.value }) })

  const onSubmit = async (event) => {
    event.preventDefault()
    const data = await save(() => api.put('/auth/password', form), 'Password updated.')
    if (data) {
      setUser(data.user)
      setForm({ currentPassword: '', newPassword: '' })
    }
  }

  return (
    <section>
      <div>
        <h2>{user.hasPassword ? 'Change password' : 'Set a password'}</h2>
        {!user.hasPassword && <p className="hint">You sign in with Google. Add a password if you also want to sign in with your email.</p>}
      </div>
      <form className="stack" onSubmit={onSubmit}>
        {user.hasPassword && <Field label="Current password" id="currentPassword"><PasswordInput autoComplete="current-password" {...bind('currentPassword')} /></Field>}
        <Field label="New password" id="newPassword" hint="At least 8 characters."><PasswordInput autoComplete="new-password" minLength={8} {...bind('newPassword')} /></Field>
        <div className="actions"><button className="btn btn-line" disabled={busy}>{busy && <Spinner />}Update password</button></div>
      </form>
    </section>
  )
}

function Session() {
  const { user, logout, leave } = useAuth()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [busy, save] = useSave()

  const onDelete = async (event) => {
    event.preventDefault()
    const data = await save(() => api.delete('/auth/me', { data: { confirmEmail: email } }), 'Your account has been deleted.')
    if (data) leave()
  }

  return (
    <>
      <section>
        <h2>This device</h2>
        <div className="actions"><button type="button" className="btn btn-line" disabled={busy} onClick={() => save(async () => ({ data: await logout() }))}>Log out</button></div>
      </section>
      <section>
        <div><h2>Delete account</h2><p className="hint">Removes your profile, jobs, letters and mock interviews for good.</p></div>
        <div className="actions"><button type="button" className="btn btn-danger" onClick={() => setOpen(true)}>Delete my account</button></div>
      </section>
      {open && (
        <Dialog title="Delete your account?" onClose={() => setOpen(false)}>
          <form className="stack" onSubmit={onDelete}>
            <p>Everything you’ve made here will be gone, and there’s no way to get it back.</p>
            <Field label={`Type ${user.email} to confirm`} id="confirmEmail"><input type="email" autoComplete="off" required value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
            <div className="actions actions-end">
              <button type="button" className="btn btn-line" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn btn-danger" disabled={busy || email.trim().toLowerCase() !== user.email.toLowerCase()}>{busy && <Spinner />}Delete everything</button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  )
}

export default function Settings() {
  const { theme, setTheme } = useTheme()
  return (
    <>
      <header className="page-head"><h1 className="display-1">Settings</h1></header>
      <div className="settings">
        <Profile />
        <section><h2>Appearance</h2><Choice label="Theme" options={THEMES} value={theme} onChange={setTheme} /></section>
        <Password />
        <Session />
      </div>
    </>
  )
}
