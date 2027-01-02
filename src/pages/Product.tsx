// REUSE-CHECKED: product page|gallery|reviews form -> WaitlistModal is the only form (signups); ConfigGallery is a photo lightbox. A product detail page with reviews is new.

import { useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  DeliveryDate,
  Price,
  ProductCard,
  RatingLine,
  StarInput,
  Stars,
} from '@/components/shop/ShopParts'
import { KitPage } from '@/components/shop/KitPage'
import { AddToCart, Heart } from '@/components/shop/CartParts'
import { accountsOpen } from '@/lib/account/types'
import { UpcomingOptions } from '@/components/shop/UpcomingOptions'
import { KitSavesMore, Promises, QuotationLink, StickyBuyBar } from '@/components/shop/KitParts'
import { RecentlyViewed, ShareButton, useSeen } from '@/components/shop/Recent'
import { ProductGallery } from '@/components/shop/ProductGallery'
import { TrustStrip } from '@/pages/Shop'
import { Link } from '@/components/ui/Link'
import { Button, Reveal } from '@/components/ui/primitives'
import { availabilityLabel, categories, deliveryLineFor, freeShippingLine, helpFor, inr, listed, metaDescription, productTitle, store } from '@/content/catalog'
import type { CatalogItem, Datasheet, Variant } from '@/content/catalog'
import { kits } from '@/content/prices'
import { contact, seo } from '@/content/site'
import { breadcrumbJsonLd, productJsonLd } from '@/content/structuredData'
import { useJsonLd, usePageMeta } from '@/lib/head'
import { PayNote } from '@/components/account/OrderNow'
import { useOrderButton } from '@/lib/account/orderContext'
import { emailOrder, whatsappAsk } from '@/lib/order'
import { scrollToId } from '@/lib/scroll'
import { REVIEW_LIMITS, submitReview, summarise, useApprovedReviews } from '@/lib/reviews'
import { useWaitlist } from '@/lib/waitlistContext'

/* -- Buy box --------------------------------------------------------------- */

