import { formatDay, shiftDay, today } from '../../lib/format.js'
import { Check } from '../../ui/forms.jsx'

export default function Plan({ report, saveTask }) {
  const plan = report.preparationPlan
  const total = plan.reduce((sum, day) => sum + day.tasks.length, 0)
  const done = plan.reduce((sum, day) => sum + (day.doneTasks?.length || 0), 0)
  // With an interview date, the last day of the plan is the day before it.
  const dateOf = (index) => report.interviewDate && shiftDay(report.interviewDate, index - plan.length)

  return (
    <div className="plan">
      <div className="plan-total">
        <h2>{done} of {total} tasks done</h2>
        <div className="meter" aria-hidden="true"><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
      </div>
      <ol>
        {plan.map((day, planIndex) => {
          const date = dateOf(planIndex)
          const isToday = date === today()
          const finished = day.tasks.length > 0 && day.tasks.every((_, index) => day.doneTasks?.includes(index))
          return (
            <li key={`${day.day}-${day.focus}`} className={finished ? 'is-finished' : isToday ? 'is-today' : ''}>
              <div className="plan-day"><strong>{day.day}</strong><span>{finished ? 'Done' : isToday ? 'Today' : date ? formatDay(date) : 'Day'}</span></div>
              <div>
                <h3>{day.focus}</h3>
                <ul className="tasks">
                  {day.tasks.map((task, taskIndex) => (
                    <li key={`${task}-${taskIndex}`}><Check checked={Boolean(day.doneTasks?.includes(taskIndex))} onChange={(checked) => saveTask(planIndex, taskIndex, checked)}>{task}</Check></li>
                  ))}
                </ul>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
