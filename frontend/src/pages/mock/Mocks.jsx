import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Trash2 } from 'lucide-react'
import api, { errorMessage } from '../../lib/api.js'
import { formatDate } from '../../lib/format.js'
import { useShuffle } from '../../lib/motion.js'
import { useFetch } from '../../lib/useFetch.js'
import { EmptyState, ErrorState, PageLoader, Spinner } from '../../ui/basics.jsx'
import { Choice, Field } from '../../ui/forms.jsx'
import { ConfirmDialog } from '../../ui/overlays.jsx'
import { useToast } from '../../ui/toast.js'

const FOCUSES = [
  { id: 'mixed', label: 'Mixed' },
  { id: 'technical', label: 'Technical' },
  { id: 'behavioral', label: 'Behavioral' }
]
const COUNTS = [3, 5, 8].map((count) => ({ id: count, label: String(count) }))

function StartForm({ jobs }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const requested = jobs.find((job) => job._id === params.get('report'))
  const [reportId, setReportId] = useState((requested || jobs[0])._id)
  const [focus, setFocus] = useState('mixed')
  const [count, setCount] = useState(5)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.post('/mock', { reportId, focus, count })
      navigate(`/app/mock/${data.data._id}`)
    } catch (failure) {
      toast(errorMessage(failure), 'error')
      setBusy(false)
    }
  }

  return (
    <form className="mock-start" onSubmit={onSubmit}>
      <Field label="Which job?" id="report">
        <select value={reportId} onChange={(event) => setReportId(event.target.value)}>
          {jobs.map((job) => <option key={job._id} value={job._id}>{job.title}{job.company && `, ${job.company}`}</option>)}
        </select>
      </Field>
      <Choice label="Kind of questions" showLabel options={FOCUSES} value={focus} onChange={setFocus} />
      <Choice label="How many questions" showLabel options={COUNTS} value={count} onChange={setCount} />
      <button className="btn btn-big" disabled={busy}>{busy && <Spinner />}Start the interview</button>
      <p>About {count * 2} minutes. The ones you’re least sure of come first.</p>
    </form>
  )
}

function Past({ sessions, onRemove }) {
  const { list } = useShuffle()
  return (
    <section className="mock-past">
      <h2>Past interviews</h2>
      {!sessions.length && <p className="lead">None yet. Your scores and marked answers are kept here.</p>}
      <ul ref={list}>
        {sessions.map((session) => (
          <li key={session._id} data-key={session._id}>
            <Link to={`/app/mock/${session._id}`}>
              <strong className={session.status === 'finished' ? 'mock-score' : 'mock-continue'}>{session.status === 'finished' ? session.score : 'Continue'}</strong>
              <span><b>{session.title}</b><span>{formatDate(session.createdAt)}{session.questionCount > 0 && `, ${session.answeredCount} of ${session.questionCount} answered`}</span></span>
            </Link>
            <button type="button" className="btn-icon" aria-label={`Delete the ${session.title} interview from ${formatDate(session.createdAt)}`} onClick={() => onRemove(session)}><Trash2 size={20} /></button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Mocks() {
  const toast = useToast()
  const jobs = useFetch('/interview/report')
  const sessions = useFetch('/mock')
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)

  if (jobs.loading || sessions.loading) return <PageLoader />
  const failed = [jobs, sessions].find((item) => item.error)
  if (failed) return <ErrorState message={failed.error} onRetry={failed.reload} />
  // Tracked applications have nothing to ask yet
  const ready = jobs.data.filter((job) => job.questionCount > 0)
  if (!ready.length) {
    const tracking = jobs.data.length > 0
    return (
      <EmptyState heading="h1" title={tracking ? 'Create questions first' : 'Add a job first'} action={<Link className="btn btn-big" to={tracking ? '/app/reports' : '/app/new'}>{tracking ? 'Choose a job' : 'Add a job'}</Link>}>
        The interviewer asks from one of your jobs, so it knows the role and your background.
      </EmptyState>
    )
  }

  const onDelete = async () => {
    setBusy(true)
    try {
      await api.delete(`/mock/${removing._id}`)
      sessions.setData((current) => current.filter((item) => item._id !== removing._id))
      setRemoving(null)
    } catch (failure) {
      toast(errorMessage(failure), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="mock-intro">
        <div><h1 className="display-1">Mock interview</h1><p className="lead">One question at a time, with a clock. Answer out loud or type, and get your own words back marked up.</p></div>
        <StartForm jobs={ready} />
      </div>
      <Past sessions={sessions.data} onRemove={setRemoving} />
      {removing && (
        <ConfirmDialog title="Delete this interview?" confirmLabel="Delete it" keepLabel="Keep it" busy={busy} onConfirm={onDelete} onClose={() => setRemoving(null)}>
          Your answers and their marks will be gone for good.
        </ConfirmDialog>
      )}
    </>
  )
}
