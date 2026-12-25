import { Check } from 'lucide-react'
import { allQuestions } from '../../lib/questions.js'
import CountUp from '../../ui/CountUp.jsx'
import { Pile } from '../../ui/piles.jsx'

const SEVERITIES = {
  high: { order: 0, label: 'High priority' },
  medium: { order: 1, label: 'Medium priority' },
  low: { order: 2, label: 'Low priority' }
}

export default function Overview({ report, openTab }) {
  const questions = allQuestions(report)
  const counts = [0, 1, 2, 3].map((level) => questions.filter((item) => item.confidence === level).length)
  const gaps = [...report.skillGaps].sort((a, b) => SEVERITIES[a.severity].order - SEVERITIES[b.severity].order)
  const strengths = report.strengths || []

  return (
    <div className="overview">
      <section className="overview-match">
        <h2><strong><CountUp value={report.matchScore} />%</strong> match</h2>
        <div className="meter" aria-hidden="true"><i style={{ width: `${report.matchScore}%` }} /></div>
        <p className="lead">{report.summary || 'This compares your resume with what the job post asks for. Close the gaps to raise it.'}</p>
      </section>

      <section className="overview-pile">
        <h2>{questions.length} questions</h2>
        <Pile counts={counts} />
        <button type="button" className="btn btn-line" onClick={() => openTab('questions')}>Go to the questions</button>
      </section>

      <section className="overview-gaps">
        <h2>Gaps to close</h2>
        {gaps.length ? (
          <ul>
            {gaps.map((gap) => (
              <li key={gap.skill}>
                <h3>{gap.skill} <small className={`is-${gap.severity}`}>{SEVERITIES[gap.severity].label}</small></h3>
                {gap.action && <p>{gap.action}</p>}
                {gap.reason && <p className="hint">{gap.reason}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="lead">None found. Your resume covers what the job post asks for.</p>}
      </section>

      {strengths.length > 0 && (
        <section className="overview-strengths">
          <h2>What to lead with</h2>
          <ul>{strengths.map((item) => <li key={item}><Check size={22} aria-hidden="true" />{item}</li>)}</ul>
        </section>
      )}
    </div>
  )
}
