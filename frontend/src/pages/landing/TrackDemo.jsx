import { useState } from 'react'
import { Link } from 'react-router'
import { STATUSES } from '../../lib/format.js'
import Board from '../jobs/Board.jsx'
import { TRACKED } from './samples.js'

export default function TrackDemo({ user }) {
  const [jobs, setJobs] = useState(TRACKED)
  const [title, setTitle] = useState('')
  const [company, setCompany] = useState('')
  const [said, setSaid] = useState('')

  const onMove = (job, status) => {
    setJobs((current) => current.map((item) => item._id === job._id ? { ...item, status } : item))
    setSaid(`${job.title} moved to ${STATUSES.find((item) => item.id === status).label}.`)
  }

  const onAdd = (event) => {
    event.preventDefault()
    if (!title.trim()) return
    setJobs((current) => [{ _id: `added-${current.length}`, title: title.trim(), company: company.trim(), status: 'applied' }, ...current])
    setSaid(`${title.trim()} added to Applied.`)
    setTitle('')
    setCompany('')
  }

  return (
    <section className="track" aria-labelledby="track-title">
      <h2 className="display-1" id="track-title">Keep every application in one place</h2>
      <p className="lead">Log a job you’ve applied to, with its link and interview time. No resume needed. Try it here: add one, then drag it as it moves.</p>
      <form className="track-add" onSubmit={onAdd}>
        <input aria-label="Job title" placeholder="Job title" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} />
        <input aria-label="Company" placeholder="Company" maxLength={120} value={company} onChange={(event) => setCompany(event.target.value)} />
        <button type="submit" className="btn">Add application</button>
      </form>
      <Board jobs={jobs} onMove={onMove} demo />
      <p className="sr-only" role="status">{said}</p>
      <div className="track-next">
        <Link className="btn btn-big" to={user ? '/app/reports?view=board' : '/register'}>Track your applications</Link>
        <p>This board is only a sample, so nothing you add here is saved.</p>
      </div>
    </section>
  )
}
