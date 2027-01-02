// REUSE-CHECKED: coming soon|disabled|tooltip -> only the shop's LED button had its own grey box; now the shop, the 3D printing page and the cable builder share this one.

import type { ReactNode } from 'react'

/**
 * Something we do not sell yet: grey, and nothing happens on a click.
 * With a mouse or the keyboard, "Upcoming" shows above it. Phones have no
 * hover, so there the word is always visible under the name.
 *
 *   <Upcoming className="rounded-full px-4 py-2">SLA printing</Upcoming>
 *
 * Size and shape come from `className`. Never add a price, date or specification.
 */
export function Upcoming({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-disabled="true"
      className={`group/upcoming bg-chalk/[0.04] border-chalk/15 text-chalk/55 relative cursor-not-allowed border border-dashed ${className}`}
    >
      {children}
      <span className="sr-only">, upcoming</span>
      <span aria-hidden="true" className="mt-0.5 hidden text-[10px] leading-tight font-medium [@media(hover:none)]:block">
        Upcoming
      </span>
      <span
        aria-hidden="true"
        className="bg-chalk text-void pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 hidden -translate-x-1/2 rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap group-hover/upcoming:block group-focus-visible/upcoming:block"
      >
        Upcoming
      </span>
    </button>
  )
}
