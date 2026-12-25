const DRAFT_KEY = 'new-report'
const MIN_JOB_LENGTH = 50

/** What was typed earlier in this tab. It's gone once the tab closes, because it can hold a whole resume. */
export function readDraft() {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY)) || {}
  } catch {
    return {}
  }
}

export function writeDraft(form) {
  try {
    if (form) sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, file: null }))
    else sessionStorage.removeItem(DRAFT_KEY)
  } catch {
    // Storage can be blocked or full. The form still works, it just won't survive a reload.
  }
}

/** What's wrong with a pasted job post, or an empty string. */
export const checkJobPost = (post) => post.trim().length < MIN_JOB_LENGTH ? 'Paste the full job post, so the questions have something to work from.' : ''
