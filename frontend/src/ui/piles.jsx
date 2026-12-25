import { CircleDashed, Frown, Meh, Smile } from 'lucide-react'
import { CONFIDENCE } from '../lib/format.js'

// `--at` is a slip's place in the whole pile, for the ones that move one after another
const slips = (counts, level, at) => Array.from({ length: counts[level] }, (_, index) => (
  <i key={`${level}-${index}`} className={`slip slip-${level}`} style={{ '--at': at(index) }} />
))

const sum = (counts) => counts.reduce((total, count) => total + count, 0)

const summary = (counts) => [3, 2, 1, 0]
  .filter((level) => counts[level])
  .map((level) => `${counts[level]} ${CONFIDENCE[level].toLowerCase()}`)
  .join(', ') || 'none'

/**
 * A job's questions as a pile seen from the side, one slip per question. `counts[level]` is how many
 * sit at that confidence level. Ready ones are at the bottom, so the pile fills up from the ground.
 */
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

/** The same pile lying on its side, for a row in a list. */
export function Strip({ counts }) {
  return (
    <span className="strip" role="img" aria-label={`Questions: ${summary(counts)}`}>
      {[3, 2, 1, 0].flatMap((level) => slips(counts, level, (index) => sum(counts.slice(level + 1)) + index))}
    </span>
  )
}

const FACES = [CircleDashed, Frown, Meh, Smile]

/** A face for how ready you are, in that level's color. A dashed circle means it hasn't been tried. */
export function Level({ value }) {
  const Face = FACES[value]
  return <Face className={`level is-level-${value}`} size={22} aria-hidden="true" />
}
