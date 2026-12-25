import { Link } from 'react-router'
import { formatDate } from '../../lib/format.js'
import { ChartTable } from '../../ui/basics.jsx'

/** Finished mock interviews, oldest to newest, scored out of 100. Each point opens its session. */
export default function MockTrend({ mocks }) {
  if (!mocks.length) return <p className="lead">Finish a mock interview and its score shows up here. <Link to="/app/mock">Start one</Link></p>

  const left = (index) => mocks.length === 1 ? 50 : (index / (mocks.length - 1)) * 100

  return (
    <>
      <div className="trend">
        {[0, 50, 100].map((value) => <span key={value} className="trend-line" style={{ bottom: `${value}%` }}><small>{value}</small></span>)}
        <div className="trend-plot">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={mocks.map((mock, index) => `${left(index)},${100 - mock.score}`).join(' ')} /></svg>
          {mocks.map((mock, index) => (
            <Link
              key={mock._id}
              to={`/app/mock/${mock._id}`}
              className={`trend-point${index === mocks.length - 1 ? ' is-latest' : ''}${left(index) > 45 ? ' is-right' : ''}`}
              style={{ left: `${left(index)}%`, bottom: `${mock.score}%`, '--at': left(index) }}
              aria-label={`${mock.title}, ${formatDate(mock.finishedAt)}: ${mock.score} out of 100`}
            >
              {index === mocks.length - 1 && <b>{mock.score}</b>}
              <span className="trend-tip"><strong>{mock.score}</strong> {mock.title}<br />{formatDate(mock.finishedAt)}</span>
            </Link>
          ))}
        </div>
      </div>
      <ChartTable columns={['Finished', 'Interview', 'Score']} rows={mocks.toReversed().map((mock) => ({ key: mock._id, cells: [formatDate(mock.finishedAt), mock.title, mock.score] }))} />
    </>
  )
}
