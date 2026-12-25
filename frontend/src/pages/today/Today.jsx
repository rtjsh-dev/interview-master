import { useState } from 'react'
import { Link } from 'react-router'
import api, { errorMessage } from '../../lib/api.js'
import { daysUntil, formatDay, plural } from '../../lib/format.js'
import { useShuffle } from '../../lib/motion.js'
import { useFetch } from '../../lib/useFetch.js'
import QuestionCard from '../../ui/QuestionCard.jsx'
import { EmptyState, ErrorState, PageLoader } from '../../ui/basics.jsx'
import { Check } from '../../ui/forms.jsx'
import { Pile } from '../../ui/piles.jsx'
import { useToast } from '../../ui/toast.js'
import JobRows from '../jobs/JobRows.jsx'
import Activity from './Activity.jsx'
import MockTrend from './MockTrend.jsx'

// Long enough to see a task crossed out before the next one takes its place
const CROSS_OUT = 700

function Countdown({ job }) {
  const days = job.interviewDate ? daysUntil(job.interviewDate) : -1
  const name = <Link to={`/app/reports/${job._id}`}>{job.title}{job.company && ` at ${job.company}`}</Link>

  if (days < 0) return <h1 className="countdown"><span className="display-1">Next up</span> <span>{name}</span></h1>
  return (
    <h1 className="countdown">
      <strong>{days === 0 ? 'Today' : plural(days, 'day')}</strong>{' '}
      <span>{days === 0 ? 'is your interview for ' : 'until your interview for '}{name}, {formatDay(job.interviewDate, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
    </h1>
  )
}

/** The interview that's closest: how long is left, what's left to learn and where to start. */
function Next({ focus }) {
  const { report: job, questions } = focus
  const [first] = questions
  const base = `/app/reports/${job._id}`

  return (
    <section className="next" aria-label="Next interview">
      <div className="next-when">
        <Countdown job={job} />
        <div className="actions">
          <Link className="btn btn-big" to={`${base}/flashcards`}>Practice flashcards</Link>
          <Link className="btn btn-line btn-big" to={`/app/mock?report=${job._id}`}>Mock interview</Link>
        </div>
      </div>
      <div className="next-pile">
        <h2>{job.questionCount} questions</h2>
        <Pile counts={job.readiness} />
      </div>
      <div className="next-card">
        {first ? (
          <QuestionCard type={first.type} question={first.question} under={questions.length - 1}>
            <p>{first.confidence === 1 ? 'You marked this one shaky.' : first.confidence === 2 ? 'You’re nearly there with this one.' : 'You haven’t tried this one yet.'}</p>
            <Link className="btn" to={`${base}?tab=questions&open=${first.type}-${first.index}`}>Work on it</Link>
          </QuestionCard>
        ) : (
          <QuestionCard type="technical" tab="All done" question="Every question is marked ready">
            <p>A mock interview will tell you if that’s true.</p>
          </QuestionCard>
        )}
      </div>
    </section>
  )
}

function Task({ item, onDone }) {
  const [done, setDone] = useState(false)

  const onChange = () => {
    if (done) return
    setDone(true)
    onDone(item)
  }

  return <li data-key={`${item.planIndex}-${item.taskIndex}`}><Check checked={done} onChange={onChange}>{item.task}<small>Day {item.day}: {item.focus}</small></Check></li>
}

function Tasks({ tasks, onDone }) {
  const { list } = useShuffle()
  return <ul className="tasks" ref={list}>{tasks.map((item) => <Task key={`${item.planIndex}-${item.taskIndex}`} item={item} onDone={onDone} />)}</ul>
}

export default function Today() {
  const toast = useToast()
  const { data, error, loading, reload, setData } = useFetch('/dashboard')

  if (loading) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const { reports: jobs, focus, streak, activity, mocks } = data
  if (!jobs.length) {
    return (
      <EmptyState heading="h1" title="Which interview is it?" action={<Link className="btn btn-big" to="/app/new">Add your first job</Link>}>
        Paste the job post and add your resume. In under a minute you’ll have questions to practice and a plan for the days you have left.
      </EmptyState>
    )
  }

  const onTaskDone = async ({ planIndex, taskIndex }) => {
    const crossedOut = new Promise((resolve) => { setTimeout(resolve, CROSS_OUT) })
    try {
      await api.patch(`/interview/report/${focus.report._id}/task`, { planIndex, taskIndex, done: true })
      const response = await api.get('/dashboard')
      await crossedOut
      setData(response.data.data)
    } catch (failure) {
      toast(errorMessage(failure), 'error')
      reload()
    }
  }

  return (
    <div className="today">
      {focus ? <Next focus={focus} /> : (
        <section className="next is-quiet"><h1 className="display-1">Nothing coming up</h1><p className="lead">Every job is closed or has an offer.</p></section>
      )}

      {focus && (
        <section className="today-plan">
          <div className="section-head"><h2>Next on your plan</h2><Link to={`/app/reports/${focus.report._id}?tab=plan`}>Whole plan</Link></div>
          {focus.tasks.length ? <Tasks tasks={focus.tasks} onDone={onTaskDone} /> : <p className="lead">Every task is done.</p>}
        </section>
      )}

      <section className="today-trend">
        <div className="section-head"><h2>Mock interview scores</h2></div>
        <MockTrend mocks={mocks} />
      </section>

      <section className="today-activity">
        <div className="section-head"><h2>{streak ? `${plural(streak, 'day')} in a row` : 'Your practice'}</h2></div>
        <Activity activity={activity} />
      </section>

      <section className="today-jobs">
        <div className="section-head"><h2>Jobs</h2>{jobs.length > 4 && <Link to="/app/reports">All {jobs.length}</Link>}</div>
        <JobRows jobs={jobs.slice(0, 4)} />
      </section>
    </div>
  )
}
