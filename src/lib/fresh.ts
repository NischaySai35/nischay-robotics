// REUSE-CHECKED: preloadError|reload( -> nothing handled a part of the site that fails to load; a missing one blanked the page.

/* ============================================================================
   A tab that was open while a new version of the site went live still asks for
   the old version's parts. The build keeps those online for a month
   (scripts/keep-assets.ts). This is the net below it: when a part is gone, the
   page reloads once by itself, or asks first when the visitor would lose
   something.
   ========================================================================= */

const DONE = 'nr-reloaded'
const NOTICE = 'nr:notice'

export type Notice = 'old' | 'broken'

/** The visitor typed or chose something on this page. */
let busy = false
export const holdPage = () => {
  busy = true
}

/** Saves what it can before a reload. The printing page keeps its files this way. */
let keep: (() => Promise<void>) | null = null
export function onReload(save: () => Promise<void>): () => void {
  keep = save
  return () => {
    if (keep === save) keep = null
  }
}

const entryOf = (html: string) => /<script type="module"[^>]*\ssrc="([^"]+)"/.exec(html)?.[1]
const ours = () => document.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute('src') ?? ''

/** Is a newer version online? False when we cannot know, for example without internet. */
async function isOld(): Promise<boolean> {
  try {
    const now = entryOf(await (await fetch(window.location.pathname, { cache: 'no-store' })).text())
    return Boolean(ours() && now && now !== ours())
  } catch {
    return false
  }
}

/** Once per version: a reload that did not help must not start a loop. */
function firstTry(): boolean {
  try {
    if (sessionStorage.getItem(DONE) === ours()) return false
    sessionStorage.setItem(DONE, ours())
    return true
  } catch {
    return false
  }
}

export const notify = (notice: Notice) => window.dispatchEvent(new CustomEvent<Notice>(NOTICE, { detail: notice }))
export function onNotice(cb: (n: Notice) => void): () => void {
  const hear = (e: Event) => cb((e as CustomEvent<Notice>).detail)
  window.addEventListener(NOTICE, hear)
  return () => window.removeEventListener(NOTICE, hear)
}

/** The visitor pressed Reload. */
export async function reloadNow(): Promise<void> {
  await keep?.().catch(() => {})
  window.location.reload()
}

/** True when the page is reloading, with everything that matters saved. `saved`: the caller did that. */
export async function reloadIfOld(saved = false): Promise<boolean> {
  if (!(await isOld())) return false
  if ((busy && !saved) || !firstTry()) {
    notify('old')
    return false
  }
  window.location.reload()
  return true
}

/** Coming back to a tab that was left open: at most this often, look if a newer version is online. */
const LOOK_EVERY = 10 * 60_000

export function watchParts() {
  window.addEventListener('vite:preloadError', () => void reloadIfOld())
  // A tab left open for hours or days: when the visitor comes back to it, move to the
  // newest version. Nothing typed is lost: a busy page only shows the notice.
  let looked = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - looked < LOOK_EVERY) return
    looked = Date.now()
    void reloadIfOld()
  })
  const typed = () => holdPage()
  document.addEventListener('input', typed, true)
  const left = () => {
    busy = false
  }
  window.addEventListener('popstate', left)
  window.addEventListener('nr:navigate', left)
}

/* -- Files across a reload --------------------------------------------------- */

function files<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('nr-reload', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('files')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const t = db.transaction('files', mode)
      const request = run(t.objectStore('files'))
      t.oncomplete = () => {
        db.close()
        resolve(request.result)
      }
      t.onerror = t.onabort = () => {
        db.close()
        reject(t.error)
      }
    }
  })
}

/** Files wait on the visitor's own device, for a few minutes at most. */
const WAIT = 5 * 60_000
export const keepFiles = (list: readonly File[]) => files('readwrite', (s) => s.put({ at: Date.now(), list: [...list] }, 'print')).then(() => {})
export async function takeFiles(): Promise<File[]> {
  try {
    const found = (await files('readonly', (s) => s.get('print'))) as { at: number; list: File[] } | undefined
    if (!found) return []
    await files('readwrite', (s) => s.delete('print'))
    return Date.now() - found.at < WAIT ? found.list : []
  } catch {
    return []
  }
}
