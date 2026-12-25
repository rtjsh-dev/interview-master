import { Link } from 'react-router'
import QuestionCard from '../ui/QuestionCard.jsx'
import { Logo } from '../ui/basics.jsx'

export default function NotFound() {
  return (
    <main className="alone is-field">
      <Logo />
      <QuestionCard type="behavioral" tab="Page not found" question="So, what brought you here?" as="h1" under={2}>
        <p>This page doesn’t exist, or it has moved.</p>
        <div className="actions"><Link className="btn" to="/">Go to the home page</Link><Link className="btn btn-line" to="/app">Open the app</Link></div>
      </QuestionCard>
    </main>
  )
}
