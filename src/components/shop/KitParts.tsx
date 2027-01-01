// REUSE-CHECKED: kit card|comparison table|upgrade|sticky bar -> ProductCard is a compact grid card and Products.tsx PriceCard is the R&D waitlist card; neither compares kits. Everything here reads prices.ts.

import { useEffect, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Link } from '@/components/ui/Link'
import { ArrowIcon, Button } from '@/components/ui/primitives'
import { findProduct, imageAlt, imageNote, inr } from '@/content/catalog'
import type { CatalogItem } from '@/content/catalog'
import { promises } from '@/content/kitPages'
import { canDrive, kitContents, kitList, kits, partIds, parts, saving, separatePrice, smallToLarge } from '@/content/prices'
import type { Kit, KitId, PartId } from '@/content/prices'
import { isRender } from '@/content/renders'
import { thumb } from '@/content/thumbs'
import { whatsappOrder, whatsappQuotation } from '@/lib/order'

/* -- Small shared bits ------------------------------------------------------ */

/** On every picture that is a 3D render, so nobody takes it for a photo. */
export function RenderTag({ src, className = 'bottom-3 left-3' }: { src: string; className?: string }) {
  if (!isRender(src)) return null
  return (
    <span className={`pointer-events-none absolute z-10 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white ${className}`}>Render</span>
  )
}

/** Big price, then what the parts cost one by one, then the saving in rupees. */
export function KitPrice({ kit, large = false }: { kit: Kit; large?: boolean }) {
  return (
    <div>
      <p className={`text-gold-grad font-display leading-none font-bold ${large ? 'text-5xl' : 'text-4xl'}`}>{inr(kit.price)}</p>
      <p className={`text-chalk/65 mt-2.5 ${large ? 'text-base' : 'text-sm'}`}>{inr(separatePrice(kit))} if bought separately</p>
      <p className={`text-zest font-bold ${large ? 'text-base' : 'text-sm'}`}>You save {inr(saving(kit))}</p>
    </div>
  )
}

export function KitBadge({ kit }: { kit: Kit }) {
  if (!kit.badge) return null
  return (
    <span className={`inline-block w-fit rounded-full px-3 py-1 text-[11px] font-bold ${kit.id === 'large' ? 'bg-gold text-onbrand' : 'bg-chalk/10 text-chalk'}`}>
      {kit.badge}
    </span>
  )
}

/**
 * Phones read Large, Mega, Small (the order in the page). From 768px of room
 * the columns show Mega, Large, Small, so Large stands in the middle.
 */
const WIDE_ORDER: Record<KitId, string> = { mega: '@3xl:order-1', large: '@3xl:order-2', small: '@3xl:order-3' }

/* -- Three kits side by side ------------------------------------------------ */

function KitCard({ kit }: { kit: Kit }) {
  const item = findProduct(kit.slug)
  if (!item) return null
  const main = kit.id === 'large'
  const src = item.images[0]
  return (
    <article
      className={`${main ? 'glass-strong ring-gold z-10 ring-2 @3xl:-my-4' : 'glass'} flex flex-col overflow-hidden ${WIDE_ORDER[kit.id]}`}
    >
      <Link to={`/shop/${kit.slug}`} className="relative block aspect-[4/3] overflow-hidden" aria-label={`See the ${kit.size} kit`}>
        <img src={thumb(src)} alt={imageAlt[src] ?? kit.name} loading="lazy" width={800} height={600} className="h-full w-full object-cover" />
        <RenderTag src={src} />
      </Link>
      <div className={`relative z-10 flex flex-1 flex-col p-5 ${main ? '@3xl:pb-8' : ''}`}>
        <div className="flex min-h-6 items-center">
          <KitBadge kit={kit} />
        </div>
        <h3 className={`mt-2 ${main ? 'text-2xl' : 'text-xl'}`}>
          <Link to={`/shop/${kit.slug}`} className="hover:text-accent transition-colors">
            {kit.name}
          </Link>
        </h3>
        <p className="text-chalk/70 mt-2 text-sm leading-relaxed @3xl:min-h-[2.9em]">{kit.line}</p>
        <div className="mt-4">
          <KitPrice kit={kit} />
        </div>
        <div className="mt-5 flex flex-col gap-2">
          <Button href={whatsappOrder(item)} external variant={main ? 'primary' : 'glass'} className={`w-full ${main ? '!py-3.5 !text-[15px]' : ''}`}>
            Order on WhatsApp
          </Button>
          <Link to={`/shop/${kit.slug}`} className="text-chalk/70 hover:text-accent inline-flex items-center justify-center gap-2 py-2 text-[13px] font-semibold transition-colors">
            See the {kit.size} kit <ArrowIcon />
          </Link>
        </div>
        <ul className="border-chalk/10 text-chalk/75 mt-3 space-y-1.5 border-t pt-4 text-sm">
          {[...kitContents(kit), 'Manual'].map((x) => (
            <li key={x} className="flex gap-2.5">
              <span className="bg-gold mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden="true" />
              {x}
            </li>
          ))}
        </ul>
        {(kit.notIncluded ?? kit.madeToOrder) && <p className="mt-4 text-[13px] leading-relaxed font-semibold">{kit.notIncluded ?? kit.madeToOrder}</p>}
        {imageNote(src, kit.id) && <p className="text-chalk/60 mt-3 text-[12px] leading-relaxed">{imageNote(src, kit.id)}</p>}
      </div>
    </article>
  )
}

