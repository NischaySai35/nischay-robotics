// REUSE-CHECKED: card|price|stars|rating -> PriceCard in sections/Products.tsx is the Modules page's large plan card (features list, waitlist CTA); shop needs a compact image-led card and rating stars, which didn't exist.

import { useEffect, useState } from 'react'
import { Link } from '@/components/ui/Link'
import { availabilityLabel, categories, deliveryDaysFor, hasPriceRange, inr, productPath } from '@/content/catalog'
import { CardPhotos } from '@/components/shop/CardPhotos'
import { AddToCart, Heart } from '@/components/shop/CartParts'
import { accountsOpen } from '@/lib/account/types'
import { kits, saving, separatePrice } from '@/content/prices'
import type { CatalogItem } from '@/content/catalog'
import type { ReviewSummary } from '@/content/structuredData'
import { useOrderButton } from '@/lib/account/orderContext'
import { whatsappOrder } from '@/lib/order'

/* -- Stars ----------------------------------------------------------------- */

function Star({ fill, size }: { fill: number; size: number }) {
  // fill: 0..1 — partial stars for averages like 4.3
  const id = `s${Math.round(fill * 100)}`
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={id}>
          <stop offset={`${fill * 100}%`} stopColor="var(--color-gold)" />
          <stop offset={`${fill * 100}%`} stopColor="currentColor" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"
        fill={`url(#${id})`}
        stroke="var(--color-ember)"
        strokeOpacity={fill > 0 ? 0.6 : 0.25}
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="text-chalk inline-flex items-center gap-0.5" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} size={size} fill={Math.max(0, Math.min(1, value - i))} />
      ))}
    </span>
  )
}

export function RatingLine({ summary, size = 14 }: { summary?: ReviewSummary; size?: number }) {
  if (!summary || summary.count === 0) {
    return <span className="text-chalk/40 text-[12px]">No reviews yet</span>
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px]">
      <Stars value={summary.average} size={size} />
      <span className="text-chalk/70 font-semibold">{summary.average.toFixed(1)}</span>
      <span className="text-chalk/40">({summary.count})</span>
    </span>
  )
}

/** Clickable 1–5 picker for the review form. */
export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
          className="text-chalk p-0.5 transition-transform hover:scale-110"
        >
          <Star size={26} fill={shown >= n ? 1 : 0} />
        </button>
      ))}
    </div>
  )
}

/* -- Price & stock --------------------------------------------------------- */

/** `exact`: show the price as it is (a chosen version), without "From". */
export function Price({ item, large = false, exact = false }: { item: CatalogItem; large?: boolean; exact?: boolean }) {
  if (item.price === null) {
    return (
      <span className={`text-chalk/50 ${large ? 'text-xl' : 'text-sm'}`}>
        {item.availability === 'preorder' ? 'Price at launch' : 'Price on request'}
      </span>
    )
  }
  const kit = item.kit && kits[item.kit]
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      {hasPriceRange(item) && !exact && <span className="text-chalk/50 text-[12px] font-semibold">From</span>}
      <span className={`text-gold-grad font-display font-bold ${large ? 'text-4xl' : 'text-xl'}`}>{inr(item.price)}</span>
      {kit && (
        <span className={`block w-full ${large ? 'mt-1 text-[15px]' : 'mt-0.5 text-[12px]'}`}>
          <span className="text-chalk/60 block">{inr(separatePrice(kit))} if bought separately</span>
          <span className="text-zest block font-bold">You save {inr(saving(kit))}</span>
        </span>
      )}
    </span>
  )
}

