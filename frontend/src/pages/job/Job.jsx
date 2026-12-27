import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { FileDown, Pencil, Trash2 } from 'lucide-react'
import api, { errorMessage } from '../../lib/api.js'
import { downloadBlob, fileSlug, reportToMarkdown } from '../../lib/download.js'
import { daysUntil, formatDate, formatDay, interviewCountdown, STATUSES } from '../../lib/format.js'
import { useReport } from '../../lib/useReport.js'
import { Crumbs, EmptyState, ErrorState, Facts, PageLoader } from '../../ui/basics.jsx'
import { ConfirmDialog, Dialog, Menu } from '../../ui/overlays.jsx'
import { useToast } from '../../ui/toast.js'
import ApplicationFields from '../jobs/ApplicationFields.jsx'
import Documents from './Documents.jsx'
import Overview from './Overview.jsx'
import Plan from './Plan.jsx'
import Questions from './Questions.jsx'

const TABS = [
  { id: 'overview', label: 'Overview', Panel: Overview },
  { id: 'questions', label: 'Questions', Panel: Questions },
  { id: 'plan', label: 'Plan', Panel: Plan },
  { id: 'documents', label: 'Resume and letter', Panel: Documents }
]

function EditDialog({ report, hasQuestions, onSave, onClose }) {
  const [form, setForm] = useState({
    title: report.title,
    company: report.company || '',
    status: report.status || 'saved',
    appliedDate: report.appliedDate || '',
    jobUrl: report.jobUrl || '',
    interviewDate: report.interviewDate || '',
    interviewTime: report.interviewTime || ''
  })
  const bind = (name) => ({ value: form[name], onChange: (event) => setForm({ ...form, [name]: event.target.value }) })

  const onSubmit = (event) => {
    event.preventDefault()
    onSave({ ...form, title: form.title.trim() })
    onClose()
  }

  return (
    <Dialog title="Edit details" onClose={onClose}>
      <form className="stack" onSubmit={onSubmit}>
        <ApplicationFields form={form} bind={bind} showInterview interviewHint={hasQuestions && 'Changing the date doesn’t rewrite your plan.'} />
        <div className="actions actions-end">
          <button type="button" className="btn btn-line" onClick={onClose}>Cancel</button>
          <button className="btn">Save</button>
        </div>
      </form>
    </Dialog>
  )
}

function Tabs({ current, onChange }) {
  const nav = useRef(null)

  // On mobile the active tab can be off screen
  useEffect(() => {
    nav.current.scrollLeft = nav.current.querySelector('[aria-current]').offsetLeft - 48
  }, [current])

  return (
    <nav className="folder-tabs" aria-label="Report sections" ref={nav}>
      {TABS.map((item) => <button key={item.id} type="button" aria-current={item === current ? 'page' : undefined} onFocus={(event) => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })} onClick={() => onChange(item.id)}>{item.label}</button>)}
    </nav>
  )
}

function Section({ tab, ...props }) {
  const [last, setLast] = useState({ tab })
  if (last.tab !== tab) setLast({ tab, from: TABS.indexOf(tab) > TABS.indexOf(last.tab) ? 'right' : 'left' })
  return <div className="folder-body"><div key={tab.id} className="turned-to" data-from={last.from}><tab.Panel {...props} /></div></div>
}

export default function Job() {
  const { reportId } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [dialog, setDialog] = useState('')
  const [deleting, setDeleting] = useState(false)
  const state = useReport(reportId)
  const { report, error, loading, reload, saveDetails } = state

  if (loading) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />

  // A job that's only being tracked has none
  const hasQuestions = report.technicalQuestions.length + report.behavioralQuestions.length > 0
  const tab = TABS.find((item) => item.id === params.get('tab')) || TABS[0]

  const onExport = () => downloadBlob(new Blob([reportToMarkdown(report)], { type: 'text/markdown' }), `${fileSlug(report.title)}-prep.md`)

  const onDelete = async () => {
    setDeleting(true)
    try {
      await api.delete(`/interview/report/${reportId}`)
      toast('Job deleted.')
      navigate('/app/reports', { replace: true })
    } catch (failure) {
      toast(errorMessage(failure), 'error')
      setDeleting(false)
    }
  }

  return (
    <>
      <Crumbs trail={[{ to: '/app/reports', label: 'Jobs' }]} here={report.title} />
      <header className="job-head">
        <div>
          <h1 className="display-1">{report.title}</h1>
          <Facts items={report.interviewDate
            ? [report.company, interviewCountdown(report.interviewDate, report.interviewTime), daysUntil(report.interviewDate) >= 0 && formatDay(report.interviewDate)]
            : [report.company, report.appliedDate ? `Applied ${formatDay(report.appliedDate)}` : `Added ${formatDate(report.createdAt)}`]}
          />
          {report.jobUrl && <p><a href={report.jobUrl} target="_blank" rel="noopener noreferrer">Open the job post</a></p>}
        </div>
        <div className="actions">
          <select aria-label="Application stage" value={report.status || 'saved'} onChange={(event) => saveDetails({ status: event.target.value })}>
            {STATUSES.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}
          </select>
          {hasQuestions && (
            <>
              <Link className="btn btn-line" to={`/app/mock?report=${reportId}`}>Mock interview</Link>
              <Link className="btn" to={`/app/reports/${reportId}/flashcards`}>Flashcards</Link>
            </>
          )}
          <Menu
            label="More actions"
            items={[
              { label: 'Edit details', icon: Pencil, onSelect: () => setDialog('edit') },
              ...(hasQuestions ? [{ label: 'Download as Markdown', icon: FileDown, onSelect: onExport }] : []),
              { label: 'Delete job', icon: Trash2, danger: true, onSelect: () => setDialog('delete') }
            ]}
          />
        </div>
      </header>

      {hasQuestions ? (
        <div className="folder">
          <Tabs current={tab} onChange={(id) => setParams({ tab: id }, { replace: true, preventScrollReset: true })} />
          <Section tab={tab} {...state} openTab={(id) => setParams({ tab: id })} />
        </div>
      ) : (
        <EmptyState title="No questions yet" action={<Link className="btn btn-big" to={`/app/new?job=${reportId}`}>Create questions</Link>}>
          Add the job post and your resume to get the questions you’re likely to face, a plan and documents for this job.
        </EmptyState>
      )}

      {dialog === 'edit' && <EditDialog report={report} hasQuestions={hasQuestions} onSave={saveDetails} onClose={() => setDialog('')} />}
      {dialog === 'delete' && (
        <ConfirmDialog title="Delete this job?" confirmLabel="Delete job" keepLabel="Keep it" busy={deleting} onConfirm={onDelete} onClose={() => setDialog('')}>
          This also deletes its notes, cover letter and mock interviews. It can’t be undone.
        </ConfirmDialog>
      )}
    </>
  )
}
