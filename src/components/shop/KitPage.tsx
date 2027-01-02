// REUSE-CHECKED: kit page|product template -> pages/Product.tsx is the page for single products. A kit page follows a fixed order (video, builds, box, comparison, FAQ, buy again), so it gets its own layout and reuses KitParts, ProductGallery and VideoTile.

import { useMemo, useRef } from 'react'
import type { ReactNode, Ref } from 'react'
import { Rich, VideoTile } from '@/components/ContentPage'
import { RenderTag } from '@/components/shop/CardPhotos'
import { AddMoreLater, CompareTable, InTheBox, KitBadge, KitPrice, Promises, QuotationLink, StickyBuyBar, UpgradeToLarge } from '@/components/shop/KitParts'
import { UpcomingOptions } from '@/components/shop/UpcomingOptions'
import { ProductGallery } from '@/components/shop/ProductGallery'
import { DeliveryDate, StockBadge } from '@/components/shop/ShopParts'
import { Link } from '@/components/ui/Link'
import { ArrowIcon, Button, Reveal } from '@/components/ui/primitives'
import { deliveryLineFor, store } from '@/content/catalog'
import type { CatalogItem } from '@/content/catalog'
import { howItWorks, kitBuilds, kitFaq } from '@/content/kitPages'
import { kits } from '@/content/prices'
import type { Kit } from '@/content/prices'
import { kitVideo } from '@/content/site'
import { thumb } from '@/content/thumbs'
import { PayNote } from '@/components/account/OrderNow'
import { useOrderButton } from '@/lib/account/orderContext'
import { AddToCart } from '@/components/shop/CartParts'
import { emailOrder, whatsappAsk } from '@/lib/order'

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-16 scroll-mt-28 sm:mt-20">
      <h2 className="mb-6 flex items-center gap-3 text-2xl sm:text-3xl">
        <span className="bg-gold h-6 w-1 rounded-full" />
        {title}
      </h2>
      {children}
    </section>
  )
}

function BuyButtons({ item, ref }: { item: CatalogItem; ref: Ref<HTMLDivElement> }) {
  const order = useOrderButton(item)
  return (
    <div ref={ref} className="flex flex-col gap-3 sm:flex-row">
      <Button {...order.props} className="w-full !py-3.5 !text-[15px] sm:w-auto sm:!px-8">
        {order.label}
      </Button>
      <AddToCart item={item} />
      {order.saved ? (
        <Button variant="glass" href={whatsappAsk(item)} external className="w-full sm:w-auto">
          Ask on WhatsApp
        </Button>
      ) : (
        <Button variant="glass" href={emailOrder(item)} className="w-full sm:w-auto">
          Order by email
        </Button>
      )}
    </div>
  )
}

