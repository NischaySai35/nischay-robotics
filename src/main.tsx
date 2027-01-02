import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Self-hosted variable fonts — no external font CDN, so no third-party request
// blocking first paint and no layout shift when the webfont lands.
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/inter'
import 'lenis/dist/lenis.css'

import './index.css'
import App from './App.tsx'
import { watchParts } from '@/lib/fresh'

watchParts()

// #root already holds this page's server-rendered HTML (scripts/prerender.ts)
// so crawlers that don't run JavaScript see the full text. createRoot (not
// hydrateRoot) replaces it with the live app on first render: the theme and
// reduced-motion state are only known in the browser, so a strict hydration
// match isn't guaranteed — and a fresh render can never fail on a mismatch.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
