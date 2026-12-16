import { useEffect, useState, useRef } from 'react'
import "../style/home.scss"
import { useInterview } from '../hook/useinterview'
import { useNavigate } from 'react-router'

const Home = () => {
  const { loading, generateReport, reports, historyLoading, getAllReports } = useInterview()
  const navigate = useNavigate()
  const [historyError, setHistoryError] = useState('')
  const [title, setTitle] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [selfDescription, setSelfDescription] = useState('')
  const [resumeName, setResumeName] = useState('')
  const resumeInputRef = useRef()

  useEffect(() => {
    getAllReports().catch((error) => {
      setHistoryError(error.response?.data?.message || 'Could not load recent reports. Please try again.')
    })
  }, [getAllReports])

  const handleResumeChange = (event) => {
    const file = event.target.files?.[0]

    if (!file) {
      setResumeName('')
      return
    }

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      event.target.value = ''
      setResumeName('')
      return
    }

    setResumeName(file.name)
  }

  const handleGenerateReport = async () => {
    const resumeFile = resumeInputRef.current?.files?.[0]

    if (!title.trim() || !jobDescription.trim() || !selfDescription.trim() || !resumeFile) {
      alert('Please enter the job title and fill in all fields, then upload your resume.')
      return
    }

    try {
      const report = await generateReport(title, jobDescription, selfDescription, resumeFile)
      navigate(`/interview/${report._id}`, { state: { report } })
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to generate the interview report.')
    }
  }

  return (
    <main className="home">
      <section className="interview-input-group">
        <div className="page-heading">
          <h1>Interview Report Generator</h1>
          <p>Add the target job description, your resume, and a brief self-description to generate tailored interview prep.</p>
        </div>

        <div className="generator-content">
          <div className="left field-card">
            <div className="title-field">
              <label htmlFor="title">Job Title</label>
              <input
                type="text"
                name="title"
                id="title"
                placeholder="e.g. Frontend Engineer"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />
            </div>
            <div className="field-heading">
              <label htmlFor="jobDescription">Job Description</label>
              <span className="char-count">{jobDescription.length} chars</span>
            </div>
            <p className="field-help">Paste responsibilities, qualifications, and key skills from the listing.</p>
            <textarea
              name="jobDescription"
              id="jobDescription"
              placeholder="Enter job description..."
              value={jobDescription}
              onChange={(event) => setJobDescription(event.target.value)}
            />
          </div>

          <div className="right">
            <div className="input-group resume-card">
              <div className="field-heading">
                <p>Resume</p>
              </div>
              <p className="field-help"><span className="info-icon">i</span> Use your resume and self-description together for the best results.</p>
              <div className="upload-area">
                <svg className="upload-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 16V5m0 0L8.5 8.5M12 5l3.5 3.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <label className="file-label" htmlFor="resume">{resumeName || "Upload Resume"}</label>
                <input
                  ref={resumeInputRef}
                  hidden
                  type="file"
                  name="resume"
                  id="resume"
                  accept=".pdf,application/pdf"
                  onChange={handleResumeChange}
                />
                <span className="file-types">PDF &nbsp; · &nbsp; Up to 5 MB</span>
              </div>
            </div>

            <div className="input-group description-card">
              <div className="field-heading">
                <label htmlFor="selfDescription">Self Description</label>
                <span className="char-count">{selfDescription.length} chars</span>
              </div>
              <p className="field-help">Highlight your background, strengths, or target focus.</p>
              <textarea
                name="selfDescription"
                id="selfDescription"
                placeholder="Describe yourself in a few sentences..."
                value={selfDescription}
                onChange={(event) => setSelfDescription(event.target.value)}
              />
            </div>

            <button className="button primary-button" type="button" onClick={handleGenerateReport} disabled={loading}>
              {loading ? (
                <svg className="spinner" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m12 3 1.4 4.1L17.5 8l-4.1 1.4L12 13.5l-1.4-4.1L6.5 8l4.1-.9L12 3Zm6 9 .8 2.2L21 15l-2.2.8L18 18l-.8-2.2L15 15l2.2-.8L18 12ZM6.5 14l.9 2.6L10 17.5l-2.6.9L6.5 21l-.9-2.6-2.6-.9 2.6-.9.9-2.6Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
              )}
              {loading ? 'Generating...' : 'Generate Interview Report'}
            </button>
          </div>
        </div>
      </section>
      <section className="report-history" aria-labelledby="report-history-heading">
        <div className="history-heading">
          <div>
            <span className="history-eyebrow">Your workspace</span>
            <h2 id="report-history-heading">Recent interview reports</h2>
          </div>
          <span className="history-count">{reports.length} reports</span>
        </div>

        {historyLoading ? (
          <p className="history-state" role="status">Loading your reports…</p>
        ) : historyError ? (
          <div className="history-state history-error" role="alert">
            <span>{historyError}</span>
            <button type="button" onClick={() => {
              setHistoryError('')
              getAllReports().catch((error) => setHistoryError(error.response?.data?.message || 'Could not load recent reports. Please try again.'))
            }}>Retry</button>
          </div>
        ) : reports.length === 0 ? (
          <p className="history-state">Your generated reports will appear here.</p>
        ) : (
          <div className="report-history-grid">
            {reports.map((item) => (
              <button
                className="history-card"
                type="button"
                key={item._id}
                onClick={() => navigate(`/interview/${item._id}`)}
              >
                <span className="history-card-label">Target role</span>
                <strong>{item.title || 'Interview report'}</strong>
                <span className="history-card-meta">
                  <span>{Number(item.matchScore) || 0}% match</span>
                  <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString()}</time>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default Home