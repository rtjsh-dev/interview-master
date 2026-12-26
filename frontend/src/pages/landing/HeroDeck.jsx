import { useState } from 'react'
import { Link } from 'react-router'
import Deck from '../../ui/Deck.jsx'
import QuestionCard from '../../ui/QuestionCard.jsx'
import SortButtons from '../../ui/SortButtons.jsx'
import { Strip } from '../../ui/piles.jsx'
import { deckFor } from './samples.js'

/** A sample pile to sort by hand. Nothing here is saved. */
export default function HeroDeck({ job, start }) {
  const cards = deckFor(job)
  const [sorted, setSorted] = useState([])
  const card = cards[sorted.length]
  const counts = [0, 1, 2, 3].map((level) => level ? sorted.filter((item) => item.level === level).length : cards.length - sorted.length)
  const toPractice = sorted.filter((item) => item.level < 3).sort((a, b) => a.level - b.level)

  const onSort = (level, from = 0) => setSorted((current) => [...current, { card: cards[current.length], level, from }])

  return (
    <div className="hero-deck">
      {card ? (
        <>
          <Deck card={card} last={sorted.at(-1)} turn={sorted.length} onSort={onSort} onTap={() => onSort(1)}>
            {(item, leaving) => <QuestionCard {...item} under={leaving ? 0 : cards.length - sorted.length - 1} />}
          </Deck>
          <div className="hero-ask">
            <p aria-live="polite"><span className="sr-only">{card.question} </span>Could you answer this one right now?</p>
            {/* A shortcut for the Shaky button, which is what keyboards and screen readers use */}
            <p className="hint" aria-hidden="true">Not sure? Press the card.</p>
          </div>
          <SortButtons onSort={onSort} />
        </>
      ) : (
        <div className="hero-sorted" role="status">
          <h2 className="display-3">{toPractice.length ? `You’d start with ${toPractice.length === 1 ? 'this one' : `these ${toPractice.length}`}` : 'You’re ready for all six'}</h2>
          {toPractice.length ? (
            <ol>{toPractice.map((item) => <li key={item.card.question}>{item.card.question}</li>)}</ol>
          ) : <p>Then try the ones written for your own job.</p>}
          <div className="actions">
            <Link className="btn" to={start}>Get my questions</Link>
            <button type="button" className="btn btn-line" onClick={() => setSorted([])}>Sort them again</button>
          </div>
        </div>
      )}
      <div className="hero-strip"><Strip counts={counts} /><span>{sorted.length} of {cards.length} sorted</span></div>
    </div>
  )
}
