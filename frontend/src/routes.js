import { redirect } from 'react-router'
import { APP, HOME, LOGIN, NOT_FOUND, REGISTER, appTitle } from './lib/site.js'
import Landing from './pages/landing/Landing.jsx'
import RouteError from './pages/RouteError.jsx'
import Titled from './pages/Titled.jsx'
import { PageLoader } from './ui/basics.jsx'

const page = (load) => async () => ({ Component: (await load()).default })
const authPage = page(() => import('./pages/AuthPage.jsx'))

const named = (name) => ({ title: appTitle(name) })

export const routes = [
  {
    Component: Titled,
    ErrorBoundary: RouteError,
    HydrateFallback: PageLoader,
    children: [
      { path: '/', Component: Landing, handle: HOME },
      { path: '/login', lazy: authPage, handle: LOGIN },
      { path: '/register', lazy: authPage, handle: REGISTER },
      {
        path: '/app',
        handle: APP,
        lazy: page(() => import('./pages/Shell.jsx')),
        children: [
          { index: true, lazy: page(() => import('./pages/today/Today.jsx')), handle: named('Today') },
          { path: 'new', lazy: page(() => import('./pages/NewJob.jsx')), handle: named('Add a job') },
          { path: 'reports', lazy: page(() => import('./pages/jobs/Jobs.jsx')), handle: named('Jobs') },
          { path: 'reports/:reportId', lazy: page(() => import('./pages/job/Job.jsx')), handle: named('Job report') },
          { path: 'reports/:reportId/flashcards', lazy: page(() => import('./pages/job/Flashcards.jsx')), handle: named('Flashcards') },
          { path: 'mock', lazy: page(() => import('./pages/mock/Mocks.jsx')), handle: named('Mock interviews') },
          { path: 'mock/:sessionId', lazy: page(() => import('./pages/mock/Mock.jsx')), handle: named('Mock interview') },
          { path: 'settings', lazy: page(() => import('./pages/Settings.jsx')), handle: named('Settings') }
        ]
      },
      // Links from the first version of the app
      { path: '/interview/:reportId', Component: PageLoader, loader: ({ params }) => redirect(`/app/reports/${params.reportId}`) },
      { path: '*', lazy: page(() => import('./pages/NotFound.jsx')), handle: NOT_FOUND }
    ]
  }
]
