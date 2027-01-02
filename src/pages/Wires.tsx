import { Link } from '@/components/ui/Link'
import { Reveal } from '@/components/ui/primitives'
import { WireMaker } from '@/components/wires/WireBuilder'
import { Upcoming } from '@/components/ui/Upcoming'
import { servoPack, upcoming, wirePicture, wires } from '@/content/wires'
import { usePageMeta } from '@/lib/head'
import { whatsappPlugPhoto, whatsappServoPack } from '@/lib/order'

const primary =
  'from-sun via-gold to-ember text-onbrand inline-flex items-center justify-center rounded-full bg-gradient-to-br px-6 py-3.5 text-center text-sm font-semibold transition-transform hover:-translate-y-0.5'
const secondary =
  'border-chalk/25 text-chalk hover:border-accent hover:text-accent inline-flex items-center justify-center rounded-full border px-6 py-3 text-center text-sm font-semibold transition-colors'

export function WiresPage() {
  usePageMeta({ title: wires.title, description: wires.description, path: wires.path })

  return (
    <main className="grain relative z-10 px-5 pt-28 pb-16 sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <nav aria-label="Breadcrumb" className="text-chalk/55 [&_a]:-my-2 [&_a]:py-2 flex items-center gap-2 text-[12px]">
            <Link to="/" className="hover:text-accent transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-chalk/75" aria-current="page">
              {wires.name}
            </span>
          </nav>
        </Reveal>
        <Reveal delay={0.05}>
          <p className="text-accent font-display mt-6 text-xl font-bold">{wires.name}</p>
          <h1 className="mt-2 max-w-4xl text-[clamp(2.2rem,5.2vw,4rem)] leading-[1.02] text-balance">
            {wires.line}. <span className="text-gold-grad">{wires.promise}</span>
          </h1>
          <p className="text-chalk/70 mt-5 max-w-2xl text-base leading-relaxed sm:text-lg">{wires.lead}</p>
        </Reveal>

        <section id="make" aria-labelledby="make-title" className="mt-12 scroll-mt-28">
          <h2 id="make-title" className="text-2xl">
            Make your wire
          </h2>
          <p className="text-chalk/70 mt-1.5 mb-5 text-base">Tap one to start. You can change everything.</p>
          <WireMaker />
          <p className="text-chalk/70 mt-5 text-sm leading-relaxed">
            Can't find your plug?{' '}
            <a href={whatsappPlugPhoto} target="_blank" rel="noreferrer noopener" className="text-accent font-semibold underline underline-offset-4">
              Send us a photo on WhatsApp
            </a>{' '}
            and we'll tell you if we can make it.
          </p>
        </section>

        <section id="ready-made" aria-labelledby="ready-title" className="mt-16 scroll-mt-28">
          <h2 id="ready-title" className="mb-5 text-2xl">
            Ready-made cables
          </h2>
          <div className="glass overflow-hidden">
            <div className="relative z-10 grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
              <div className="bg-ink flex items-center px-6 py-6">
                <img src={wirePicture('cable-servo')} alt="Cable with three wires and a white ST3215 servo plug on both ends" width={960} height={420} loading="lazy" className="h-auto w-full" />
              </div>
              <div className="p-6 sm:p-8">
                {!servoPack.ready && <span className="bg-gold text-onbrand rounded-full px-3 py-1 text-[12px] font-bold">Coming soon</span>}
                <h3 className="mt-4 text-xl">{servoPack.name}</h3>
                <p className="text-chalk/70 mt-2 text-sm leading-relaxed">{servoPack.body}</p>
                <p className="text-chalk/70 mt-2 text-sm">Lengths: {servoPack.lengths.join(', ')} cm</p>
                <p className="mt-4 flex items-baseline gap-2">
                  {servoPack.priceText && <span className="text-gold-grad font-display text-3xl font-bold">{servoPack.priceText}</span>}
                  <span className="text-chalk/60 text-sm">{servoPack.pack}</span>
                </p>
                <a href={whatsappServoPack} target="_blank" rel="noreferrer noopener" className={`${servoPack.ready ? primary : secondary} mt-5`}>
                  {servoPack.ready ? 'Order on WhatsApp' : 'Notify me'}
                </a>
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {upcoming.readyMade.map((name) => (
              <Upcoming key={name} className="rounded-2xl px-3 py-4 text-sm font-semibold">
                {name}
              </Upcoming>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
