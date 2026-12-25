import { CONFIDENCE } from '../lib/format.js'
import { Level } from './piles.jsx'

/** Shaky, getting there or ready. `keys` shows the number key for each. */
export default function SortButtons({ onSort, keys }) {
  return (
    <div className="sort">
      {[1, 2, 3].map((level) => (
        <button key={level} type="button" className={`sort-${level}`} onClick={() => onSort(level)}>
          <Level value={level} />{CONFIDENCE[level]}{keys && <kbd>{level}</kbd>}
        </button>
      ))}
    </div>
  )
}
