// REUSE-CHECKED: loadEnv|VITE_ required|missing setting -> nothing checked the settings; a build without .env was published on 2 Jan 2027 and sign-in said "not connected".

/* ============================================================================
   The settings the live site cannot work without, and three checks on them:

     1. the build stops when one is missing            (vite.config.ts)
     2. `npm run deploy` checks the built files        (node scripts/settings.ts dist)
     3. and the live site after publishing             (node scripts/settings.ts live)

   The needed names are the filled lines of .env.example. Only names are ever
   printed, never a value.
   ========================================================================= */

import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SITE = 'https://nischayrobotics.in'

const lines = async (file: string) => (existsSync(file) ? (await readFile(file, 'utf8')).split(/\r?\n/) : [])

/** Names that .env.example lists. */
export async function neededNames(): Promise<string[]> {
  return (await lines(join(ROOT, '.env.example'))).map((l) => /^(VITE_\w+)=/.exec(l)?.[1]).filter((n): n is string => Boolean(n))
}

/** The needed names that have no value. `env`: what Vite loaded for this build. */
export async function missingSettings(env: Record<string, string | undefined>): Promise<string[]> {
  return (await neededNames()).filter((n) => !env[n]?.trim())
}

export const HOW_TO_FIX = 'Build in a folder that has the .env file (copy it from another clone of this site). See .env.example.'

/** Values of this folder's settings: .env and .env.production, then the shell. */
async function here(): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const file of ['.env', '.env.local', '.env.production', '.env.production.local']) {
    for (const l of await lines(join(ROOT, file))) {
      const m = /^(VITE_\w+)=(.*)$/.exec(l)
      if (m) out[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, '$2')
    }
  }
  for (const [k, v] of Object.entries(process.env)) if (k.startsWith('VITE_') && v) out[k] = v
  return out
}

/** All script text a visitor's browser gets from the home page, through `read`. */
async function scripts(read: (path: string) => Promise<string | null>): Promise<{ entry: string; text: string }> {
  const html = (await read('/index.html')) ?? ''
  const entry = /<script type="module"[^>]*\ssrc="([^"]+)"/.exec(html)?.[1]
  if (!entry) throw new Error('no main script found in the home page')
  const seen = new Set<string>()
  const todo = [entry]
  let text = ''
  for (let path = todo.pop(); path; path = todo.pop()) {
    if (seen.has(path)) continue
    seen.add(path)
    const js = await read(path)
    if (!js) continue
    text += js
    for (const m of js.matchAll(/["'](?:\.\/|\/assets\/)([\w.-]+\.js)["']/g)) todo.push(`/assets/${m[1]}`)
  }
  return { entry, text }
}

async function check(where: 'dist' | 'live'): Promise<void> {
  const env = await here()
  const names = await neededNames()
  const unset = names.filter((n) => !env[n])
  if (unset.length) throw new Error(`This folder has no value for: ${unset.join(', ')}. ${HOW_TO_FIX}`)
  const read =
    where === 'dist'
      ? async (path: string) => readFile(join(ROOT, 'dist', path), 'utf8').catch(() => null)
      : async (path: string) => {
          const res = await fetch(`${SITE}${path === '/index.html' ? `/?fresh=${Date.now()}` : path}`, { cache: 'no-store', signal: AbortSignal.timeout(60_000) })
          return res.ok ? res.text() : null
        }
  const { entry, text } = await scripts(read)
  const gone = names.filter((n) => !text.includes(env[n]))
  const place = where === 'dist' ? 'The built files in dist/' : `THE LIVE SITE ${SITE}`
  if (gone.length) {
    throw new Error(`${place} (${entry}) do not carry: ${gone.join(', ')}. Sign-in, orders and mails are broken in this version. ${where === 'live' ? 'Publish again NOW from a folder with the .env file.' : 'Do not publish it.'}`)
  }
  console.log(`  settings: all ${names.length} are in ${where === 'dist' ? 'the built files' : 'the live site'} (${entry})`)
}

// Run as a command: node scripts/settings.ts dist | live
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const where = process.argv[2]
  if (where !== 'dist' && where !== 'live') {
    console.error('Use: node scripts/settings.ts dist   or   node scripts/settings.ts live')
    process.exit(2)
  }
  check(where).catch((e) => {
    console.error(`\nSETTINGS CHECK FAILED: ${e instanceof Error ? e.message : e}\n`)
    process.exit(1)
  })
}
