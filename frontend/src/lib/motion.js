import { useLayoutEffect, useRef } from 'react'

const EASE = 'cubic-bezier(.2, .8, .2, 1)'

/** Whether the person asked their device for less movement. The stylesheets check this for themselves. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Runs `onSeen` once, when `element` has scrolled a little way into view. Returns a function that stops waiting. */
export function whenSeen(element, onSeen) {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    observer.disconnect()
    onSeen()
  }, { rootMargin: '0px 0px -10% 0px' })
  observer.observe(element)
  return () => observer.disconnect()
}

/** Puts the box of the item matching `selector` on its container, for `.glide` to draw a highlight there. */
function place(box, selector, canGlide) {
  const item = box.querySelector(selector)
  const wasPlaced = 'placed' in box.dataset
  box.toggleAttribute('data-placed', Boolean(item))
  if (!item) return

  // Offsets, not getBoundingClientRect, because the container itself can be tilted or on the move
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

/** One highlight that slides to whichever item is selected. Give the ref to an element with the class `glide`. */
export function useGlide(selector, value) {
  const box = useRef(null)

  useLayoutEffect(() => place(box.current, selector, true), [selector, value])

  // A resize or a late font moves the items, and then the highlight just follows. A layout effect stops
  // watching before the page goes, where a plain effect could be told of one last resize with nothing left.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => place(box.current, selector, false))
    for (const element of [box.current, ...box.current.children]) observer.observe(element)
    return () => observer.disconnect()
  }, [selector])

  return box
}

/**
 * Slides the items of a list to their new places when it's sorted, filtered or changed. Give `list` to
 * the container, and `data-key` to each item. After `forget(key)` an item appears in its new place
 * instead of travelling there.
 */
export function useShuffle() {
  const list = useRef(null)
  const last = useRef(null)

  useLayoutEffect(() => {
    const box = list.current
    // Hidden, for example behind the open question on a phone. It comes back as it was.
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
        // Interrupted halfway, it carries on from where it was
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
