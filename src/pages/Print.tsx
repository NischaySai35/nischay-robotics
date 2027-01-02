import { PrintStudio } from '@/components/print/PrintStudio'
import { UpcomingTile } from '@/components/print/Upcoming'
import { Link } from '@/components/ui/Link'
import { Reveal } from '@/components/ui/primitives'
import { store } from '@/content/catalog'
import { printPrices, rupees } from '@/content/prices'
import { BED, materials, print, printFaq, upcoming } from '@/content/print'
import { faqJsonLd } from '@/content/structuredData'
import { useJsonLd, usePageMeta } from '@/lib/head'
import { FILE_DAYS, printOrdersOpen } from '@/lib/print/job'

const facts = [
  ...materials.map((m) => ({ title: `${m.label}: ${rupees(m.perGram)} per gram`, body: `${m.hint} ${m.colours.map((c) => c.label).join(', ')}.` })),
  { title: `Up to ${BED} × ${BED} × ${BED} mm`, body: 'For one part. Bigger things can be printed in pieces.' },
  { title: print.ready, body: `Then sent to you anywhere in India. Delivery ${rupees(store.shipping.fee)}, free from ${rupees(store.shipping.freeAbove)}.` },
]

const more = 'hover:text-accent underline underline-offset-4'

export function PrintPage() {
  usePageMeta({ title: print.title, description: print.description, path: print.path })
  useJsonLd('ld-faq', faqJsonLd(printFaq))

  return (
    <main className="grain relative z-10 px-5 pt-28 pb-16 sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <nav aria-label="Breadcrumb" className="text-chalk/55 flex items-center gap-2 text-[12px]">
            <Link to="/" className="hover:text-accent transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/shop" className="hover:text-accent transition-colors">
              Shop
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-chalk/75" aria-current="page">
              {print.name}
            </span>
          </nav>
        </Reveal>
        <Reveal delay={0.05}>
          <h1 className="mt-5 max-w-4xl text-[clamp(2.2rem,5.2vw,4rem)] leading-[1.02] text-balance">
            3D printing. <span className="text-gold-grad">{print.line}.</span>
          </h1>
          <p className="text-chalk/70 mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">{print.lead}</p>
        </Reveal>

        <div className="mt-8">
          <PrintStudio />
        </div>

        <ul className="mt-8 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {facts.map((f) => (
            <li key={f.title} className="glass-soft p-4">
              <div className="relative z-10">
                <p className="text-sm font-semibold">{f.title}</p>
                <p className="text-chalk/65 mt-1 text-[13px] leading-relaxed">{f.body}</p>
              </div>
            </li>
          ))}
        </ul>

        <h2 className="mt-12 text-2xl font-bold sm:text-3xl">Upcoming</h2>
        <p className="text-chalk/65 mt-1.5 text-sm">We plan to add these, and many more colours. You can't order them yet.</p>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {[...upcoming.methods, ...upcoming.materials, ...upcoming.extras].map((u) => (
            <li key={u.label} className="h-full">
              <UpcomingTile {...u} />
            </li>
          ))}
        </ul>

        <h2 className="mt-12 text-2xl font-bold sm:text-3xl">Questions and answers</h2>
        <dl className="mt-4 grid max-w-5xl gap-x-10 gap-y-5 md:grid-cols-2">
          {printFaq.map((x) => (
            <div key={x.q}>
              <dt className="text-sm font-semibold">{x.q}</dt>
              <dd className="text-chalk/70 mt-1 text-sm leading-relaxed">{x.a}</dd>
            </div>
          ))}
        </dl>

        <div className="text-chalk/65 mt-12 max-w-3xl space-y-2 text-[13px] leading-relaxed">
          <p>The smallest order is {rupees(printPrices.minOrder)} of printing. One big part or several small ones together both count.</p>
          <p>Your file stays on your device while the price is worked out. {printOrdersOpen ? `We get it only when you place the order. Only you and we can open it, and it is deleted ${FILE_DAYS} days later.` : 'We get it only when you send it to us on WhatsApp.'} The weight is a close estimate. We check your file and confirm the price before you pay.</p>
          <p>
            Each part is printed for you, so we do not take it back if you change your mind. If it arrives damaged, faulty or wrong, we print it again or refund you.{' '}
            <Link to="/policies/returns" className={more}>
              Returns
            </Link>
          </p>
          <p>
            The weight is worked out by{' '}
            <a href="https://github.com/kimgh06/Three_Slicer" target="_blank" rel="noreferrer noopener" className={more}>
              three-slicer
            </a>
            , made from OrcaSlicer (AGPL-3.0). CAD files are read with{' '}
            <a href="https://github.com/kovacsv/occt-import-js" target="_blank" rel="noreferrer noopener" className={more}>
              occt-import-js
            </a>{' '}
            (LGPL-2.1). Both links have the source code.
          </p>
        </div>
      </div>
    </main>
  )
}