export function KitCards() {
  return (
    <div className="@container">
      <div className="grid items-stretch gap-5 @3xl:grid-cols-3 @3xl:gap-4 @3xl:py-4">
        {kitList.map((k) => (
          <KitCard key={k.id} kit={k} />
        ))}
      </div>
    </div>
  )
}

/* -- Comparison table ------------------------------------------------------- */

const ROWS: readonly { label: string; cell: (k: Kit) => ReactNode; strong?: boolean }[] = [
  ...partIds.map((id) => ({ label: parts[id].plural, cell: (k: Kit) => k.contents[id] || 'None' })),
  { label: 'Manual', cell: () => 'Yes' },
  { label: 'Can it drive?', cell: (k) => (canDrive(k) ? 'Yes' : 'No'), strong: true },
  { label: 'Price', cell: (k) => inr(k.price), strong: true },
  { label: 'If bought separately', cell: (k) => inr(separatePrice(k)) },
  { label: 'You save', cell: (k) => inr(saving(k)), strong: true },
  { label: 'Delivery', cell: (k) => (k.madeToOrder ? 'Made to order' : 'In stock') },
  { label: 'Best for', cell: (k) => k.bestFor },
]

/**
 * A grid with table roles, not a <table>: the columns change order between
 * phone and desktop, and on phones each row's name sits on its own line so
 * three columns fit.
 */
