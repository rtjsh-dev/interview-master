import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'

export default function ToTop({ first }) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setShown(!entry.isIntersecting))
    observer.observe(first.current)
    return () => observer.disconnect()
  }, [first])

  const goUp = () => {
    window.scrollTo(0, 0)
    // The button is about to disappear, so move focus to the top
    document.getElementById('main').focus({ preventScroll: true })
  }

  return (
    <div className={`to-top${shown ? ' is-shown' : ''}`}>
      <button type="button" aria-label="Back to top" onClick={goUp}><ArrowUp size={24} aria-hidden="true" /></button>
    </div>
  )
}
