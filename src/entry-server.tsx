/* Server entry for the build-time prerender (scripts/prerender.ts).

   Renders the real app for one path to an HTML string, so each static page
   carries its full text for crawlers that don't run JavaScript (GPTBot,
   ClaudeBot, PerplexityBot …). In the browser, main.tsx hydrates over it. */

import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from '@/App'
import { setServerLocation } from '@/lib/router'

export function render(path: string): string {
  setServerLocation(path)
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
