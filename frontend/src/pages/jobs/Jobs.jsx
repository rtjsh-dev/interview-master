import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Columns3, List, Plus } from 'lucide-react'
import api, { errorMessage } from '../../lib/api.js'
import { STATUSES } from '../../lib/format.js'
import { useFetch } from '../../lib/useFetch.js'
import { EmptyState, ErrorState, PageLoader } from '../../ui/basics.jsx'
import { Choice } from '../../ui/forms.jsx'
import { useToast } from '../../ui/toast.js'
import AddApplication from './AddApplication.jsx'
import Board from './Board.jsx'
import JobRows from './JobRows.jsx'

const VIEWS = [
  { id: 'list', label: 'List', icon: <List size={20} aria-hidden="true" /> },
  { id: 'board', label: 'Board', icon: <Columns3 size={20} aria-hidden="true" /> }
]

const SORTS = {
  newest: { label: 'Newest first', compare: (a, b) => b.createdAt.localeCompare(a.createdAt) },
  // Jobs without a date go last
  interview: { label: 'Interview date', compare: (a, b) => (a.interviewDate || '9999').localeCompare(b.interviewDate || '9999') },
  match: { label: 'Best match', compare: (a, b) => b.matchScore - a.matchScore }
}

export default function Jobs() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('newest')
  const [adding, setAdding] = useState(false)
  const { data: jobs, error, loading, reload, setData } = useFetch('/interview/report')
  const view = params.get('view') === 'board' ? 'board' : 'list'

  if (loading) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />
  const dialog = adding && (
    <AddApplication
      onClose={() => setAdding(false)}
      onAdded={(job) => {
        setData((current) => [job, ...current])
        setAdding(false)
      }}
    />
  )

  if (!jobs.length) {
    const actions = (
      <div className="actions">
        <Link className="btn btn-big" to="/app/new">Add a job</Link>
        <button type="button" className="btn btn-line btn-big" onClick={() => setAdding(true)}>Add application</button>
      </div>
    )
    return (
      <>
        <EmptyState heading="h1" title="No jobs yet" action={actions}>
          Add a job to get questions, a plan and documents written from its post. Or just track an application and create them later.
        </EmptyState>
        {dialog}
      </>
    )
  }

  const query = search.trim().toLowerCase()
  const shown = jobs
    .filter((job) => `${job.title} ${job.company}`.toLowerCase().includes(query))
    .sort(SORTS[sort].compare)

  const onMove = async (job, status, undoing) => {
    const setStatus = (value) => setData((current) => current.map((item) => item._id === job._id ? { ...item, status: value } : item))
    setStatus(status)
    try {
      await api.patch(`/interview/report/${job._id}`, { status })
      const { label } = STATUSES.find((item) => item.id === status)
      toast(
        `${job.title} moved ${undoing ? 'back ' : ''}to ${label}.`,
        'success',
        undoing ? undefined : { label: 'Undo', onSelect: () => onMove({ ...job, status }, job.status, true) }
      )
    } catch (failure) {
      setStatus(job.status)
      toast(errorMessage(failure), 'error')
    }
  }

  return (
    <>
      <header className="page-head">
        <h1 className="display-1">Jobs</h1>
        <div className="actions">
          <Choice label="View" options={VIEWS} value={view} onChange={(id) => setParams(id === 'board' ? { view: id } : {}, { replace: true })} />
          <button type="button" className="btn" onClick={() => setAdding(true)}><Plus size={20} aria-hidden="true" />Add application</button>
        </div>
      </header>
      <div className="filters">
        <input type="search" placeholder="Search by job or company" aria-label="Search jobs" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select aria-label="Sort jobs" value={sort} onChange={(event) => setSort(event.target.value)}>
          {Object.entries(SORTS).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      {!shown.length && <p className="lead">No jobs match “{search}”.</p>}
      {view === 'board' ? <Board jobs={shown} onMove={onMove} /> : <JobRows jobs={shown} />}
      {dialog}
    </>
  )
}
