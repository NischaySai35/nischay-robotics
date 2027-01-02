// REUSE-CHECKED: custom order form|builder -> WaitlistModal collects emails for the R&D line and Product.tsx needs a fixed product; a wire is described by plugs, pins, length and quantity, and goes to WhatsApp like every other order.

import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { PlugIcon, WirePreview } from '@/components/wires/WirePreview'
import { WIRE_LIMITS, plugs, wireColour, wireLengths, wireStarts } from '@/content/wires'
import type { Plug, WireStart } from '@/content/wires'
import { whatsappWire } from '@/lib/order'
import { scrollToId } from '@/lib/scroll'

const field =
  'border-chalk/20 bg-ink text-chalk placeholder:text-chalk/45 focus:border-accent w-full rounded-xl border px-3.5 py-3 text-base outline-none'
const tile = (on: boolean) =>
  `cursor-pointer rounded-2xl border-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
    on ? 'border-accent bg-gold/15' : 'border-chalk/15 bg-ink hover:border-accent/60'
  }`

const byId = (id: string | null) => plugs.find((p) => p.id === id) ?? null
const whole = (v: string, max: number) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= 1 && n <= max ? n : null
}
const mark = (p: Plug | null, i: number) => p?.marks?.[i] ?? String(i + 1)
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

type Join = 'straight' | 'reversed' | 'own'
const joinMap = (join: Join, left: number, right: number): (number | null)[] =>
  range(left).map((i) => {
    const to = join === 'reversed' ? right - 1 - i : i
    return to >= 0 && to < right ? to : null
  })

/* -- Small controls --------------------------------------------------------- */

function Step({ title, value, children }: { title: string; value?: string; children: ReactNode }) {
  return (
    <fieldset className="border-chalk/10 min-w-0 border-t py-6 first:border-t-0 first:pt-0 only:pb-0">
      <legend className="float-left mb-3 w-full text-base font-bold">
        {title}
        {value && <span className="text-chalk/65 font-normal">: {value}</span>}
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  )
}

/** A tappable choice that is a real radio button underneath, so keyboards and screen readers work. */
function Choice({ name, on, pick, className = '', children }: { name: string; on: boolean; pick: () => void; className?: string; children: ReactNode }) {
  return (
    <label className={`${tile(on)} ${className}`}>
      <input type="radio" name={name} checked={on} onChange={pick} className="sr-only" />
      {children}
    </label>
  )
}

function Stepper({ label, text, set, max }: { label: string; text: string; set: (v: string) => void; max: number }) {
  const n = whole(text, max)
  const btn = 'border-chalk/20 hover:border-accent hover:text-accent h-12 w-12 shrink-0 rounded-xl border text-xl font-semibold transition-colors disabled:opacity-35'
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label={`Fewer: ${label}`} disabled={n !== null && n <= 1} onClick={() => set(String(Math.max(1, (n ?? 2) - 1)))} className={btn}>
        −
      </button>
      <input aria-label={label} value={text} onChange={(e) => set(e.target.value)} inputMode="numeric" maxLength={4} className={`${field} max-w-20 text-center`} />
      <button type="button" aria-label={`More: ${label}`} disabled={n !== null && n >= max} onClick={() => set(String(Math.min(max, (n ?? 0) + 1)))} className={btn}>
        +
      </button>
    </div>
  )
}

function PlugPicker({ side, plug, male, pick, setMale }: { side: string; plug: Plug | null; male: boolean; pick: (id: string) => void; setMale: (v: boolean) => void }) {
  return (
    <Step title={`${side} plug`} value={plug?.label ?? 'tap one'}>
      <div className="grid grid-cols-3 gap-2">
        {plugs.map((p) => (
          <Choice key={p.id} name={`${side}-plug`} on={plug?.id === p.id} pick={() => pick(p.id)} className="flex flex-col items-center px-1 py-2.5 text-center">
            <PlugIcon plug={p} className="h-11 w-full" />
            <span className="mt-1.5 text-[13px] leading-tight font-semibold">{p.short}</span>
            <span className="text-chalk/65 text-[12px] leading-tight">{p.sub}</span>
          </Choice>
        ))}
      </div>
      {plug?.genders && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {[false, true].map((m) => (
            <Choice key={String(m)} name={`${side}-kind`} on={male === m} pick={() => setMale(m)} className="px-3 py-3 text-center text-sm font-semibold">
              {m ? 'With pins (male)' : 'With holes (female)'}
            </Choice>
          ))}
        </div>
      )}
    </Step>
  )
}

