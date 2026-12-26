import { useLayoutEffect, useRef } from 'react'

const EASE = 'cubic-bezier(.2, .8, .2, 1)'

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Calls onSeen once when the element scrolls into view
export function whenSeen(element, onSeen) {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    observer.disconnect()
    onSeen()
  }, { rootMargin: '0px 0px -10% 0px' })
  observer.observe(element)
  return () => observer.disconnect()
}

// Saves the item's position as CSS variables for .glide
function place(box, selector, canGlide) {
  const item = box.querySelector(selector)
  const wasPlaced = 'placed' in box.dataset
  box.toggleAttribute('data-placed', Boolean(item))
  if (!item) return

  // getBoundingClientRect is wrong while the container is tilted or moving
  let x = 0
  let y = 0
  for (let node = item; node && node !== box; node = node.offsetParent) {
    x += node.offsetLeft
    y += node.offsetTop
  }
  box.toggleAttribute('data-glide', canGlide && wasPlaced)
  box.style.setProperty('--x', `${x}px`)
  box.style.setProperty('--y', `${y}px`)
  box.style.setProperty('--w', `${item.offsetWidth}px`)
  box.style.setProperty('--h', `${item.offsetHeight}px`)
}

// Slides one highlight to the selected item. The container needs the glide class.
export function useGlide(selector, value) {
  const box = useRef(null)

  useLayoutEffect(() => place(box.current, selector, true), [selector, value])

  // Follow resizes and late fonts. It has to be a layout effect: useEffect cleaned up too late and threw an error.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => place(box.current, selector, false))
    for (const element of [box.current, ...box.current.children]) observer.observe(element)
    return () => observer.disconnect()
  }, [selector])

  return box
}

// Animates list items when their order changes. Each item needs a data-key.
// forget(key) skips the animation for one item.
export function useShuffle() {
  const list = useRef(null)
  const last = useRef(null)

  useLayoutEffect(() => {
    const box = list.current
    // The list is hidden, e.g. behind the open question on mobile
    if (box && !box.offsetParent) return
    const width = box?.offsetWidth
    const before = last.current?.width === width && !calm() ? last.current.places : null
    const places = new Map()

    for (const item of box?.querySelectorAll('[data-key]') ?? []) {
      const { key } = item.dataset
      const x = item.offsetLeft - box.offsetLeft
      const y = item.offsetTop - box.offsetTop
      const old = before?.get(key)
      let run = old?.run

      if (before && !old) {
        run = item.animate({ opacity: [0, 1], scale: [.97, 1] }, { duration: 220, easing: EASE })
      } else if (old && (old.x !== x || old.y !== y)) {
        // If interrupted, continue from where it is now
        const now = run?.playState === 'running' ? new DOMMatrix(getComputedStyle(item).transform) : { e: 0, f: 0 }
        run?.cancel()
        run = item.animate(
          { transform: [`translate(${old.x - x + now.e}px, ${old.y - y + now.f}px)`, 'none'] },
          { duration: 340, easing: EASE }
        )
      }
      places.set(key, { x, y, run })
    }
    last.current = { width, places }
  })

  return { list, forget: (key) => last.current?.places.delete(key) }
}
