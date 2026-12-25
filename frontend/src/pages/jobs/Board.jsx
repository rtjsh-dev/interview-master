import { useState } from 'react'
import { Link } from 'react-router'
import { interviewCountdown, STATUSES } from '../../lib/format.js'
import { useShuffle } from '../../lib/motion.js'
import { Strip } from '../../ui/piles.jsx'

/** Jobs by stage. Drag one across, or change its stage from the menu on it. */
export default function Board({ jobs, onMove }) {
  const [dragged, setDragged] = useState(null)
  const [over, setOver] = useState(null)
  const { list, forget } = useShuffle()

  return (
    <div className="board" ref={list}>
      {STATUSES.map(({ id, label }) => {
        const column = jobs.filter((job) => job.status === id)
        return (
          <section
            key={id}
            className={over === id ? 'is-over' : ''}
            aria-label={label}
            // Without this, a drop just as the pointer crosses a ticket's edge is refused
            onDragEnter={(event) => event.preventDefault()}
            onDragOver={(event) => {
              event.preventDefault()
              event.dataTransfer.dropEffect = 'move'
              setOver(id)
            }}
            onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget) && setOver(null)}
            onDrop={(event) => {
              event.preventDefault()
              setOver(null)
              if (!dragged || dragged.status === id) return
              // It was carried here by hand, so it doesn't make the trip again
              forget(dragged._id)
              onMove(dragged, id)
            }}
          >
            <h2>{label} <span>{column.length}</span></h2>
            <ul>
              {column.map((job) => (
                <li
                  key={job._id}
                  data-key={job._id}
                  className={`ticket${dragged?._id === job._id ? ' is-dragged' : ''}`}
                  draggable
                  onDragStart={(event) => {
                    // Some browsers only start a drag that carries data
                    event.dataTransfer.setData('text/plain', job.title)
                    event.dataTransfer.effectAllowed = 'move'
                    setDragged(job)
                  }}
                  onDragEnd={() => {
                    setDragged(null)
                    setOver(null)
                  }}
                >
                  <Link to={`/app/reports/${job._id}`} draggable={false}>{job.title}</Link>
                  {job.company && <p>{job.company}</p>}
                  {job.interviewDate && <p>{interviewCountdown(job.interviewDate)}</p>}
                  <Strip counts={job.readiness} />
                  <select aria-label={`Stage of ${job.title}`} value={job.status} onChange={(event) => onMove(job, event.target.value)}>
                    {STATUSES.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}
                  </select>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
