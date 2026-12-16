import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import '../style/interview.scss'
import { useInterview } from '../hook/useinterview'


const Interview = () => {
  const { report: contextReport, loading, getReportById, getResumePdf, resumePdfLoading } = useInterview()
  const location = useLocation()
  const navigate = useNavigate()
  const { interviewId } = useParams()
  const routeReport = location.state?.report
  const report = routeReport?._id === interviewId ? routeReport : contextReport
  const [activeSection, setActiveSection] = useState('technical')
  const [reportError, setReportError] = useState(null)
  const [downloadError, setDownloadError] = useState('')
  const invalidInterviewId = !/^[a-f\d]{24}$/i.test(interviewId || '')

  useEffect(() => {
    if (routeReport?._id === interviewId || contextReport?._id === interviewId) return
    if (invalidInterviewId) return
    getReportById(interviewId).catch((error) => {
      setReportError({
        id: interviewId,
        message: error.response?.data?.message || 'Could not load this interview report.'
      })
    })
  }, [interviewId, routeReport, contextReport, getReportById, invalidInterviewId])

  if (!report || report._id !== interviewId) {
    return (
      <main className="interview-report">
        <section className="report-shell report-status">
          <p role={reportError?.id === interviewId || invalidInterviewId ? 'alert' : 'status'}>
            {reportError?.id === interviewId
              ? reportError.message
              : invalidInterviewId
                ? 'This interview report URL is invalid.'
                : loading || !invalidInterviewId
                  ? 'Loading interview report…'
                  : 'Interview report not found.'}
          </p>
          {!loading && <button type="button" onClick={() => navigate('/')}>Back to home</button>}
        </section>
      </main>
    )
  }

  const matchScore = Math.max(0, Math.min(100, Number(report.matchScore) || 0))

  const sectionItems = {
    technical: report.technicalQuestions || [],
    behavioral: report.behavioralQuestions || [],
    preparation: report.preparationPlan || []
  }

  const navItems = [
    { id: 'technical', label: 'Technical questions' },
    { id: 'behavioral', label: 'Behavioral questions' },
    { id: 'preparation', label: 'Preparation plan' }
  ]

  return (
    <main className="interview-report">
      <section className="report-shell">
        <aside className="report-nav">
          <div className="nav-brand">
            <span>Interview</span>
            <strong>Report</strong>
          </div>
          <nav>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={activeSection === item.id ? 'active' : ''}
                onClick={() => setActiveSection(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <section className="report-main">
          <div className="report-toolbar">
            <div>
              <span className="eyebrow">Target role</span>
              <h2>{report.title}</h2>
            </div>
            <button
              className="download-resume-button"
              type="button"
              disabled={resumePdfLoading}
              onClick={() => {
                setDownloadError('')
                getResumePdf(interviewId).catch((error) => setDownloadError(error.message))
              }}
            >
              {resumePdfLoading ? <span className="download-spinner" aria-hidden="true" /> : null}
              {resumePdfLoading ? 'Building PDF…' : 'Download ATS Resume'}
            </button>
          </div>
          {downloadError && <p className="download-error" role="alert">{downloadError}</p>}
          <p className="resume-review-note">
            Review every detail for accuracy before sharing or submitting this AI-generated resume.
          </p>
          {activeSection !== 'preparation' ? (
            <>
              <header className="section-header">
                <div>
                  <span className="eyebrow">Interview preparation</span>
                  <h1>{activeSection === 'technical' ? 'Technical questions' : 'Behavioral questions'}</h1>
                </div>
                <span className="question-count">{sectionItems[activeSection].length} questions</span>
              </header>

              <div className="question-list">
                {sectionItems[activeSection].map((item, index) => (
                  <article className="question-card" key={`${item.question}-${index}`}>
                    <div className="question-number">{String(index + 1).padStart(2, '0')}</div>
                    <div className="question-content">
                      <h2>{item.question}</h2>
                      <div className="detail-block">
                        <span>Intention</span>
                        <p>{item.intention}</p>
                      </div>
                      <div className="detail-block answer-block">
                        <span>Suggested answer</span>
                        <p>{item.answer}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <>
              <header className="section-header">
                <div>
                  <span className="eyebrow">Roadmap</span>
                  <h1>Preparation plan</h1>
                </div>
                <span className="question-count">{sectionItems.preparation.length} days</span>
              </header>
              <div className="plan-list">
                {sectionItems.preparation.map((item) => (
                  <article className="plan-card" key={item.day}>
                    <div className="day-badge">Day {item.day}</div>
                    <div>
                      <h2>{item.focus}</h2>
                      {item.tasks?.length > 0 && (
                        <ul>
                          {item.tasks.map((task, index) => <li key={`${task}-${index}`}>{task}</li>)}
                        </ul>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <aside className="skill-panel">
          <div className="match-score-card">
            <div
              className="match-score-ring"
              style={{ '--match-angle': `${matchScore * 3.6}deg` }}
              aria-label={`Match score ${matchScore}%`}
            >
              <div className="match-score-inner">
                <strong>{matchScore}%</strong>
                <span>Match</span>
              </div>
            </div>
          </div>

          <div className="skill-heading">
            <span>Skill gaps</span>
            <strong>{report.skillGaps?.length || 0}</strong>
          </div>
          <div className="skill-list">
            {(report.skillGaps || []).map((gap, index) => (
              <article className={`skill-card ${gap.severity}`} key={`${gap.skill}-${index}`}>
                <div className="severity-row">
                  <span>{gap.severity} priority</span>
                  <i />
                </div>
                <p>{gap.skill}</p>
              </article>
            ))}
          </div>
        </aside>
      </section>
    </main>
  )
}

export default Interview