import { useState } from 'react'
import api, { errorMessage } from '../../lib/api.js'
import { STATUSES, today } from '../../lib/format.js'
import { Spinner } from '../../ui/basics.jsx'
import { Dialog } from '../../ui/overlays.jsx'
import { useToast } from '../../ui/toast.js'
import ApplicationFields from './ApplicationFields.jsx'

// Tracks a job without writing questions for it
export default function AddApplication({ onAdded, onClose }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const [form, setForm] = useState({ title: '', company: '', status: 'applied', appliedDate: today(), jobUrl: '', interviewDate: '', interviewTime: '' })
  const bind = (name) => ({ value: form[name], onChange: (event) => setForm({ ...form, [name]: event.target.value }) })

  const onSubmit = async (event) => {
    event.preventDefault()
    setFailure('')
    setBusy(true)
    try {
      const { data } = await api.post('/interview/report', { ...form, appliedDate: form.status === 'saved' ? '' : form.appliedDate })
      toast(`${data.data.title} added to ${STATUSES.find((item) => item.id === form.status).label}.`)
      onAdded(data.data)
    } catch (error) {
      setFailure(errorMessage(error))
      setBusy(false)
    }
  }

  return (
    <Dialog title="Add application" onClose={onClose}>
      <form className="stack" onSubmit={onSubmit}>
        <ApplicationFields form={form} bind={bind} showInterview={form.status === 'interviewing' || Boolean(form.interviewDate)} />
        {failure && <p className="form-error" role="alert">{failure}</p>}
        <div className="actions actions-end">
          <button type="button" className="btn btn-line" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={busy}>{busy && <Spinner />}Add application</button>
        </div>
      </form>
    </Dialog>
  )
}
