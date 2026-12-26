import { useRef, useState } from 'react'
import { CONFIDENCE } from '../lib/format.js'

const THROW = 110
// A quick flick counts before that distance. In pixels per millisecond.
const FLICK = .55
const LEAN = 40
// Less movement than this is a click
const STILL = 6

/**
 * The top of a pile of cards. Dragging the card left marks it shaky, and right marks it ready. The same
 * choices are always available as buttons, so dragging is never the only way.
 *
 * `last` is the card that was just sorted, as `{ card, level, from }`. It's shown leaving.
 * `onTap` runs when the card is clicked rather than dragged.
 */
export default function Deck({ card, last, turn, onSort, onTap, canDrag = true, children }) {
  const [offset, setOffset] = useState(null)
  const start = useRef({ x: 0, y: 0 })
  const pace = useRef({ x: 0, time: 0, speed: 0 })
  const leaning = offset === null || Math.abs(offset) < LEAN ? 0 : offset < 0 ? 1 : 3

  const onPointerDown = (event) => {
    if (!canDrag || event.button !== 0 || event.target.closest('button, a, summary')) return
    start.current = { x: event.clientX, y: event.clientY }
    pace.current = { x: event.clientX, time: event.timeStamp, speed: 0 }
    event.currentTarget.setPointerCapture(event.pointerId)
    setOffset(0)
  }

  const onPointerMove = (event) => {
    if (offset === null) return
    const { x, time } = pace.current
    if (event.timeStamp > time) pace.current = { x: event.clientX, time: event.timeStamp, speed: (event.clientX - x) / (event.timeStamp - time) }
    setOffset(event.clientX - start.current.x)
  }

  const onPointerUp = (event) => {
    if (offset === null) return
    const { time, speed } = pace.current
    // Still moving, and the same way it's leaning
    const flicked = leaning > 0 && event.timeStamp - time < 80 && speed * Math.sign(offset) > FLICK
    if (flicked || Math.abs(offset) >= THROW) onSort(offset < 0 ? 1 : 3, offset)
    else if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) < STILL) onTap?.()
    setOffset(null)
  }

  return (
    <div className="deck">
      {last && (
        <div key={`gone-${turn}`} className={`deck-gone is-to-${last.level}`} style={{ '--from': `${last.from}px`, '--tilt': `${last.from / 28}deg` }} aria-hidden="true" inert>
          {children(last.card, true)}
        </div>
      )}
      <div
        key={`top-${turn}`}
        className={`deck-top${offset === null ? '' : ' is-held'}${canDrag ? ' can-drag' : ''}${onTap ? ' can-tap' : ''}${turn ? ' is-next' : ''}`}
        style={offset ? { transform: `translateX(${offset}px) rotate(${offset / 28}deg)` } : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setOffset(null)}
      >
        {children(card, false)}
        {leaning > 0 && <span className={`deck-lean is-to-${leaning}`} aria-hidden="true">{CONFIDENCE[leaning]}</span>}
      </div>
    </div>
  )
}
