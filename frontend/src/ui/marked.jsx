import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, CircleQuestionMark, Scissors } from 'lucide-react'
import { MARKS, markUp } from '../lib/marks.js'
import { whenSeen } from '../lib/motion.js'
import CountUp from './CountUp.jsx'

const ICONS = { strong: Check, vague: CircleQuestionMark, cut: Scissors }

/** A marked phrase. Its icon stays on the same line as its first word. */
function Phrase({ text, kind, order, starts }) {
  const Icon = ICONS[kind]
  const [first] = text.split(' ', 1)
  return (
    <mark className={`is-${kind}`} style={{ '--at': order }}>
      {starts ? <><span className="marked-start"><Icon aria-hidden="true" />{first}</span>{text.slice(first.length)}</> : text}
    </mark>
  )
}

function Note({ kind, note, order }) {
  const Icon = ICONS[kind]
  return <li className={`is-${kind}`} style={{ '--at': order }}><b><Icon aria-hidden="true" />{MARKS[kind]}</b><span className="sr-only">: </span><span>{note}</span></li>
}

/**
 * An answer with the interviewer's marks. Kept phrases are green, vague ones amber with a wavy line, cut ones red and struck
 * through. Each has an icon, which its note repeats.
 * The marks are drawn in reading order once the answer is in view, each with its note.
 */
export function MarkedAnswer({ text, marks = [] }) {
  const [seen, setSeen] = useState(false)
  const answer = useRef(null)

  useEffect(() => whenSeen(answer.current, () => setSeen(true)), [])

  return (
    <div ref={answer} className={`marked${marks.length ? ' has-notes' : ''}${seen ? ' is-seen' : ''}`}>
      {markUp(text, marks).map(({ from, parts, notes }) => (
        <div className="marked-line" key={from}>
          <p>
            {parts.map((part, index) => part.kind
              ? <Phrase key={index} {...part} />
              : <span key={index}>{part.text}</span>)}
          </p>
          {notes.length > 0 && (
            <ul>{notes.map((mark) => <Note key={mark.quote} {...mark} />)}</ul>
          )}
        </div>
      ))}
    </div>
  )
}

export function OutOf({ value, total }) {
  return <p className="out-of"><strong><CountUp value={value} /></strong><span>/{total}</span></p>
}

function Points({ title, icon: Icon, items }) {
  if (!items.length) return null
  return (
    <div>
      <h3>{title}</h3>
      <ul>{items.map((item) => <li key={item}><Icon size={20} aria-hidden="true" />{item}</li>)}</ul>
    </div>
  )
}

/** The score and coaching for one answer. */
export function Feedback({ feedback }) {
  return (
    <div className="feedback">
      <div className="feedback-verdict"><OutOf value={feedback.score} total={10} /><p>{feedback.verdict}</p></div>
      <div className="feedback-points">
        <Points title="What worked" icon={Check} items={feedback.strengths} />
        <Points title="What to change" icon={ArrowUpRight} items={feedback.improvements} />
      </div>
      {feedback.betterAnswer && (
        <details><summary>Show a stronger version</summary><p>{feedback.betterAnswer}</p></details>
      )}
    </div>
  )
}
