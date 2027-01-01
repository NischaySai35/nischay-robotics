// REUSE-CHECKED: card|price|stars|rating -> PriceCard in sections/Products.tsx is the Modules page's large plan card (features list, waitlist CTA); shop needs a compact image-led card and rating stars, which didn't exist.

import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { useReducedMotion } from '@/hooks/useEnvironment'
import { Link } from '@/components/ui/Link'
import { availabilityLabel, categories, inr, productPath } from '@/content/catalog'
import { RenderTag } from '@/components/shop/KitParts'
import { kits, saving, separatePrice } from '@/content/prices'
import { thumb } from '@/content/thumbs'
import type { CatalogItem } from '@/content/catalog'
import type { ReviewSummary } from '@/content/structuredData'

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
      {item.variants && !exact && <span className="text-chalk/50 text-[12px] font-semibold">From</span>}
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
      : item.availability === 'preorder' || item.availability === 'made_to_order'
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

/** Photos a card cycles through, and how long each one holds. */
const CARD_PHOTOS = 4
const CARD_MS = 3200

/** Small stable number from a slug, so neighbouring cards don't all change photo at the same moment. */
const stagger = (slug: string) => [...slug].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) % CARD_MS

/**
 * The card's photo, sliding through the product's first few images like a
 * store listing. Only while the card is on screen and not hovered; a photo
 * is fetched only just before it is shown. Server render = first photo only.
 */
function CardPhotos({ item }: { item: CatalogItem }) {
  const photos = item.images.slice(0, CARD_PHOTOS)
  const n = photos.length
  const [i, setI] = useState(0)
  const [reach, setReach] = useState(0)
  const [hover, setHover] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { margin: '-10% 0px -10% 0px' })
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced || !inView || hover || n < 2) return
    let id = 0
    const t = window.setTimeout(() => {
      const next = () => setI((x) => (x + 1) % n)
      next()
      id = window.setInterval(next, CARD_MS)
    }, CARD_MS / 2 + stagger(item.slug))
    return () => {
      window.clearTimeout(t)
      window.clearInterval(id)
    }
  }, [reduced, inView, hover, n, item.slug])

  // Mount the photo after the current one ahead of time so it is loaded when its turn comes.
  useEffect(() => {
    if (inView && !reduced) setReach((r) => Math.max(r, Math.min(i + 1, n - 1)))
  }, [i, inView, reduced, n])

  return (
    <span ref={ref} className="absolute inset-0" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      {photos.slice(0, reach + 1).map((src, k) => (
        <img
          key={src}
          src={thumb(src)}
          alt={k === 0 ? item.name : ''}
          aria-hidden={k === 0 ? undefined : true}
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 group-hover:scale-105 ${
            k === i ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      <RenderTag src={photos[i]} className="bottom-2 left-3" />
      {n > 1 && (
        <span className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1">
          {photos.map((src, k) => (
            <span key={src} className={`h-1.5 rounded-full transition-all duration-300 ${k === i ? 'w-4 bg-white' : 'w-1.5 bg-white/55'}`} />
          ))}
        </span>
      )}
    </span>
  )
}

export function ProductCard({ item, summary }: { item: CatalogItem; summary?: ReviewSummary }) {
  return (
    <Link
      to={productPath(item)}
      className="glass group flex h-full flex-col overflow-hidden transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1"
    >
      <span className="bg-ink relative block aspect-[4/3] overflow-hidden">
        {item.images[0] ? <CardPhotos item={item} /> : <NoPhoto item={item} />}
        {item.variants && (
          <span className="bg-ink/85 text-chalk absolute top-3 right-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-bold backdrop-blur">
            {item.variants.map((v) => v.label).join(' · ')}
          </span>
        )}
        {item.kit && kits[item.kit].badge && (
          <span className="bg-gold text-onbrand absolute top-3 left-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-bold">
            {kits[item.kit].badge}
          </span>
        )}
      </span>
      <span className="relative z-10 flex flex-1 flex-col gap-2 p-5">
        <span className="text-chalk/40 text-[10px] font-semibold tracking-[0.18em] uppercase">
          {categories[item.category].label}
        </span>
        <span className="group-hover:text-accent text-[15px] leading-snug font-semibold transition-colors">{item.name}</span>
        <RatingLine summary={summary} size={12} />
        <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <Price item={item} />
          <StockBadge item={item} />
        </span>
      </span>
    </Link>
  )
}
