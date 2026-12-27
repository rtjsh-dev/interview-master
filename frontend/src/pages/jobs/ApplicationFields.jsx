import { STATUSES, today } from '../../lib/format.js'
import { Field } from '../../ui/forms.jsx'

// Shared by "Add application" and "Edit details"
export default function ApplicationFields({ form, bind, showInterview, interviewHint }) {
  return (
    <>
      <div className="field-row">
        <Field label="Job title" id="title"><input type="text" required pattern=".*\S.*" maxLength={120} {...bind('title')} /></Field>
        <Field label="Company" id="company"><input type="text" maxLength={120} {...bind('company')} /></Field>
      </div>
      <div className="field-row">
        <Field label="Stage" id="status">
          <select {...bind('status')}>
            {STATUSES.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}
          </select>
        </Field>
        {form.status !== 'saved' && <Field label="Date applied" id="appliedDate"><input type="date" max={today()} {...bind('appliedDate')} /></Field>}
      </div>
      <Field label="Job link (optional)" id="jobUrl"><input type="url" placeholder="https://" pattern="https?://.*" maxLength={2000} {...bind('jobUrl')} /></Field>
      {showInterview && (
        <>
          <div className="field-row">
            <Field label="Interview date (optional)" id="interviewDate"><input type="date" {...bind('interviewDate')} /></Field>
            <Field label="Interview time (optional)" id="interviewTime"><input type="time" disabled={!form.interviewDate} {...bind('interviewTime')} /></Field>
          </div>
          {interviewHint && <p className="hint">{interviewHint}</p>}
        </>
      )}
    </>
  )
}
