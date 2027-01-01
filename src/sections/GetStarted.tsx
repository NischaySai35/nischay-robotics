// REUSE-CHECKED: get started|prices|download band -> Products page has full price cards; this is the compact home-page version of both actions.

import { DownloadCompact } from '@/components/DownloadPanel'
import { Link } from '@/components/ui/Link'
import { ArrowIcon, Reveal, Section } from '@/components/ui/primitives'
import { currency, products, software } from '@/content/site'
import { categories } from '@/content/catalog'
import { partIds, parts, rupees } from '@/content/prices'
import { thumb } from '@/content/thumbs'
import { useWaitlist } from '@/lib/waitlistContext'

const inr = (n: number) => n.toLocaleString('en-IN')

/** Where each name in the list goes in the shop. */
const SHOP_LINK: Record<string, string> = {
  module: '/shop/tetrobot-module',
  kit: '/shop/tetrobot-kit',
}

/**
 * The two things a visitor can actually do today, straight under the hero:
 * download the software, or pick single parts, or join the R&D waitlist. Sits *below* the
 * hero on purpose — the opening screen stays exactly as it was.
 */
export function GetStarted() {
  const join = useWaitlist()

  return (
    <Section id="get-started" className="!pt-10 md:!pt-14">
      <div className="grid gap-5 lg:grid-cols-2">
        {/* -- Software ---------------------------------------------------- */}
        <Reveal className="h-full">
          <div className="glass-strong flex h-full flex-col p-7 sm:p-8">
            <div className="relative z-10 flex h-full flex-col">
              <p className="text-accent text-[11px] font-semibold tracking-[0.24em] uppercase">Try it now · free</p>
              <h2 className="mt-3 text-2xl sm:text-3xl">Download the {software.name}</h2>
              <p className="text-chalk/58 mt-2 text-sm leading-relaxed">
                Control TETROBOT from Windows or Android, or try the demo robot without any hardware.
              </p>
              <div className="mt-6">
                <DownloadCompact />
              </div>
              <Link
                to="/software#download"
                className="text-chalk/60 hover:text-accent group mt-auto inline-flex items-center gap-2 pt-6 text-[13px] font-semibold transition-colors"
              >
                Install help <ArrowIcon />
              </Link>
            </div>
          </div>
        </Reveal>

        {/* -- Hardware ---------------------------------------------------- */}
        <Reveal delay={0.08} className="h-full">
          <div className="glass flex h-full flex-col p-7 sm:p-8">
            <div className="relative z-10 flex h-full flex-col">
              <p className="text-accent text-[11px] font-semibold tracking-[0.24em] uppercase">Add more later</p>
              <h2 className="mt-3 text-2xl sm:text-3xl">Single modules & tool tips</h2>
              <p className="text-chalk/65 mt-2 text-sm leading-relaxed">Every new module works with the kit you already have.</p>

              <ul className="divide-chalk/10 mt-5 divide-y">
                {partIds.map((id) => (
                  <li key={id}>
                    <Link to={`/shop/${parts[id].slug}`} className="group flex items-center gap-4 py-2.5">
                      <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg">
                        <img src={thumb(parts[id].image)} alt="" loading="lazy" width={800} height={600} className="h-full w-full object-cover" />
                      </span>
                      <span className="group-hover:text-accent min-w-0 flex-1 text-[15px] font-semibold transition-colors">{parts[id].name}</span>
                      <span className="text-gold-grad font-display text-lg font-bold">{rupees(parts[id].price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                to="/shop"
                className="text-chalk/70 hover:text-accent group mt-auto inline-flex items-center gap-2 pt-5 text-[13px] font-semibold transition-colors"
              >
                See the shop <ArrowIcon />
              </Link>
            </div>
          </div>
        </Reveal>
      </div>

      {/* -- R&D line: kept apart from the kits that ship today ------------- */}
      <Reveal className="mt-5">
        <div className="border-chalk/15 rounded-3xl border border-dashed p-7 sm:p-8">
          <p className="text-accent text-[11px] font-semibold tracking-[0.24em] uppercase">R&D pre-orders</p>
          <h2 className="mt-3 text-xl sm:text-2xl">Self-reconfiguring research line</h2>
          <p className="text-chalk/65 mt-2 max-w-2xl text-sm leading-relaxed">{categories.rnd.blurb}</p>
          <ul className="divide-chalk/10 mt-4 divide-y">
            {products.map((p) => (
              <li key={p.slug} className="flex items-center gap-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
                    <Link to={SHOP_LINK[p.slug] ?? '/shop'} className="hover:text-accent transition-colors">
                      {p.name}
                    </Link>
                  </p>
                  <p className="mt-0.5 text-[13px]">
                    {p.inr ? (
                      <>
                        <span className="text-gold-grad font-display text-lg font-bold">₹{inr(p.inr)}</span>
                        {p.usd && <span className="text-chalk/40"> ≈ ${inr(p.usd)}</span>}
                        {p.compareInr && (
                          <span className="text-chalk/45 ml-2">Three single modules: ₹{inr(p.compareInr)}</span>
                        )}
                      </>
                    ) : (
                      <span className="text-chalk/50">{p.statusLabel} · price at launch</span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => join(p.slug)}
                  className="glass-soft text-chalk shrink-0 !rounded-full px-4 py-2 text-[12px] font-bold transition-all hover:-translate-y-0.5"
                >
                  <span className="relative z-10">{p.inr ? 'Join waitlist' : 'Get notified'}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
            <Link
              to="/modules"
              className="text-chalk/60 hover:text-accent group inline-flex items-center gap-2 text-[13px] font-semibold transition-colors"
            >
              What's in the box <ArrowIcon />
            </Link>
            <span className="text-chalk/30 text-[11px]">{currency.note}</span>
          </div>
        </div>
      </Reveal>
    </Section>
  )
}
