import { useState } from 'react'
import { formatDay, plural, shiftDay, today } from '../../lib/format.js'
import { ChartTable } from '../../ui/basics.jsx'

const DAYS = 84

const step = (count) => {
  if (!count) return 0
  if (count < 3) return 1
  if (count < 6) return 2
  return count < 10 ? 3 : 4
}

/** Twelve weeks of practice, one square a day. Darker squares mean more practice. */
export default function Activity({ activity }) {
  const [hovered, setHovered] = useState(null)
  const counts = new Map(activity.map((item) => [item.day, item.count]))
  const days = Array.from({ length: DAYS }, (_, index) => shiftDay(today(), index + 1 - DAYS))
  const practiced = days.filter((day) => counts.get(day)).reverse()

  return (
    <figure className="activity">
      <div className="activity-grid" role="img" aria-label={`${plural(practiced.length, 'active day')} in the last 12 weeks`} onPointerLeave={() => setHovered(null)}>
        {days.map((day) => <i key={day} className={`is-${step(counts.get(day))}`} onPointerEnter={() => setHovered(day)} />)}
      </div>
      <figcaption>
        <span>{hovered ? `${formatDay(hovered)}: ${plural(counts.get(hovered) || 0, 'thing')} practiced` : `${plural(practiced.length, 'active day')} in 12 weeks`}</span>
        <span className="activity-key" aria-hidden="true">Less{[0, 1, 2, 3, 4].map((level) => <i key={level} className={`is-${level}`} />)}More</span>
      </figcaption>
      {practiced.length > 0 && <ChartTable columns={['Day', 'Things practiced']} rows={practiced.map((day) => ({ key: day, cells: [formatDay(day), counts.get(day)] }))} />}
    </figure>
  )
}