export function StockBadge({ item }: { item: CatalogItem }) {
  const tone =
    item.availability === 'in_stock'
      ? 'bg-zest/15 text-zest'
      : item.availability === 'preorder' || item.availability === 'made_to_order' || item.availability === 'backorder'
        ? 'bg-gold/15 text-accent'
        : 'bg-chalk/10 text-chalk/55'
  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] uppercase ${tone}`}>
      {availabilityLabel[item.availability]}
    </span>
  )
}

/* -- No photo yet ---------------------------------------------------------- */

/** Fills the photo area of a product that has no photos (made-to-order work), so it never shows blank. */
export function NoPhoto({ item, large = false }: { item: CatalogItem; large?: boolean }) {
  const title = item.noPhoto?.title ?? item.name
  const points = item.noPhoto?.points ?? item.highlights.slice(0, 4)
  return (
    <span
      className={`from-sun/25 via-gold/10 to-ember/20 absolute inset-0 flex flex-col justify-center bg-gradient-to-br ${
        large ? 'gap-4 p-8 sm:p-12' : 'gap-2.5 p-5'
      }`}
    >
      <span className="text-accent text-[10px] font-bold tracking-[0.2em] uppercase">{availabilityLabel[item.availability]}</span>
      <span className={`font-display text-chalk leading-[1.1] font-bold ${large ? 'text-3xl sm:text-4xl' : 'text-xl'}`}>{title}</span>
      <span className={`flex-wrap gap-1.5 ${large ? 'flex' : 'hidden sm:flex'}`}>
        {points.map((p) => (
          <span
            key={p}
            className={`border-chalk/15 text-chalk/70 rounded-full border font-semibold ${large ? 'px-3 py-1.5 text-[13px]' : 'px-2.5 py-1 text-[11px]'}`}
          >
            {p}
          </span>
        ))}
      </span>
      <span className={`text-chalk/50 ${large ? 'text-sm' : 'hidden text-[11px] sm:block'}`}>Send a photo or a sketch — we design, print and test it.</span>
    </span>
  )
}

/* -- Card ------------------------------------------------------------------ */

/** What the button on a card does: order at once when nothing has to be chosen, otherwise open the product. */
function CardButton({ item }: { item: CatalogItem }) {
  const order = useOrderButton(item)
  const cls = 'inline-flex w-full items-center justify-center gap-2 rounded-full px-2 py-2.5 text-center text-[12px] font-semibold transition-colors sm:text-[13px]'
  const main = `${cls} from-sun via-gold to-ember text-onbrand bg-gradient-to-br hover:brightness-105`
  const quiet = `${cls} border-chalk/15 text-chalk/80 hover:border-gold hover:text-chalk border`
  if (item.checkout.type === 'waitlist' || item.availability === 'out_of_stock' || item.availability === 'preorder') {
    return (
      <Link to={productPath(item)} className={quiet}>
        See details
      </Link>
    )
  }
  if (item.variants) {
    return (
      <Link to={productPath(item)} className={main}>
        Choose version
      </Link>
    )
  }
  if (order.saved && 'onClick' in order.props) {
    return (
      <button type="button" onClick={order.props.onClick} className={main}>
        {order.label}
        <span className="sr-only">: {item.name}</span>
      </button>
    )
  }
  const pay = item.checkout.type === 'link' ? item.checkout.url : null
  return (
    <a href={pay ?? whatsappOrder(item)} target="_blank" rel="noreferrer noopener" className={item.price === null ? quiet : main}>
      {pay ? 'Buy now' : item.price === null ? 'Ask for a price' : 'Order on WhatsApp'}
      <span className="sr-only">: {item.name}</span>
    </a>
  )
}

/** `label`: show the category above the name, for lists that mix categories. */
/**
 * "Paid today: with you by Sat, 16 Jan". The promised days of this product,
 * counted from today. Worked out in the visitor's browser after the page is
 * there, so the built files never carry yesterday's date. Nothing for a
 * product without a fixed time.
 */
export function DeliveryDate({ item, className = '' }: { item: Pick<CatalogItem, 'stockNote' | 'availability' | 'price'>; className?: string }) {
  const days = deliveryDaysFor(item)
  const [by, setBy] = useState('')
  useEffect(() => {
    if (days === null) return setBy('')
    const d = new Date()
    d.setDate(d.getDate() + days)
    setBy(d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }))
  }, [days])
  if (!by) return null
  return (
    <p className={`text-chalk/75 ${className}`}>
      Paid today: with you by <span className="text-chalk font-bold">{by}</span>. <span className="text-chalk/60">An estimate. The days count from your payment.</span>
    </p>
  )
}

export function ProductCard({ item, summary, label = true }: { item: CatalogItem; summary?: ReviewSummary; label?: boolean }) {
  return (
    <article className="glass group relative flex h-full flex-col overflow-hidden transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1">
      <Link to={productPath(item)} className="flex flex-1 flex-col">
        <span className="bg-ink relative block aspect-[4/3] overflow-hidden">
          {item.images[0] ? <CardPhotos item={item} /> : <NoPhoto item={item} />}
          {item.variants && (
            <span className="bg-ink/85 text-chalk absolute top-3 right-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur">
              {item.variants.length > 3 ? `${item.variants.length} versions` : item.variants.map((v) => v.label).join(' · ')}
            </span>
          )}
          {item.kit && kits[item.kit].badge && (
            <span className="bg-gold text-onbrand absolute top-3 left-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-bold">
              {kits[item.kit].badge}
            </span>
          )}
        </span>
        <span className="relative z-10 flex flex-1 flex-col gap-2 p-3.5 pb-0 sm:p-5 sm:pb-0">
          {label && (
            <span className="text-chalk/50 text-[10px] font-semibold tracking-[0.14em] uppercase">{categories[item.category].label}</span>
          )}
          <span className="group-hover:text-accent line-clamp-3 text-[13px] leading-snug font-semibold transition-colors sm:text-[15px]">{item.name}</span>
          {summary && summary.count > 0 && <RatingLine summary={summary} size={12} />}
          <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
            <Price item={item} />
            <StockBadge item={item} />
          </span>
        </span>
      </Link>
      {/* Over the photo, outside the link: a press on the heart must not open the product. */}
      {accountsOpen && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 aspect-[4/3]">
          <span className="pointer-events-auto absolute right-2 bottom-2">
            <Heart item={item} className="bg-void/70 backdrop-blur" />
          </span>
        </div>
      )}
      <div className="relative z-10 flex items-center gap-2 p-3.5 pt-3 sm:p-5 sm:pt-4">
        <span className="min-w-0 flex-1">
          <CardButton item={item} />
        </span>
        <AddToCart item={item} look="icon" className="w-11 shrink-0" />
      </div>
    </article>
  )
}
