import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { prerender } from './scripts/prerender.ts'
import { HOW_TO_FIX, missingSettings } from './scripts/settings.ts'

/**
 * A build for the live site stops when a needed setting has no value. Without this, a folder with no .env
 * builds a site that looks right but cannot sign anyone in (it happened on 2 Jan 2027).
 * A test build that will never be published: NR_TEST_BUILD=1. `npm run deploy` refuses such a build.
 */
function needSettings(): Plugin {
  return {
    name: 'need-settings',
    apply: 'build',
    async configResolved(config) {
      if (config.mode !== 'production' || config.build.ssr) return
      const missing = await missingSettings({ ...loadEnv(config.mode, config.envDir || config.root, 'VITE_'), ...process.env })
      if (!missing.length) return
      const text = `No value for: ${missing.join(', ')}. ${HOW_TO_FIX}`
      if (process.env.NR_TEST_BUILD === '1') return console.warn(`\n  WARNING, TEST BUILD, NEVER PUBLISH: ${text}\n`)
      throw new Error(`Build stopped. ${text}`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // prerender: per-page HTML, sitemap.xml and the Merchant Center feed — see scripts/prerender.ts
  plugins: [needSettings(), react(), tailwindcss(), prerender()],
  // The slicer on the 3D printing page loads parts of itself while it runs, which only module workers can do.
  worker: { format: 'es' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})

// Note: Three.js is code-split by the lazy import of DropletField in App.tsx,
// so it already lands in its own chunk — no manualChunks config needed.
