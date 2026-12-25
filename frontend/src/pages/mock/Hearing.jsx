import { useEffect, useRef } from 'react'
import { calm } from '../../lib/motion.js'

// Where each bar listens, as a share of the way up from the lowest sounds. A voice sits near the bottom.
const BANDS = [.02, .04, .07, .11, .16]
const QUIET = .12

/** Bars that follow the microphone, so it's plain that it can hear you. */
export default function Hearing({ stream }) {
  const bars = useRef(null)

  useEffect(() => {
    if (calm() || !window.AudioContext) return undefined
    const context = new AudioContext()
    const analyser = context.createAnalyser()
    analyser.fftSize = 512
    analyser.smoothingTimeConstant = .7
    context.createMediaStreamSource(stream).connect(analyser)

    const heard = new Uint8Array(analyser.frequencyBinCount)
    let frame = 0
    const step = () => {
      analyser.getByteFrequencyData(heard)
      BANDS.forEach((band, index) => {
        const level = heard[Math.round(band * heard.length)] / 255
        bars.current.children[index].style.transform = `scaleY(${Math.max(QUIET, level)})`
      })
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      context.close()
    }
  }, [stream])

  return <span ref={bars} aria-hidden="true">{BANDS.map((band) => <i key={band} />)}</span>
}
