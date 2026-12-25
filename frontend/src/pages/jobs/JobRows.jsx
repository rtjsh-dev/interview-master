import { Link } from 'react-router'
import { formatDate, interviewCountdown, STATUSES } from '../../lib/format.js'
import { useShuffle } from '../../lib/motion.js'
import { Strip } from '../../ui/piles.jsx'

/** One row per job: what it is, its pile of questions, where it stands and how well you match. */
export default function JobRows({ jobs }) {
  const { list } = useShuffle()
  return (
    <ul className="job-rows" ref={list}>
      {jobs.map((job) => (
        <li key={job._id} data-key={job._id}>
          <Link to={`/app/reports/${job._id}`}>
            <span className="job-name"><strong>{job.title}</strong><span>{job.company || `Added ${formatDate(job.createdAt)}`}</span></span>
            <span className="job-pile"><Strip counts={job.readiness} /><span>{job.readyCount} of {job.questionCount} ready</span></span>
            <span className="job-stage"><strong>{(STATUSES.find((item) => item.id === job.status) || STATUSES[0]).label}</strong><span>{interviewCountdown(job.interviewDate)}</span></span>
            <span className="job-match"><strong>{job.matchScore}%</strong><span>match</span></span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
