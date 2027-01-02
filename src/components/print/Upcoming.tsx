// REUSE-CHECKED: upcoming|coming soon -> uses the shared Upcoming button; these two only give it the shape of this page's choices.

import { Upcoming } from '@/components/ui/Upcoming'

export function UpcomingTile({ label, hint }: { label: string; hint?: string }) {
  return (
    <Upcoming className="h-full w-full rounded-2xl !border-2 px-3.5 py-3 text-left">
      <span className="block text-sm font-semibold">{label}</span>
      {hint && <span className="mt-0.5 block text-[12px] leading-snug">{hint}</span>}
    </Upcoming>
  )
}

export function UpcomingColours({ colours }: { colours: readonly { label: string; hex: string }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Upcoming colours">
      {colours.map((c) => (
        <li key={c.label}>
          <Upcoming className="rounded-2xl px-2.5 py-1.5 text-[13px]">
            <span className="flex items-center gap-1.5">
              <span className="border-chalk/25 block h-4 w-4 rounded-full border opacity-50" style={{ background: c.hex }} />
              {c.label}
            </span>
          </Upcoming>
        </li>
      ))}
    </ul>
  )
}
