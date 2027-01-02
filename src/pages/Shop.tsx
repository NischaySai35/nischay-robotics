// REUSE-CHECKED: shop|grid|filter|sort -> ConfigGallery filters photos by family (lightbox gallery, not products); PageShell is a long-read layout with scrollspy. A product grid with category/sort/search is new.

import { Fragment, useMemo, useState } from 'react'
import { DepartmentButtons, SectionTiles, UpcomingList } from '@/components/shop/DepartmentButtons'
import { CompareTable, KitCards } from '@/components/shop/KitParts'
import { ProductCard } from '@/components/shop/ShopParts'
import { PrintCard } from '@/components/print/PrintCard'
import { WiresCard } from '@/components/wires/WiresCard'
import { useReviewSummaries } from '@/lib/reviews'
import { Link } from '@/components/ui/Link'
import { Reveal } from '@/components/ui/primitives'
import { SHOP_DESCRIPTION, categories, freeShippingLine, listed, shopDeliveryLine, store } from '@/content/catalog'
import type { CatalogItem, CategoryId } from '@/content/catalog'
import { printOpen } from '@/content/print'
import { findDepartment, tileNames } from '@/content/departments'
import { links } from '@/content/site'
import { upcomingDepartments, upcomingProducts } from '@/content/upcoming'
import { usePageMeta } from '@/lib/head'
import { navigate, useLocation } from '@/lib/router'
import { scrollToId } from '@/lib/scroll'

type Sort = 'featured' | 'price-asc' | 'price-desc' | 'rating'

const SORTS: Record<Sort, string> = {
  featured: 'Featured',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  rating: 'Top rated',
}

