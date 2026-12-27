import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { CONFIDENCE } from '../../lib/format.js'
import { allQuestions } from '../../lib/questions.js'
import { useReport } from '../../lib/useReport.js'
import Deck from '../../ui/Deck.jsx'
import QuestionCard from '../../ui/QuestionCard.jsx'
import SortButtons from '../../ui/SortButtons.jsx'
import CountUp from '../../ui/CountUp.jsx'
import { Crumbs, ErrorState, PageLoader } from '../../ui/basics.jsx'
import { Level, Strip } from '../../ui/piles.jsx'

function Round({ report, saveQuestion, onRestart }) {
  // Fixed at the start so cards don't reshuffle
  const [cards] = useState(() => allQuestions(report).sort((a, b) => a.confidence - b.confidence))
  const [sorted, setSorted] = useState([])
  // Empty until the first flip, so a new card doesn't animate
  const [side, setSide] = useState()
  const open = side === 'back'
  const card = cards[sorted.length]
  const count = (level) => sorted.filter((item) => item.level === level).length

  const sort = useCallback((level, from = 0) => {
    saveQuestion(card.type, card.index, { confidence: level })
    setSorted((current) => [...current, { card, level, from }])
    setSide(undefined)
  }, [card, saveQuestion])

  const turn = () => setSide((current) => current === 'back' ? 'front' : 'back')

  useEffect(() => {
    if (!card) return undefined
    const onKey = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      // A focused button already handles Space
      if (event.key === ' ' && !event.target.closest('button, a')) {
        event.preventDefault()
        turn()
      }
      if (open && ['1', '2', '3'].includes(event.key)) sort(Number(event.key))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [card, open, sort])

  if (!card) {
    return (
      <div className="round-end" role="status">
        <h2 className="display-1">That’s the whole pile</h2>
        <ul>{[3, 2, 1].map((level) => <li key={level}><strong><CountUp value={count(level)} /></strong><span><Level value={level} />{CONFIDENCE[level]}</span></li>)}</ul>
        <div className="actions">
          <button type="button" className="btn btn-big" onClick={onRestart}>Go again</button>
          <Link className="btn btn-line btn-big" to={`/app/mock?report=${report._id}`}>Try a mock interview</Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="round-progress"><Strip counts={[cards.length - sorted.length, count(1), count(2), count(3)]} /><span>{sorted.length + 1} of {cards.length}</span></div>
      <Deck card={card} last={sorted.at(-1)} turn={sorted.length} onSort={sort} canDrag={open}>
        {(item, leaving) => (
          <QuestionCard type={item.type} question={item.question} under={leaving ? 0 : cards.length - sorted.length - 1} side={leaving ? undefined : side}>
            {(open || leaving) && (
              <dl>
                <div><dt>How to answer</dt><dd>{item.answer}</dd></div>
                <div><dt>Why they ask</dt><dd>{item.intention}</dd></div>
              </dl>
            )}
          </QuestionCard>
        )}
      </Deck>
      <div className="round-next">
        {open ? (
          <><p>How did your answer compare?</p><SortButtons onSort={sort} keys /></>
        ) : (
          <><p>Say your answer out loud first.</p><button type="button" className="btn btn-big" onClick={turn}>Show the answer<kbd>Space</kbd></button></>
        )}
      </div>
    </>
  )
}

export default function Flashcards() {
  const { reportId } = useParams()
  const [round, setRound] = useState(0)
  const { report, error, loading, reload, saveQuestion } = useReport(reportId)

  if (loading) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!allQuestions(report).length) return <Navigate to={`/app/reports/${reportId}`} replace />

  return (
    <>
      <Crumbs trail={[{ to: '/app/reports', label: 'Jobs' }, { to: `/app/reports/${reportId}?tab=questions`, label: report.title }]} here="Flashcards" />
      <section className="round">
        <h1 className="sr-only">Flashcards for {report.title}</h1>
        <Round key={round} report={report} saveQuestion={saveQuestion} onRestart={() => setRound(round + 1)} />
      </section>
    </>
  )
}
