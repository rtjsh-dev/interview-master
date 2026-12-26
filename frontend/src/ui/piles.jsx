import { CircleDashed, Frown, Meh, Smile } from 'lucide-react'
import { CONFIDENCE } from '../lib/format.js'

// --at is the slip's place in the pile, for the staggered animation
const slips = (counts, level, at) => Array.from({ length: counts[level] }, (_, index) => (
  <i key={`${level}-${index}`} className={`slip slip-${level}`} style={{ '--at': at(index) }} />
))

const sum = (counts) => counts.reduce((total, count) => total + count, 0)

const summary = (counts) => [3, 2, 1, 0]
  .filter((level) => counts[level])
  .map((level) => `${counts[level]} ${CONFIDENCE[level].toLowerCase()}`)
  .join(', ') || 'none'

// counts[level] is how many questions are at each level. Ready ones go at the bottom.
export function Pile({ counts }) {
  return (
    <ul className="pile">
      {[0, 1, 2, 3].filter((level) => counts[level]).map((level) => (
        <li key={level}>
          <span className="pile-slips" aria-hidden="true">{slips(counts, level, (index) => sum(counts.slice(level)) - 1 - index)}</span>
          <span className="pile-label"><Level value={level} /><span><strong>{counts[level]}</strong> {CONFIDENCE[level].toLowerCase()}</span></span>
        </li>
      ))}
    </ul>
  )
}

export function Strip({ counts }) {
  return (
    <span className="strip" role="img" aria-label={`Questions: ${summary(counts)}`}>
      {[3, 2, 1, 0].flatMap((level) => slips(counts, level, (index) => sum(counts.slice(level + 1)) + index))}
    </span>
  )
}

const FACES = [CircleDashed, Frown, Meh, Smile]

// A dashed circle means not practiced yet
export function Level({ value }) {
  const Face = FACES[value]
  return <Face className={`level is-level-${value}`} size={22} aria-hidden="true" />
}
