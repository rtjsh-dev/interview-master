import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Mic, MicOff, Square, Volume2 } from 'lucide-react'
import api, { errorMessage } from '../../lib/api.js'
import { formatDate, formatSeconds, questionType, scoreLevel } from '../../lib/format.js'
import { useDictation } from '../../lib/useDictation.js'
import { useFetch } from '../../lib/useFetch.js'
import { useReadAloud } from '../../lib/useReadAloud.js'
import { Crumbs, ErrorState, Facts, PageLoader, Spinner } from '../../ui/basics.jsx'
import { Feedback, MarkedAnswer, OutOf } from '../../ui/marked.jsx'
import { Level } from '../../ui/piles.jsx'
import { useToast } from '../../ui/toast.js'
import Hearing from './Hearing.jsx'

const MIN_ANSWER = 20
const MAX_ANSWER = 6000

function AnswerForm({ question, onSubmit }) {
  const toast = useToast()
  const [answer, setAnswer] = useState(question.answer)
  const [seconds, setSeconds] = useState(0)
  const [busy, setBusy] = useState(false)
  const dictation = useDictation({
    onText: (text) => setAnswer((current) => `${current.trim()} ${text}`.trim().slice(0, MAX_ANSWER)),
    onError: (message) => toast(message, 'error')
  })

  const { status } = dictation
  const recording = status === 'recording'

  useEffect(() => {
    if (busy) return undefined
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => clearInterval(timer)
  }, [busy])

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    if (!await onSubmit({ answer, seconds })) setBusy(false)
  }

  return (
    <form className="mock-form" onSubmit={submit}>
      <div className="mock-form-head"><label htmlFor="answer">Your answer</label><span className="mock-clock">{formatSeconds(seconds)}</span></div>
      <textarea
        id="answer"
        rows={9}
        maxLength={MAX_ANSWER}
        disabled={busy}
        placeholder={dictation.supported ? 'Press Speak and answer out loud, or type here' : 'Type it the way you would say it'}
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
      />
      <div role="status">
        {recording && <p className="mock-hearing"><Hearing stream={dictation.stream} />Listening. Press Stop when you’re done.</p>}
        {status === 'writing' && <p className="mock-hearing"><Spinner size={28} />Writing down what you said</p>}
      </div>
      <div className="actions">
        {dictation.supported && (
          <button type="button" className="btn btn-line btn-big" disabled={busy || status === 'starting' || status === 'writing'} onClick={recording ? dictation.stop : dictation.start}>
            {recording ? <><MicOff size={22} aria-hidden="true" />Stop</> : <><Mic size={22} aria-hidden="true" />Speak</>}
          </button>
        )}
        {dictation.resend && <button type="button" className="btn btn-line btn-big" disabled={busy} onClick={dictation.resend}>Try that recording again</button>}
        <button className="btn btn-big" disabled={busy || status !== 'idle' || answer.trim().length < MIN_ANSWER}>{busy && <Spinner />}{busy ? 'Marking your answer' : 'Mark my answer'}</button>
      </div>
    </form>
  )
}

function Marked({ item }) {
  return (
    <>
      <div className="mock-form-head"><h3>Your answer</h3>{item.seconds > 0 && <span className="mock-clock">{formatSeconds(item.seconds)}</span>}</div>
      <MarkedAnswer text={item.answer} marks={item.feedback.marks} />
      <Feedback feedback={item.feedback} />
    </>
  )
}

function Results({ session }) {
  const answered = session.questions.filter((item) => item.feedback)
  return (
    <>
      <header className="results-head">
        <OutOf value={session.score} total={100} />
        <div>
          <h1 className="display-2">{session.title}</h1>
          <Facts items={[formatDate(session.finishedAt), `${answered.length} of ${session.questions.length} questions answered`]} />
          <div className="actions">
            <Link className="btn" to={`/app/mock?report=${session.report}`}>Run another</Link>
            <Link className="btn btn-line" to={`/app/reports/${session.report}`}>Open the job</Link>
          </div>
        </div>
      </header>
      <ol className="results">
        {answered.map((item) => <li key={item.question}><h2 className="display-3">{item.question}</h2><div><Marked item={item} /></div></li>)}
      </ol>
    </>
  )
}

