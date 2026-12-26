import { useEffect, useRef } from 'react'
import { calm } from '../lib/motion.js'

// The mark is a stack of flat slices set apart in depth. Slices near the front and back are thinner,
// which rounds its edges, so it reads as solid when it turns.
const SLICES = Array.from({ length: 17 }, (_, index) => {
  const depth = (index / 16) * 2 - 1
  return { depth, thickness: (1 - (Math.abs(depth) * .97) ** 2.3) ** .45, shade: index / 16 }
})

// Standing still in its spot
const STANDING = { rise: 0, nod: 6, turn: -24, lean: 6 }

const swing = (screens) => ({
  rise: 11 * Math.sin(screens * 1.3),
  nod: 9 * Math.sin(screens * 1.1),
  turn: -30 * Math.cos(screens * 1.6),
  lean: 7 * Math.sin(screens * .9),
})
const mix = (from, to, amount) => from + (to - from) * amount
const pose = (screens, parked = 0) => {
  const free = swing(screens)
  const [rise, nod, turn, lean] = Object.keys(STANDING).map((key) => mix(free[key], STANDING[key], parked))
  return `translateY(${rise}vh) rotateX(${nod}deg) rotateY(${turn}deg) rotateZ(${lean}deg)`
}

const clamp = (value) => Math.min(1, Math.max(0, value))
const smooth = (value) => value * value * (3 - 2 * value)

/** How far the mark should have moved to its spot, from 0 to 1, going by where the spot's section is in the window. */
function parking(spot) {
  // The spot isn't shown on narrow screens
  if (!spot?.offsetHeight) return 0
  const screen = window.innerHeight
  const { top, bottom } = spot.closest('section').getBoundingClientRect()
  // On a tall screen the section may still be in view at the end of the page, and the mark has to be back by then
  const toGo = document.documentElement.scrollHeight - screen - window.scrollY
  const back = Math.max(screen * .1, bottom - toGo)
  return smooth(clamp((screen * .95 - top) / (screen * .5))) * smooth(clamp((bottom - back) / (screen * .35)))
}

/** The mark itself. With `parked` it stands as it does in its spot. */
export function QuestionMark({ ref, parked = 0 }) {
  return (
    <div className="watermark-mark" ref={ref} style={{ transform: pose(0, parked) }}>
      {SLICES.map(({ depth, thickness, shade }) => (
        <svg key={depth} viewBox="0 0 200 280" style={{ '--depth': depth, '--shade': `${shade * 100}%` }}>
          <path d="M52 88a48 48 0 1 1 76 39C108 142 100 152 100 178" strokeWidth={40 * thickness} />
          <circle cx="100" cy="240" r={23 * thickness} />
        </svg>
      ))}
    </div>
  )
}

/**
 * A large question mark behind the page. It turns, rises and sinks as the page scrolls, easing to a stop.
 * Give it a `spot`, a ref to a place in one of the sections, and it shrinks into that place while the section
 * is being read, then comes back out. For people who prefer less movement it fades between the two instead.
 */
export default function Watermark({ spot }) {
  const root = useRef(null)
  const mark = useRef(null)

  useEffect(() => {
    const place = spot?.current
    const still = calm()
    let at = window.scrollY
    let parked = parking(place)
    let before = 0
    let frame = 0

    const draw = () => {
      mark.current.style.transform = pose(at / window.innerHeight, parked)
      if (!place) return
      const { style, offsetWidth, offsetHeight } = root.current
      const to = place.getBoundingClientRect()
      const x = (to.left + to.width / 2 - offsetWidth / 2) * parked
      const y = (to.top + to.height / 2 - offsetHeight / 2) * parked
      style.transform = parked ? `translate(${x}px, ${y}px) scale(${mix(1, to.height / mark.current.offsetHeight, parked)})` : ''
      style.setProperty('--parked', parked)
    }
    const step = (now) => {
      const ease = 1 - Math.exp(-Math.min(now - before, 50) / 160)
      const scrollLeft = window.scrollY - at
      const parkLeft = parking(place) - parked
      const settled = Math.abs(scrollLeft) < .3 && Math.abs(parkLeft) < .001
      at += settled ? scrollLeft : scrollLeft * ease
      parked += settled ? parkLeft : parkLeft * ease
      before = now
      draw()
      frame = settled ? 0 : requestAnimationFrame(step)
    }
    const update = () => {
      if (still) {
        root.current.classList.toggle('is-away', parking(place) > .5)
      } else if (!frame) {
        before = performance.now()
        frame = requestAnimationFrame(step)
      }
    }

    if (still) update()
    else draw()
    // Opening an answer or resizing the window moves the spot without scrolling
    const resized = new ResizeObserver(update)
    if (place) resized.observe(document.body)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      resized.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      cancelAnimationFrame(frame)
    }
  }, [spot])

  return (
    <div className="watermark" ref={root} aria-hidden="true">
      <div className="watermark-float">
        <QuestionMark ref={mark} />
      </div>
    </div>
  )
}
