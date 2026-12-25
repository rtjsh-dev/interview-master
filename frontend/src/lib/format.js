const pad = (number) => String(number).padStart(2, '0')

export const STATUSES = [
  { id: 'saved', label: 'Saved' },
  { id: 'applied', label: 'Applied' },
  { id: 'interviewing', label: 'Interviewing' },
  { id: 'offer', label: 'Offer' },
  { id: 'closed', label: 'Closed' }
]

export const CONFIDENCE = ['Not practiced', 'Shaky', 'Getting there', 'Ready']

/** Today in the user's time zone, as YYYY-MM-DD. */
export function today() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Reads YYYY-MM-DD as a local date. `new Date(day)` would read it as UTC and can shift it. */
export function parseDay(day) {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

export function shiftDay(day, offset) {
  const date = parseDay(day)
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function daysUntil(day) {
  return Math.round((parseDay(day) - parseDay(today())) / 86_400_000)
}

export function formatDay(day, options = { weekday: 'short', month: 'short', day: 'numeric' }) {
  return parseDay(day).toLocaleDateString(undefined, options)
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function interviewCountdown(day) {
  if (!day) return ''
  const days = daysUntil(day)
  if (days < 0) return `Interviewed ${formatDay(day)}`
  if (days === 0) return 'Interview today'
  if (days === 1) return 'Interview tomorrow'
  return `Interview in ${days} days`
}

/** The readiness level a score out of 100 stands for. The backend uses the same limits for answers. */
export function scoreLevel(score) {
  if (score >= 80) return 3
  return score >= 50 ? 2 : 1
}

export const questionType = (type) => type === 'technical' ? 'Technical' : 'Behavioral'

export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

export const formatSeconds = (seconds) => `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`