function BuyActions({ item, variant }: { item: CatalogItem; variant?: Variant }) {
  const join = useWaitlist()
  const order = useOrderButton(item, variant)
  const c = item.checkout
  const ask = (
    <Button variant="glass" href={whatsappAsk(item)} external className="w-full sm:w-auto">
      Ask on WhatsApp
    </Button>
  )

  if (item.availability === 'out_of_stock') {
    return (
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button disabled className="w-full sm:w-auto">
          Out of stock
        </Button>
        <Button variant="glass" href={whatsappAsk(item)} external className="w-full sm:w-auto">
          Ask when it's back
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      {c.type === 'waitlist' && (
        <Button onClick={() => join(c.product)} className="w-full sm:w-auto">
          Join the waitlist
        </Button>
      )}
      {c.type === 'link' && (
        <Button href={c.url} external className="w-full sm:w-auto">
          Buy now
        </Button>
      )}
      {c.type === 'whatsapp' && (
        <Button {...order.props} className="w-full sm:w-auto">
          {order.label}
        </Button>
      )}
      <AddToCart item={item} variant={variant} />
      {c.type === 'whatsapp' && !order.saved ? (
        <Button
          variant="glass"
          href={emailOrder(item, variant)}
          className="w-full sm:w-auto"
        >
          Order by email
        </Button>
      ) : (
        ask
      )}
    </div>
  )
}

/* -- Stock, delivery and data ---------------------------------------------- */

/** In words, next to the price: can I have it, and when. A version without a price promises nothing. */
function Availability({ item }: { item: CatalogItem }) {
  const open = item.price === null && item.checkout.type === 'whatsapp'
  const tone = item.availability === 'in_stock' ? 'text-zest' : item.availability === 'out_of_stock' ? 'text-chalk/60' : 'text-accent'
  const line =
    item.availability === 'preorder'
      ? 'Not shipping yet. Join the waitlist and pay only when your unit is ready.'
      : open
        ? 'Ask on WhatsApp. We tell you the price and the delivery time.'
        : item.availability === 'out_of_stock'
          ? null
          : deliveryLineFor(item)
  return (
    <div className="text-sm leading-relaxed">
      {!open && (
        <p>
          <span className="text-chalk/60">Availability: </span>
          <span className={`font-bold ${tone}`}>{availabilityLabel[item.availability]}</span>
        </p>
      )}
      {line && <p className="text-chalk/75">{line}</p>}
      <DeliveryDate item={item} />
    </div>
  )
}

function DatasheetLink({ sheet }: { sheet: Datasheet }) {
  return (
    <a
      href={sheet.url}
      target="_blank"
      rel="noreferrer noopener"
      className="border-chalk/20 hover:border-accent hover:text-accent inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[13px] font-semibold transition-colors"
    >
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9.5 1.5H4A1.5 1.5 0 0 0 2.5 3v10A1.5 1.5 0 0 0 4 14.5h8a1.5 1.5 0 0 0 1.5-1.5V5.5zM9.5 1.5v4h4M5.5 9h5M5.5 11.5h3" />
      </svg>
      {sheet.label}
    </a>
  )
}

/** All versions side by side, when there are more than two to choose from. */
function CompareVersions({ item, picked, onPick }: { item: CatalogItem; picked: number; onPick: (i: number) => void }) {
  const list = item.variants ?? []
  const rows = [...new Set(list.flatMap((v) => (v.specs ?? []).map(([k]) => k)))]
  const cell = (i: number) => `px-3.5 py-3 ${i === picked ? 'bg-gold/15' : ''}`
  return (
    <section id="versions" className="mt-16 scroll-mt-28">
      <h2 className="flex items-center gap-3 text-xl sm:text-2xl">
        <span className="bg-gold h-5 w-1 rounded-full" />
        Compare the versions
      </h2>
      <p className="text-chalk/60 mt-2 text-[13px] lg:hidden">Swipe the table to see every version.</p>
      <div className="glass mt-5 overflow-x-auto">
        <table className="relative z-10 w-full min-w-[860px] text-left text-[13px]">
          <thead>
            <tr className="border-chalk/10 border-b align-bottom">
              <td className="bg-ink sticky left-0 z-10 w-[112px] px-3.5 py-3 sm:w-[150px]" />
              {list.map((v, i) => (
                <th key={v.sku} scope="col" className={cell(i)}>
                  <span className="block text-sm font-bold">{v.label}</span>
                  <span className="text-chalk/65 mt-0.5 block font-medium">{v.price === null ? 'Price on request' : inr(v.price)}</span>
                  {v.price !== null && <span className="text-chalk/65 mt-0.5 block font-medium">{availabilityLabel[v.availability ?? item.availability]}</span>}
                  <button
                    type="button"
                    onClick={() => onPick(i)}
                    aria-pressed={i === picked}
                    className={`mt-2 min-h-9 rounded-full border px-3.5 text-[12px] font-semibold transition-colors ${i === picked ? 'border-gold bg-gold/25' : 'border-chalk/25 hover:border-accent hover:text-accent'}`}
                  >
                    {i === picked ? 'Chosen' : 'Choose'}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((k) => (
              <tr key={k} className="border-chalk/[0.07] border-b last:border-0">
                <th scope="row" className="bg-ink text-chalk/60 sticky left-0 z-10 px-3.5 py-3 font-medium">{k}</th>
                {list.map((v, i) => (
                  <td key={v.sku} className={`text-chalk/85 ${cell(i)}`}>
                    {v.specs?.find(([name]) => name === k)?.[1] ?? <span className="text-chalk/50">Not given by the maker</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/* -- Reviews --------------------------------------------------------------- */

function ReviewForm({ slug }: { slug: string }) {
  const [rating, setRating] = useState(0)
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [trap, setTrap] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error' | 'offline'>('idle')
  const [problem, setProblem] = useState('')

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (trap) return setState('done') // bots fill hidden fields; pretend it worked
    if (!rating) return setProblem('Pick a star rating.')
    if (text.trim().length < REVIEW_LIMITS.minText) return setProblem('Write a few words about it.')
    setProblem('')
    setState('sending')
    setState(await submitReview({ product: slug, name, rating, text }).then((r) => (r === 'stored' ? 'done' : r)))
  }

  if (state === 'done') {
    return (
      <div className="glass-soft p-5 text-sm">
        <p className="relative z-10 font-semibold">Thank you — your review was sent.</p>
        <p className="text-chalk/55 relative z-10 mt-1">It appears here once it's been checked, usually within a day.</p>
      </div>
    )
  }

  const field =
    'glass-soft text-chalk placeholder:text-chalk/40 w-full !rounded-2xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-gold/50'

  return (
    <form onSubmit={send} className="glass p-5 sm:p-6">
      <div className="relative z-10 space-y-4">
        <p className="font-semibold">Write a review</p>
        <StarInput value={rating} onChange={setRating} />
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={REVIEW_LIMITS.name}
          placeholder="Your name (shown with the review)"
          aria-label="Your name"
          className={field}
        />
        <textarea
          required
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={REVIEW_LIMITS.text}
          minLength={REVIEW_LIMITS.minText}
          rows={4}
          placeholder="What did you build with it? What was good, what wasn't?"
          aria-label="Your review"
          className={field}
        />
        {/* Honeypot: invisible to people, irresistible to spam bots. */}
        <input
          value={trap}
          onChange={(e) => setTrap(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
          name="website"
        />
        {problem && <p className="text-bloom text-[13px]">{problem}</p>}
        {state === 'error' && <p className="text-bloom text-[13px]">Couldn't send that — please try again in a moment.</p>}
        {state === 'offline' && (
          <p className="text-chalk/60 text-[13px]">
            Reviews aren't switched on yet. Email it to{' '}
            <a className="text-accent underline" href={`mailto:${contact.email}`}>
              {contact.email}
            </a>{' '}
            instead.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-chalk/40 text-[11px]">Reviews are checked before they're published.</p>
          <button
            type="submit"
            disabled={state === 'sending'}
            className="from-sun via-gold to-ember text-onbrand rounded-full bg-gradient-to-br px-5 py-2.5 text-[13px] font-bold disabled:opacity-50"
          >
            {state === 'sending' ? 'Sending…' : 'Submit review'}
          </button>
        </div>
      </div>
    </form>
  )
}

function Reviews({ item, reviews }: { item: CatalogItem; reviews: ReturnType<typeof summarise> | null }) {
  const bars = [5, 4, 3, 2, 1].map((n) => ({
    n,
    count: reviews?.reviews.filter((r) => r.rating === n).length ?? 0,
  }))
  return (
    <section id="reviews" className="scroll-mt-28">
      <h2 className="flex items-center gap-3 text-xl sm:text-2xl">
        <span className="bg-gold h-5 w-1 rounded-full" />
        Customer reviews
      </h2>
      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-5">
          <div className="glass p-5">
            <div className="relative z-10">
              {reviews && reviews.count > 0 ? (
                <>
                  <p className="font-display text-4xl font-bold">{reviews.average.toFixed(1)}</p>
                  <Stars value={reviews.average} size={18} />
                  <p className="text-chalk/50 mt-1 text-[12px]">
                    {reviews.count} review{reviews.count === 1 ? '' : 's'}
                  </p>
                  <ul className="mt-4 space-y-1.5">
                    {bars.map((b) => (
                      <li key={b.n} className="flex items-center gap-2 text-[12px]">
                        <span className="text-chalk/50 w-3">{b.n}</span>
                        <span className="bg-chalk/10 h-1.5 flex-1 overflow-hidden rounded-full">
                          <span
                            className="bg-gold block h-full rounded-full"
                            style={{ width: `${(b.count / reviews.count) * 100}%` }}
                          />
                        </span>
                        <span className="text-chalk/40 w-5 text-right">{b.count}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-chalk/55 text-sm">No reviews yet. Own a {item.name}? Be the first to review it.</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {reviews?.reviews.map((r) => (
            <article key={`${r.name}-${r.date}-${r.text.slice(0, 12)}`} className="glass-soft p-5">
              <div className="relative z-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Stars value={r.rating} />
                  <time className="text-chalk/40 text-[11px]" dateTime={r.date}>
                    {r.date}
                  </time>
                </div>
                <p className="text-chalk/75 mt-3 text-sm leading-relaxed whitespace-pre-line">{r.text}</p>
                <p className="text-chalk/45 mt-3 text-[12px] font-semibold">— {r.name}</p>
              </div>
            </article>
          ))}
          <ReviewForm slug={item.slug} />
        </div>
      </div>
    </section>
  )
}

/* -- Page ------------------------------------------------------------------ */

export function ProductPage({ item }: { item: CatalogItem }) {
  const all = useApprovedReviews()
  const summary = useMemo(() => (all ? summarise(all.filter((r) => r.product === item.slug)) : null), [all, item.slug])
  const category = categories[item.category]

  // Which version is picked. Opens on the first (cheapest); kept per product so a new page starts over.
  const [picked, setPicked] = useState({ slug: item.slug, i: 0 })
  const vi = picked.slug === item.slug ? picked.i : 0
  const variant = item.variants?.[vi]
  /** The product as chosen: the picked version's price and SKU. */
  const chosen: CatalogItem = variant
    ? {
        ...item,
        price: variant.price,
        sku: variant.sku,
        availability: variant.availability ?? item.availability,
        brand: variant.brand ?? item.brand,
        images: variant.images ?? item.images,
        datasheet: variant.datasheet ?? item.datasheet,
      }
    : item
  const specs: readonly (readonly [string, string])[] = variant
    ? [
        [item.variantLabel ?? 'Version', variant.label] as const,
        ...(variant.specs ?? []).filter(([k]) => !item.specs.some(([name]) => name === k)),
        ...item.specs.map((row) => variant.specs?.find(([k]) => k === row[0]) ?? row),
      ]
    : item.specs
  const pick = (i: number) => setPicked({ slug: item.slug, i })
  useSeen(item.slug)
  /** The page's own order buttons: while they are on screen, the phone's order bar stays away. */
  const buy = useRef<HTMLDivElement>(null)
  const buyButtons = useMemo(() => [buy], [])
  /** Only what can be ordered with one press and has a price gets the bar. */
  const barPrice = chosen.checkout.type === 'whatsapp' && chosen.availability !== 'out_of_stock' && chosen.availability !== 'preorder' ? chosen.price : null
  /** The technical facts a buyer looks for first. The full table is further down. */
  const mainSpecs = specs.filter(([k]) => k !== (item.variantLabel ?? 'Version') && k !== 'Warranty' && k !== 'Age').slice(0, 6)
  const compare = (item.variants?.length ?? 0) > 2
  const sections = [
    ['about', 'About'],
    ['specs', 'Specifications'],
    ...(item.inBox.length ? [['box', "What's in the box"]] : []),
    ...(compare ? [['versions', 'Compare versions']] : []),
    ['help', 'Guides and help'],
    ['reviews', 'Reviews'],
  ]

  usePageMeta({
    title: productTitle(item),
    description: metaDescription(item),
    path: `/shop/${item.slug}`,
    image: item.shareImage ?? item.images[0],
  })
  useJsonLd('ld-product', productJsonLd(item, seo.url, summary))
  useJsonLd(
    'ld-breadcrumb',
    breadcrumbJsonLd(seo.url, [
      { name: 'Home', path: '/' },
      { name: 'Shop', path: '/shop' },
      { name: item.name, path: `/shop/${item.slug}` },
    ]),
  )

  const related = listed.filter((p) => p.slug !== item.slug && p.category === item.category).slice(0, 4)
  const more = related.length ? related : listed.filter((p) => p.slug !== item.slug).slice(0, 4)

  const crumbs = (
    <nav aria-label="Breadcrumb" className="text-chalk/40 [&_a]:-my-2 [&_a]:py-2 flex flex-wrap items-center gap-2 text-[12px]">
      <Link to="/" className="hover:text-accent transition-colors">
        Home
      </Link>
      <span aria-hidden="true">/</span>
      <Link to="/shop" className="hover:text-accent transition-colors">
        Shop
      </Link>
      <span aria-hidden="true">/</span>
      <Link to={`/shop#${item.category}`} className="hover:text-accent transition-colors">
        {category.label}
      </Link>
      <span aria-hidden="true">/</span>
      <span className="text-chalk/70" aria-current="page">
        {item.name}
      </span>
    </nav>
  )
  const kit = item.kit && kits[item.kit]
  if (kit) return <KitPage item={item} kit={kit} crumbs={crumbs} reviews={<Reviews item={item} reviews={summary} />} />

  return (
    <main className="grain relative z-10 px-5 pt-28 pb-10 sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-7xl">
        {crumbs}

        <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
          <Reveal className="min-w-0">
            {/* A version with its own photos gets its own gallery, which starts on the first photo. */}
            <ProductGallery key={chosen.images[0]} item={chosen} />
          </Reveal>

          <Reveal delay={0.05}>
            <div>
              <p className="text-accent text-[11px] font-semibold tracking-[0.22em] uppercase">{chosen.brand}</p>
              <h1 className="mt-2 text-[clamp(1.7rem,3.4vw,2.5rem)] leading-[1.1]">{item.name}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <button type="button" onClick={() => scrollToId('reviews', 112)}>
                  <RatingLine summary={summary ?? undefined} />
                </button>
                <span className="text-chalk/55 text-[13px]">SKU {chosen.sku}</span>
                <ShareButton title={item.name} path={`/shop/${item.slug}`} />
                {accountsOpen && <Heart item={item} />}
              </div>
              <p className="text-chalk/70 mt-4 text-base leading-relaxed">{item.short}</p>

              <div className="border-chalk/10 mt-5 border-y py-5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <Price item={chosen} large exact />
                  {chosen.price !== null && <span className="text-chalk/60 text-[13px]">{store.priceNote}</span>}
                </div>
                <div className="mt-3">
                  <Availability item={chosen} />
                </div>
                {item.variants && variant && (
                  <fieldset className="mt-5">
                    <legend className="text-chalk/60 text-[13px]">
                      {item.variantLabel ?? 'Version'}: <span className="text-chalk font-semibold">{variant.label}</span>
                    </legend>
                    <div className={`mt-2 gap-2 ${compare ? 'grid grid-cols-2 sm:grid-cols-3' : 'flex flex-wrap'}`}>
                      {item.variants.map((v, i) => (
                        <button
                          key={v.sku}
                          type="button"
                          aria-pressed={i === vi}
                          onClick={() => pick(i)}
                          className={`rounded-2xl border-2 px-4 py-2.5 text-left transition-colors ${compare ? '' : 'min-w-[7.5rem]'} ${
                            i === vi ? 'border-gold bg-gold/15' : 'border-chalk/15 hover:border-chalk/40'
                          }`}
                        >
                          <span className="block text-sm font-bold">{v.label}</span>
                          <span className="text-chalk/65 block text-[13px]">{v.price === null ? 'Ask for price' : inr(v.price)}</span>
                        </button>
                      ))}
                    </div>
                    <p className="text-chalk/75 mt-2.5 text-[13px] leading-relaxed">{variant.note}</p>
                    {compare && (
                      <button type="button" onClick={() => scrollToId('versions', 112)} className="text-accent mt-2 text-[13px] font-semibold underline underline-offset-4">
                        Compare all {item.variants.length} versions
                      </button>
                    )}
                  </fieldset>
                )}
                {item.anyColour && (
                  <p className="text-chalk/70 mt-3 text-[13px]">
                    <span className="font-semibold">Any colour.</span> Tell us yours when you order.
                  </p>
                )}
                <UpcomingOptions category={item.category} />
              </div>

              <div className="mt-6">
                <div ref={buy}>
                  <BuyActions item={chosen} variant={variant} />
                </div>
                {chosen.availability !== 'out_of_stock' && <PayNote item={chosen} variant={variant} className="mt-3" />}
                {item.part && (
                  <div className="mt-5">
                    <Promises />
                  </div>
                )}
                {item.availability !== 'preorder' && (
                  <div className="mt-5">
                    <QuotationLink item={item} variant={variant} />
                  </div>
                )}
                {item.part && (
                  <div className="mt-5">
                    <KitSavesMore />
                  </div>
                )}
              </div>

              {mainSpecs.length > 0 && (
                <dl className="mt-6 space-y-2 text-[13px] leading-relaxed">
                  {mainSpecs.map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3">
                      <dt className="text-chalk/55">{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {chosen.datasheet && (
                <div className="mt-5">
                  <DatasheetLink sheet={chosen.datasheet} />
                </div>
              )}

              {item.availability !== 'preorder' && !item.part && (
                <ul className="text-chalk/60 mt-6 space-y-2 text-[13px]">
                  <li className="flex gap-2.5">
                    <span className="bg-chalk/25 mt-[7px] h-1 w-1 shrink-0 rounded-full" />
                    {chosen.price !== null && chosen.price >= store.shipping.freeAbove ? 'Free shipping' : freeShippingLine}
                  </li>
                  <li className="flex gap-2.5">
                    <span className="bg-chalk/25 mt-[7px] h-1 w-1 shrink-0 rounded-full" />
                    <span>
                      No returns. Damaged, faulty or wrong items are repaired, replaced or refunded ·{' '}
                      <Link to="/policies/returns" className="hover:text-accent underline">
                        read the policy
                      </Link>
                    </span>
                  </li>
                </ul>
              )}
            </div>
          </Reveal>
        </div>

        <nav aria-label="On this page" className="border-chalk/10 mt-12 flex gap-2 overflow-x-auto border-b pb-3 [scrollbar-width:none]">
          {sections.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => scrollToId(id, 112)}
              className="border-chalk/15 text-chalk/75 hover:border-accent hover:text-accent min-h-10 shrink-0 rounded-full border px-4 text-[13px] font-semibold whitespace-nowrap transition-colors"
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Details */}
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <section id="about" className="scroll-mt-28">
            <h2 className="flex items-center gap-3 text-xl sm:text-2xl">
              <span className="bg-gold h-5 w-1 rounded-full" />
              About this product
            </h2>
            <div className="text-chalk/70 mt-5 space-y-4 text-[15px] leading-relaxed">
              {item.description.map((d) => (
                <p key={d.slice(0, 24)}>{d}</p>
              ))}
            </div>
            {item.highlights.length > 0 && (
              <ul className="mt-6 space-y-2">
                {item.highlights.map((h) => (
                  <li key={h} className="flex gap-2.5 text-sm">
                    <span className="bg-gold mt-2 h-1.5 w-1.5 shrink-0 rounded-full" />
                    <span className="text-chalk/80">{h}</span>
                  </li>
                ))}
              </ul>
            )}
            {item.inBox.length > 0 && (
              <>
                <h3 id="box" className="mt-8 scroll-mt-28 text-base font-semibold">What's in the box</h3>
                <ul className="text-chalk/70 mt-3 list-disc space-y-1.5 pl-5 text-sm">
                  {item.inBox.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            )}
            {item.seeAlso && (
              <>
                <h3 className="mt-8 text-base font-semibold">Goes well with</h3>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {item.seeAlso.map((x) => (
                    <li key={x.to}>
                      <Link to={x.to} className="text-accent hover:text-sun font-semibold underline underline-offset-4">
                        {x.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <h3 id="help" className="mt-8 scroll-mt-28 text-base font-semibold">Guides and help</h3>
            <ul className="mt-3 space-y-1.5 text-sm">
              {helpFor(item).map((x) => (
                <li key={x.to}>
                  <Link to={x.to} className="text-accent hover:text-sun font-semibold underline underline-offset-4">
                    {x.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={whatsappAsk(item)} target="_blank" rel="noreferrer noopener" className="text-accent hover:text-sun font-semibold underline underline-offset-4">
                  Ask us about this product on WhatsApp ↗
                </a>
              </li>
            </ul>
          </section>

          <section id="specs" className="scroll-mt-28">
            <h2 className="flex items-center gap-3 text-xl sm:text-2xl">
              <span className="bg-gold h-5 w-1 rounded-full" />
              Specifications
            </h2>
            <table className="glass mt-5 w-full overflow-hidden text-left text-[13px]">
              <tbody className="relative z-10">
                {[
                  ['Brand', chosen.brand],
                  ['Category', category.label],
                  ...specs,
                  ...(item.mpn ? [['Part number', item.mpn] as const] : []),
                  ['Country of origin', item.countryOfOrigin],
                ].map(([k, v]) => (
                  <tr key={k} className="border-chalk/[0.07] border-b last:border-0">
                    <th className="text-chalk/60 w-2/5 px-4 py-3 font-medium">{k}</th>
                    <td className="text-chalk/80 px-4 py-3">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {chosen.datasheet && (
              <div className="mt-4">
                <DatasheetLink sheet={chosen.datasheet} />
              </div>
            )}
          </section>
        </div>

        {compare && <CompareVersions item={item} picked={vi} onPick={pick} />}

        <div className="mt-16">
          <Reviews item={item} reviews={summary} />
        </div>

        <div className="mt-16">
          <TrustStrip preorder={item.availability === 'preorder'} delivery={chosen.price === null ? 'We confirm the delivery time on WhatsApp' : deliveryLineFor(chosen)} />
        </div>

        {more.length > 0 && (
          <section className="mt-16">
            <h2 className="flex items-center gap-3 text-xl sm:text-2xl">
              <span className="bg-gold h-5 w-1 rounded-full" />
              {related.length ? `More: ${category.label}` : 'You may also like'}
            </h2>
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
              {more.map((p) => (
                <li key={p.slug}>
                  <ProductCard item={p} summary={all ? summarise(all.filter((r) => r.product === p.slug)) : undefined} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <RecentlyViewed not={item.slug} className="mt-16" />
      </div>
      {barPrice !== null && <StickyBuyBar label={variant ? `${item.name} · ${variant.label}` : item.name} price={barPrice} item={chosen} variant={variant} buttons={buyButtons} />}
    </main>
  )
}
