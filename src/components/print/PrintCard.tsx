// REUSE-CHECKED: card|banner -> WiresCard is the same shape for wires; this one opens /3d-printing and shows a print being built.

import { Link } from '@/components/ui/Link'
import { ArrowIcon } from '@/components/ui/primitives'
import { printPrices, rupees } from '@/content/prices'
import { materials, print } from '@/content/print'

/** A nozzle laying down the layers of a small vase, in the colours we have. */
export function PrintDrawing({ className = '' }: { className?: string }) {
  const colours = materials.flatMap((m) => m.colours.map((c) => c.hex))
  const rows = 12
  return (
    <svg viewBox="0 0 320 180" className={className} aria-hidden="true">
      <rect x="50" y="160" width="220" height="7" rx="3.5" fill="currentColor" opacity="0.25" />
      {Array.from({ length: rows }, (_, i) => {
        const half = 46 + 20 * Math.sin(i * 0.52 + 0.3)
        return <rect key={i} x={160 - half} y={151 - i * 8.6} width={half * 2} height="7.8" rx="3.9" fill={colours[Math.floor((i * colours.length) / rows)]} stroke="currentColor" strokeOpacity="0.18" />
      })}
      <path d="M146 10h28v18l-9 12h-10l-9-12V10Z" fill="currentColor" opacity="0.8" />
      <path d="M160 40v9" stroke={colours[colours.length - 1]} strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function PrintCard() {
  return (
    <Link
      to={print.path}
      className="glass group mt-14 grid overflow-hidden transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
    >
      <span className="relative z-10 flex flex-col items-start p-6 sm:p-8">
        <span className="text-accent text-[13px] font-semibold">{print.name}</span>
        <span className="font-display mt-2 text-2xl leading-tight font-bold sm:text-3xl">{print.line}</span>
        <span className="text-chalk/65 mt-2 text-base">
          From {rupees(printPrices.pla)} per gram. {print.ready}.
        </span>
        <span className="from-sun via-gold to-ember text-onbrand mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-br px-5 py-2.5 text-sm font-semibold">
          Print my file <ArrowIcon />
        </span>
      </span>
      <span className="bg-ink relative z-10 flex items-center justify-center px-6 py-5">
        <PrintDrawing className="h-44 w-full" />
      </span>
    </Link>
  )
}
