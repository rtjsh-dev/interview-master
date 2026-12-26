import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter } from 'react-router'
import App from './App.jsx'
import { routes } from './routes.js'

export { FAQ } from './pages/landing/samples.js'
export * as site from './lib/site.js'

// Used by scripts/prerender.js
export const renderHome = () => renderToString(createElement(App, { router: createMemoryRouter(routes, { initialEntries: ['/'] }) }))
