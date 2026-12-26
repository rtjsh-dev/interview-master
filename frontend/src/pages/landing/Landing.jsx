import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ChevronDown, Moon, Sun } from 'lucide-react'
import { useAuth } from '../../auth/auth-context.js'
import { useTheme } from '../../lib/theme.js'
import { Logo } from '../../ui/basics.jsx'
import { Choice } from '../../ui/forms.jsx'
import Watermark, { QuestionMark } from '../../ui/Watermark.jsx'
import { MarkedAnswer, OutOf } from '../../ui/marked.jsx'
import Calendar from './Calendar.jsx'
import FromThePost from './FromThePost.jsx'
import HeroDeck from './HeroDeck.jsx'
import ToTop from './ToTop.jsx'
import YourPost from './YourPost.jsx'
import { FAQ, JOBS } from './samples.js'

const ATTEMPTS = [{ id: 0, label: 'First try' }, { id: 1, label: 'A better answer' }]

const EXTRAS = [
  { title: 'A resume for this job', text: 'Your own experience, reordered and reworded for the post, as a PDF that hiring software can read.' },
  { title: 'A cover letter', text: 'Warm, direct or formal. Edit it right there, and ask for another draft if it’s not you.' },
  { title: 'Flashcards', text: 'Say the answer, flip the card, sort it into the pile. It works from the keyboard and on the bus.' },
  { title: 'Every application', text: 'Saved, applied, interviewing, offer. Drag a job along the board as it moves.' }
]

function Header({ start, user }) {
  const { theme, toggleTheme } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <header className="top">
      <Logo />
      <nav aria-label="Main">
        <a className="top-link" href="#post">How it works</a>
        <a className="top-link" href="#faq">Common questions</a>
        <button type="button" className="btn-icon" onClick={toggleTheme} aria-label={`Switch to ${next} theme`}>{theme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}</button>
        {!user && <Link className="top-link is-kept" to="/login">Log in</Link>}
        <Link className="btn" to={start}>{user ? 'Open the app' : 'Sign up'}</Link>
      </nav>
    </header>
  )
}

/** One answer and what the interviewer made of it, then a better one. */
function Attempts({ job }) {
  const [attempt, setAttempt] = useState(0)
  const answer = job.practice[attempt]
  const gained = answer.score - job.practice[0].score
  return (
    <div className="practice-answer">
      <div className="practice-bar">
        <p className="practice-question">{job.post[0].question}</p>
        <Choice label="Attempt" options={ATTEMPTS} value={attempt} onChange={setAttempt} />
      </div>
      <div aria-live="polite" key={attempt} className="practice-result">
        <MarkedAnswer text={answer.text} marks={answer.marks} />
        <div className="practice-verdict">
          <div>
            <OutOf value={answer.score} total={10} />
            {gained > 0 && <p className="practice-gain">{gained} more than the first try</p>}
          </div>
          <p>{answer.verdict}</p>
          {answer.changed && <p><b>What changed:</b> {answer.changed}</p>}
        </div>
      </div>
    </div>
  )
}

function Practice({ job, user }) {
  return (
    <section className="practice" aria-labelledby="practice-title">
      <div className="practice-inner">
        <div className="practice-head">
          <h2 className="display-1" id="practice-title">Then answer it out loud, and see what to fix</h2>
          <p className="lead">A mock interview asks, listens and marks your exact words: what to keep, what’s too vague, and what to cut.</p>
        </div>
        <Attempts key={job.id} job={job} />
        <div className="practice-next">
          <Link className="btn btn-big" to={user ? '/app/mock' : '/register'}>Try a mock interview</Link>
          <p>Type or talk. The questions come from your own job post.</p>
        </div>
      </div>
    </section>
  )
}

export default function Landing() {
  const { user } = useAuth()
  const [jobId, setJobId] = useState(JOBS[0].id)
  const job = JOBS.find((item) => item.id === jobId)
  const start = user ? '/app' : '/register'
  const markSpot = useRef(null)
  const hero = useRef(null)

  return (
    <div className="landing">
      <a className="skip-link" href="#main">Skip to content</a>
      <Watermark spot={markSpot} />
      <div className="hero" ref={hero}>
        <Header start={start} user={user} />
        <main id="main" className="hero-main" tabIndex={-1}>
          <div className="hero-text">
            <h1>Answer it here first.</h1>
            <p className="lead">Paste the job post and your resume. You’ll get the interview questions that team is likely to ask, honest marks on your practice answers, and a plan for the days you have left.</p>
            <div className="actions">
              <Link className="btn btn-big" to={user ? '/app/new' : start}>Get my questions</Link>
            </div>
          </div>
          <div className="hero-side">
            <Choice label="Sample job" options={JOBS} value={jobId} onChange={setJobId} />
            <HeroDeck key={jobId} job={job} start={start} />
          </div>
        </main>
      </div>

      <FromThePost key={`post-${jobId}`} job={job} />
      <YourPost user={user} />
      <Practice job={job} user={user} />

      <section className="days" aria-labelledby="days-title">
        <Calendar>
          <h2 className="display-1" id="days-title">However many days you have</h2>
          <p className="lead">Give it the interview date and the plan is cut to fit. With less time, you get what matters most.</p>
        </Calendar>
      </section>

      <section className="extras" aria-labelledby="extras-title">
        <h2 className="display-2" id="extras-title">Also in every report</h2>
        <ul>{EXTRAS.map(({ title, text }) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ul>
      </section>

      <section className="faq" id="faq" aria-labelledby="faq-title">
        <div className="faq-head">
          <h2 className="display-2" id="faq-title">Common questions</h2>
          <p className="lead">About your resume, your voice, and the jobs it works for.</p>
          <div className="faq-mark" ref={markSpot} aria-hidden="true"><QuestionMark parked={1} /></div>
        </div>
        <div className="faq-list">
          {FAQ.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}<ChevronDown size={24} aria-hidden="true" /></summary>
              <div><p>{answer}</p></div>
            </details>
          ))}
        </div>
      </section>

      <section className="closing">
        <h2 className="display-1">What are they going to ask you?</h2>
        <p className="lead">Paste the job post and add your resume. {user ? 'It’s free.' : 'It’s free with an account.'}</p>
        <Link className="btn btn-big" to={user ? '/app/new' : start}>Get my questions</Link>
      </section>

      <ToTop first={hero} />
      <footer className="foot"><Logo /><p>Made by <a href="https://github.com/rtjsh-dev">Rajesh Thapa</a></p></footer>
    </div>
  )
}
