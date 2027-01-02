import './index.css'
import './app/styles.css'
import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
// Development only. Builds drop it.
const Toolbar = import.meta.env.DEV ? lazy(() => import('./app/dev/Toolbar')) : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {Toolbar && <Suspense fallback={null}><Toolbar /></Suspense>}
  </StrictMode>,
)

// Only in the built app: in development it would serve old files.
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* the app works without it, only not offline */ }) })
