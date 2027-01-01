// REUSE-CHECKED: product page|gallery|reviews form -> WaitlistModal is the only form (signups); ConfigGallery is a photo lightbox. A product detail page with reviews is new.

import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Price,
  ProductCard,
  RatingLine,
  StarInput,
  Stars,
  StockBadge,
} from '@/components/shop/ShopParts'
import { KitPage } from '@/components/shop/KitPage'
import { KitSavesMore, Promises, QuotationLink } from '@/components/shop/KitParts'
import { ProductGallery } from '@/components/shop/ProductGallery'
import { TrustStrip } from '@/pages/Shop'
import { Link } from '@/components/ui/Link'
import { Button, Reveal } from '@/components/ui/primitives'
import { categories, deliveryLineFor, freeShippingLine, inr, listed, metaDescription, priceText, store } from '@/content/catalog'
import type { CatalogItem, Variant } from '@/content/catalog'
import { kits } from '@/content/prices'
import { contact, seo } from '@/content/site'
import { breadcrumbJsonLd, productJsonLd } from '@/content/structuredData'
import { useJsonLd, usePageMeta } from '@/lib/head'
import { emailOrder, whatsappAsk, whatsappOrder } from '@/lib/order'
import { scrollToId } from '@/lib/scroll'
import { REVIEW_LIMITS, submitReview, summarise, useApprovedReviews } from '@/lib/reviews'
import { useWaitlist } from '@/lib/waitlistContext'

/* -- Buy box --------------------------------------------------------------- */

