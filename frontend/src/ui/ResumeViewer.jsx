import { useEffect, useState } from 'react'
import { Download, ExternalLink } from 'lucide-react'
import api, { errorMessage } from '../lib/api.js'
import { Spinner } from './basics.jsx'
import { Dialog } from './overlays.jsx'

// Most phones can't show a PDF inside a page
const canShowPdf = () => navigator.pdfViewerEnabled !== false

async function load(path) {
  const { data: { data: resume } } = await api.get(path)
  if (!resume.isFile) return resume
  const { data } = await api.get(`${path}/file`, { responseType: 'blob' })
  return { ...resume, file: data }
}

// path is a saved resume, file is one that hasn't been uploaded yet
export default function ResumeViewer({ path, file, onClose }) {
  const [resume, setResume] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let current = true
    let url
    const loading = file ? Promise.resolve({ name: file.name, file }) : load(path)
    loading.then((found) => {
      if (!current) return
      // Always open it as a PDF, whatever type the file claims
      if (found.file) url = URL.createObjectURL(new Blob([found.file], { type: 'application/pdf' }))
      setResume({ ...found, url })
    }).catch((failure) => current && setError(errorMessage(failure)))
    return () => {
      current = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [path, file])

  const showsPdf = resume?.url && canShowPdf()

  return (
    <Dialog title={resume?.name || 'Your resume'} onClose={onClose} isWide>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!error && !resume && <p className="resume-loading" role="status"><Spinner />Opening your resume</p>}
      {showsPdf && <iframe className="resume-page" src={resume.url} title={resume.name || 'Your resume'} />}
      {resume && !showsPdf && (
        <>
          <p className="hint">{resume.url ? 'This browser can’t show the PDF here.' : 'There’s no PDF for this one.'}{resume.text && ' This is the text we have from it.'}</p>
          {resume.text && <div className="resume-text" tabIndex={0} role="region" aria-label="Resume text">{resume.text}</div>}
        </>
      )}
      {resume?.url && (
        <div className="actions">
          <a className="btn btn-line" href={resume.url} target="_blank" rel="noreferrer"><ExternalLink size={20} aria-hidden="true" />Open in a new tab</a>
          <a className="btn btn-line" href={resume.url} download={resume.name || 'resume.pdf'}><Download size={20} aria-hidden="true" />Download</a>
        </div>
      )}
    </Dialog>
  )
}
