// REUSE-CHECKED: custom order form|builder -> WaitlistModal collects emails for the R&D line and Product.tsx needs a fixed product; a wire is described by plugs, pins, length and quantity, and goes to WhatsApp like every other order.

import { holdPage } from '@/lib/fresh'
import { Part } from '@/components/ui/Part'
import { Suspense, lazy, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Upcoming } from '@/components/ui/Upcoming'
import { PlugIcon, WirePreview } from '@/components/wires/WirePreview'
import { WIRE_LIMITS, cableColours, cores, covers, gauges, gaugesFor, plugs, solidFits, styles, upcoming, usualWire, wireLengths, wirePicture, wireStarts } from '@/content/wires'
import type { Plug, WireSpec, WireStart } from '@/content/wires'
import { whatsappWire } from '@/lib/order'
import { scrollToId } from '@/lib/scroll'

const Cable3D = lazy(() => import('@/components/wires/Cable3D'))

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

const sampleColours = ['#d3262c', '#1f6fd0', '#f5b800']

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
function Choice({ name, on, pick, off, className = '', children }: { name: string; on: boolean; pick: () => void; off?: boolean; className?: string; children: ReactNode }) {
  return (
    <label className={`${tile(on)} ${off ? 'pointer-events-none opacity-40' : ''} ${className}`}>
      <input type="radio" name={name} checked={on} disabled={off} onChange={pick} className="sr-only" />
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
            {p.look === 'unknown' ? (
              <PlugIcon plug={p} className="h-16 w-full sm:h-20" />
            ) : (
              <img src={wirePicture(`plug-${p.id}`)} alt="" width={480} height={360} loading="lazy" className="h-16 w-full object-contain sm:h-20" />
            )}
            <span className="mt-1.5 text-[13px] leading-tight font-semibold">{p.short}</span>
            <span className="text-chalk/65 text-[12px] leading-tight">{p.sub}</span>
          </Choice>
        ))}
      </div>
      {plug?.genders && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {[false, true].map((m) => (
            <Choice key={String(m)} name={`${side}-kind`} on={male === m} pick={() => setMale(m)} className="px-3 py-3 text-center text-sm font-semibold">
              <img src={wirePicture(`plug-${plug.id}${m ? '-pins' : ''}`)} alt="" width={480} height={360} loading="lazy" className="mb-1 h-16 w-full object-contain" />
              {m ? 'With pins (male)' : 'With holes (female)'}
            </Choice>
          ))}
        </div>
      )}
      {plug?.rating && <p className="text-chalk/70 mt-3 text-[13px] leading-relaxed">{plug.rating}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {upcoming.plugs.map((name) => (
          <Upcoming key={name} className="rounded-xl px-3 py-2 text-[13px] font-semibold">
            {name}
          </Upcoming>
        ))}
      </div>
    </Step>
  )
}

