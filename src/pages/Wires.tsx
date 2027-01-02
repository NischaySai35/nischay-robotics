// REUSE-CHECKED: custom order form|builder -> WaitlistModal collects emails for the R&D line and Product.tsx needs a fixed product; a wire is described by plugs, length and quantity, and goes to WhatsApp like every other order.

import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@/components/ui/Link'
import { Reveal } from '@/components/ui/primitives'
import { WirePreview } from '@/components/wires/WirePreview'
import { WIRE_LIMITS, plugs, servoPack, wires } from '@/content/wires'
import { usePageMeta } from '@/lib/head'
import { whatsappPlugPhoto, whatsappServoPack, whatsappWire } from '@/lib/order'

const field =
  'border-chalk/20 bg-ink text-chalk placeholder:text-chalk/45 focus:border-accent mt-1.5 w-full rounded-xl border px-3.5 py-3 text-base outline-none sm:text-[15px]'
const primary =
  'from-sun via-gold to-ember text-onbrand inline-flex items-center justify-center rounded-full bg-gradient-to-br px-6 py-3.5 text-center text-sm font-semibold transition-transform hover:-translate-y-0.5'
const secondary =
  'border-chalk/25 text-chalk hover:border-accent hover:text-accent inline-flex items-center justify-center rounded-full border px-6 py-3 text-center text-sm font-semibold transition-colors'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="text-chalk/75 text-[13px] font-semibold">{label}</span>
      {children}
    </label>
  )
}

const whole = (v: string, max: number) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= 1 && n <= max ? n : null
}

function WireBuilder() {
  const [aId, setA] = useState('xh')
  const [bId, setB] = useState('xh')
  const [pinText, setPins] = useState('3')
  const [cmText, setCm] = useState('30')
  const [qtyText, setQty] = useState('1')
  const [note, setNote] = useState('')

  const a = plugs.find((p) => p.id === aId)!
  const b = plugs.find((p) => p.id === bId)!
  // A servo plug is always 3 wires and an XT plug always 2, so the plug decides unless the two ends differ.
  const fixed = [a.pins, b.pins].filter((p) => p !== undefined)
  const mismatch = fixed.length === 2 && fixed[0] !== fixed[1]
  const locked = fixed.length > 0 && !mismatch
  const pins = locked ? fixed[0] : whole(pinText, WIRE_LIMITS.maxPins)
  const cm = whole(cmText, WIRE_LIMITS.maxCm)
  const qty = whole(qtyText, WIRE_LIMITS.maxQty)

  const problem =
    cm === null
      ? `Type a length from ${WIRE_LIMITS.minCm} to ${WIRE_LIMITS.maxCm} cm.`
      : pins === null
        ? `Type a number of wires from 1 to ${WIRE_LIMITS.maxPins}.`
        : qty === null
          ? `Type how many pieces you need, from 1 to ${WIRE_LIMITS.maxQty}.`
          : (a.look === 'unknown' || b.look === 'unknown') && !note.trim()
            ? 'Write which plug you need in the last box. You can also send us a photo of it.'
            : null

  const options = plugs.map((p) => (
    <option key={p.id} value={p.id}>
      {p.label}
    </option>
  ))

  return (
    <div className="glass-strong overflow-hidden">
      <div className="relative z-10 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="bg-ink flex flex-col justify-center px-5 py-7 sm:px-8">
          <WirePreview a={a} b={b} pins={pins ?? 3} label={cm ? `${cm} cm` : undefined} className="h-auto w-full" />
          <p className="font-display mt-3 text-center text-3xl font-bold" aria-live="polite">
            {cm ? `${cm} cm` : '– cm'}
          </p>
          <p className="text-chalk/60 mt-1 text-center text-sm">
            {a.label} to {b.label}
          </p>
        </div>

        <div className="p-5 sm:p-8">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 sm:col-span-1">
              <Field label="Plug on one end">
                <select value={aId} onChange={(e) => setA(e.target.value)} className={field}>
                  {options}
                </select>
              </Field>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <Field label="Plug on the other end">
                <select value={bId} onChange={(e) => setB(e.target.value)} className={field}>
                  {options}
                </select>
              </Field>
            </div>
            <div className="col-span-2">
              <Field label="Length in cm">
                <input value={cmText} onChange={(e) => setCm(e.target.value)} inputMode="numeric" maxLength={5} className={field} />
              </Field>
            </div>
            <Field label="Wires in the cable">
              <input
                value={locked ? String(pins) : pinText}
                onChange={(e) => setPins(e.target.value)}
                disabled={locked}
                inputMode="numeric"
                maxLength={2}
                className={`${field} disabled:opacity-60`}
              />
            </Field>
            <Field label="Pieces">
              <input value={qtyText} onChange={(e) => setQty(e.target.value)} inputMode="numeric" maxLength={4} className={field} />
            </Field>
            <div className="col-span-2">
              <Field label="Anything else? (optional)">
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  maxLength={WIRE_LIMITS.note}
                  placeholder="What it connects, current, wire colour"
                  className={`${field} resize-none`}
                />
              </Field>
            </div>
          </div>

          {problem || cm === null || pins === null || qty === null ? (
            <p role="status" className="text-accent mt-5 text-sm font-semibold">
              {problem}
            </p>
          ) : (
            <a href={whatsappWire({ a: a.label, b: b.label, pins, cm, qty, note })} target="_blank" rel="noreferrer noopener" className={`${primary} mt-5 w-full`}>
              Get my price on WhatsApp
            </a>
          )}
          <p className="text-chalk/60 mt-3 text-[13px] leading-relaxed">No payment now. We check your wire and reply with the price.</p>
        </div>
      </div>
    </div>
  )
}

export function WiresPage() {
  usePageMeta({ title: wires.title, description: wires.description, path: wires.path })

  return (
    <main className="grain relative z-10 px-5 pt-28 pb-16 sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <nav aria-label="Breadcrumb" className="text-chalk/55 flex items-center gap-2 text-[12px]">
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
          <h2 id="make-title" className="mb-5 text-2xl">
            Make your wire
          </h2>
          <WireBuilder />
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
                <WirePreview a={plugs[0]} b={plugs[0]} pins={3} className="h-auto w-full" />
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
                  {servoPack.ready ? 'Order on WhatsApp' : "Tell me when it's ready"}
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
