import { useState } from 'react'
import { planFor } from './samples.js'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const CELLS = 21
// Thursday of the third week, which leaves room for the longest plan
const INTERVIEW = 17

/** Three weeks with the interview at the end. The plan fills whatever days there are. Its heading goes beside the slider. */
export default function Calendar({ children }) {
  const [days, setDays] = useState(7)
  const plan = planFor(days)

  return (
    <div className="calendar">
      <div className="calendar-top">
        <div>{children}</div>
        <div className="calendar-control">
          <label htmlFor="days">My interview is in <output htmlFor="days">{days} {days === 1 ? 'day' : 'days'}</output></label>
          <input id="days" type="range" min={1} max={14} value={days} style={{ '--at': `${((days - 1) / 13) * 100}%` }} onChange={(event) => setDays(Number(event.target.value))} />
        </div>
      </div>
      <div className="calendar-weekdays" aria-hidden="true">{WEEKDAYS.map((name) => <span key={name}>{name}</span>)}</div>
      <ol className="calendar-days">
        {Array.from({ length: CELLS }, (_, cell) => {
          const at = cell - (INTERVIEW - days)
          if (cell === INTERVIEW) return <li key={cell} className="is-interview"><strong>Interview</strong></li>
          if (at < 0 || cell > INTERVIEW) return <li key={cell} className="is-blank" aria-hidden="true" />
          return <li key={cell} className="is-planned"><span>Day {at + 1}</span><strong>{plan[at]}</strong></li>
        })}
      </ol>
    </div>
  )
}
