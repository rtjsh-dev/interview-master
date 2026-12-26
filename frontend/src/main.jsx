import { createRoot, hydrateRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import '@fontsource-variable/sofia-sans/index.css'
import App from './App.jsx'
import { routes } from './routes.js'
import './styles/index.scss'

const root = document.getElementById('root')
const app = <App router={createBrowserRouter(routes)} />

// The home page is prerendered, the other pages aren't
if (root.hasChildNodes() && window.location.pathname === '/') hydrateRoot(root, app)
else createRoot(root).render(app)
