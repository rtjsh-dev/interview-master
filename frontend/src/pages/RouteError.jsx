import { ErrorState, Logo } from '../ui/basics.jsx'

/** Shown when a page crashes or its code fails to load, for example after a new release. */
export default function RouteError() {
  return (
    <main className="alone">
      <Logo />
      <ErrorState heading="h1" message="Something broke on this page. Reloading usually fixes it." onRetry={() => window.location.reload()} />
    </main>
  )
}
