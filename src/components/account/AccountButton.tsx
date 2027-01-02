// REUSE-CHECKED: account button|profile menu|dropdown -> Nav.tsx has the Shop panel (hover, links only) and the phone sheet; neither signs anyone in or out. The order window and the My account page each had their own "Sign in with Google" and the header had none.

import { useEffect, useRef, useState } from 'react'
import { Link } from '@/components/ui/Link'
import { useAccountHint } from '@/lib/account/session'
import { accountPath } from '@/lib/account/types'
import { cartPath } from '@/lib/cart'
import { accountStore, message } from '@/lib/account/ui'
import { useLocation } from '@/lib/router'

const row = 'hover:bg-chalk/[0.06] block w-full rounded-xl px-3 py-2.5 text-left text-[14px] font-medium'

/**
 * The account button in the header, on every page.
 *
 * Signed out: one press opens Google's sign-in, and the customer stays on the
 * page they were reading. Signed in: the first letter of their name, and a menu.
 *
 * Which of the two faces shows is decided by CSS from `data-account` on <html>
 * (set by index.html before the first paint), not by React. So the prerendered
 * page, which is the same file for everybody, never flashes the wrong one.
 */
export function AccountButton() {
  const hint = useAccountHint()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const { path } = useLocation()

  useEffect(() => setOpen(false), [path])

  // Somebody this browser remembers: check with the real login once the page is
  // quiet, so an ended login does not keep its face. Other visitors load nothing.
  useEffect(() => {
    if (!hint) return
    const go = () => void accountStore().catch(() => {})
    const idle = typeof window.requestIdleCallback === 'function'
    const id = idle ? window.requestIdleCallback(go, { timeout: 4000 }) : window.setTimeout(go, 1500)
    return () => (idle ? window.cancelIdleCallback(id) : window.clearTimeout(id))
  }, [hint])

  useEffect(() => {
    if (!open && !problem) return
    const shut = () => {
      setOpen(false)
      setProblem(null)
    }
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) shut()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') shut()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, problem])

  /** So the sign-in window opens at once on the press, not after a download. */
  const warm = () => void accountStore().catch(() => {})

  const press = async () => {
    setProblem(null)
    if (hint) return setOpen((v) => !v)
    setBusy(true)
    try {
      await (await accountStore()).signInWithGoogle()
    } catch (e) {
      setProblem(message(e))
    }
    setBusy(false)
  }

  const signOut = async () => {
    setOpen(false)
    try {
      await (await accountStore()).signOutNow()
    } catch (e) {
      setProblem(message(e))
    }
  }

  const links = [
    { to: `${accountPath}#orders`, label: 'My orders' },
    { to: `${cartPath}#saved`, label: 'Saved for later' },
    { to: `${accountPath}#addresses`, label: 'Addresses' },
    { to: `${accountPath}#profile`, label: 'Profile' },
    { to: `${accountPath}#settings`, label: 'Settings' },
    ...(hint?.admin ? [{ to: '/admin', label: 'Admin' }] : []),
  ]

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        onClick={press}
        onPointerEnter={warm}
        onFocus={warm}
        disabled={busy}
        aria-label={hint ? 'My account' : 'Sign in'}
        aria-haspopup={hint ? true : undefined}
        aria-expanded={hint ? open : undefined}
        title={hint ? 'My account' : 'Sign in'}
        className="glass-soft text-chalk/70 hover:text-accent relative flex h-9 min-w-9 items-center justify-center !rounded-full transition-colors disabled:opacity-60"
      >
        <span className="account-out relative z-10 flex items-center gap-1.5 xl:px-3">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="8.2" r="3.7" stroke="currentColor" strokeWidth="1.8" />
            <path d="M4.6 20.2c.9-3.6 3.8-5.6 7.4-5.6s6.5 2 7.4 5.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <span className="hidden text-[13px] font-medium whitespace-nowrap xl:block">Sign in</span>
        </span>
        <span className="account-in from-sun to-gold text-onbrand absolute inset-0.5 z-10 flex items-center justify-center rounded-full bg-gradient-to-br text-[13px] font-bold" />
      </button>

      {hint && open && (
        <div className="glass-strong bg-void absolute top-[calc(100%+0.75rem)] right-0 w-56 p-2">
          <div className="relative z-10">
            {links.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={row}>
                {l.label}
              </Link>
            ))}
            <button type="button" onClick={signOut} className={`${row} border-chalk/10 text-chalk/60 mt-1 rounded-t-none border-t`}>
              Sign out
            </button>
          </div>
        </div>
      )}

      {problem && (
        <p role="alert" className="glass-strong bg-void text-ember absolute top-[calc(100%+0.75rem)] right-0 w-64 p-4 text-[13px]">
          <span className="relative z-10">{problem}</span>
        </p>
      )}
    </div>
  )
}
