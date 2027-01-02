// REUSE-CHECKED: category|sidebar|chips -> replaces the text list and the phone chips that were inside Shop.tsx; one set of buttons for both sizes.

import { Link } from '@/components/ui/Link'
import { ArrowIcon } from '@/components/ui/primitives'
import { Upcoming } from '@/components/ui/Upcoming'
import { WireIcon } from '@/components/ui/WireIcon'
import { categories, listed } from '@/content/catalog'
import type { CategoryId } from '@/content/catalog'
import { departments, tileNames } from '@/content/departments'
import type { Department } from '@/content/departments'
import { thumb } from '@/content/thumbs'
import { upcomingDepartments } from '@/content/upcoming'
import { useWaitlist } from '@/lib/waitlistContext'

// Phones: picture on top, name under it, four in a row. Wider: picture left, name right.
const BOX = 'flex h-full w-full flex-col items-center gap-1.5 rounded-2xl border px-1 py-2 text-center transition-colors sm:flex-row sm:gap-2.5 sm:p-2 sm:text-left lg:gap-3'
const OFF = 'glass-soft border-chalk/10 hover:border-gold text-chalk'
const ON = 'from-sun to-gold text-onbrand border-transparent bg-gradient-to-br'

function Picture({ of }: { of: Department['picture'] | 'all' }) {
  const box = 'bg-chalk/[0.06] relative z-10 flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl'
  if (of !== 'all' && 'src' in of)
    return (
      <span className={box}>
        <img src={thumb(of.src, 's')} alt="" className="h-full w-full object-cover" />
      </span>
    )
  if (of !== 'all')
    return (
      <span className={box}>
        <WireIcon size={26} />
      </span>
    )
  return (
    <span className={box}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
      </svg>
    </span>
  )
}

function Words({ label, hint }: { label: string; hint?: string }) {
  return (
    <span className="relative z-10 w-full min-w-0 sm:flex-1">
      <span className="block text-[11px] leading-tight font-semibold sm:text-[13px] lg:text-sm">{label}</span>
      {hint && <span className="mt-0.5 hidden text-[11px] leading-tight opacity-70 lg:block">{hint}</span>}
    </span>
  )
}

/** Four in a row above the products on phones, one column beside them on wide screens. */
export function DepartmentButtons({
  department,
  onPick,
}: {
  department?: Department
  /** Gets the button's id, or '' for all products. */
  onPick: (id: string) => void
}) {
  return (
    <nav aria-label="Categories">
      <ul className="grid grid-cols-4 gap-1.5 sm:grid-cols-3 sm:gap-2 lg:grid-cols-1">
        <li>
          <button type="button" onClick={() => onPick('')} aria-current={department ? undefined : 'true'} className={`${BOX} ${department ? OFF : ON}`}>
            <Picture of="all" />
            <Words label="All products" />
          </button>
        </li>
        {departments.map((d) => {
          const on = d.id === department?.id
          return (
            <li key={d.id}>
              {d.to ? (
                <Link to={d.to} className={`${BOX} ${OFF}`}>
                  <Picture of={d.picture} />
                  <Words label={d.label} hint={d.hint} />
                  <span className="relative z-10 mr-1 hidden opacity-60 lg:block">
                    <ArrowIcon />
                  </span>
                </Link>
              ) : (
                <button type="button" onClick={() => onPick(d.id)} aria-current={on ? 'true' : undefined} className={`${BOX} ${on ? ON : OFF}`}>
                  <Picture of={d.picture} />
                  <Words label={d.label} hint={d.hint} />
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {/* Phones: one row to swipe, so the products stay close to the top. */}
      <p className="text-chalk/60 mt-3 text-[11px] font-semibold lg:mt-4">Upcoming categories</p>
      <ul className="-mx-5 mt-1 flex gap-1.5 overflow-x-auto px-5 pt-1 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {upcomingDepartments.map((name) => (
          <li key={name} className="shrink-0">
            <Upcoming className="rounded-xl px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap">{name}</Upcoming>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Grey names of products we do not sell yet, after the real ones. */
export function UpcomingList({ title, names, className = 'mt-5' }: { title: string; names: readonly string[]; className?: string }) {
  const join = useWaitlist()
  if (names.length === 0) return null
  return (
    <div className={className}>
      <p className="text-chalk/60 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px] font-semibold">
        {title}
        <button type="button" onClick={() => join(undefined, names)} className="text-accent hover:text-sun font-semibold underline underline-offset-4">
          Tell me when one is here
        </button>
      </p>
      <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
        {names.map((name) => (
          <li key={name}>
            <Upcoming className="h-full w-full rounded-2xl px-3 py-3 text-[13px] leading-tight font-semibold">{name}</Upcoming>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Picture tiles for the sections inside the chosen button, e.g. TETROBOT: kits, modules, tool tips. Tap again to see all. */
export function SectionTiles({ department, category, onPick }: { department: Department; category?: CategoryId; onPick: (id: string) => void }) {
  const inside = department.categories ?? []
  if (inside.length < 2) return null
  return (
    <ul className="mt-4 grid grid-cols-4 gap-2 sm:gap-3" aria-label={`Inside ${department.label}`}>
      {inside.map((c) => {
        const on = c === category
        const photo = (listed.find((p) => p.category === c && p.kit === 'large') ?? listed.find((p) => p.category === c))?.images[0]
        return (
          <li key={c}>
            <button type="button" onClick={() => onPick(on ? department.id : c)} aria-pressed={on} className="group block w-full text-center">
              <span
                className={`bg-ink block aspect-[4/3] overflow-hidden rounded-xl border-2 transition-colors sm:rounded-2xl lg:aspect-[16/9] ${
                  on ? 'border-gold' : 'group-hover:border-gold/60 border-transparent'
                }`}
              >
                {photo && <img src={thumb(photo)} alt="" className="h-full w-full object-cover" />}
              </span>
              <span className={`mt-1.5 block text-[11px] leading-tight font-semibold sm:text-[13px] ${on ? 'text-accent' : 'text-chalk/80'}`}>
                {tileNames[c] ?? categories[c].label}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
