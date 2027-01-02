// REUSE-CHECKED: shop|grid|filter|sort -> ConfigGallery filters photos by family (lightbox gallery, not products); PageShell is a long-read layout with scrollspy. A product grid with category/sort/search is new.

import { Fragment, useMemo, useState } from 'react'
import { DepartmentButtons, SectionTiles, UpcomingList } from '@/components/shop/DepartmentButtons'
import { CompareTable, KitCards } from '@/components/shop/KitParts'
import { ProductCard } from '@/components/shop/ShopParts'
import { RecentlyViewed } from '@/components/shop/Recent'
import { PrintCard } from '@/components/print/PrintCard'
import { WiresCard } from '@/components/wires/WiresCard'
import { useReviewSummaries } from '@/lib/reviews'
import { Link } from '@/components/ui/Link'
import { Reveal } from '@/components/ui/primitives'
import { SHOP_DESCRIPTION, availabilityLabel, categories, freeShippingLine, listed, shopDeliveryLine, store } from '@/content/catalog'
import type { Availability, CatalogItem, CategoryId } from '@/content/catalog'
import { printOpen } from '@/content/print'
import { findDepartment, tileNames } from '@/content/departments'
import { SHOP_TITLE_TEXT, links } from '@/content/site'
import { upcomingDepartments, upcomingProducts } from '@/content/upcoming'
import { usePageMeta } from '@/lib/head'
import { navigate, useLocation } from '@/lib/router'
import { hay, matcher, plain } from '@/lib/search'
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

/** What the shop search looks through for each product, prepared once. Matching: lib/search.ts. */
const productWords = new Map(
  listed.map((p) => [
    p.slug,
    {
      all: hay(`${p.name} ${p.brand} ${p.short} ${p.sku} ${categories[p.category].label} ${(p.variants ?? []).map((v) => `${v.label} ${v.brand ?? ''} ${v.sku}`).join(' ')}`),
      name: hay(p.name),
    },
  ]),
)

/** Every way a product can be had: its own, and each version's (one servo version is in stock, the others on backorder). */
const stockOf = (p: CatalogItem): readonly Availability[] => [...new Set([p.availability, ...(p.variants ?? []).flatMap((v) => v.availability ?? [])])]

/** The order of the "Show" buttons. Only those that fit a product on the page are shown. */
const STOCK_ORDER: readonly Availability[] = ['in_stock', 'backorder', 'made_to_order', 'preorder', 'out_of_stock']

/** Our two services are cards, not products: the words that should bring each card up. */
const WIRES_WORDS = hay('tetro wires custom wire cable plug connector crimp harness extension jst xh ph gh xt30 xt60 servo cable st3215 so-101')
/** Its own names: only these put the wires card above the products. */
const WIRES_NAME = hay('tetro wires custom wire cable plug connector crimp harness extension jst xh ph gh xt30 xt60')
const PRINT_WORDS = hay('3d printing print service fdm pla tpu filament stl step 3mf obj upload custom part prototype')

