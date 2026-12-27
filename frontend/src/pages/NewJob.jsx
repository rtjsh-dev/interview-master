import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { FileCheck2, FileUp } from 'lucide-react'
import { useAuth } from '../auth/auth-context.js'
import api, { errorMessage } from '../lib/api.js'
import { checkJobPost, readDraft, writeDraft } from '../lib/draft.js'
import { formatDate, formatSeconds, today } from '../lib/format.js'
import { SAMPLE_REPORT } from '../lib/sample.js'
import { useFetch } from '../lib/useFetch.js'
import { ErrorState, PageLoader } from '../ui/basics.jsx'
import { Check, Choice, ErrorSummary, Field } from '../ui/forms.jsx'
import ResumeViewer from '../ui/ResumeViewer.jsx'
import AddApplication from './jobs/AddApplication.jsx'

const STEPS = ['The job', 'Your resume', 'About you']
const MAX_FILE_BYTES = 1024 * 1024
const MIN_RESUME_LENGTH = 100

function checkStep(step, form) {
  const errors = {}
  if (step === 0) {
    if (!form.title.trim()) errors.title = 'Enter the job title.'
    const problem = checkJobPost(form.jobDescription)
    if (problem) errors.jobDescription = problem
  }
  if (step === 1) {
    if (form.source === 'upload' && !form.file) errors.resume = 'Choose a PDF, or switch to pasting text.'
    if (form.source === 'text' && form.resumeText.trim().length < MIN_RESUME_LENGTH) errors.resumeText = 'Paste your full resume, at least a few lines.'
  }
  return errors
}

// The saved resume may have been deleted since the draft was made
const withResume = (user, form) => form.source === 'saved' && !user.savedResume ? { ...form, source: 'upload' } : form

function Writing({ title }) {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="writing">
      <div className="writing-pile" aria-hidden="true">{Array.from({ length: 14 }, (_, index) => <i key={index} style={{ '--at': index }} />)}</div>
      <div role="status">
        <h1 className="display-1">Writing your questions</h1>
        <p className="lead">Reading the {title} post against your resume. This usually takes 10 to 40 seconds.</p>
      </div>
      <p className="writing-clock" aria-hidden="true">{formatSeconds(seconds)}</p>
    </div>
  )
}

function ResumeStep({ form, set, errors, savedResume }) {
  const [dragging, setDragging] = useState(false)
  const [fileError, setFileError] = useState('')
  const [viewing, setViewing] = useState(false)
  const error = fileError || errors.resume

  const pickFile = (file) => {
    if (!file) return
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      setFileError('That file isn’t a PDF. Export your resume as a PDF, or paste the text.')
    } else if (file.size > MAX_FILE_BYTES) {
      setFileError('That PDF is larger than 1 MB. Export a smaller one, or paste the text.')
    } else {
      setFileError('')
      set({ file })
    }
  }

  const viewButton = <button type="button" className="btn btn-line" onClick={() => setViewing(true)}>View resume</button>

  const options = [
    ...(savedResume ? [{ id: 'saved', label: 'Use saved' }] : []),
    { id: 'upload', label: 'Upload PDF' },
    { id: 'text', label: 'Paste text' }
  ]

  return (
    <>
      <Choice
        label="Resume source"
        options={options}
        value={form.source}
        onChange={(source) => {
          setFileError('')
          set({ source })
        }}
      />
      {form.source === 'saved' && (
        <div className="saved-resume"><FileCheck2 size={28} aria-hidden="true" /><p><strong>{savedResume.name}</strong>Saved {formatDate(savedResume.savedAt)}</p>{viewButton}</div>
      )}
      {form.source === 'upload' && (
        <div className={`dropzone${dragging ? ' is-dragging' : ''}${form.file ? ' has-file' : ''}`}>
          <input
            type="file"
            id="resume"
            accept=".pdf,application/pdf"
            aria-describedby={`resume-hint${error ? ' resume-error' : ''}`}
            aria-invalid={error ? true : undefined}
            onChange={(event) => pickFile(event.target.files[0])}
            onDragEnter={() => setDragging(true)}
            onDragLeave={() => setDragging(false)}
            onDrop={() => setDragging(false)}
          />
          {form.file ? <FileCheck2 size={36} aria-hidden="true" /> : <FileUp size={36} aria-hidden="true" />}
          <label htmlFor="resume">{form.file ? form.file.name : 'Choose a PDF or drop it here'}</label>
          <p className="hint" id="resume-hint">{form.file ? 'Click to choose a different file' : 'Up to 1 MB'}</p>
        </div>
      )}
      {form.source === 'upload' && form.file && <div className="actions">{viewButton}</div>}
      {form.source === 'text' && (
        <Field label="Resume text" id="resumeText" error={errors.resumeText}>
          <textarea rows={14} maxLength={40000} value={form.resumeText} onChange={(event) => set({ resumeText: event.target.value })} />
        </Field>
      )}
      {form.source === 'upload' && error && <p className="field-error" id="resume-error" role="alert">{error}</p>}
      {viewing && <ResumeViewer {...(form.source === 'saved' ? { path: '/interview/resume/saved' } : { file: form.file })} onClose={() => setViewing(false)} />}
    </>
  )
}

const HEADINGS = ['What are you interviewing for?', 'Add your resume', 'Anything your resume leaves out?']