/** Tap a pin on the left, then a pin on the right. */
function PinBoard({ a, b, left, right, map, colours, setMap }: { a: Plug | null; b: Plug | null; left: number; right: number; map: (number | null)[]; colours: readonly string[]; setMap: (m: (number | null)[]) => void }) {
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
                stroke={colours[i]}
                strokeWidth={held === i ? 8 : 5}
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
            style={{ top: y(i, left), borderColor: colours[i] }}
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
              style={{ top: y(i, right), borderColor: from < 0 ? undefined : colours[from] }}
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

/* -- The wire ---------------------------------------------------------------- */

/** Keeps every wish that fits; changes the rest to the nearest thing that does. */
function fitWire(a: Plug | null, b: Plug | null, want: WireSpec, count: number): WireSpec {
  const cover = gaugesFor(a, b, want.cover).length ? want.cover : 'pvc'
  const fit = gaugesFor(a, b, cover)
  const usual = usualWire(a, b).awg
  const awg = [want.awg, usual].find((g) => fit.some((f) => f.awg === g)) ?? fit.at(-1)?.awg ?? usual
  const solid = want.core === 'solid' && solidFits(a, b, awg)
  const style = count < 2 && (want.style === 'flat' || want.style === 'twisted') ? 'loose' : want.style
  return { awg, core: solid ? 'solid' : 'stranded', cover: solid ? 'pvc' : cover, style }
}

const nameOf = (list: readonly { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name ?? ''
const describe = (w: WireSpec, count: number) =>
  [`${w.awg} AWG (${gauges.find((g) => g.awg === w.awg)?.mm2} mm²)`, nameOf(cores, w.core).toLowerCase(), `${w.cover === 'pvc' ? 'PVC' : 'silicone'} cover`, ...(count > 1 || w.style === 'braided' ? [nameOf(styles, w.style).toLowerCase()] : [])].join(', ')

function Options<T extends string>({ title, name, list, on, off, pick, cols }: { title: string; name: string; list: readonly { id: T; name: string; help: string }[]; on: T; off: (id: T) => boolean; pick: (id: T) => void; cols: string }) {
  return (
    <div role="group" aria-label={title} className="mt-5">
      <p className="mb-2 text-sm font-bold">{title}</p>
      <div className={`grid gap-2 ${cols}`}>
        {list.map((o) => (
          <Choice key={o.id} name={name} on={on === o.id} off={off(o.id)} pick={() => pick(o.id)} className="flex flex-col px-3 py-3">
            <img src={wirePicture(`wire-${o.id}`)} alt="" width={480} height={300} loading="lazy" className="h-16 w-full object-contain" />
            <span className="mt-2 text-sm leading-tight font-semibold">{o.name}</span>
            <span className="text-chalk/70 mt-1 text-[13px] leading-snug">{o.help}</span>
          </Choice>
        ))}
      </div>
    </div>
  )
}

function WireStep({ a, b, used, pick, setPick, wire, set, noWire, softFits }: { a: Plug | null; b: Plug | null; used: number; pick: boolean; setPick: (v: boolean) => void; wire: WireSpec; set: (w: WireSpec) => void; noWire: boolean; softFits: boolean }) {
  const anySolid = gaugesFor(a, b, 'pvc').some((g) => solidFits(a, b, g.awg))
  const change = (part: Partial<WireSpec>) => set({ ...wire, ...part })
  return (
    <Step title="Wire" value={pick ? describe(wire, used) : 'we choose it for you'}>
      <div className="grid grid-cols-2 gap-2">
        <Choice name="wire-by" on={!pick} pick={() => setPick(false)} className="px-3 py-3">
          <span className="block text-sm font-semibold">Choose for me</span>
          <span className="text-chalk/70 mt-1 block text-[13px] leading-snug">We pick the wire that fits your plugs.</span>
        </Choice>
        <Choice name="wire-by" on={pick} off={noWire} pick={() => setPick(true)} className="px-3 py-3">
          <span className="block text-sm font-semibold">I'll choose</span>
          <span className="text-chalk/70 mt-1 block text-[13px] leading-snug">Thickness, inside, cover and style.</span>
        </Choice>
      </div>
      {noWire && <p className="text-chalk/75 mt-3 text-sm leading-relaxed">These two plugs need different wire sizes. Send us your order and we will suggest a way to join them.</p>}
      {pick && (
        <>
          <div role="group" aria-label="Thickness" className="mt-5">
            <p className="text-sm font-bold">Thickness</p>
            <p className="text-chalk/70 mt-1 mb-2 text-[13px] leading-snug">AWG is the wire size. A smaller number is a thicker wire. Only sizes that fit your plugs are shown.</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5">
              {gaugesFor(a, b, wire.cover).map((g) => (
                <Choice key={g.awg} name="awg" on={wire.awg === g.awg} pick={() => change({ awg: g.awg })} className="flex flex-col items-center px-1 py-3 text-center">
                  <svg viewBox="0 0 40 40" aria-hidden="true" className="h-10 w-10">
                    <circle cx={20} cy={20} r={g[wire.cover] * 4} fill="#d3262c" />
                    <circle cx={20} cy={20} r={0.127 * 92 ** ((36 - g.awg) / 39) * 4.4} fill="#e0955f" />
                  </svg>
                  <span className="mt-1 text-sm leading-tight font-semibold">{g.awg} AWG</span>
                  <span className="text-chalk/70 text-[12px] leading-tight">{g.mm2} mm²</span>
                  <span className="text-chalk/70 mt-0.5 text-[12px] leading-tight">{g.use}</span>
                </Choice>
              ))}
            </div>
          </div>
          <Options title="Inside the wire" name="core" list={cores} on={wire.core} off={(id) => id === 'solid' && !anySolid} pick={(core) => change({ core, ...(core === 'solid' ? { cover: 'pvc', awg: Math.max(18, wire.awg) } : {}) })} cols="grid-cols-2" />
          {!anySolid && <p className="text-chalk/70 mt-2 text-[13px] leading-snug">Solid wire is only for cables without plugs, because these plugs need soft wire.</p>}
          <Options title="Cover" name="cover" list={covers} on={wire.cover} off={(id) => id === 'silicone' && (!softFits || wire.core === 'solid')} pick={(cover) => change({ cover })} cols="grid-cols-2" />
          <Options title="Style" name="style" list={styles} on={wire.style} off={(id) => used < 2 && (id === 'flat' || id === 'twisted')} pick={(style) => change({ style })} cols="grid-cols-2" />
          <div className="mt-4 flex flex-wrap gap-2">
            {upcoming.wires.map((name) => (
              <Upcoming key={name} className="rounded-xl px-3 py-2 text-[13px] font-semibold">
                {name}
              </Upcoming>
            ))}
          </div>
        </>
      )}
    </Step>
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
  const [pickWire, setPickWire] = useState(false)
  const [wanted, setWanted] = useState<WireSpec>({ awg: 0, core: 'stranded', cover: 'silicone', style: 'loose' })
  const [flat, setFlat] = useState(false)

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

  // The wire: what the customer picked, as far as it fits the two plugs.
  const usual = usualWire(a, b)
  const noWire = a !== null && b !== null && gaugesFor(a, b, 'pvc').length === 0
  const mayPick = pickWire && !noWire
  const softFits = gaugesFor(a, b, 'silicone').length > 0
  const wire = mayPick ? fitWire(a, b, wanted, used) : usual
  const colours = cableColours(a, b, left)
  const wireText = mayPick ? describe(wire, used) : 'please choose the right one for me'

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

  const still = <WirePreview a={a} b={b} pins={left} pinsB={right} map={map} maleA={maleA && a?.genders} maleB={maleB && b?.genders} label={cm ? `${cm} cm` : undefined} className="h-full w-full" />

  return (
    <div className="border-chalk/15 bg-ink rounded-3xl border shadow-lg">
      {/* The drawing stays in view while the choices below it change it. */}
      <div className="bg-ink border-chalk/10 sticky top-[68px] z-20 rounded-t-3xl border-b px-5 pt-3 pb-3 sm:top-[76px]">
        <div className="mx-auto h-32 w-full max-w-4xl sm:h-44 lg:h-56">
          {flat ? still : (
            <Part quiet fallback={still}>
              <Suspense fallback={still}>
                <Cable3D
                  look={{ a, b, pins: left, pinsB: right, map, maleA: maleA && !!a?.genders, maleB: maleB && !!b?.genders, wire, colours }}
                  label={`3D picture: ${a?.label ?? 'no plug yet'} to ${b?.label ?? 'no plug yet'}${cm ? `, ${cm} cm` : ''}. Drag to turn.`}
                  onFail={() => setFlat(true)}
                />
              </Suspense>
            </Part>
          )}
        </div>
        <div className="text-chalk/60 mx-auto flex max-w-md items-center gap-3" aria-live="polite">
          <span className="bg-chalk/25 h-px flex-1" />
          <span className="font-display text-chalk text-xl font-bold lg:text-2xl">{cm ? `${cm} cm` : '– cm'}</span>
          <span className="bg-chalk/25 h-px flex-1" />
        </div>
        <p className="text-chalk/60 mt-1 text-center text-[12px]">{flat ? '' : 'Drag to turn. '}Length is not to scale. Colours can differ.</p>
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
        <WireStep a={a} b={b} used={used} pick={mayPick} setPick={setPickWire} wire={wire} set={setWanted} noWire={noWire} softFits={softFits} />
        </div>

        <div className="border-chalk/10 min-w-0 border-t pt-6">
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
                    return <path key={i} d={`M4 ${6 + i * 12} C26 ${6 + i * 12} 34 ${6 + to * 12} 56 ${6 + to * 12}`} fill="none" stroke={sampleColours[i]} strokeWidth={4} strokeLinecap="round" />
                  })}
                </svg>
                <span className="mt-1.5 block text-[13px] font-semibold">{{ straight: 'Straight', reversed: 'Reversed', own: 'My own' }[j]}</span>
              </Choice>
            ))}
          </div>
          {join === 'own' && <PinBoard key={`${left}-${right}`} a={a} b={b} left={left} right={right} map={map} colours={colours} setMap={setOwn} />}
          {swapped && (
            <p role="alert" className="mt-3 rounded-xl border-2 border-[#e5484d] px-3.5 py-3 text-sm font-semibold">
              This joins + to −. It can burn your battery or your board. Choose Straight if you are not sure.
            </p>
          )}
          {a && b && loose > 0 && used > 0 && <p className="text-chalk/70 mt-3 text-sm">{loose === 1 ? '1 pin stays' : `${loose} pins stay`} empty.</p>}
        </Step>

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
            href={whatsappWire({ a: named(a, maleA), b: named(b, maleB), pins: used, wire: wireText, join: `${joinName} (${pairs})${swapped ? ', + and − change places' : ''}`, cm, qty, note })}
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
    if (start) holdPage()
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
            <img src={wirePicture(`cable-${s.id}`)} alt="" width={960} height={420} className="h-auto w-full" />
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
