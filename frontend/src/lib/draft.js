const DRAFT_KEY = 'new-report'
const MIN_JOB_LENGTH = 50

// Only kept for this tab, because it can contain a whole resume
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
    // storage blocked or full, the form still works
  }
}

// Returns an error message or an empty string
export const checkJobPost = (post) => post.trim().length < MIN_JOB_LENGTH ? 'Paste the full job post, so the questions have something to work from.' : ''
