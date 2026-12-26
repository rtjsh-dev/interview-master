import { ErrorState, Logo } from '../ui/basics.jsx'

// Also shown when a page's code fails to load after a new deploy
export default function RouteError() {
  return (
    <main className="alone">
      <Logo />
      <ErrorState heading="h1" message="Something broke on this page. Reloading usually fixes it." onRetry={() => window.location.reload()} />
    </main>
  )
}
