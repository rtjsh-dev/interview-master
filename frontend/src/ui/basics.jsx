import { Link } from 'react-router'
import { LoaderCircle } from 'lucide-react'

/** Two tabbed cards, one behind the other. */
export function Mark({ size = 36 }) {
  return (
    <svg className="mark-logo" viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <path className="mark-back" d="M20 5a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 34 5v5h1a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3h9z" />
      <path className="mark-front" d="M5 14.5A2.5 2.5 0 0 1 7.5 12h9a2.5 2.5 0 0 1 2.5 2.5V18h10a3 3 0 0 1 3 3v13.5a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V21a3 3 0 0 1 3-3z" />
    </svg>
  )
}

export function Logo({ to = '/' }) {
  return <Link to={to} className="logo"><Mark /><span>Interview Master</span></Link>
}

export function Spinner({ size = 20 }) {
  return <LoaderCircle className="spinner" size={size} aria-hidden="true" />
}

/** Holds the page's shape while it loads. */
export function PageLoader() {
  return (
    <div className="loading" role="status">
      <span className="sr-only">Loading</span>
      <i /><i /><i /><i />
    </div>
  )
}

export function EmptyState({ title, children, action, heading: Heading = 'h2' }) {
  return (
    <div className="empty">
      <Heading className="display-2">{title}</Heading>
      <p className="lead">{children}</p>
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry, heading: Heading = 'h2' }) {
  return (
    <div className="empty" role="alert">
      <Heading className="display-2">That didn’t load</Heading>
      <p className="lead">{message}</p>
      {onRetry && <button type="button" className="btn" onClick={onRetry}>Try again</button>}
    </div>
  )
}

/** Where you are, for pages more than one level deep. */
export function Crumbs({ trail, here }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        {trail.map(({ to, label }) => <li key={to}><Link to={to}>{label}</Link></li>)}
        <li aria-current="page">{here}</li>
      </ol>
    </nav>
  )
}

/** Short facts side by side, separated by space. */
export function Facts({ items }) {
  return <p className="facts">{items.filter(Boolean).map((item) => <span key={item}>{item} </span>)}</p>
}

/** The same numbers as a chart, for anyone who can't or would rather not read the chart. */
export function ChartTable({ columns, rows }) {
  return (
    <details className="chart-table">
      <summary>Show as a table</summary>
      <div>
        <table>
          <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row.key}>{row.cells.map((cell, index) => <td key={columns[index]}>{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  )
}
