// REUSE-CHECKED: category|sidebar|chips -> replaces the text list and the phone chips that were inside Shop.tsx; one set of buttons for both sizes.

import { Link } from '@/components/ui/Link'
import { ArrowIcon } from '@/components/ui/primitives'
import { WireIcon } from '@/components/ui/WireIcon'
import { categories, listed } from '@/content/catalog'
import type { CategoryId } from '@/content/catalog'
import { departments, tileNames } from '@/content/departments'
import type { Department } from '@/content/departments'
import { thumb } from '@/content/thumbs'

// Phones: picture on top, name under it, four in a row. Wider: picture left, name right.
const BOX = 'flex h-full w-full flex-col items-center gap-1.5 rounded-2xl border px-1 py-2 text-center transition-colors sm:flex-row sm:gap-2.5 sm:p-2 sm:text-left lg:gap-3'
const OFF = 'glass-soft border-chalk/10 hover:border-gold text-chalk'
const ON = 'from-sun to-gold text-onbrand border-transparent bg-gradient-to-br'

function Picture({ of }: { of: Department['picture'] | 'all' }) {
  const box = 'bg-chalk/[0.06] relative z-10 flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl'
  if (of !== 'all' && 'src' in of)
    return (
      <span className={box}>
        <img src={thumb(of.src)} alt="" className="h-full w-full object-cover" />
      </span>
    )
  if (of !== 'all' && of.icon === 'wires')
    return (
      <span className={box}>
        <WireIcon size={26} />
      </span>
    )
  return (
    <span className={box}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {of === 'all' ? (
          <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
        ) : of.icon === 'light' ? (
          <path d="M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.6.6-.5 1.5-.5 1.5H9s.1-.9-.5-1.5Z" />
        ) : (
          <path d="M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" />
        )}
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
              {d.soon ? (
                <div className={`${BOX} bg-chalk/[0.04] border-chalk/10 text-chalk/55 border-dashed`}>
                  <Picture of={d.picture} />
                  <span className="w-full min-w-0 sm:flex-1">
                    <span className="block text-[11px] leading-tight font-semibold sm:text-[13px] lg:text-sm">{d.label}</span>
                    <span className="mt-0.5 block text-[10px] leading-tight sm:text-[11px]">Coming soon</span>
                  </span>
                </div>
              ) : d.to ? (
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
    </nav>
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
