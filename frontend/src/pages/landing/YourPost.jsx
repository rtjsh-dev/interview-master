import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import api, { errorMessage } from '../../lib/api.js'
import { checkJobPost, readDraft, writeDraft } from '../../lib/draft.js'
import { SAMPLE_REPORT } from '../../lib/sample.js'
import { Spinner } from '../../ui/basics.jsx'
import { Field } from '../../ui/forms.jsx'

/** Three questions from the visitor's own job post. The post is kept in this tab, so it's filled in after signing up. */
export default function YourPost({ user }) {
  const [post, setPost] = useState('')
  const [flagged, setFlagged] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const [questions, setQuestions] = useState(null)
  const results = useRef(null)
  const next = user ? '/app/new' : '/register'

  useEffect(() => { if (questions) results.current.scrollIntoView({ block: 'nearest' }) }, [questions])

  const onSubmit = async (event) => {
    event.preventDefault()
    if (busy) return
    setFlagged(true)
    if (checkJobPost(post)) return document.getElementById('your-post').focus()

    const keep = (job) => writeDraft({ ...readDraft(), title: '', company: '', jobDescription: post, ...job })
    keep()
    setFailure('')
    setQuestions(null)
    setBusy(true)
    try {
      const { data } = await api.post('/preview', { jobDescription: post })
      const { questions: found, ...job } = data.data
      keep(job)
      setQuestions(found)
    } catch (error) {
      setFailure(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="own" data-plain aria-labelledby="own-title">
      <div className="own-panel">
        <div className="own-head">
          <h2 className="display-1" id="own-title">Now try the one you’re applying for</h2>
          <p className="lead">Paste it here to see three of the questions behind it. It’s free, and you don’t need an account.</p>
        </div>
        <form onSubmit={onSubmit} aria-busy={busy} noValidate>
          <Field label="Your job post" id="your-post" error={flagged && checkJobPost(post)}>
            <textarea rows={7} maxLength={20000} value={post} onChange={(event) => setPost(event.target.value)} />
          </Field>
          <div className="actions">
            <button className="btn btn-big" aria-disabled={busy}>{busy && <Spinner />}{busy ? 'Reading the post' : 'Show my questions'}</button>
            {!post && <button type="button" className="btn-text" onClick={() => setPost(SAMPLE_REPORT.jobDescription)}>Fill in an example</button>}
          </div>
          <p className="hint">Google’s Gemini reads the post to write these. We don’t keep it.</p>
          {failure && (
            <div className="own-failure">
              <p className="form-error" role="alert">{failure}</p>
              <Link className="btn btn-line" to={next}>{user ? 'Add it as a job' : 'Create an account'}</Link>
            </div>
          )}
        </form>
        <div className="own-results" role="status" ref={results}>
          {questions && (
            <>
              <h3 className="sr-only">Questions behind your post</h3>
              <ul>
                {questions.map(({ clue, question }, index) => (
                  <li key={clue} style={{ '--at': index }}><div><mark>{clue}</mark><i aria-hidden="true" /></div><p>{question}</p></li>
                ))}
              </ul>
              <div className="own-more">
                <p className="lead">Add your resume and you’ll get about 14, each with how you could answer it from your own experience. Your post is already filled in.</p>
                <Link className="btn btn-big" to={next}>Get the rest</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
