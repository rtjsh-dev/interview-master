import { useEffect, useRef, useState } from 'react'

// The mark is a stack of flat slices set apart in depth. Slices near the front and back are thinner,
// which rounds its edges, so it reads as solid when it turns.
const SLICES = Array.from({ length: 17 }, (_, index) => {
  const depth = (index / 16) * 2 - 1
  return { depth, thickness: (1 - (Math.abs(depth) * .97) ** 2.3) ** .45, shade: index / 16 }
})

const pose = (screens) => {
  const turn = -30 * Math.cos(screens * 1.6)
  const nod = 9 * Math.sin(screens * 1.1)
  const lean = 7 * Math.sin(screens * .9)
  const rise = 11 * Math.sin(screens * 1.3)
  return `translateY(${rise}vh) rotateX(${nod}deg) rotateY(${turn}deg) rotateZ(${lean}deg)`
}

/** The mark itself, standing at an angle. */
export function QuestionMark({ ref, turn = pose(0) }) {
  return (
    <div className="watermark-mark" ref={ref} style={{ transform: turn }}>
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
 * It's away while a section marked `data-plain` is in the middle of the window, where it would be cut off or in the way.
 */
export default function Watermark() {
  const mark = useRef(null)
  const [away, setAway] = useState(false)

  useEffect(() => {
    const covering = new Set()
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) covering[isIntersecting ? 'add' : 'delete'](target)
      setAway(covering.size > 0)
    }, { rootMargin: '-50% 0px -50% 0px' })
    for (const section of document.querySelectorAll('[data-plain]')) observer.observe(section)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    let at = window.scrollY
    let before = 0
    let frame = 0

    const step = (now) => {
      const left = window.scrollY - at
      const settled = Math.abs(left) < .3
      at += settled ? left : left * (1 - Math.exp(-Math.min(now - before, 50) / 160))
      before = now
      mark.current.style.transform = pose(at / window.innerHeight)
      frame = settled ? 0 : requestAnimationFrame(step)
    }
    const onScroll = () => {
      if (frame) return
      before = performance.now()
      frame = requestAnimationFrame(step)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className={`watermark${away ? ' is-away' : ''}`} aria-hidden="true">
      <div className="watermark-float">
        <QuestionMark ref={mark} />
      </div>
    </div>
  )
}