function Interview({ session, setSession }) {
  const toast = useToast()
  const [index, setIndex] = useState(() => Math.max(0, session.questions.findIndex((item) => !item.feedback)))
  const [retrying, setRetrying] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const question = session.questions[index]
  const isLast = index === session.questions.length - 1
  const hasScore = session.questions.some((item) => item.feedback)
  const showFeedback = question.feedback && !retrying

  const reader = useReadAloud({
    text: question.question,
    path: `/mock/${session._id}/question/${index}/speech`,
    onError: (message) => toast(message, 'error')
  })

  const onSubmit = async (body) => {
    try {
      const { data } = await api.post(`/mock/${session._id}/answer`, { index, ...body })
      setSession(data.data)
      setRetrying(false)
      return true
    } catch (failure) {
      toast(errorMessage(failure), 'error')
      return false
    }
  }

  const onFinish = async () => {
    setFinishing(true)
    try {
      const { data } = await api.post(`/mock/${session._id}/finish`)
      setSession(data.data)
      window.scrollTo(0, 0)
    } catch (failure) {
      toast(errorMessage(failure), 'error')
      setFinishing(false)
    }
  }

  const goTo = (next) => {
    setRetrying(false)
    setIndex(next)
  }

  const finish = <button type="button" className={`btn btn-big ${isLast && showFeedback ? '' : 'btn-line'}`} onClick={onFinish} disabled={finishing}>{finishing && <Spinner />}Finish and see results</button>

  return (
    <section className="mock" aria-label="Mock interview">
      <div className="mock-ask">
        <ol aria-label="Questions">
          {session.questions.map((item, position) => (
            <li key={item.question}>
              <button
                type="button"
                aria-current={position === index ? 'step' : undefined}
                aria-label={`Question ${position + 1}${item.feedback ? `, scored ${item.feedback.score} out of 10` : ''}`}
                onClick={() => goTo(position)}
              >{position + 1}<Level value={item.feedback ? scoreLevel(item.feedback.score * 10) : 0} /></button>
            </li>
          ))}
        </ol>
        <p>{questionType(question.type)}</p>
        <h1 key={index}>{question.question}</h1>
        <button type="button" className="btn btn-line" onClick={reader.status === 'idle' ? reader.start : reader.stop}>
          {reader.status === 'idle' && <><Volume2 size={20} aria-hidden="true" />Read it to me</>}
          {reader.status === 'loading' && <><Spinner />Getting the voice ready</>}
          {reader.status === 'reading' && <><Square size={20} aria-hidden="true" />Stop reading</>}
        </button>
      </div>

      <div className="mock-answer">
        {showFeedback ? (
          <>
            <Marked item={question} />
            <div className="actions">
              {!isLast && <button type="button" className="btn btn-big" onClick={() => goTo(index + 1)}>Next question</button>}
              {isLast && finish}
              <button type="button" className="btn btn-line btn-big" onClick={() => setRetrying(true)}>Answer again</button>
              {!isLast && finish}
            </div>
          </>
        ) : (
          <>
            <AnswerForm key={`${index}-${retrying}`} question={question} onSubmit={onSubmit} />
            {hasScore && <div className="mock-early">{finish}</div>}
          </>
        )}
      </div>
    </section>
  )
}

export default function Mock() {
  const { sessionId } = useParams()
  const { data: session, error, loading, reload, setData } = useFetch(`/mock/${sessionId}`)

  if (loading) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />

  return (
    <>
      <Crumbs trail={[{ to: '/app/mock', label: 'Mocks' }]} here={session.title} />
      {session.status === 'finished' ? <Results session={session} /> : <Interview session={session} setSession={setData} />}
    </>
  )
}
