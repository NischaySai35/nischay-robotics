// REUSE-CHECKED: ErrorBoundary|componentDidCatch -> none existed, so one part that failed to load removed the whole page.

import { Component, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { notify, onNotice, reloadNow } from '@/lib/fresh'
import type { Notice } from '@/lib/fresh'

/** Around every part that loads later. When it fails, only this part is missing. `quiet`: decoration, nobody needs to know. */
export class Part extends Component<{ children: ReactNode; quiet?: boolean; fallback?: ReactNode; onFail?: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    if (!this.props.quiet) notify('broken')
    this.props.onFail?.()
  }
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children
  }
}

/** One message at the bottom of the screen, above every window. */
export function UpdateNotice() {
  const [notice, setNotice] = useState<Notice | null>(null)
  useEffect(() => onNotice((n) => setNotice((now) => (now === 'old' ? now : n))), [])
  if (!notice) return null
  return (
    <div role="alert" className="fixed inset-x-4 bottom-4 z-[200] mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#14141f] px-5 py-4 text-sm text-white shadow-2xl">
      <p className="min-w-0 flex-1 basis-56">
        {notice === 'old' ? 'Our website was just updated. Load the new version to go on. Choices on this page may need to be made again.' : 'A part of this page did not load. Check your internet, then load the page again.'}
      </p>
      <button type="button" onClick={() => void reloadNow()} className="from-sun via-gold to-ember text-onbrand min-h-11 rounded-full bg-gradient-to-br px-5 text-sm font-semibold">
        Load again
      </button>
    </div>
  )
}