/** Tap a pin on the left, then a pin on the right. */
function PinBoard({ a, b, left, right, map, setMap }: { a: Plug | null; b: Plug | null; left: number; right: number; map: (number | null)[]; setMap: (m: (number | null)[]) => void }) {
  const [held, setHeld] = useState<number | null>(null)
  const ROW = 48
  const rows = Math.max(left, right)
  const y = (i: number, n: number) => ((rows - n) / 2 + i + 0.5) * ROW
  const pin = 'absolute flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-ink text-sm font-bold transition-colors'

  const connect = (to: number) => {
    if (held === null) return
    // If that pin was taken, the two wires change places, so no pin gets two wires.
    const before = map[held]
    setMap(map.map((v, i) => (i === held ? to : v === to ? before : v)))
    setHeld(null)
  }

  return (
    <div className="border-chalk/15 mt-3 rounded-2xl border p-4">
      <p className="text-sm font-semibold" aria-live="polite">
        {held === null ? 'Tap a pin on the left.' : `Now tap where pin ${mark(a, held)} goes on the right.`}
      </p>
      <div className="text-chalk/65 mt-3 flex justify-between text-[13px]">
        <span>Left plug</span>
        <span>Right plug</span>
      </div>
      <div className="relative mt-1" style={{ height: rows * ROW }}>
        <svg viewBox={`0 0 100 ${rows * ROW}`} preserveAspectRatio="none" aria-hidden="true" className="absolute inset-y-0 right-10 left-10 h-full w-[calc(100%-5rem)]">
          {map.map((to, i) =>
            to === null ? null : (
              <path
                key={i}
                d={`M0 ${y(i, left)} C40 ${y(i, left)} 60 ${y(to, right)} 100 ${y(to, right)}`}
                fill="none"
                stroke={wireColour(i)}
                strokeWidth={held === i ? 7 : 4}
                opacity={held === null || held === i ? 1 : 0.35}
                vectorEffect="non-scaling-stroke"
              />
            ),
          )}
        </svg>
        {range(left).map((i) => (
          <button
            key={i}
            type="button"
            aria-pressed={held === i}
            aria-label={`Left pin ${mark(a, i)}, ${map[i] === null ? 'not connected' : `goes to right pin ${mark(b, map[i]!)}`}`}
            onClick={() => setHeld(held === i ? null : i)}
            className={`${pin} left-0 ${held === i ? 'ring-accent ring-4' : ''}`}
            style={{ top: y(i, left), borderColor: wireColour(i) }}
          >
            {mark(a, i)}
          </button>
        ))}
        {range(right).map((i) => {
          const from = map.indexOf(i)
          return (
            <button
              key={i}
              type="button"
              disabled={held === null}
              aria-label={`Right pin ${mark(b, i)}`}
              onClick={() => connect(i)}
              className={`${pin} right-0 ${held === null ? '' : 'hover:bg-gold/30 border-dashed'} ${from < 0 ? 'border-chalk/30' : ''}`}
              style={{ top: y(i, right), borderColor: from < 0 ? undefined : wireColour(from) }}
            >
              {mark(b, i)}
            </button>
          )
        })}
      </div>
      {held !== null && map[held] !== null && (
        <button
          type="button"
          onClick={() => {
            setMap(map.map((v, i) => (i === held ? null : v)))
            setHeld(null)
          }}
          className="text-accent mt-2 py-2 text-sm font-semibold underline underline-offset-4"
        >
          Leave pin {mark(a, held)} empty
        </button>
      )}
    </div>
  )
}

/* -- The builder ------------------------------------------------------------ */

