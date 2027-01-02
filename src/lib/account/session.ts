// REUSE-CHECKED: localStorage|useSyncExternalStore|signed in|session -> lib/theme.ts keeps the theme the same way (one key, applied before first paint by index.html); nothing remembered whether this browser is signed in, so the header had to load the whole login code to know.

/* ============================================================================
   "Is this browser signed in?", without the login code.

   The login itself is kept by Firebase in the browser and survives closing it.
   But asking Firebase means downloading its code, which no visitor should pay
   for. So one small note sits beside it: the first letter of the name and
   whether this is the shop owner. No name, no email, no number.

   index.html reads the same note before the first paint and sets
   `data-account` on <html>, so the header button shows the right face at once.
   The note is a hint only: lib/account/store.ts corrects it whenever the real
   login is known, and nothing is ever allowed or shown because of it.
   ========================================================================= */

import { useSyncExternalStore } from 'react'

export type AccountHint = { initial: string; admin: boolean }

/** Also written in index.html. Change both together. */
const KEY = 'nr-account'
const EVENT = 'nr-account-change'

/** Used when the browser refuses storage (some private windows): right for this page only. */
let fallback: string | null = null

function raw(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return fallback
  }
}

let seenRaw: string | null = null
let seen: AccountHint | null = null

function read(): AccountHint | null {
  const now = raw()
  if (now === seenRaw) return seen
  seenRaw = now
  try {
    const v = now ? (JSON.parse(now) as { i?: unknown; a?: unknown }) : null
    seen = v && typeof v.i === 'string' ? { initial: [...v.i][0] ?? '', admin: v.a === 1 } : null
  } catch {
    seen = null
  }
  return seen
}

/** The same two things index.html does before first paint. */
function paint(hint: AccountHint | null) {
  const root = document.documentElement
  if (!hint) {
    root.removeAttribute('data-account')
    root.style.removeProperty('--account-initial')
    return
  }
  root.setAttribute('data-account', '1')
  const code = hint.initial.codePointAt(0)
  root.style.setProperty('--account-initial', code ? `"\\${code.toString(16)}"` : '""')
}

/** Called by the login code, with what it really knows. */
export function rememberAccount(user: { name: string; email: string } | null, adminEmail: string) {
  const letter = user ? ([...(user.name.trim() || user.email)][0] ?? '').toUpperCase() : ''
  const next = user ? JSON.stringify({ i: letter, ...(user.email === adminEmail && { a: 1 }) }) : null
  if (next === raw()) return
  try {
    if (next) localStorage.setItem(KEY, next)
    else localStorage.removeItem(KEY)
  } catch {
    fallback = next
  }
  paint(read())
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(cb: () => void) {
  // `storage` fires in the OTHER tabs: sign out in one, and every tab follows.
  const other = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return
    paint(read())
    cb()
  }
  window.addEventListener('storage', other)
  window.addEventListener(EVENT, cb)
  return () => {
    window.removeEventListener('storage', other)
    window.removeEventListener(EVENT, cb)
  }
}

/** Null = signed out, as far as this browser remembers. Always null in the prerendered page. */
export const useAccountHint = (): AccountHint | null => useSyncExternalStore(subscribe, read, () => null)

export const accountHint = read
