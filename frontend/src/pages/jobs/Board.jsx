import { useState } from 'react'
import { Link } from 'react-router'
import { interviewCountdown, STATUSES } from '../../lib/format.js'
import { useShuffle } from '../../lib/motion.js'
import { Strip } from '../../ui/piles.jsx'

// demo is the landing page sample: there is no job page to open
export default function Board({ jobs, onMove, demo }) {
  const Heading = demo ? 'h3' : 'h2'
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
            // Without this, dropping near the edge of a card gets rejected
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
              // Already dragged here, so skip the animation
              forget(dragged._id)
              onMove(dragged, id)
            }}
          >
            <Heading>{label} <span>{column.length}</span></Heading>
            <ul>
              {column.map((job) => (
                <li
                  key={job._id}
                  data-key={job._id}
                  className={`ticket${dragged?._id === job._id ? ' is-dragged' : ''}`}
                  draggable
                  onDragStart={(event) => {
                    // Some browsers won't start a drag without data
                    event.dataTransfer.setData('text/plain', job.title)
                    event.dataTransfer.effectAllowed = 'move'
                    setDragged(job)
                  }}
                  onDragEnd={() => {
                    setDragged(null)
                    setOver(null)
                  }}
                >
                  {demo ? <strong>{job.title}</strong> : <Link to={`/app/reports/${job._id}`} draggable={false}>{job.title}</Link>}
                  {job.company && <p>{job.company}</p>}
                  {job.interviewDate && <p>{interviewCountdown(job.interviewDate, job.interviewTime)}</p>}
                  {job.note && <p>{job.note}</p>}
                  {job.questionCount > 0 && <Strip counts={job.readiness} />}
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