function Builder({ start }: { start: WireStart }) {
  const [aId, setA] = useState(start.a)
  const [bId, setB] = useState(start.b)
  const [maleA, setMaleA] = useState(false)
  const [maleB, setMaleB] = useState(start.maleB ?? false)
  const [pinText, setPins] = useState(String(start.pins))
  const [join, setJoin] = useState<Join>('straight')
  const [own, setOwn] = useState<(number | null)[]>([])
  const [cmText, setCm] = useState('30')
  const [qtyText, setQty] = useState('1')
  const [note, setNote] = useState('')

  const a = byId(aId)
  const b = byId(bId)
  // Some plugs always have the same number of wires (XT60: 2). The other end follows, unless it is fixed too.
  const typed = whole(pinText, WIRE_LIMITS.maxPins)
  const free = a?.pins === undefined && b?.pins === undefined
  const left = a?.pins ?? b?.pins ?? typed ?? start.pins
  const right = b?.pins ?? a?.pins ?? typed ?? start.pins
  // Pins drawn by hand only fit the plugs they were drawn for.
  const ownFits = own.length === left && own.every((v) => v === null || v < right)
  const map = join === 'own' && ownFits ? own : joinMap(join === 'own' ? 'straight' : join, left, right)
  const used = map.filter((v) => v !== null).length
  const loose = Math.max(left, right) - used
  const swapped = a?.marks && b?.marks && map.some((to, i) => to !== null && a.marks![i] !== b.marks![to])

  const cm = whole(cmText, WIRE_LIMITS.maxCm)
  const qty = whole(qtyText, WIRE_LIMITS.maxQty)
  const unknown = a?.look === 'unknown' || b?.look === 'unknown'

  const problem = !a
    ? 'Choose the left plug.'
    : !b
      ? 'Choose the right plug.'
      : free && typed === null
        ? `Type a number of wires from 1 to ${WIRE_LIMITS.maxPins}.`
        : used === 0
          ? 'Connect at least one wire.'
          : cm === null
            ? `Type a length from ${WIRE_LIMITS.minCm} to ${WIRE_LIMITS.maxCm} cm.`
            : qty === null
              ? `Type how many pieces you need, from 1 to ${WIRE_LIMITS.maxQty}.`
              : unknown && !note.trim()
                ? 'Write which plug you need in the last box. You can also send us a photo of it.'
                : null

  const named = (p: Plug, male: boolean) => (p.genders ? `${p.label}, ${male ? 'with pins (male)' : 'with holes (female)'}` : p.label)
  const pairs = map.map((to, i) => `${mark(a, i)} to ${to === null ? 'nothing' : mark(b, to)}`).join(', ')
  const joinName = { straight: 'Straight', reversed: 'Reversed', own: 'My own' }[join]

  return (
    <div className="border-chalk/15 bg-ink rounded-3xl border shadow-lg">
      {/* The drawing stays in view while the choices below it change it. */}
      <div className="bg-ink border-chalk/10 sticky top-[68px] z-20 rounded-t-3xl border-b px-5 pt-3 pb-3 sm:top-[76px]">
        <WirePreview a={a} b={b} pins={left} pinsB={right} map={map} maleA={maleA && a?.genders} maleB={maleB && b?.genders} label={cm ? `${cm} cm` : undefined} className="mx-auto h-24 w-full sm:h-32 lg:h-40" />
        <div className="text-chalk/60 mx-auto flex max-w-md items-center gap-3" aria-live="polite">
          <span className="bg-chalk/25 h-px flex-1" />
          <span className="font-display text-chalk text-xl font-bold lg:text-2xl">{cm ? `${cm} cm` : '– cm'}</span>
          <span className="bg-chalk/25 h-px flex-1" />
        </div>
      </div>

      {/* On a wide screen each plug is chosen under its own end of the wire. */}
      <div className="p-5 sm:p-8 lg:grid lg:grid-cols-2 lg:gap-x-12">
        <div className="min-w-0 pb-6"><PlugPicker side="Left" plug={a} male={maleA} pick={setA} setMale={setMaleA} /></div>
        <div className="border-chalk/10 min-w-0 border-t pt-6 pb-6 lg:border-t-0 lg:pt-0"><PlugPicker side="Right" plug={b} male={maleB} pick={setB} setMale={setMaleB} /></div>

        <div className="border-chalk/10 min-w-0 border-t pt-6">
        {free && (
          <Step title="Wires in the cable">
            <Stepper label="Wires in the cable" text={pinText} set={setPins} max={WIRE_LIMITS.maxPins} />
          </Step>
        )}

        <Step title="How they connect" value={joinName}>
          <div className="grid grid-cols-3 gap-2">
            {(['straight', 'reversed', 'own'] as const).map((j) => (
              <Choice
                key={j}
                name="join"
                on={join === j}
                pick={() => {
                  if (j === 'own') setOwn(map)
                  setJoin(j)
                }}
                className="px-2 py-3 text-center"
              >
                <svg viewBox="0 0 60 36" aria-hidden="true" className="mx-auto h-9">
                  {range(3).map((i) => {
                    const to = { straight: i, reversed: 2 - i, own: [1, 0, 2][i] }[j]
                    return <path key={i} d={`M4 ${6 + i * 12} C26 ${6 + i * 12} 34 ${6 + to * 12} 56 ${6 + to * 12}`} fill="none" stroke={wireColour(i)} strokeWidth={4} strokeLinecap="round" />
                  })}
                </svg>
                <span className="mt-1.5 block text-[13px] font-semibold">{{ straight: 'Straight', reversed: 'Reversed', own: 'My own' }[j]}</span>
              </Choice>
            ))}
          </div>
          {join === 'own' && <PinBoard key={`${left}-${right}`} a={a} b={b} left={left} right={right} map={map} setMap={setOwn} />}
          {swapped && (
            <p role="alert" className="mt-3 rounded-xl border-2 border-[#e5484d] px-3.5 py-3 text-sm font-semibold">
              This joins + to −. It can burn your battery or your board. Choose Straight if you are not sure.
            </p>
          )}
          {a && b && loose > 0 && used > 0 && <p className="text-chalk/70 mt-3 text-sm">{loose === 1 ? '1 pin stays' : `${loose} pins stay`} empty.</p>}
        </Step>

        </div>

        <div className="border-chalk/10 min-w-0 border-t pt-6">
        <Step title="Length" value={cm ? `${cm} cm` : undefined}>
          <div className="grid grid-cols-5 gap-2">
            {wireLengths.map((l, i) => (
              <Choice key={l} name="length" on={cm === l} pick={() => setCm(String(l))} className="px-1 py-3 text-center">
                <span aria-hidden="true" className="bg-accent mx-auto mb-2 block h-1 rounded-full" style={{ width: `${20 + i * 16}%` }} />
                <span className="block text-sm leading-tight font-semibold">{l}</span>
                <span className="text-chalk/65 block text-[12px] leading-tight">cm</span>
              </Choice>
            ))}
          </div>
          <label className="mt-3 flex items-center gap-3">
            <span className="text-chalk/75 shrink-0 text-sm">Or type it</span>
            <input value={cmText} onChange={(e) => setCm(e.target.value)} inputMode="numeric" maxLength={4} aria-label="Length in cm" className={`${field} max-w-28`} />
            <span className="text-chalk/75 text-sm">cm</span>
          </label>
        </Step>

        <Step title="Pieces">
          <Stepper label="Pieces" text={qtyText} set={setQty} max={WIRE_LIMITS.maxQty} />
        </Step>

        <Step title="Anything else? (optional)">
          <textarea
            aria-label="Anything else?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={WIRE_LIMITS.note}
            placeholder="What it connects, current, wire colour"
            className={`${field} resize-none`}
          />
        </Step>

        {problem || !a || !b || cm === null || qty === null ? (
          <p role="status" className="text-accent text-sm font-semibold">
            {problem}
          </p>
        ) : (
          <a
            href={whatsappWire({ a: named(a, maleA), b: named(b, maleB), pins: used, join: `${joinName} (${pairs})${swapped ? ', + and − change places' : ''}`, cm, qty, note })}
            target="_blank"
            rel="noreferrer noopener"
            className="from-sun via-gold to-ember text-onbrand flex w-full items-center justify-center rounded-full bg-gradient-to-br px-6 py-4 text-center text-base font-semibold transition-transform hover:-translate-y-0.5"
          >
            Get my price on WhatsApp
          </a>
        )}
        <p className="text-chalk/65 mt-3 text-[13px] leading-relaxed">No payment now. We check your wire and reply with the price.</p>
        </div>
      </div>
    </div>
  )
}

/** The cards, and the builder that opens under them. */
export function WireMaker() {
  const [start, setStart] = useState<WireStart | null>(null)

  useEffect(() => {
    if (start) scrollToId('wire-builder', 92)
  }, [start])

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {wireStarts.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={start?.id === s.id}
            onClick={() => (start?.id === s.id ? scrollToId('wire-builder', 92) : setStart(s))}
            className={`${tile(start?.id === s.id)} flex flex-col p-4 text-left sm:p-5`}
          >
            <WirePreview a={byId(s.a)} b={byId(s.b)} pins={s.pins} maleB={s.maleB} className="h-auto w-full" />
            <span className="font-display mt-3 text-lg leading-tight font-bold">{s.name}</span>
            <span className="text-chalk/70 mt-1 text-sm leading-snug">{s.line}</span>
          </button>
        ))}
      </div>
      <div id="wire-builder" className={start ? 'mt-5' : ''}>
        {start && <Builder key={start.id} start={start} />}
      </div>
    </>
  )
}
