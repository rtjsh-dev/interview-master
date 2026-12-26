import { useState } from 'react'
import { Copy, FileDown, FileText } from 'lucide-react'
import api, { errorMessage } from '../../lib/api.js'
import { downloadBlob, fileSlug } from '../../lib/download.js'
import { Spinner } from '../../ui/basics.jsx'
import { Choice } from '../../ui/forms.jsx'
import { ConfirmDialog } from '../../ui/overlays.jsx'
import ResumeViewer from '../../ui/ResumeViewer.jsx'
import { useToast } from '../../ui/toast.js'

const TONES = [
  { id: 'warm', label: 'Warm' },
  { id: 'direct', label: 'Direct' },
  { id: 'formal', label: 'Formal' }
]

/** Errors arrive as a Blob too, because the request asks for one. */
async function readBlobError(failure) {
  if (failure.response?.data instanceof Blob) {
    try {
      failure.response.data = JSON.parse(await failure.response.data.text())
    } catch {
      failure.response.data = null
    }
  }
  return errorMessage(failure)
}

/** The resume this report was written from. */
function UploadedResume({ report }) {
  const [viewing, setViewing] = useState(false)
  return (
    <section className="documents-resume">
      <h2 className="display-3">Your resume</h2>
      <p>The one you gave us for this job{report.uploadedResume.name && <>: <strong>{report.uploadedResume.name}</strong></>}.</p>
      <button type="button" className="btn btn-line" onClick={() => setViewing(true)}><FileText size={20} aria-hidden="true" />View resume</button>
      {viewing && <ResumeViewer path={`/interview/report/${report._id}/resume`} onClose={() => setViewing(false)} />}
    </section>
  )
}

function Resume({ report }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const onDownload = async () => {
    setBusy(true)
    try {
      const { data } = await api.post(`/interview/resume/pdf/${report._id}`, null, { responseType: 'blob' })
      downloadBlob(data, `${fileSlug(report.title)}-resume.pdf`)
      toast('Your resume is downloading. Read it through before you send it.')
    } catch (failure) {
      toast(await readBlobError(failure), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="documents-resume">
      <h2 className="display-3">Tailored resume</h2>
      <p>Your own experience, reordered and reworded for this job, in a single-column PDF that hiring software can read.</p>
      <p className="hint">The first download takes a few seconds to build. After that it’s saved with the report.</p>
      <button type="button" className="btn" onClick={onDownload} disabled={busy}>{busy ? <Spinner /> : <FileDown size={20} aria-hidden="true" />}{busy ? 'Building your PDF' : 'Download PDF'}</button>
    </section>
  )
}

function CoverLetter({ report, setReport }) {
  const toast = useToast()
  const saved = report.coverLetter?.body || ''
  const [tone, setTone] = useState(report.coverLetter?.tone || 'warm')
  const [body, setBody] = useState(saved)
  const [busy, setBusy] = useState('')
  const [confirming, setConfirming] = useState(false)
  const path = `/interview/report/${report._id}/cover-letter`
  const changed = body.trim() && body.trim() !== saved

  const run = async (name, request, message) => {
    setBusy(name)
    try {
      const { data } = await request()
      setReport((current) => ({ ...current, coverLetter: data.data }))
      setBody(data.data.body)
      toast(message)
    } catch (failure) {
      toast(errorMessage(failure), 'error')
    } finally {
      setBusy('')
    }
  }

  const write = () => {
    setConfirming(false)
    run('write', () => api.post(path, { tone }), 'Your cover letter is ready.')
  }

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(body)
      toast('Copied.')
    } catch {
      toast('Your browser blocked copying. Select the text and copy it yourself.', 'error')
    }
  }

  return (
    <section className="documents-letter">
      <div className="section-head"><h2 className="display-3">Cover letter</h2><Choice label="Tone" options={TONES} value={tone} onChange={setTone} /></div>
      {body || saved
        ? <textarea aria-label="Cover letter" rows={18} maxLength={8000} value={body} onChange={(event) => setBody(event.target.value)} />
        : <p className="lead">Pick a tone and get a first draft from your resume and this job. You can edit it here.</p>}
      <div className="actions">
        {changed && <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => run('save', () => api.put(path, { body }), 'Saved.')}>{busy === 'save' && <Spinner />}Save changes</button>}
        <button type="button" className={saved ? 'btn btn-line' : 'btn'} disabled={Boolean(busy)} onClick={() => saved ? setConfirming(true) : write()}>{busy === 'write' && <Spinner />}{saved ? 'Write a new draft' : 'Write my letter'}</button>
        {body && <button type="button" className="btn btn-line" onClick={onCopy}><Copy size={20} aria-hidden="true" />Copy</button>}
      </div>
      {confirming && (
        <ConfirmDialog title="Replace this letter?" confirmLabel="Replace it" keepLabel="Keep this one" onConfirm={write} onClose={() => setConfirming(false)}>
          The new draft takes the place of this one, including any edits you’ve made.
        </ConfirmDialog>
      )}
    </section>
  )
}

export default function Documents({ report, setReport }) {
  return <div className="documents"><CoverLetter report={report} setReport={setReport} /><div className="documents-side"><Resume report={report} />{report.uploadedResume && <UploadedResume report={report} />}</div></div>
}