function Builds({ kit }: { kit: Kit }) {
  const builds = kitBuilds[kit.id]
  return (
    <ul className={`grid gap-5 sm:grid-cols-2 ${builds.length > 2 ? 'lg:grid-cols-4' : ''}`}>
      {builds.map((b) => {
        const inner = (
          <>
            <span className="relative block aspect-[4/3] overflow-hidden">
              <img src={thumb(b.src)} alt={b.alt} loading="lazy" width={800} height={600} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <RenderTag src={b.src} />
            </span>
            <span className="relative z-10 flex flex-1 flex-col p-5">
              <span className="font-display text-lg font-bold">{b.title}</span>
              <span className="text-chalk/70 mt-1.5 text-sm leading-relaxed">{b.body}</span>
              {b.note && <span className="text-chalk/60 mt-2 text-[12px] leading-relaxed">{b.note}</span>}
              {b.to && (
                <span className="text-chalk/70 group-hover:text-accent mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold">
                  See how to build it <ArrowIcon />
                </span>
              )}
            </span>
          </>
        )
        const cls = 'glass group flex h-full flex-col overflow-hidden'
        return (
          <li key={b.title}>
            {b.to ? (
              <Link to={b.to} className={cls}>
                {inner}
              </Link>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Terms({ item }: { item: CatalogItem }) {
  const rows = [
    { title: 'Delivery', body: `${deliveryLineFor(item).replace(/\.$/, '')}. Shipping is free.`, to: '/policies/shipping', link: 'Shipping policy' },
    { title: 'Warranty', body: `${store.kitWarrantyMonths} months on motors and electronics, from the day of delivery.`, to: '/policies/warranty', link: 'What is covered' },
    { title: 'Returns', body: 'No returns. An item that arrives damaged, faulty or wrong is repaired, replaced or refunded free.', to: '/policies/returns', link: 'Returns & refunds' },
    { title: 'Safety', body: `For age ${store.kitMinAge} and above. Lab equipment.`, to: '/policies/safety', link: 'Safety page' },
  ]
  return (
    <ul className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
      {rows.map((r) => (
        <li key={r.title} className="glass p-5">
          <div className="relative z-10">
            <p className="font-semibold">{r.title}</p>
            <p className="text-chalk/70 mt-1 text-sm leading-relaxed">{r.body}</p>
            <Link to={r.to} className="text-accent mt-2 inline-block text-[13px] font-semibold underline underline-offset-4">
              {r.link}
            </Link>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function KitPage({ item, kit, crumbs, reviews }: { item: CatalogItem; kit: Kit; crumbs: ReactNode; reviews: ReactNode }) {
  const top = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const buttons = useMemo(() => [top, end], [])

  return (
    <main className="grain relative z-10 px-5 pt-28 pb-10 sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-7xl">
        {crumbs}

        {/* 1. Name, price, saving, buttons */}
        <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
          <Reveal className="min-w-0">
            <ProductGallery item={item} />
          </Reveal>
          <div>
            <KitBadge kit={kit} />
            <h1 className="mt-3 text-[clamp(1.9rem,4vw,2.8rem)] leading-[1.05]">{item.name}</h1>
            <p className="text-chalk/75 mt-3 text-lg leading-relaxed">{kit.line}</p>
            <div className="mt-5">
              <KitPrice kit={kit} large />
              <p className="text-chalk/60 mt-1.5 text-[12px]">{store.priceNote}</p>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <StockBadge item={item} />
              <span className="text-chalk/60 text-[12px]">SKU {item.sku}</span>
            </div>
            <DeliveryDate item={item} className="mt-3 text-sm leading-relaxed" />
            {(kit.notIncluded ?? kit.madeToOrder) && (
              <p className="border-ember bg-ember/10 mt-5 rounded-2xl border-l-4 px-4 py-3 text-sm font-semibold">{kit.notIncluded ?? kit.madeToOrder}</p>
            )}
            <UpcomingOptions category={item.category} />
            <div className="mt-6">
              <BuyButtons item={item} ref={top} />
              <PayNote item={item} className="mt-3" />
            </div>
            <div className="mt-5">
              <Promises />
            </div>
            <div className="mt-5">
              <QuotationLink item={item} />
            </div>
            {kit.id === 'large' && (
              <p className="text-chalk/70 mt-2 text-[13px]">
                Need two grippers and more modules?{' '}
                <Link to={`/shop/${kits.mega.slug}`} className="text-accent font-semibold underline underline-offset-4">
                  See Mega.
                </Link>
              </p>
            )}
            {kit.id === 'small' && (
              <div className="mt-6">
                <UpgradeToLarge />
              </div>
            )}
          </div>
        </div>

        <Part id="video" title="See it work">
          <VideoTile id={kitVideo.id} title={kitVideo.title} caption="Real TETROBOT V1.0 hardware, joined by hand." />
        </Part>

        <Part id="build" title="What you can build">
          <p className="text-chalk/70 -mt-2 mb-6 max-w-3xl text-[15px] leading-relaxed">{item.description[1]}</p>
          <Builds kit={kit} />
        </Part>

        <Part id="box" title="What’s in the box">
          <InTheBox kit={kit} />
        </Part>

        <Part id="compare" title="Compare the three kits">
          <CompareTable current={kit.id} />
        </Part>

        <Part id="how" title="How it works">
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorks.map((s, i) => (
              <li key={s.title} className="glass p-5">
                <div className="relative z-10">
                  <span className="from-sun to-gold text-onbrand flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold">{i + 1}</span>
                  <p className="font-display mt-3 text-lg font-bold">{s.title}</p>
                  <p className="text-chalk/70 mt-1 text-sm leading-relaxed">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Part>

        <Part id="specs" title="Specs, warranty and delivery">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <table className="glass w-full self-start overflow-hidden text-left text-[13px] sm:text-sm">
              <tbody className="relative z-10">
                {[...item.specs, ['Country of origin', item.countryOfOrigin] as const].map(([k, v]) => (
                  <tr key={k} className="border-chalk/[0.07] border-b last:border-0">
                    <th className="text-chalk/60 w-1/3 px-4 py-3 align-top font-medium">{k}</th>
                    <td className="text-chalk/85 px-4 py-3">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Terms item={item} />
          </div>
        </Part>

        <Part id="faq" title="Questions">
          <div className="max-w-3xl space-y-3">
            {kitFaq(kit).map((x, i) => (
              <details key={x.q} className="glass group p-5" open={i < 2}>
                <summary className="relative z-10 cursor-pointer list-none font-semibold">
                  <h3 className="inline text-base sm:text-lg">{x.q}</h3>
                </summary>
                <p className="text-chalk/70 relative z-10 mt-3 text-[15px] leading-relaxed">
                  <Rich text={x.a} />
                </p>
              </details>
            ))}
          </div>
        </Part>

        {/* 9. Buy buttons again */}
        <section aria-label={`Order ${kit.name}`} className="glass-strong mt-16 p-6 sm:mt-20 sm:p-10">
          <div className="relative z-10 grid gap-6 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="font-display text-2xl font-bold sm:text-3xl">{kit.name}</p>
              <div className="mt-4">
                <KitPrice kit={kit} />
              </div>
            </div>
            <div>
              <BuyButtons item={item} ref={end} />
              <PayNote item={item} className="mt-3" />
              <div className="mt-4">
                <QuotationLink item={item} />
              </div>
            </div>
          </div>
        </section>

        <Part id="add-more" title="Add more later">
          <AddMoreLater />
        </Part>

        <div className="mt-16 sm:mt-20">{reviews}</div>
      </div>
      <StickyBuyBar label={`${kit.size} kit`} price={kit.price} item={item} buttons={buttons} />
    </main>
  )
}
