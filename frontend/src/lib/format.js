const pad = (number) => String(number).padStart(2, '0')

export const STATUSES = [
  { id: 'saved', label: 'Saved' },
  { id: 'applied', label: 'Applied' },
  { id: 'interviewing', label: 'Interviewing' },
  { id: 'offer', label: 'Offer' },
  { id: 'closed', label: 'Closed' }
]

export const CONFIDENCE = ['Not practiced', 'Shaky', 'Getting there', 'Ready']

// YYYY-MM-DD in local time
export function today() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

// new Date(day) would be UTC and can be a day off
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

// HH:MM, shown the way the user's device writes times
export function formatTime(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export function interviewCountdown(day, time) {
  if (!day) return ''
  const days = daysUntil(day)
  if (days < 0) return `Interviewed ${formatDay(day)}`
  const at = time ? ` at ${formatTime(time)}` : ''
  if (days === 0) return `Interview today${at}`
  if (days === 1) return `Interview tomorrow${at}`
  return `Interview in ${days} days${at}`
}

// Same limits as the backend uses for answers
export function scoreLevel(score) {
  if (score >= 80) return 3
  return score >= 50 ? 2 : 1
}

export const questionType = (type) => type === 'technical' ? 'Technical' : 'Behavioral'

export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

export const formatSeconds = (seconds) => `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`