export function CompareTable({ current }: { current?: KitId }) {
  const cols = '@3xl:grid-cols-[minmax(150px,1.1fr)_repeat(3,minmax(0,1fr))]'
  const col = (k: Kit) => `${WIDE_ORDER[k.id]} ${k.id === 'large' ? 'bg-gold/15' : ''}`
  return (
    <div className="@container">
      <div role="table" aria-label="Compare the three Tetrobot kits" className="glass overflow-hidden text-sm">
        <div role="row" className={`relative z-10 grid grid-cols-3 ${cols}`}>
          <span role="columnheader" className="sr-only @3xl:not-sr-only @3xl:px-4 @3xl:py-4">
            <span className="text-chalk/60">Kit</span>
          </span>
          {kitList.map((k) => (
            <span key={k.id} role="columnheader" className={`px-3 py-4 text-center ${col(k)}`}>
              <Link to={`/shop/${k.slug}`} className="font-display hover:text-accent text-base font-bold">
                {k.size}
              </Link>
              {(k.id === current || k.badge) && (
                <span className="text-chalk/65 mt-0.5 block text-[11px]">{k.id === current ? 'This kit' : k.badge}</span>
              )}
            </span>
          ))}
        </div>
        {ROWS.map((r) => (
          <div key={r.label} role="row" className={`border-chalk/10 relative z-10 grid grid-cols-3 border-t ${cols}`}>
            <span role="rowheader" className="text-chalk/65 bg-chalk/[0.04] col-span-3 px-3 py-1.5 text-center text-[12px] font-medium @3xl:col-span-1 @3xl:bg-transparent @3xl:px-4 @3xl:py-3 @3xl:text-left @3xl:text-sm">
              {r.label}
            </span>
            {kitList.map((k) => (
              <span key={k.id} role="cell" className={`flex items-center justify-center px-2 py-2.5 text-center leading-snug @3xl:py-3 ${r.strong ? 'font-bold' : ''} ${col(k)}`}>
                {r.cell(k)}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/* -- Buy box ---------------------------------------------------------------- */

export function QuotationLink({ item }: { item: CatalogItem }) {
  return (
    <p className="text-chalk/70 text-[13px]">
      Buying for a college, lab or company?{' '}
      <a href={whatsappQuotation(item)} target="_blank" rel="noreferrer noopener" className="text-accent font-semibold underline underline-offset-4">
        Ask us for a quotation.
      </a>
    </p>
  )
}

/** The promises the policies make, next to the buy button. */
export function Promises() {
  return (
    <ul className="grid gap-x-5 gap-y-2 text-[13px] sm:grid-cols-2">
      {promises.map((p) => (
        <li key={p.text} className="flex gap-2.5">
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="text-zest mt-[3px] shrink-0">
            <path d="M2.5 7.4l3 3L11.5 3.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {p.to ? (
            <Link to={p.to} className="text-chalk/80 hover:text-accent underline-offset-4 hover:underline">
              {p.text}
            </Link>
          ) : (
            <span className="text-chalk/80">{p.text}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Small page: what it really costs to make Small drive, next to Large. */
export function UpgradeToLarge() {
  const u = smallToLarge
  return (
    <div className="border-gold bg-gold/10 rounded-3xl border-2 p-5">
      <p className="font-display text-lg font-bold">Want it to drive?</p>
      <p className="text-chalk/80 mt-1.5 text-sm leading-relaxed">
        Small + {u.wheels} wheels costs {inr(u.withWheels)}. For {inr(u.more)} more, Large also gives you{' '}
        {u.extra.map(({ id, n }) => `${n === 1 ? 'one extra' : `${n} extra`} ${n === 1 ? parts[id].name : parts[id].plural} (${inr(parts[id].price)} on its own)`).join(' and ')}.
      </p>
      <Link to={`/shop/${kits.large.slug}`} className="from-sun via-gold to-ember text-onbrand mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-br px-5 py-2.5 text-[13px] font-bold">
        See the Large kit <ArrowIcon />
      </Link>
    </div>
  )
}

/** Module and tip pages. */
export function KitSavesMore() {
  return (
    <p className="border-gold bg-gold/10 rounded-2xl border-l-4 px-4 py-3 text-sm leading-relaxed">
      Building a full robot? The{' '}
      <Link to={`/shop/${kits.large.slug}`} className="text-accent font-semibold underline underline-offset-4">
        Large kit
      </Link>{' '}
      saves you {inr(saving(kits.large))} compared with buying the parts separately.
    </p>
  )
}

/* -- Parts ------------------------------------------------------------------ */

function PartTile({ id, children }: { id: PartId; children: ReactNode }) {
  const p = parts[id]
  return (
    <Link to={`/shop/${p.slug}`} className="glass group flex h-full flex-col overflow-hidden">
      <span className="relative block aspect-[4/3] overflow-hidden">
        <img src={thumb(p.image)} alt={imageAlt[p.image] ?? p.name} loading="lazy" width={800} height={600} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <RenderTag src={p.image} />
      </span>
      <span className="relative z-10 flex flex-1 flex-col p-4">{children}</span>
    </Link>
  )
}

export function InTheBox({ kit }: { kit: Kit }) {
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        {partIds
          .filter((id) => kit.contents[id] > 0)
          .map((id) => (
            <li key={id}>
              <PartTile id={id}>
                <span className="text-accent font-display text-2xl font-bold">{kit.contents[id]} ×</span>
                <span className="mt-0.5 text-sm font-semibold sm:text-base">{parts[id].name}</span>
              </PartTile>
            </li>
          ))}
      </ul>
      <p className="text-chalk/70 mt-4 text-sm">Plus the manual: connecting parts, Wi-Fi setup and first steps.</p>
      {kit.notIncluded && <p className="mt-2 text-sm font-semibold">{kit.notIncluded}</p>}
    </>
  )
}

export function AddMoreLater() {
  return (
    <>
      <p className="text-chalk/75 text-base">Every new module works with the kit you already have.</p>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5">
        {partIds
          .filter((id) => id !== 'masterBox')
          .map((id) => (
            <li key={id}>
              <PartTile id={id}>
                <span className="text-sm font-semibold">{parts[id].name}</span>
                <span className="text-gold-grad font-display mt-auto pt-2 text-lg font-bold">{inr(parts[id].price)}</span>
              </PartTile>
            </li>
          ))}
      </ul>
    </>
  )
}

/* -- Phone: price and order button that stay on screen ---------------------- */

/** Hidden while the page's own buy buttons are on screen, so there is never a double. */
export function StickyBuyBar({ kit, item, buttons }: { kit: Kit; item: CatalogItem; buttons: readonly RefObject<HTMLElement | null>[] }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const visible = new Set<Element>()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target)
        else visible.delete(e.target)
      }
      setShow(visible.size === 0)
    })
    for (const r of buttons) if (r.current) io.observe(r.current)
    return () => io.disconnect()
  }, [buttons])
  return (
    <div
      data-buy-bar
      className={`bg-ink border-chalk/10 fixed inset-x-0 bottom-0 z-40 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-12px_rgba(0,0,0,0.25)] transition-transform duration-300 lg:hidden ${
        show ? 'translate-y-0' : 'invisible translate-y-full'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="text-chalk/65 block text-[11px]">{kit.size} kit</span>
          <span className="font-display block text-xl leading-tight font-bold">{inr(kit.price)}</span>
        </span>
        <Button href={whatsappOrder(item)} external className="!px-5">
          Order on WhatsApp
        </Button>
      </div>
    </div>
  )
}