export function ShopPage() {
  usePageMeta({ title: SHOP_TITLE_TEXT, description: SHOP_DESCRIPTION, path: '/shop' })
  const summaries = useReviewSummaries()

  // The address says which button is on (/shop#motors), so links, refresh and Back all work.
  const { hash } = useLocation()
  const [sort, setSort] = useState<Sort>('featured')
  const [query, setQuery] = useState('')
  const [stock, setStock] = useState<Availability | ''>('')
  const q = plain(query)
  const match = useMemo(() => matcher(query), [query])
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
    setStock('')
    navigate(id ? `/shop#${id}` : '/shop', { replace: true })
    // Tapped from far down the page: go back up to where the new list starts.
    const top = document.getElementById('shop-list')?.getBoundingClientRect().top ?? 0
    if (top < 0) scrollToId('shop-list', 110)
  }

  /** What fits the button and the search, before the "Show" choice: its buttons count from this. */
  const fitting = useMemo(() => {
    const score = new Map<string, number>()
    const list = listed.filter((p) => {
      if (!sections.includes(p.category)) return false
      if (!match) return true
      const words = productWords.get(p.slug)!
      const fits = match(words.all)
      // The typed words in the product's own name count most, then other names and near spellings.
      if (fits) score.set(p.slug, fits + (match(words.name) ? 100 : 0))
      return fits > 0
    })
    return { list, score }
  }, [sections, match])

  const stockChoices = useMemo(
    () => STOCK_ORDER.map((a) => ({ id: a, count: fitting.list.filter((p) => stockOf(p).includes(a)).length })).filter((c) => c.count > 0),
    [fitting],
  )
  /** A choice that no longer fits anything (after a new search) counts as "All". */
  const stockOn = stockChoices.some((c) => c.id === stock) ? stock : ''

  const shown = useMemo(() => {
    const { score } = fitting
    const list = stockOn ? fitting.list.filter((p) => stockOf(p).includes(stockOn)) : fitting.list
    const price = (n: number | null, empty: number) => n ?? empty
    if (sort === 'price-asc') return [...list].sort((a, b) => price(a.price, Infinity) - price(b.price, Infinity))
    if (sort === 'price-desc') return [...list].sort((a, b) => price(b.price, -1) - price(a.price, -1))
    if (sort === 'rating')
      return [...list].sort((a, b) => (summaries.get(b.slug)?.average ?? 0) - (summaries.get(a.slug)?.average ?? 0))
    // Searching: the best fit comes first.
    return match ? [...list].sort((a, b) => score.get(b.slug)! - score.get(a.slug)!) : list
  }, [fitting, stockOn, sort, match, summaries])

  /** Opened fresh, the shop reads in sections: kits, modules, tips, the rest, then the R&D line on its own. */
  const browsing = sort === 'featured' && !q && !stockOn
  const place = category ? categories[category].label : department?.label
  const sorts = (Object.keys(SORTS) as Sort[]).filter((s) => s !== 'rating' || summaries.size > 0)

  /** Searching for something we do not sell yet: say that it is upcoming, not only "Nothing found". */
  const upcomingFound = match ? [...upcomingDepartments, ...Object.values(upcomingProducts).flat()].filter((name) => match(hay(name)) > 0) : []

  /** A search for "cable" or "fdm" means one of our two services: its card goes above the products. */
  const wiresFit = match ? match(WIRES_WORDS) > 0 : false
  const printFit = match && printOpen ? match(PRINT_WORDS) > 0 : false

  /** What the line above the list counts: the products, and a service card that answers the search. */
  /** Above the products when asked for by name, or when no product fits. Below them when it only goes with them. */
  const wiresFirst = wiresFit && (shown.length === 0 || (match ? match(WIRES_NAME) > 0 : false))
  const found = shown.length + (wiresFirst ? 1 : 0) + (printFit ? 1 : 0)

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
          <nav aria-label="Breadcrumb" className="text-chalk/40 [&_a]:-my-2 [&_a]:py-2 flex items-center gap-2 text-[12px]">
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
                <b className="text-chalk font-semibold">{found}</b> {q ? 'result' : 'product'}
                {found === 1 ? '' : 's'}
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

            {stockChoices.length > 1 && (
              <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Show by availability">
                <span className="text-chalk/60 shrink-0 text-[13px]">Show</span>
                {[{ id: '' as const, count: fitting.list.length }, ...stockChoices].map((c) => (
                  <button
                    key={c.id || 'all'}
                    type="button"
                    aria-pressed={stockOn === c.id}
                    onClick={() => setStock(c.id)}
                    className={`min-h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                      stockOn === c.id ? 'border-gold bg-gold/20 text-chalk' : 'border-chalk/15 text-chalk/70 hover:border-chalk/40 hover:text-chalk'
                    }`}
                  >
                    {c.id ? availabilityLabel[c.id] : 'All'} <span className="text-chalk/50 font-medium">{c.count}</span>
                  </button>
                ))}
              </div>
            )}

            {department && <SectionTiles department={department} category={category} onPick={pick} />}

            {wiresFirst && <WiresCard />}
            {printFit && <PrintCard />}

            {shown.length === 0 ? (
              !wiresFit && !printFit && upcomingFound.length === 0 && (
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
                    <div className="@container mt-5 space-y-8">
                      {/* Three tall cards side by side need room. With less, the kits are small cards like the rest, so the whole shop fits a few screens. */}
                      <div className="hidden @3xl:block">
                        <KitCards />
                      </div>
                      <div className="@3xl:hidden">{grid(shown.filter((p) => p.category === c))}</div>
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

            {!wiresFirst && <WiresCard />}
            {printOpen && !printFit && <PrintCard />}

            <RecentlyViewed className="mt-12" />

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