// job is set when creating questions for an application that's already tracked
function JobForm({ job }) {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [from, setFrom] = useState()
  // Fields with errors. The messages come from the form, so they clear once fixed.
  const [flagged, setFlagged] = useState([])
  const [attempts, setAttempts] = useState(0)
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(() => {
    const draft = readDraft()
    const reportId = job?._id || ''
    return withResume(user, {
      reportId,
      title: job?.title || '',
      company: job?.company || '',
      interviewDate: job?.interviewDate || '',
      jobDescription: '',
      source: user.savedResume ? 'saved' : 'upload',
      file: null,
      resumeText: '',
      selfDescription: user.about,
      remember: true,
      // A draft only belongs to the job it was typed for
      ...((draft.reportId || '') === reportId && draft)
    })
  })
  const errors = Object.fromEntries(Object.entries(checkStep(step, form)).filter(([name]) => flagged.includes(name)))

  useEffect(() => writeDraft(form), [form])

  const set = (changes) => setForm((current) => ({ ...current, ...changes }))
  const bind = (name) => ({ name, value: form[name], onChange: (event) => set({ [name]: event.target.value }) })

  const goTo = (next) => {
    setFlagged([])
    setFrom(next > step ? 'right' : 'left')
    setStep(next)
    window.scrollTo(0, 0)
  }

  const submit = async () => {
    const body = new FormData()
    for (const name of ['title', 'company', 'interviewDate', 'jobDescription', 'selfDescription']) body.set(name, form[name])
    if (form.source === 'upload') body.set('resume', form.file)
    if (form.source === 'text') body.set('resumeText', form.resumeText)
    if (form.source === 'saved') body.set('useSavedResume', 'true')
    body.set('remember', String(form.remember))
    if (form.reportId) body.set('reportId', form.reportId)

    setFailure('')
    setBusy(true)
    try {
      const { data } = await api.post('/interview', body)
      writeDraft(null)
      if (form.remember) api.get('/auth/get-me').then((response) => setUser(response.data.user)).catch(() => {})
      navigate(`/app/reports/${data.data._id}`, { replace: true })
    } catch (error) {
      setFailure(errorMessage(error))
      setBusy(false)
    }
  }

  const onSubmit = (event) => {
    event.preventDefault()
    const found = Object.keys(checkStep(step, form))
    setFlagged(found)
    if (found.length === 1) document.getElementById(found[0]).focus()
    if (found.length) setAttempts(attempts + 1)
    else if (step < STEPS.length - 1) goTo(step + 1)
    else submit()
  }

  if (busy) return <Writing title={form.title} />

  return (
    <div className="new-job">
      <div className="new-job-side">
        <h1 key={step} className="display-1">{HEADINGS[step]}</h1>
        <ol aria-label="Progress">
          {STEPS.map((name, index) => (
            <li key={name} className={index < step ? 'is-done' : ''} aria-current={index === step ? 'step' : undefined}>
              {index < step ? <button type="button" onClick={() => goTo(index)}>{name}</button> : <span>{name}</span>}
            </li>
          ))}
        </ol>
        {step === 0 && !job && (
          <div className="actions">
            <button type="button" className="btn-text" onClick={() => set({ ...SAMPLE_REPORT, source: 'text', remember: false })}>Fill in an example</button>
            <button type="button" className="btn-text" onClick={() => setAdding(true)}>Already applied? Just track it</button>
          </div>
        )}
      </div>

      <form className="stack" onSubmit={onSubmit} noValidate>
        {Object.keys(errors).length > 1 && <ErrorSummary key={attempts} errors={errors} />}
        <div key={step} className="stack turned-to" data-from={from}>
          {step === 0 && (
            <>
              <div className="field-row">
                <Field label="Job title" id="title" error={errors.title}><input type="text" maxLength={120} {...bind('title')} /></Field>
                <Field label="Company (optional)" id="company"><input type="text" maxLength={120} {...bind('company')} /></Field>
              </div>
              <Field label="Job post" id="jobDescription" hint="Paste all of it, including the requirements." error={errors.jobDescription}>
                <textarea rows={12} maxLength={20000} {...bind('jobDescription')} />
              </Field>
              <Field label="Interview date (optional)" id="interviewDate" hint="Your plan is cut to fit the days you have left."><input type="date" min={today()} {...bind('interviewDate')} /></Field>
            </>
          )}
          {step === 1 && <ResumeStep {...{ form, set, errors }} savedResume={user.savedResume} />}
          {step === 2 && (
            <>
              <Field label="About you (optional)" id="selfDescription" hint="What you want next, what you’re proud of, what you’re nervous about being asked.">
                <textarea rows={8} maxLength={5000} {...bind('selfDescription')} />
              </Field>
              <Check checked={form.remember} onChange={(remember) => set({ remember })}>Remember my resume and this description for next time</Check>
            </>
          )}
        </div>
        {failure && <p className="form-error" role="alert">{failure}</p>}
        <div className="actions">
          <button className="btn btn-big">{step < STEPS.length - 1 ? 'Continue' : 'Get my questions'}</button>
          {step > 0 && <button type="button" className="btn btn-line btn-big" onClick={() => goTo(step - 1)}>Back</button>}
        </div>
      </form>
      {adding && <AddApplication onClose={() => setAdding(false)} onAdded={(added) => navigate(`/app/reports/${added._id}`)} />}
    </div>
  )
}

function ForTrackedJob({ id }) {
  const { data, error, loading, reload } = useFetch(`/interview/report/${id}`)

  if (loading) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (data.technicalQuestions.length || data.behavioralQuestions.length) return <Navigate to={`/app/reports/${id}`} replace />
  return <JobForm key={id} job={data} />
}

export default function NewJob() {
  const [params] = useSearchParams()
  const id = params.get('job')
  return id ? <ForTrackedJob id={id} /> : <JobForm />
}