function BuyActions({ item, variant }: { item: CatalogItem; variant?: Variant }) {
  const join = useWaitlist()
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
        <Button href={whatsappOrder(item, variant)} external className="w-full sm:w-auto">
          {item.price === null ? 'Get a quote on WhatsApp' : 'Order on WhatsApp'}
        </Button>
      )}
      {c.type === 'whatsapp' ? (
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
  const chosen: CatalogItem = variant ? { ...item, price: variant.price, sku: variant.sku } : item
  const specs = variant
    ? [
        [item.variantLabel ?? 'Version', variant.label] as const,
        ...item.specs.map((row) => variant.specs?.find(([k]) => k === row[0]) ?? row),
      ]
    : item.specs
  const cost = priceText(item)

  usePageMeta({
    title: `${item.name}${cost ? ` — ${cost}` : ''} | Nischay Robotics`,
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
    <nav aria-label="Breadcrumb" className="text-chalk/40 flex flex-wrap items-center gap-2 text-[12px]">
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
            <ProductGallery item={item} />
          </Reveal>

          <Reveal delay={0.05}>
            <div>
              <p className="text-accent text-[11px] font-semibold tracking-[0.22em] uppercase">{item.brand}</p>
              <h1 className="mt-2 text-[clamp(1.9rem,4vw,2.8rem)] leading-[1.05]">{item.name}</h1>
              <button type="button" onClick={() => scrollToId('reviews', 112)} className="mt-3 block">
                <RatingLine summary={summary ?? undefined} />
              </button>
              <p className="text-chalk/65 mt-4 text-base leading-relaxed">{item.short}</p>

              <div className="border-chalk/10 mt-6 border-y py-5">
                <Price item={chosen} large exact />
                {item.price !== null && <p className="text-chalk/45 mt-1 text-[12px]">{store.priceNote}</p>}
                {item.variants && variant && (
                  <fieldset className="mt-4">
                    <legend className="text-chalk/55 text-[13px]">
                      {item.variantLabel ?? 'Version'}: <span className="text-chalk font-semibold">{variant.label}</span>
                    </legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {item.variants.map((v, i) => (
                        <button
                          key={v.sku}
                          type="button"
                          aria-pressed={i === vi}
                          onClick={() => setPicked({ slug: item.slug, i })}
                          className={`min-w-[7.5rem] rounded-2xl border-2 px-4 py-2.5 text-left transition-colors ${
                            i === vi ? 'border-gold bg-gold/15' : 'border-chalk/15 hover:border-chalk/40'
                          }`}
                        >
                          <span className="block text-sm font-bold">{v.label}</span>
                          <span className="text-chalk/65 block text-[13px]">{inr(v.price)}</span>
                        </button>
                      ))}
                    </div>
                    <p className="text-chalk/65 mt-2.5 text-[13px] leading-relaxed">{variant.note}</p>
                  </fieldset>
                )}
                {item.anyColour && (
                  <p className="text-chalk/70 mt-3 text-[13px]">
                    <span className="font-semibold">Any colour</span> — tell us yours when you order.
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <StockBadge item={item} />
                  <span className="text-chalk/40 text-[12px]">SKU {chosen.sku}</span>
                </div>
              </div>

              <div className="mt-6">
                <BuyActions item={item} variant={variant} />
                {item.part && (
                  <>
                    <div className="mt-5">
                      <Promises />
                    </div>
                    <div className="mt-5">
                      <QuotationLink item={item} />
                    </div>
                    <div className="mt-5">
                      <KitSavesMore />
                    </div>
                  </>
                )}
              </div>

              <ul className="text-chalk/60 mt-6 space-y-2 text-[13px]">
                {[
                  ...(item.availability === 'preorder'
                    ? ['Not shipping yet. Join the waitlist and pay only when your unit is ready']
                    : [...(item.part ? [] : [item.price && item.price >= store.shipping.freeAbove ? 'Free shipping' : freeShippingLine]), deliveryLineFor(item)]),
                  `Country of origin: ${item.countryOfOrigin}`,
                ].map((line) => (
                  <li key={line} className="flex gap-2.5">
                    <span className="bg-chalk/25 mt-[7px] h-1 w-1 shrink-0 rounded-full" />
                    {line}
                  </li>
                ))}
                {item.availability !== 'preorder' && !item.part && (
                  <li className="flex gap-2.5">
                    <span className="bg-chalk/25 mt-[7px] h-1 w-1 shrink-0 rounded-full" />
                    <span>
                      {store.returns.days}-day returns ·{' '}
                      <Link to="/policies/returns" className="hover:text-accent underline">
                        read the policy
                      </Link>
                    </span>
                  </li>
                )}
              </ul>

              {item.highlights.length > 0 && (
                <ul className="mt-6 space-y-2">
                  {item.highlights.map((h) => (
                    <li key={h} className="flex gap-2.5 text-sm">
                      <span className="bg-gold mt-2 h-1.5 w-1.5 shrink-0 rounded-full" />
                      <span className="text-chalk/75">{h}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>
        </div>

        {/* Details */}
        <div className="mt-16 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section>
            <h2 className="flex items-center gap-3 text-xl sm:text-2xl">
              <span className="bg-gold h-5 w-1 rounded-full" />
              About this product
            </h2>
            <div className="text-chalk/70 mt-5 space-y-4 text-[15px] leading-relaxed">
              {item.description.map((d) => (
                <p key={d.slice(0, 24)}>{d}</p>
              ))}
            </div>
            {item.inBox.length > 0 && (
              <>
                <h3 className="mt-8 text-base font-semibold">What's in the box</h3>
                <ul className="text-chalk/70 mt-3 list-disc space-y-1.5 pl-5 text-sm">
                  {item.inBox.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section>
            <h2 className="flex items-center gap-3 text-xl sm:text-2xl">
              <span className="bg-gold h-5 w-1 rounded-full" />
              Specifications
            </h2>
            <table className="glass mt-5 w-full overflow-hidden text-left text-[13px]">
              <tbody className="relative z-10">
                {[
                  ['Brand', item.brand],
                  ['Category', category.label],
                  ...specs,
                  ...(item.mpn ? [['Part number', item.mpn] as const] : []),
                  ['Country of origin', item.countryOfOrigin],
                ].map(([k, v]) => (
                  <tr key={k} className="border-chalk/[0.07] border-b last:border-0">
                    <th className="text-chalk/45 w-2/5 px-4 py-3 font-medium">{k}</th>
                    <td className="text-chalk/80 px-4 py-3">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <div className="mt-16">
          <Reviews item={item} reviews={summary} />
        </div>

        <div className="mt-16">
          <TrustStrip preorder={item.availability === 'preorder'} delivery={deliveryLineFor(item)} />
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
      </div>
    </main>
  )
}
