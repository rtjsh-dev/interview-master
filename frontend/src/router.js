import { createBrowserRouter, redirect } from 'react-router'
import Landing from './pages/landing/Landing.jsx'
import RouteError from './pages/RouteError.jsx'
import { PageLoader } from './ui/basics.jsx'

const page = (load) => async () => ({ Component: (await load()).default })
const authPage = page(() => import('./pages/AuthPage.jsx'))

export const router = createBrowserRouter([
  {
    ErrorBoundary: RouteError,
    HydrateFallback: PageLoader,
    children: [
      { path: '/', Component: Landing },
      { path: '/login', lazy: authPage },
      { path: '/register', lazy: authPage },
      {
        path: '/app',
        lazy: page(() => import('./pages/Shell.jsx')),
        children: [
          { index: true, lazy: page(() => import('./pages/today/Today.jsx')) },
          { path: 'new', lazy: page(() => import('./pages/NewJob.jsx')) },
          { path: 'reports', lazy: page(() => import('./pages/jobs/Jobs.jsx')) },
          { path: 'reports/:reportId', lazy: page(() => import('./pages/job/Job.jsx')) },
          { path: 'reports/:reportId/flashcards', lazy: page(() => import('./pages/job/Flashcards.jsx')) },
          { path: 'mock', lazy: page(() => import('./pages/mock/Mocks.jsx')) },
          { path: 'mock/:sessionId', lazy: page(() => import('./pages/mock/Mock.jsx')) },
          { path: 'settings', lazy: page(() => import('./pages/Settings.jsx')) }
        ]
      },
      // Links from the first version of the app
      { path: '/interview/:reportId', Component: PageLoader, loader: ({ params }) => redirect(`/app/reports/${params.reportId}`) },
      { path: '*', lazy: page(() => import('./pages/NotFound.jsx')) }
    ]
  }
])
