import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'

/** A button back to the top of the page. It's there once `first`, a ref to the opening section, has scrolled away. */
export default function ToTop({ first }) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setShown(!entry.isIntersecting))
    observer.observe(first.current)
    return () => observer.disconnect()
  }, [first])

  const goUp = () => {
    // Glides or jumps, depending on scroll-behavior in the stylesheet
    window.scrollTo(0, 0)
    // The button is about to go away, so anyone using a keyboard carries on from the top
    document.getElementById('main').focus({ preventScroll: true })
  }

  return (
    <div className={`to-top${shown ? ' is-shown' : ''}`}>
      <button type="button" aria-label="Back to top" onClick={goUp}><ArrowUp size={24} aria-hidden="true" /></button>
    </div>
  )
}
