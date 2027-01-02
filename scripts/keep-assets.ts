// REUSE-CHECKED: old assets|keep|manifest -> nothing kept files of earlier versions; each publish removed them from the site.

/* ============================================================================
   Last build step: takes the script files of the versions that are online now
   and were online in the last month into this build.

   Every build gives changed files new names, and a publish replaces the whole
   site. A visitor whose tab was open during a publish then asks for files that
   are gone. With this, the old tab simply goes on working.

   /kept-files.json on the live site says which files it has: null = used by
   that version, a date = since when only old tabs need it.
   ========================================================================= */

import { readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const DAYS = 30
const LIST = 'kept-files.json'
/** Only plain names with a hash: this list comes from the network and becomes file names. */
const NAME = /^[\w.]+(?:-[\w.]+)*-[\w-]{8}\.(?:js|css|wasm|woff2?)$/
const INSIDE = /[\w.-]+-[\w-]{8}\.(?:js|css|wasm|woff2?)\b/g

/**
 * Main scripts of versions that must NOT be kept, because they were published broken.
 * Their own parts are left out of the next build, so a tab still open on such a version
 * fails to load its next part and reloads itself into the good version (src/lib/fresh.ts).
 *   index-BdBbihB4.js  2 Jan 2027, built without .env: sign-in and orders said "not connected".
 */
const BROKEN = ['index-BdBbihB4.js']

type Files = Record<string, string | null>

async function get(url: string): Promise<Response | null> {
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(60_000) })
  return res.ok ? res : null
}

/** For a live version without a list: follow the names from the home page through the scripts. */
async function crawl(site: string, from?: string[]): Promise<Files> {
  const home = from ? null : await get(`${site}/?fresh=${Date.now()}`)
  const found: Files = {}
  const todo = from ? [...from] : home ? [...new Set((await home.text()).match(INSIDE) ?? [])] : []
  for (let name = todo.pop(); name; name = todo.pop()) {
    if (name in found || !NAME.test(name)) continue
    const res = await get(`${site}/assets/${name}`)
    if (!res) continue
    found[name] = null
    if (/\.(js|css)$/.test(name)) todo.push(...((await res.text()).match(INSIDE) ?? []))
  }
  return found
}

export async function keepOldAssets(outDir: string, site: string): Promise<void> {
  const dir = join(outDir, 'assets')
  const mine = new Set(await readdir(dir))
  const list: Files = Object.fromEntries([...mine].map((n) => [n, null]))
  let kept = 0
  try {
    const res = await get(`${site}/${LIST}?fresh=${Date.now()}`)
    const live = res ? ((await res.json()) as Files) : await crawl(site)
    const broken = await crawl(site, BROKEN)
    const names = Object.keys(live).filter((n) => NAME.test(n) && !mine.has(n) && !(n in broken))
    const dropped = Object.keys(broken).filter((n) => !mine.has(n)).length
    if (dropped) console.log(`  left out ${dropped} files of a broken version, so its open tabs reload`)
    if (!Object.keys(live).length) throw new Error('the live site gave no file names')
    await Promise.all(
      names.map(async (name) => {
        const since = live[name] ?? new Date().toISOString()
        if (Date.now() - Date.parse(since) > DAYS * 86_400_000) return
        const file = await get(`${site}/assets/${name}`)
        if (!file) return
        await writeFile(join(dir, name), new Uint8Array(await file.arrayBuffer()))
        list[name] = since
        kept++
      }),
    )
    console.log(`  kept ${kept} files of earlier versions for open tabs`)
  } catch (e) {
    console.warn(`  WARNING: files of earlier versions were NOT kept (${e instanceof Error ? e.message : e}). Publish only a build without this warning, or open tabs break.`)
  }
  await writeFile(join(outDir, LIST), JSON.stringify(list))
}
