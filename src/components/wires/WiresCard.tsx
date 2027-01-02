// REUSE-CHECKED: card|banner -> ProductCard needs a CatalogItem with a price; this one card sits under all products and opens /tetro-wires.

import { Link } from '@/components/ui/Link'
import { ArrowIcon } from '@/components/ui/primitives'
import { wirePicture, wires } from '@/content/wires'

/** The last card in the shop. */
export function WiresCard() {
  return (
    <Link
      to={wires.path}
      className="glass group mt-14 grid overflow-hidden transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
    >
      <span className="relative z-10 flex flex-col items-start p-6 sm:p-8">
        <span className="text-accent text-[13px] font-semibold">{wires.name}</span>
        <span className="font-display mt-2 text-2xl leading-tight font-bold sm:text-3xl">{wires.line}</span>
        <span className="text-chalk/65 mt-2 text-base">{wires.promise}</span>
        <span className="from-sun via-gold to-ember text-onbrand mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-br px-5 py-2.5 text-sm font-semibold">
          Make my wire <ArrowIcon />
        </span>
      </span>
      <span className="bg-ink relative z-10 flex items-center px-6 py-5">
        <img src={wirePicture('cable-own')} alt="Cable with a small white plug on one end and a black servo plug on the other" width={960} height={420} loading="lazy" className="h-auto w-full" />
      </span>
    </Link>
  )
}
