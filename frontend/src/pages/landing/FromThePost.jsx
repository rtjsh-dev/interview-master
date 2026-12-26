import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Banknote, CircleQuestionMark, Clock, MapPin } from 'lucide-react'
import { CONFIDENCE } from '../../lib/format.js'
import { whenSeen } from '../../lib/motion.js'
import QuestionCard from '../../ui/QuestionCard.jsx'
import { Level } from '../../ui/piles.jsx'

// How long a mouse rests on a line before it opens, so crossing the post on the way to the card opens nothing
const REST = 180

// Where the pen line meets the card, measured from the top of its tab
const BESIDE_QUESTION = 92

const LISTS = ['What you’ll do', 'What we’re looking for']

const wide = () => matchMedia('(min-width: 1000px)')
const watchWide = (onChange) => {
  const query = wide()
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** The words that give the question away, picked out of their line. */
function Line({ line, clue }) {
  const [before, after] = line.split(clue)
  return <span>{before}<mark>{clue}</mark>{after}</span>
}

/** The question behind a line, with ways to begin the answer and what the interviewer makes of the one picked. */
function Behind({ item, pick, onPick, next }) {
  const move = item.moves[pick]
  return (
    <QuestionCard type={item.type} question={item.question} as="h3" still>
      <div className="moves">
        <h4>{item.type === 'technical' ? 'What do you do first?' : 'How do you begin?'}</h4>
        <ul>
          {item.moves.map(({ text, level }, index) => (
            <li key={text}>
              <button type="button" className={index === pick ? `is-picked-${level}` : undefined} aria-pressed={index === pick} onClick={() => onPick(index)}>
                {text}{index === pick && <Level value={level} />}
              </button>
            </li>
          ))}
        </ul>
        <div aria-live="polite">
          {move && (
            <div className="moves-read" key={pick}>
              <h4>What the interviewer thinks</h4>
              <p className="moves-note"><span className="sr-only">{CONFIDENCE[move.level]}. </span>{move.note}</p>
              <p><b>To answer it well:</b> {item.how}</p>
            </div>
          )}
        </div>
        {move && next}
      </div>
    </QuestionCard>
  )
}

/** Draws a pen line from the open clue, under the rest of its line, to the card. */
function usePenLine(open, isWide) {
  const box = useRef(null)
  const pen = useRef(null)

  useLayoutEffect(() => {
    if (!isWide) return
    const draw = () => {
      const from = box.current.getBoundingClientRect()
      const clue = [...box.current.querySelector('[aria-expanded="true"] mark').getClientRects()].at(-1)
      const edge = box.current.querySelector('.ad').getBoundingClientRect().right - from.left
      const card = box.current.querySelector('.xray-card').getBoundingClientRect()
      const [x, y] = [clue.right - from.left, clue.bottom - from.top]
      const [toX, toY] = [card.left - from.left, card.top - from.top + BESIDE_QUESTION]
      const bend = (toX - edge) * .75
      pen.current.setAttribute('d', `M${x} ${y} H${edge} C${edge + bend} ${y} ${toX - bend} ${toY} ${toX} ${toY}`)
    }
    const resizing = new ResizeObserver(draw)
    draw()
    resizing.observe(box.current)
    resizing.observe(box.current.querySelector('.ad'))
    return () => resizing.disconnect()
  }, [open, isWide])

  return { box, pen }
}

/** A job ad with the questions hiding in it. Open a line and it leads to its question. */
export default function FromThePost({ job }) {
  const { ad, post } = job
  const [open, setOpen] = useState(0)
  const [picks, setPicks] = useState({})
  const [seen, setSeen] = useState(false)
  const isWide = useSyncExternalStore(watchWide, () => wide().matches, () => true)
  const { box, pen } = usePenLine(open, isWide)
  const resting = useRef(0)
  const pressed = useRef(null)

  const left = post.findIndex((_, index) => picks[index] === undefined)
  const ready = post.filter((item, index) => item.moves[picks[index]]?.level === 3).length

  useEffect(() => whenSeen(box.current.querySelector('mark'), () => setSeen(true)), [box])
  useEffect(() => () => clearTimeout(resting.current), [])

  // On a phone the card opens under its line while another one closes above. Keep the line under the finger.
  useLayoutEffect(() => {
    if (!pressed.current) return
    const { line, top } = pressed.current
    pressed.current = null
    window.scrollBy({ top: line.getBoundingClientRect().top - top, behavior: 'instant' })
  }, [open])

  const show = (index) => {
    clearTimeout(resting.current)
    if (index === open) return
    if (!isWide) {
      const line = box.current.querySelectorAll('.ad-line')[index]
      pressed.current = { line, top: line.getBoundingClientRect().top }
    }
    setSeen(true)
    setOpen(index)
  }

  const goOn = () => {
    show(left)
    const line = box.current.querySelectorAll('.ad-line')[left]
    line.focus({ preventScroll: true })
    // After the card has moved to its new line
    if (!isWide) requestAnimationFrame(() => line.scrollIntoView({ block: 'start' }))
  }

  const card = (
    <Behind
      key={open}
      item={post[open]}
      pick={picks[open]}
      onPick={(pick) => setPicks({ ...picks, [open]: pick })}
      next={left < 0
        ? <p className="moves-done"><strong>{ready} of {post.length} ready.</strong> <a href="#your-post">Now try your own job post</a></p>
        : <button type="button" className="btn" onClick={goOn}>Find the next one</button>}
    />
  )

  return (
    <section className="post" id="post" aria-labelledby="post-title">
      <div className="post-head">
        <h2 className="display-1" id="post-title">The questions are already in the job post</h2>
        <p className="lead">There are four hiding in this one. Pick an underlined part to see what they’ll ask, then choose how you’d answer.</p>
      </div>

      <div className={`xray${seen ? ' is-seen' : ''}`} ref={box}>
        <article className="ad" aria-label="Sample job post">
          <header>
            <span className="ad-logo" aria-hidden="true">{ad.company[0]}</span>
            <div><h3>{job.label}</h3><p>{ad.company}</p></div>
            <p className="ad-posted">{ad.posted}</p>
          </header>
          <ul className="ad-facts">
            <li><MapPin size={20} aria-hidden="true" />{ad.place}</li>
            <li><Banknote size={20} aria-hidden="true" />{ad.pay}</li>
            <li><Clock size={20} aria-hidden="true" />{ad.terms}</li>
          </ul>
          <p className="ad-about">{ad.about}</p>
          {LISTS.map((title, list) => (
            <div className="ad-list" key={title}>
              <h4>{title}</h4>
              <ul>
                {post.map((item, index) => Math.floor(index / 2) === list && (
                  <li key={item.line}>
                    <button
                      type="button"
                      className={`ad-line${index in picks ? ` is-level-${item.moves[picks[index]].level}` : ''}`}
                      aria-expanded={index === open}
                      onClick={() => show(index)}
                      onPointerEnter={(event) => {
                        if (event.pointerType === 'mouse' && isWide) resting.current = setTimeout(show, REST, index)
                      }}
                      onPointerLeave={() => clearTimeout(resting.current)}
                    >
                      {index in picks ? <Level value={item.moves[picks[index]].level} /> : <CircleQuestionMark size={22} aria-hidden="true" />}
                      <Line {...item} />
                    </button>
                    {!isWide && index === open && card}
                  </li>
                ))}
                {ad.more[list].map((line) => <li className="ad-plain" key={line}>{line}</li>)}
              </ul>
            </div>
          ))}
        </article>
        {isWide && (
          <>
            <svg className="xray-pen" aria-hidden="true"><path key={open} ref={pen} pathLength="1" /></svg>
            <div className="xray-card">{card}</div>
          </>
        )}
      </div>
    </section>
  )
}
