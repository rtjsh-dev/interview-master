import { useLayoutEffect, useRef } from 'react'
import { calm, whenSeen } from '../lib/motion.js'

const DURATION = 800

/** A number that counts up once it's in view. The real one is always there for screen readers, and holds the width. */
export default function CountUp({ value }) {
  const shown = useRef(null)

  useLayoutEffect(() => {
    if (calm()) return undefined
    const node = shown.current
    let frame = 0
    let start = 0
    const step = (now) => {
      start ||= now
      const through = Math.min((now - start) / DURATION, 1)
      node.textContent = Math.round(value * (1 - (1 - through) ** 3))
      if (through < 1) frame = requestAnimationFrame(step)
    }
    node.textContent = 0
    const stopWaiting = whenSeen(node, () => { frame = requestAnimationFrame(step) })
    return () => {
      stopWaiting()
      cancelAnimationFrame(frame)
    }
  }, [value])

  return <span className="count"><span>{value}</span><span ref={shown} aria-hidden="true">{value}</span></span>
}