/** The promises every product page repeats — the strip under robu.in's header. Pre-orders promise no delivery or repair terms. */
export function TrustStrip({ preorder = false, delivery = shopDeliveryLine }: { preorder?: boolean; delivery?: string }) {
  const items = [
    ...(preorder
      ? [{ title: 'Not shipping yet', body: 'Join the waitlist and pay only when your unit is ready' }]
      : [
          { title: freeShippingLine, body: delivery },
          { title: 'Arrives damaged, faulty or wrong?', body: 'Repaired, replaced or refunded free. No other returns' },
        ]),
    { title: 'Built & tested in Bengaluru', body: 'Every unit checked before it ships' },
    { title: 'Talk to the maker', body: 'WhatsApp, email or Discord — a person answers' },
  ]
  return (
    <ul className={`grid gap-2.5 sm:gap-3 ${preorder ? 'sm:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4'}`}>
      {items.map((i) => (
        <li key={i.title} className="glass-soft p-3 sm:p-4">
          <div className="relative z-10">
            <p className="text-[13px] font-semibold">{i.title}</p>
            <p className="text-chalk/50 mt-1 text-[12px] leading-relaxed">{i.body}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** "SO-101", "so101" and "So 101" must all find the same things. */
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, '')

/** Words that mean our custom wires, which are not in the product list. */
const WIRE_WORDS = /wire|cable|plug|crimp|jst|xt ?[36]0/

export function ShopPage() {
  usePageMeta({ title: 'Shop — Nischay Robotics', description: SHOP_DESCRIPTION, path: '/shop' })
  const summaries = useReviewSummaries()

  // The address says which button is on (/shop#motors), so links, refresh and Back all work.
  const { hash } = useLocation()
  const [sort, setSort] = useState<Sort>('featured')
  const [query, setQuery] = useState('')
  const q = plain(query).trim()
  // A search always looks through the whole shop, whatever button was on.
  const { department, category } = findDepartment(q ? '' : hash)

  // Only categories that actually have something in them.
  const present = useMemo(
    () => (Object.keys(categories) as CategoryId[]).filter((c) => listed.some((p) => p.category === c)),
    [],
  )

  const sections = useMemo(
    () => (category ? [category] : present.filter((c) => !department || department.categories?.includes(c))),
    [category, department, present],
  )

  const pick = (id: string) => {
    setQuery('')
    navigate(id ? `/shop#${id}` : '/shop', { replace: true })
    // Tapped from far down the page: go back up to where the new list starts.
    const top = document.getElementById('shop-list')?.getBoundingClientRect().top ?? 0
    if (top < 0) scrollToId('shop-list', 110)
  }

  const shown = useMemo(() => {
    const words = q.split(/ +/)
    const list = listed.filter((p) => {
      if (!sections.includes(p.category)) return false
      const text = plain(`${p.name} ${p.brand} ${p.short} ${p.sku} ${categories[p.category].label}`)
      return words.every((w) => text.includes(w))
    })
    const price = (n: number | null, empty: number) => n ?? empty
    if (sort === 'price-asc') return [...list].sort((a, b) => price(a.price, Infinity) - price(b.price, Infinity))
    if (sort === 'price-desc') return [...list].sort((a, b) => price(b.price, -1) - price(a.price, -1))
    if (sort === 'rating')
      return [...list].sort((a, b) => (summaries.get(b.slug)?.average ?? 0) - (summaries.get(a.slug)?.average ?? 0))
    // Searching: products with the word in their own name come first.
    const named = (p: CatalogItem) => (words.every((w) => plain(p.name).includes(w)) ? 0 : 1)
    return q ? [...list].sort((a, b) => named(a) - named(b)) : list
  }, [sections, sort, q, summaries])

  /** Opened fresh, the shop reads in sections: kits, modules, tips, the rest, then the R&D line on its own. */
  const browsing = sort === 'featured' && !q
  const place = category ? categories[category].label : department?.label
  const sorts = (Object.keys(SORTS) as Sort[]).filter((s) => s !== 'rating' || summaries.size > 0)

  /** Searching for something we do not sell yet: say that it is upcoming, not only "Nothing found". */
  const words = q.split(/ +/)
  const upcomingFound = q ? [...upcomingDepartments, ...Object.values(upcomingProducts).flat()].filter((name) => words.every((w) => plain(name).includes(w))) : []

  const grid = (items: readonly CatalogItem[]) => (
    <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
      {items.map((p) => (
        <li key={p.slug}>
          <ProductCard item={p} summary={summaries.get(p.slug)} label={!browsing} />
        </li>
      ))}
    </ul>
  )

  return (
    <main className="grain relative z-10 px-5 pt-28 pb-10 sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <nav aria-label="Breadcrumb" className="text-chalk/40 flex items-center gap-2 text-[12px]">
            <Link to="/" className="hover:text-accent transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            {[...(department ? ['Shop', department.label] : ['Shop']), ...(category ? [tileNames[category] ?? categories[category].label] : [])].map((name, i, all) => (
              <Fragment key={name}>
                {i > 0 && <span aria-hidden="true">/</span>}
                {i === all.length - 1 ? (
                  <span className="text-chalk/70" aria-current="page">
                    {name}
                  </span>
                ) : (
                  <button type="button" onClick={() => pick(i === 0 ? '' : department!.id)} className="hover:text-accent transition-colors">
                    {name}
                  </button>
                )}
              </Fragment>
            ))}
          </nav>
        </Reveal>
        <Reveal delay={0.05}>
          <h1 className="mt-3 text-[clamp(2rem,4vw,3rem)] leading-[1.05]">
            {place ?? (
              <>
                Shop <span className="text-gold-grad">robotics</span>
              </>
            )}
          </h1>
          <p className="text-chalk/60 mt-3 hidden max-w-3xl text-[15px] leading-relaxed sm:block">
            {sections.length === 1
              ? categories[sections[0]].blurb
              : 'Tetrobot kits, SO-101 robot arms, motors and custom wires. Built and tested in Bengaluru, delivered anywhere in India.'}{' '}
            Prices are {store.priceNote.toLowerCase()}.
          </p>
        </Reveal>

        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            ;(document.activeElement as HTMLElement | null)?.blur()
            scrollToId('shop-list', 110)
          }}
          className="bg-void border-chalk/15 focus-within:border-gold mt-4 flex items-center rounded-full border-2 p-1 sm:mt-6"
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: gripper, servo…"
            aria-label="Search the shop"
            enterKeyHint="search"
            className="text-chalk placeholder:text-chalk/45 min-w-0 flex-1 bg-transparent px-4 py-2 text-base outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="text-chalk/60 hover:text-chalk px-3 text-[13px] font-semibold">
              Clear
            </button>
          )}
          <button type="submit" className="from-sun to-gold text-onbrand shrink-0 rounded-full bg-gradient-to-br px-5 py-2.5 text-sm font-semibold sm:px-7">
            Search
          </button>
        </form>

        <div className="mt-5 grid gap-5 lg:mt-7 lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-8">
          {/* On phones the buttons step aside during a search, so the results are right under the search bar. */}
          <div className={`${q ? 'hidden lg:block' : ''} min-w-0 lg:sticky lg:top-24 lg:self-start`}>
            <DepartmentButtons department={department} onPick={pick} />
          </div>

          <div id="shop-list" className="min-w-0">
            <div className="flex min-h-10 items-center justify-between gap-3">
              <p className="text-chalk/65 text-[13px]" aria-live="polite">
                <b className="text-chalk font-semibold">{shown.length}</b> product{shown.length === 1 ? '' : 's'}
                {q && ` for “${query.trim()}”`}
              </p>
              <label className="text-chalk/60 flex items-center gap-2 text-[13px]">
                Sort
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as Sort)}
                  className="glass-soft text-chalk !rounded-full px-3 py-2 text-[13px] outline-none"
                >
                  {sorts.map((s) => (
                    <option key={s} value={s}>
                      {SORTS[s]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {department && <SectionTiles department={department} category={category} onPick={pick} />}

            {shown.length === 0 ? (
              !WIRE_WORDS.test(q) && upcomingFound.length === 0 && (
                <p className="text-chalk/65 mt-8 text-center text-sm">
                  Nothing found. Try another word, or{' '}
                  <a href={links.whatsapp} target="_blank" rel="noreferrer noopener" className="text-accent font-semibold underline">
                    ask us on WhatsApp
                  </a>
                  .
                </p>
              )
            ) : browsing ? (
              sections.map((c) => (
                <section key={c} aria-labelledby={`cat-${c}`} className={c === 'rnd' ? 'border-chalk/15 mt-16 rounded-3xl border border-dashed p-4 sm:p-6' : 'mt-8 first-of-type:mt-6 [&+&]:mt-14'}>
                  {/* With one section on the page, the page title already says it. */}
                  <h2 id={`cat-${c}`} className={sections.length === 1 ? 'sr-only' : 'flex items-center gap-3 text-xl sm:text-2xl'}>
                    <span className="bg-gold h-5 w-1 rounded-full" />
                    {categories[c].label}
                  </h2>
                  <p className={`text-chalk/65 mt-2 max-w-2xl text-sm leading-relaxed ${sections.length === 1 ? 'sm:hidden' : ''}`}>{categories[c].blurb}</p>
                  {c === 'kits' ? (
                    <div className="mt-5 space-y-8">
                      <KitCards />
                      <CompareTable />
                    </div>
                  ) : (
                    grid(shown.filter((p) => p.category === c))
                  )}
                  <UpcomingList title="Upcoming" names={upcomingProducts[c] ?? []} />
                </section>
              ))
            ) : (
              grid(shown)
            )}

            <UpcomingList title="Upcoming, not for sale yet" names={upcomingFound} className="mt-8" />

            <WiresCard />
            {printOpen && <PrintCard />}

            <div className="mt-12">
              <TrustStrip />
            </div>

            <p className="text-chalk/40 mt-12 text-[12px]">
              Before you buy:{' '}
              <Link to="/policies/shipping" className="hover:text-accent underline">
                Shipping
              </Link>{' '}
              ·{' '}
              <Link to="/policies/returns" className="hover:text-accent underline">
                Returns & refunds
              </Link>{' '}
              ·{' '}
              <Link to="/policies/seller" className="hover:text-accent underline">
                Seller details
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
