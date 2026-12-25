import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ArrowLeft, Bookmark, Plus } from 'lucide-react'
import api, { errorMessage } from '../../lib/api.js'
import { CONFIDENCE, plural, questionType } from '../../lib/format.js'
import { useShuffle } from '../../lib/motion.js'
import { allQuestions } from '../../lib/questions.js'
import QuestionCard from '../../ui/QuestionCard.jsx'
import { Facts, Spinner } from '../../ui/basics.jsx'
import { Choice, Field } from '../../ui/forms.jsx'
import { Dialog } from '../../ui/overlays.jsx'
import { Level } from '../../ui/piles.jsx'
import { useToast } from '../../ui/toast.js'

const DIFFICULTY = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }

const TYPES = [
  { id: 'all', label: 'All' },
  { id: 'technical', label: 'Technical' },
  { id: 'behavioral', label: 'Behavioral' }
]

const STATES = [
  { id: 'any', label: 'Any progress', match: () => true },
  ...CONFIDENCE.map((label, level) => ({ id: String(level), label, match: (item) => item.confidence === level })),
  { id: 'bookmarked', label: 'Bookmarked', match: (item) => item.bookmarked }
]

const LEVELS = [1, 2, 3].map((level) => ({ id: level, label: CONFIDENCE[level], icon: <Level value={level} /> }))

/** The question being worked on, with everything you'd want beside it. */
function Open({ item, saveQuestion }) {
  const [note, setNote] = useState(item.note || '')
  const save = (changes) => saveQuestion(item.type, item.index, changes)

  return (
    <QuestionCard type={item.type} question={item.question} still>
      <div className="open-facts">
        <Facts items={[item.topic, DIFFICULTY[item.difficulty]]} />
        <button type="button" className="btn-icon" aria-pressed={Boolean(item.bookmarked)} aria-label="Bookmark" onClick={() => save({ bookmarked: !item.bookmarked })}><Bookmark size={22} /></button>
      </div>
      <dl>
        <div><dt>Why they ask</dt><dd>{item.intention}</dd></div>
        <div><dt>How to answer</dt><dd>{item.answer}</dd></div>
      </dl>
      <Field label="Your notes" id="note" hint="Saved when you click away.">
        <textarea
          rows={4}
          maxLength={3000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          onBlur={() => note.trim() !== (item.note || '') && save({ note: note.trim() })}
        />
      </Field>
      <Choice label="How ready are you?" showLabel options={LEVELS} value={item.confidence} onChange={(confidence) => save({ confidence })} />
    </QuestionCard>
  )
}

function AddDialog({ reportId, onAdded, onClose }) {
  const toast = useToast()
  const [type, setType] = useState('technical')
  const [topic, setTopic] = useState('')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const { data } = await api.post(`/interview/report/${reportId}/questions`, { type, topic })
      onAdded(data.data, type)
      toast(data.message)
      onClose()
    } catch (failure) {
      toast(errorMessage(failure), 'error')
      setBusy(false)
    }
  }

  return (
    <Dialog title="Add more questions" onClose={onClose}>
      <form className="stack" onSubmit={onSubmit}>
        <Choice label="Kind of question" showLabel options={TYPES.slice(1)} value={type} onChange={setType} />
        <Field label="Topic (optional)" id="topic" hint="For example: caching, conflict, system design.">
          <input type="text" maxLength={100} value={topic} onChange={(event) => setTopic(event.target.value)} />
        </Field>
        <div className="actions actions-end">
          <button className="btn" disabled={busy}>{busy && <Spinner />}{busy ? 'Writing questions' : 'Add 4 questions'}</button>
        </div>
      </form>
    </Dialog>
  )
}

/**
 * The list and, beside it, the open question. On a narrow screen only one of them shows, and the open
 * question is part of the address, so the browser's back button returns to the list.
 */
export default function Questions({ report, setReport, saveQuestion }) {
  const [params, setParams] = useSearchParams()
  const [type, setType] = useState('all')
  const [progress, setProgress] = useState('any')
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const card = useRef(null)
  const { list } = useShuffle()

  const query = search.trim().toLowerCase()
  const { match } = STATES.find((item) => item.id === progress)
  const all = allQuestions(report)
  const shown = all.filter((item) => (type === 'all' || item.type === type) && match(item) && `${item.question} ${item.topic || ''}`.toLowerCase().includes(query))
  const openId = params.get('open')
  const chosen = all.find((item) => item.id === openId)
  const open = chosen || shown[0]

  const show = (id) => setParams(id ? { tab: 'questions', open: id } : { tab: 'questions' }, { preventScrollReset: true, replace: Boolean(openId && id) })

  // Only when a question was picked, so opening the tab doesn't move the page
  useEffect(() => {
    if (!openId || !card.current) return
    const { top } = card.current.getBoundingClientRect()
    if (top < 0 || top > window.innerHeight / 2) card.current.scrollIntoView({ block: 'start' })
    card.current.focus({ preventScroll: true })
  }, [openId])

  return (
    <div className={`questions${chosen ? ' has-open' : ''}`}>
      <div className="questions-list">
        <div className="questions-filters">
          <Choice label="Kind of question" options={TYPES} value={type} onChange={setType} />
          <input type="search" placeholder="Search questions" aria-label="Search questions" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select aria-label="Filter by progress" value={progress} onChange={(event) => setProgress(event.target.value)}>
            {STATES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </div>
        <p className="hint" aria-live="polite">{plural(shown.length, 'question')}</p>
        <ul ref={list}>
          {shown.map((item) => (
            <li key={item.id} data-key={item.id}>
              <button type="button" className={`question-row${item.id === open?.id ? ' is-open' : ''}`} aria-current={item.id === chosen?.id ? 'true' : undefined} onClick={() => show(item.id)}>
                <Level value={item.confidence} />
                <span><strong>{item.question}</strong><small>{questionType(item.type)}, {CONFIDENCE[item.confidence].toLowerCase()}{item.bookmarked ? ', bookmarked' : ''}</small></span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-line" onClick={() => setAdding(true)}><Plus size={20} aria-hidden="true" />Add questions</button>
      </div>

      <div className="questions-open" ref={card} tabIndex={-1}>
        <button type="button" className="btn-text questions-back" onClick={() => show(null)}><ArrowLeft size={20} aria-hidden="true" />All questions</button>
        {open && <Open key={open.id} item={open} saveQuestion={saveQuestion} />}
      </div>

      {adding && (
        <AddDialog
          reportId={report._id}
          onClose={() => setAdding(false)}
          onAdded={(updated, addedType) => {
            setReport(updated)
            setType(addedType)
            setProgress('any')
            setSearch('')
          }}
        />
      )}
    </div>
  )
}
