import { questionType } from '../lib/format.js'

const sizeOf = (text) => {
  if (text.length <= 40) return 'xl'
  if (text.length <= 80) return 'l'
  return text.length <= 130 ? 'm' : 's'
}

const canTilt = () => matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches

const tilt = (event) => {
  if (event.buttons || !canTilt()) return
  const card = event.currentTarget
  const { left, top, width, height } = card.getBoundingClientRect()
  const across = (event.clientX - left) / width - .5
  const down = (event.clientY - top) / height - .5
  card.style.transform = `perspective(1000px) rotateX(${down * -7}deg) rotateY(${across * 9}deg)`
}

const settle = (event) => { event.currentTarget.style.transform = '' }

/**
 * One interview question on a tabbed card, like a divider in a card file. The tab names the kind of
 * question and sits in a different place for each kind. `under` is how many cards show beneath it.
 * The card tips toward the pointer, unless it's `still` because there's something on it to fill in.
 * `side` is 'front' or 'back' once a flashcard has been turned over.
 */
export default function QuestionCard({ type, tab = questionType(type), question, under = 0, still = false, side, as: Heading = 'h2', children }) {
  return (
    <article className={`qcard is-${type}`} data-side={side} {...(!still && { onPointerMove: tilt, onPointerLeave: settle, onPointerDown: settle })}>
      {Array.from({ length: Math.min(under, 2) }, (_, index) => <i key={index} className={`qcard-under is-under-${index + 1}`} aria-hidden="true" />)}
      <div className="qcard-face">
        <p className="qcard-tab">{tab}</p>
        <Heading className={`qcard-question is-${sizeOf(question)}`}>{question}</Heading>
        {children}
      </div>
    </article>
  )
}
