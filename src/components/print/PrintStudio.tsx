// REUSE-CHECKED: upload|dropzone|calculator -> WireBuilder builds a cable from choices; here the price comes from slicing the customer's own 3D file.

import { Part as SafePart } from '@/components/ui/Part'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowIcon } from '@/components/ui/primitives'
import { UpcomingColours, UpcomingTile } from '@/components/print/Upcoming'
import type { Shown } from '@/components/print/PrintScene'
import { store } from '@/content/catalog'
import { printExtra, printPrices, rupees } from '@/content/prices'
import { BED, MAIL_MB, PRINT_FORMATS, PRINT_LIMITS, extraOf, extraText, fitting, layers, materials, noLayer, noNozzle, nozzles, piecePrice, strengths, upcoming } from '@/content/print'
import type { Layer, MaterialId, Nozzle, Strength } from '@/content/print'
import { QUARTER, arrange, bestTurn, bounds, fits, scaled, turned, volume } from '@/lib/print/mesh'
import type { Tri } from '@/lib/print/mesh'
import { JOB_LIMITS, packJob, printOrdersOpen } from '@/lib/print/job'
import type { PrintJob } from '@/lib/print/job'
import { whatsappPrint, whatsappPrintHelp } from '@/lib/print/order'
import type { FileSupports, SliceChoice, Supports } from '@/lib/print/params'
import type { Sliced } from '@/lib/print/slice'
import { holdPage, keepFiles, onReload, reloadIfOld, reloadNow, takeFiles } from '@/lib/fresh'
import { scrollToId } from '@/lib/scroll'

// three.js, the slicer and the file readers load only when somebody adds a file.
const PrintScene = lazy(() => import('@/components/print/PrintScene'))
// Sign-in, address and upload: only when somebody presses Place order.
const OrderDialog = lazy(() => import('@/components/account/OrderDialog'))

const tile = (on: boolean) =>
  `cursor-pointer rounded-2xl border-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
    on ? 'border-accent bg-gold/15' : 'border-chalk/15 bg-ink hover:border-accent/60'
  }`
const small =
  'border-chalk/20 hover:border-accent hover:text-accent inline-flex min-h-11 items-center justify-center rounded-xl border px-3.5 text-sm font-semibold transition-colors disabled:opacity-40'
const primary =
  'from-sun via-gold to-ember text-onbrand inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br px-6 py-4 text-center text-base font-semibold transition-transform hover:-translate-y-0.5'

// useTheme keeps its own copy per component; the page itself knows when the menu button changes it.
const darkNow = () => document.documentElement.getAttribute('data-theme') === 'dark'
const watchTheme = (tell: () => void) => {
  const m = new MutationObserver(tell)
  m.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => m.disconnect()
}

/** More pieces than this are counted, not drawn. */
const MAX_DRAWN = 60

type Part = {
  id: string
  file: string
  /** The customer's own file, and which part (and loose body) of it this is, so we can find it again after the upload. */
  source: File
  at: { part: number; body: number | null }
  /** Everything done to the shape since the file was read. */
  factor: number
  turn: number[] | null
  name: string
  mesh: Tri
  /** Changes whenever the shape changes, so an old weight is never shown for a new shape. */
  rev: number
  size: [number, number, number]
  cm3: number
  scale: number
  turned: boolean
  supports: FileSupports | null
  /** Loose bodies inside this one part, when there is more than one. */
  bodies: { mesh: Tri; count: number }[] | null
  qty: number
  colour: string | null
}

type Result = Sliced | { error: true }

let nextId = 1
const makePart = (source: File, at: Part['at'], name: string, mesh: Tri, supports: FileSupports | null): Part => ({
  id: `p${nextId++}`,
  file: source.name,
  source,
  at,
  factor: 1,
  turn: null,
  name,
  mesh,
  rev: nextId++,
  size: bounds(mesh).size,
  cm3: volume(mesh),
  scale: 100,
  turned: false,
  supports,
  bodies: null,
  qty: 1,
  colour: null,
})
const reshaped = (p: Part, mesh: Tri, more: Partial<Part> = {}): Part => ({ ...p, mesh, rev: nextId++, size: bounds(mesh).size, cm3: volume(mesh), bodies: null, ...more })
const turnPart = (p: Part, m: readonly number[]): Part => {
  const old = p.turn ?? [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const turn = m.map((_, i) => [0, 1, 2].reduce((s, k) => s + m[Math.floor(i / 3) * 3 + k] * old[k * 3 + (i % 3)], 0))
  return reshaped(p, turned(p.mesh, m), { turned: true, turn })
}

const mm = (n: number) => (n >= 100 ? n.toFixed(0) : n.toFixed(1).replace(/\.0$/, ''))
const sizeText = (s: readonly number[]) => `${s.map(mm).join(' × ')} mm`

/* -- Small controls --------------------------------------------------------- */

function Step({ title, value, children }: { title: string; value?: string; children: ReactNode }) {
  return (
    <fieldset className="border-chalk/10 min-w-0 border-t py-5">
      <legend className="float-left mb-3 w-full text-base font-bold">
        {title}
        {value && <span className="text-chalk/65 font-normal">: {value}</span>}
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  )
}

function Choice({ name, on, pick, label, hint, note, off = false, className = '' }: { name: string; on: boolean; pick: () => void; label: string; hint?: string; note?: string; off?: boolean; className?: string }) {
  return (
    <label className={`${off ? 'border-chalk/20 text-chalk/50 cursor-not-allowed rounded-2xl border-2 border-dashed' : tile(on)} block px-3.5 py-3 ${className}`}>
      <input type="radio" name={name} checked={on} disabled={off} onChange={pick} className="sr-only" />
      <span className="block text-sm font-semibold">{label}</span>
      {hint && <span className="text-chalk/65 mt-0.5 block text-[12px] leading-snug">{hint}</span>}
      {note && <span className="mt-0.5 block text-[12px] leading-snug font-semibold">{note}</span>}
    </label>
  )
}

function Swatches({ name, colours, value, pick, big }: { name: string; colours: (typeof materials)[number]['colours']; value: string; pick: (id: string) => void; big?: boolean }) {
  return (
    <div className={`flex flex-wrap ${big ? 'gap-2' : 'gap-1'}`} role="radiogroup" aria-label={name}>
      {colours.map((c) => (
        <label
          key={c.id}
          title={c.label}
          className={`has-focus-visible:outline-accent flex cursor-pointer items-center gap-2 rounded-full border-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${value === c.id ? 'border-accent' : 'border-transparent'} ${big ? 'bg-chalk/[0.05] py-1.5 pr-4 pl-1.5' : 'p-1.5'}`}
        >
          <input type="radio" name={name} checked={value === c.id} onChange={() => pick(c.id)} className="sr-only" aria-label={c.label} />
          <span className={`border-chalk/25 block rounded-full border ${big ? 'h-7 w-7' : 'h-6 w-6'}`} style={{ background: c.hex }} />
          {big && <span className="text-sm font-semibold">{c.label}</span>}
        </label>
      ))}
    </div>
  )
}

/** A number the customer can type; only good values are passed on. */
function NumberBox({ value, min, max, label, set, className = '' }: { value: number; min: number; max: number; label: string; set: (n: number) => void; className?: string }) {
  const [text, setText] = useState<string | null>(null)
  const commit = () => {
    const n = Math.round(Number(text))
    if (text !== null && Number.isFinite(n) && n >= min && n <= max && n !== value) set(n)
    setText(null)
  }
  return (
    <input
      aria-label={label}
      value={text ?? String(value)}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
      inputMode="numeric"
      maxLength={4}
      className={`border-chalk/20 bg-ink text-chalk focus:border-accent h-11 w-16 rounded-xl border text-center text-base outline-none ${className}`}
    />
  )
}

/* -- The studio ------------------------------------------------------------- */

export function PrintStudio() {
  const isDark = useSyncExternalStore(watchTheme, darkNow, () => false)
  const input = useRef<HTMLInputElement>(null)
  const [parts, setParts] = useState<Part[]>([])
  const [picked, setPicked] = useState<string | null>(null)
  const [reading, setReading] = useState<string | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  /** These files wait because a part of the page did not load. */
  const [stuck, setStuck] = useState<readonly File[]>([])
  const [over, setOver] = useState(false)
  const [material, setMaterial] = useState<MaterialId>('pla')
  const [colour, setColour] = useState('yellow')
  const [strength, setStrength] = useState<Strength>('normal')
  const [layer, setLayer] = useState<Layer>(0.2)
  const [nozzle, setNozzle] = useState<Nozzle>(0.4)
  const [supports, setSupports] = useState<Supports>('auto')
  const [results, setResults] = useState<ReadonlyMap<string, Result>>(new Map())
  const [working, setWorking] = useState<{ id: string; share: number } | null>(null)
  const [zoom, setZoom] = useState(1)
  const [sent, setSent] = useState(false)
  const [ordering, setOrdering] = useState<{ job: PrintJob; files: readonly File[]; zipped: Uint8Array } | null>(null)
  const [packing, setPacking] = useState(false)
  const priceBox = useRef<HTMLDivElement>(null)
  const [priceSeen, setPriceSeen] = useState(true)
  const open = parts.length > 0

  useEffect(() => {
    const box = priceBox.current
    if (!open || !box) return
    const watch = new IntersectionObserver(([e]) => setPriceSeen(e.isIntersecting), { threshold: 0.6 })
    watch.observe(box)
    return () => watch.disconnect()
  }, [open])

  const mat = materials.find((m) => m.id === material)!
  const anyOwnSupports = parts.some((p) => p.supports)
  const current = parts.find((p) => p.id === picked) ?? (parts.length === 1 ? parts[0] : null)

  const choiceFor = useCallback(
    (p: Part): SliceChoice => ({ material, strength, layer, nozzle, supports: supports === 'file' && !p.supports ? 'auto' : supports }),
    [material, strength, layer, nozzle, supports],
  )
  const keyFor = useCallback((p: Part) => `${p.rev}|${Object.values(choiceFor(p)).join('|')}`, [choiceFor])
  const colourOf = (p: Part) => mat.colours.find((c) => c.id === (p.colour ?? colour)) ?? mat.colours[0]

  /** A new material or nozzle may not work with the layers chosen before. */
  const adjust = (m: MaterialId, n: Nozzle) => {
    const ok = fitting(m, n, layer)
    setNozzle(ok.nozzle)
    setLayer(ok.layer)
  }

  const change = (id: string, next: (p: Part) => Part) => setParts((all) => all.map((p) => (p.id === id ? next(p) : p)))

  /* Reading files */

  const addFiles = async (files: FileList | readonly File[] | null) => {
    if (!files?.length || reading) return
    holdPage()
    setProblems([])
    setStuck([])
    setSent(false)
    const first = !parts.length
    for (const file of Array.from(files)) {
      setReading(file.name)
      try {
        const { FileProblem, loadFile, splitBodies } = await import('@/lib/print/load')
        void import('@/lib/print/slice').then((m) => m.warmUp()).catch(() => {})
        // Here already when the order button is pressed, also if the site is updated in between.
        if (printOrdersOpen) void import('@/components/account/OrderDialog').catch(() => {})
        try {
          const made = (await loadFile(file)).map((p, i) => ({ ...makePart(file, { part: i, body: null }, p.name, p.mesh, p.supports), qty: p.count }))
          setParts((all) => [...all, ...made])
          if (made.some((p) => p.supports)) setSupports('file')
          // Painted supports belong to exact triangles, so those parts stay whole.
          for (const p of made)
            if (!p.supports?.paint && p.mesh.length < 9 * 600_000)
              void splitBodies(p.mesh).then((bodies) => bodies && setParts((all) => all.map((q) => (q.id === p.id && q.rev === p.rev ? { ...q, bodies } : q))))
        } catch (e) {
          setProblems((all) => [...all, e instanceof FileProblem ? e.message : `We could not read ${file.name}. Try saving it again as STL or STEP, or send it to us on WhatsApp.`])
        }
      } catch {
        const all = [...new Set([...parts.map((p) => p.source), ...files])]
        const saved = await keepFiles(all).then(() => true, () => false)
        if (saved && (await reloadIfOld(!parts.length))) return
        setStuck(all)
        break
      }
    }
    setReading(null)
    if (first) requestAnimationFrame(() => scrollToId('print-tool', 84))
  }

  const now = useRef({ parts, stuck, addFiles })
  useEffect(() => {
    now.current = { parts, stuck, addFiles }
  })
  // After a reload for a new version the customer's files are still here.
  useEffect(() => {
    void takeFiles().then((files) => now.current.addFiles(files))
    return onReload(() => keepFiles([...new Set([...now.current.parts.map((p) => p.source), ...now.current.stuck])]))
  }, [])

  /* Weighing: one part after the other. A change stops the running one and starts again with what is missing. */

  const waiting = useMemo(() => parts.filter((p) => fits(p.size, BED) && !results.has(keyFor(p))), [parts, results, keyFor])
  const nextPart = waiting[0]
  const nextKey = nextPart ? keyFor(nextPart) : null
  const nextRef = useRef({ parts, part: nextPart, choiceFor, keyFor })
  useEffect(() => {
    nextRef.current = { parts, part: nextPart, choiceFor, keyFor }
  })

  useEffect(() => {
    if (!nextKey) return
    const { part, choiceFor: choose } = nextRef.current
    if (!part) return
    const stop = new AbortController()
    // Results of the parts on the page always stay. Older ones stay too, so going back to an earlier choice is instant,
    // but only a few: a phone has little memory.
    const save = (r: Result) => {
      const { parts: now, keyFor: key } = nextRef.current
      const used = new Set(now.map(key))
      setResults((all) => {
        const old = [...all].filter(([k]) => !used.has(k)).slice(-15)
        return new Map([...old, ...[...all].filter(([k]) => used.has(k))]).set(nextKey, r)
      })
    }
    // A short wait, so tapping through the choices does not start a slice each time.
    const t = setTimeout(async () => {
      setWorking({ id: part.id, share: 0 })
      try {
        const { slice } = await import('@/lib/print/slice')
        save(await slice(part.mesh, choose(part), part.supports, (share) => setWorking({ id: part.id, share }), stop.signal))
      } catch {
        if (!stop.signal.aborted) save({ error: true })
      }
      if (!stop.signal.aborted) setWorking(null)
    }, 250)
    return () => {
      clearTimeout(t)
      stop.abort()
      setWorking(null)
    }
  }, [nextKey])

  /* Price */

  const rows = parts.map((p) => {
    const r = results.get(keyFor(p))
    const ok = r && !('error' in r) ? r : null
    const g = ok ? ok.part + ok.support : 0
    return { p, tooBig: !fits(p.size, BED), failed: Boolean(r && 'error' in r), ok, grams: g, each: ok ? piecePrice(g, material, layer, nozzle) : 0 }
  })
  const extra = extraOf(layer, nozzle)
  const allReady = rows.length > 0 && rows.every((r) => r.ok)
  const printing = rows.reduce((s, r) => s + r.each * r.p.qty, 0)
  const totalGrams = rows.reduce((s, r) => s + r.grams * r.p.qty, 0)
  const supportGrams = rows.reduce((s, r) => s + (r.ok?.support ?? 0) * r.p.qty, 0)
  const missing = Math.max(0, printPrices.minOrder - printing)
  const delivery = printing >= store.shipping.freeAbove ? 0 : store.shipping.fee
  const pieces = parts.reduce((s, p) => s + p.qty, 0)
  const files = [...new Set(parts.map((p) => p.file))]
  const supportName = { auto: 'Automatic', none: 'None', file: 'From my file' }[supports]

  const orderLink =
    allReady && !missing
      ? whatsappPrint({
          material: mat.label,
          strength: strengths.find((s) => s.id === strength)!.label,
          layer: `${layer} mm`,
          nozzle: `${nozzle} mm`,
          supports: supportName,
          files,
          printing,
          delivery,
          lines: rows.map(({ p, grams, each }) => ({
            name: p.name,
            qty: p.qty,
            colour: colourOf(p).label,
            size: sizeText(p.size),
            grams,
            price: each,
            notes: [...(p.scale !== 100 ? [`size ${p.scale}%`] : []), ...(p.turned ? ['turned'] : [])],
          })),
        })
      : null

  /** The same order for our own system: the files themselves, and how to make each part out of them. */
  const makeJob = (): { job: PrintJob; files: readonly File[] } => {
    const sources = [...new Set(parts.map((p) => p.source))]
    const short = (n: number, d: number) => Number(n.toFixed(d))
    return {
      files: sources,
      job: {
        v: 1,
        material,
        strength,
        layer,
        nozzle,
        supports,
        files: sources.map((f) => ({ name: f.name.length > 100 ? f.name.slice(-100) : f.name, bytes: f.size })),
        parts: rows.map(({ p, ok, grams, each }) => ({
          name: p.name.slice(0, 80),
          qty: p.qty,
          colour: colourOf(p).id,
          size: p.size.map((s) => short(s, 2)) as [number, number, number],
          grams: short(grams, 2),
          support: short(ok?.support ?? 0, 2),
          each,
          scale: p.scale,
          file: sources.indexOf(p.source),
          part: p.at.part,
          body: p.at.body,
          factor: p.factor,
          turn: p.turn?.map((n) => short(n, 6)) ?? null,
        })),
      },
    }
  }
  const startOrder = async () => {
    if (packing) return
    const made = makeJob()
    if (made.files.length > JOB_LIMITS.files) return setProblems([`One order can have up to ${JOB_LIMITS.files} files. Place this one in two orders.`])
    if (packJob(made.job).length > JOB_LIMITS.text) return setProblems(['This order has too many different parts. Place it in two orders.'])
    setProblems([])
    setPacking(true)
    try {
      const { packFiles, tooBig, tooBigText } = await import('@/lib/print/mail')
      const zipped = await packFiles(made.files)
      if (tooBig(zipped)) setProblems([tooBigText(zipped, made.files.length)])
      else setOrdering({ ...made, zipped })
    } catch {
      setProblems(['The files could not be read. Add them again.'])
    }
    setPacking(false)
  }

  /* The picture */

  const scene = useMemo(() => {
    const pieces: Part[] = []
    for (const p of parts) for (let i = 0; i < p.qty && pieces.length < MAX_DRAWN; i++) pieces.push(p)
    const places = arrange(pieces.map((p) => [p.size[0], p.size[1]] as const), BED)
    return { pieces, places, beds: Math.max(1, ...places.map((b) => b.bed + 1)), height: Math.max(20, ...parts.map((p) => p.size[2])) }
  }, [parts])
  const shown: Shown[] = scene.pieces.map((p, i) => {
    const r = results.get(keyFor(p))
    return {
      key: `${p.id}-${i}`,
      partId: p.id,
      mesh: p.mesh,
      lines: r && !('error' in r) ? r.lines : undefined,
      hex: colourOf(p).hex,
      ...scene.places[i],
      dim: parts.length > 1 && current !== null && current.id !== p.id,
    }
  })

  const placeForMe = () =>
    setParts((all) =>
      all.map((p) => {
        // A 3MF with its own supports was already placed by its maker.
        if (supports === 'file' && p.supports?.on) return p
        const m = bestTurn(p.mesh, BED)
        if (!m || (Math.abs(m[0] - 1) < 1e-6 && Math.abs(m[4] - 1) < 1e-6)) return p
        return turnPart(p, m)
      }),
    )
  const split = (p: Part) => {
    if (!p.bodies) return
    const made = p.bodies.map((b, i) => ({ ...makePart(p.source, { part: p.at.part, body: i }, p.bodies!.length > 1 ? `${p.name} (${i + 1})` : p.name, b.mesh, null), qty: p.qty * b.count, colour: p.colour, scale: p.scale, turned: p.turned }))
    setParts((all) => all.flatMap((q) => (q.id === p.id ? made : [q])))
    setPicked(null)
  }
  const resize = (p: Part, percent: number) => change(p.id, (q) => reshaped(q, scaled(q.mesh, percent / q.scale), { scale: percent, factor: (q.factor * percent) / q.scale }))
  /** A wrong unit is not a change of size: 100% stays 100%. */
  const unit = (p: Part, k: number) => change(p.id, (q) => reshaped(q, scaled(q.mesh, k), { factor: q.factor * k }))
  const remove = (id: string) => {
    const left = parts.filter((p) => p.id !== id)
    setParts(left)
    if (picked === id) setPicked(null)
    if (!left.some((p) => p.supports) && supports === 'file') setSupports('auto')
  }

  const picker = (
    <input
      ref={input}
      type="file"
      multiple
      accept={PRINT_FORMATS.map((f) => `.${f}`).join(',')}
      className="sr-only"
      tabIndex={-1}
      aria-label="Choose 3D files"
      onChange={(e) => {
        void addFiles(e.target.files ? [...e.target.files] : null)
        e.target.value = ''
      }}
    />
  )
  const dropping = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault()
      setOver(true)
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      setOver(false)
      void addFiles(e.dataTransfer.files)
    },
  }
  const trouble = stuck.length > 0 ? (
    <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#e5484d] px-4 py-3 text-sm font-semibold">
      <p className="min-w-0 flex-1 basis-56">The page could not open your {stuck.length === 1 ? 'file' : 'files'} yet. Check your internet, then try again. You don't need to choose {stuck.length === 1 ? 'it' : 'them'} again.</p>
      <button type="button" onClick={() => void reloadNow()} className={`${primary} !py-3 !text-sm`}>
        Try again
      </button>
    </div>
  ) : problems.length > 0 && (
    <div role="alert" className="mt-4 rounded-2xl border-2 border-[#e5484d] px-4 py-3 text-sm font-semibold">
      {problems.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <a href={whatsappPrintHelp()} target="_blank" rel="noreferrer noopener" className="text-accent mt-1.5 inline-block py-1 underline underline-offset-4">
        Ask us for help
      </a>
    </div>
  )

  if (!parts.length)
    return (
      <div id="print-tool" {...dropping}>
        {picker}
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={reading !== null}
          className={`flex w-full flex-col items-center rounded-3xl border-2 border-dashed px-6 py-12 text-center transition-colors sm:py-16 ${over ? 'border-accent bg-gold/15' : 'border-chalk/25 bg-ink hover:border-accent'}`}
        >
          <svg width="52" height="52" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" className="text-accent">
            <path d="M24 5 41 14.5v19L24 43 7 33.5v-19L24 5Z" />
            <path d="M7 14.5 24 24l17-9.5M24 24v19" />
          </svg>
          <span className="font-display mt-4 text-xl font-bold sm:text-2xl">{reading ? `Opening ${reading}…` : 'Choose your 3D file'}</span>
          <span className="text-chalk/65 mt-1.5 text-sm">{reading ? 'Big files take a little longer.' : 'or drop it here. STL, STEP, 3MF, OBJ and more.'}</span>
          {!reading && <span className={`${primary} mt-6 !py-3 !text-sm`}>Upload and see the price</span>}
        </button>
        {trouble}
      </div>
    )

  return (
    <div id="print-tool" {...dropping} className={`border-chalk/15 bg-ink rounded-3xl border shadow-lg lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] ${over ? 'ring-accent ring-4' : ''}`}>
      {picker}

      {/* Left: the picture and the parts */}
      <div className="min-w-0 p-4 sm:p-6">
        <div className="bg-chalk/[0.04] relative h-72 overflow-hidden rounded-2xl sm:h-96">
          <SafePart>
            <Suspense fallback={<p className="text-chalk/60 flex h-full items-center justify-center text-sm">Loading the 3D view…</p>}>
              <PrintScene shown={shown} beds={scene.beds} height={scene.height} zoom={zoom} isDark={isDark} onPick={setPicked} />
            </Suspense>
          </SafePart>
          <div className="absolute top-3 right-3 flex flex-col gap-1.5">
            {([['+', 'Closer', 1.3], ['−', 'Further', 1 / 1.3]] as const).map(([sign, label, k]) => (
              <button key={sign} type="button" aria-label={label} onClick={() => setZoom((z) => Math.min(6, Math.max(0.5, z * k)))} className="border-chalk/15 bg-ink hover:border-accent h-11 w-11 rounded-xl border text-xl font-semibold">
                {sign}
              </button>
            ))}
          </div>
        </div>
        <p className="text-chalk/60 mt-2 text-[12px]">
          Print bed {BED} × {BED} mm{scene.beds > 1 ? `, ${scene.beds} beds` : ''}. Drag to look around.{supportGrams > 0 ? ' Grey lines are supports.' : ''}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={placeForMe} className={small}>
            Place for me
          </button>
          <button type="button" onClick={() => input.current?.click()} disabled={reading !== null} className={small}>
            {reading ? 'Opening…' : '+ Add a file'}
          </button>
          {current?.bodies && (
            <button type="button" onClick={() => split(current)} className={small}>
              Split into {current.bodies.reduce((n, b) => n + b.count, 0)} parts
            </button>
          )}
        </div>
        {trouble}

        <ul className="mt-4 space-y-2">
          {rows.map(({ p, tooBig, failed, ok, grams, each }) => {
            const on = current?.id === p.id
            const tiny = Math.max(...p.size) < 4
            const largest = Math.max(...p.size)
            return (
              <li key={p.id} className={`rounded-2xl border-2 p-3.5 ${on && parts.length > 1 ? 'border-accent' : 'border-chalk/10'}`}>
                <div className="flex items-start gap-3">
                  <button type="button" onClick={() => setPicked(on ? null : p.id)} aria-expanded={on} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-bold">{p.name}</span>
                    <span className="text-chalk/65 mt-0.5 block text-[13px]">
                      {sizeText(p.size)} · {p.cm3.toFixed(p.cm3 < 10 ? 2 : 1)} cm³
                    </span>
                  </button>
                  <span className="shrink-0 text-right" aria-live="polite">
                    {ok ? (
                      <>
                        <span className="block text-sm font-bold">{rupees(each * p.qty)}</span>
                        <span className="text-chalk/65 block text-[13px]">{grams.toFixed(1)} g{p.qty > 1 ? ' each' : ''}</span>
                      </>
                    ) : tooBig ? (
                      <span className="text-[13px] font-semibold text-[#e5484d]">Too big</span>
                    ) : failed ? (
                      <span className="text-[13px] font-semibold text-[#e5484d]">No price</span>
                    ) : (
                      <span className="text-chalk/65 text-[13px]">{working?.id === p.id ? `${Math.round(working.share * 100)}%` : 'Waiting'}</span>
                    )}
                  </span>
                </div>

                {tooBig && (
                  <div role="alert" className="mt-2.5 text-sm">
                    <p>
                      We can print up to {BED} × {BED} × {BED} mm.
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" onClick={() => resize(p, Math.max(1, Math.floor((p.scale * BED) / largest)))} className={small}>
                        Make it fit ({Math.max(1, Math.floor((p.scale * BED) / largest))}%)
                      </button>
                      <a href={whatsappPrintHelp(p.file)} target="_blank" rel="noreferrer noopener" className={small}>
                        Ask us to cut it into pieces
                      </a>
                    </div>
                  </div>
                )}
                {tiny && (
                  <div className="mt-2.5 text-sm">
                    <p>This is very small. Was it drawn in another unit?</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {([['cm', 10], ['Inches', 25.4], ['Metres', 1000]] as const).map(([label, k]) => (
                        <button key={label} type="button" onClick={() => unit(p, k)} className={small}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {failed && (
                  <p className="mt-2.5 text-sm">
                    We could not work out this part.{' '}
                    <a href={whatsappPrintHelp(p.file)} target="_blank" rel="noreferrer noopener" className="text-accent font-semibold underline underline-offset-4">
                      Ask for the price on WhatsApp
                    </a>
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="flex items-center gap-1.5">
                    <button type="button" aria-label={`Fewer: ${p.name}`} disabled={p.qty <= 1} onClick={() => change(p.id, (q) => ({ ...q, qty: q.qty - 1 }))} className={`${small} w-11 !px-0 text-lg`}>
                      −
                    </button>
                    <NumberBox label={`Pieces: ${p.name}`} value={p.qty} min={1} max={PRINT_LIMITS.pieces} set={(n) => change(p.id, (q) => ({ ...q, qty: n }))} />
                    <button type="button" aria-label={`More: ${p.name}`} disabled={p.qty >= PRINT_LIMITS.pieces} onClick={() => change(p.id, (q) => ({ ...q, qty: q.qty + 1 }))} className={`${small} w-11 !px-0 text-lg`}>
                      +
                    </button>
                    <span className="text-chalk/65 text-[13px]">{p.qty === 1 ? 'piece' : 'pieces'}</span>
                  </div>
                  {parts.length > 1 && mat.colours.length > 1 && (
                    <Swatches name={`Colour of ${p.name}`} colours={mat.colours} value={colourOf(p).id} pick={(id) => change(p.id, (q) => ({ ...q, colour: id }))} />
                  )}
                  <button type="button" onClick={() => remove(p.id)} className="text-chalk/65 hover:text-accent ml-auto min-h-11 text-[13px] font-semibold underline underline-offset-4">
                    Remove
                  </button>
                </div>

                {on && (
                  <div className="border-chalk/10 mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 border-t pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-chalk/65 mr-1 text-[13px] max-sm:w-full">Turn</span>
                      {([['x', 'Forward'], ['y', 'Sideways'], ['z', 'Around']] as const).map(([axis, label]) => (
                        <button key={axis} type="button" onClick={() => change(p.id, (q) => turnPart(q, QUARTER[axis]))} className={small}>
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-chalk/65 mr-1 text-[13px]">Size</span>
                      <NumberBox label={`Size in percent: ${p.name}`} value={p.scale} min={1} max={9999} set={(n) => resize(p, n)} />
                      <span className="text-chalk/65 text-[13px]">%</span>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      {/* Right: choices and the price */}
      <div className="border-chalk/10 min-w-0 border-t p-4 sm:p-6 lg:border-t-0 lg:border-l">
        <fieldset className="min-w-0 pb-5">
          <legend className="float-left mb-3 w-full text-base font-bold">Printing</legend>
          <div className="clear-both grid grid-cols-2 gap-2">
            <Choice name="method" on pick={() => {}} label="FDM" hint="Plastic, layer by layer" />
            {upcoming.methods.map((u) => (
              <UpcomingTile key={u.label} {...u} />
            ))}
          </div>
        </fieldset>

        <Step title="Material">
          <div className="grid grid-cols-2 gap-2">
            {materials.map((m) => (
              <Choice
                key={m.id}
                name="material"
                on={material === m.id}
                pick={() => {
                  setMaterial(m.id)
                  adjust(m.id, nozzle)
                  if (!m.colours.some((c) => c.id === colour)) setColour(m.colours[0].id)
                }}
                label={`${m.label}, ${rupees(m.perGram)} per gram`}
                hint={m.hint}
              />
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {upcoming.materials.map((u) => (
              <UpcomingTile key={u.label} {...u} />
            ))}
          </div>
        </Step>

        {material === 'tpu' && (
          <Step title="Hardness">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Choice name="hardness" on pick={() => {}} label="95A" hint="Firm rubber" />
              {upcoming.hardness.map((u) => (
                <UpcomingTile key={u.label} {...u} />
              ))}
            </div>
          </Step>
        )}

        <Step title="Colour" value={parts.some((p) => p.colour && p.colour !== colour && mat.colours.some((c) => c.id === p.colour)) ? 'mixed' : undefined}>
          <Swatches
            big
            name="Colour"
            colours={mat.colours}
            value={mat.colours.some((c) => c.id === colour) ? colour : mat.colours[0].id}
            pick={(id) => {
              setColour(id)
              setParts((all) => all.map((p) => ({ ...p, colour: null })))
            }}
          />
          <UpcomingColours colours={upcoming.colours[material]} />
        </Step>

        <Step title="Strength">
          <div className="grid grid-cols-2 gap-2">
            {strengths.map((s) => (
              <Choice key={s.id} name="strength" on={strength === s.id} pick={() => setStrength(s.id)} label={s.label} hint={s.id === 'normal' ? `${nozzle === 0.2 ? 4 : 2} walls, ${s.hint}` : s.hint} />
            ))}
            {upcoming.strengths.map((u) => (
              <UpcomingTile key={u.label} {...u} />
            ))}
          </div>
        </Step>

        <Step title="Nozzle">
          <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
            {nozzles.map((n) => {
              const no = noNozzle(n.mm, material)
              return <Choice key={n.mm} name="nozzle" on={nozzle === n.mm} off={no !== null} pick={() => adjust(material, n.mm)} label={`${n.mm} mm`} hint={no ?? n.hint} note={no ? undefined : extraText(printExtra.nozzle[n.mm])} />
            })}
          </div>
        </Step>

        <Step title="Layer height">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {layers.map((l) => {
              const no = noLayer(l.mm, nozzle)
              return <Choice key={l.mm} name="layer" on={layer === l.mm} off={no !== null} pick={() => setLayer(l.mm)} label={`${l.mm} mm`} hint={no ?? l.hint} note={no || printExtra.nozzle[nozzle] ? undefined : extraText(printExtra.layer[l.mm])} />
            })}
          </div>
          <p className="text-chalk/65 mt-2.5 text-[12px] leading-snug">
            {printExtra.nozzle[nozzle] ? `Every layer height costs the same with the ${nozzle} mm nozzle: double, never more.` : 'Thin layers take longer to print. A print never costs more than double.'}
          </p>
        </Step>

        <Step title="Supports">
          <div className={`grid gap-2 ${anyOwnSupports ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {anyOwnSupports && <Choice name="supports" on={supports === 'file'} pick={() => setSupports('file')} label="From my file" hint="As you set them" />}
            <Choice name="supports" on={supports === 'auto'} pick={() => setSupports('auto')} label="Automatic" hint="Only where needed" />
            <Choice name="supports" on={supports === 'none'} pick={() => setSupports('none')} label="None" hint="Parts in the air may fail" />
          </div>
        </Step>

        <Step title="Extras">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {upcoming.extras.map((u) => (
              <UpcomingTile key={u.label} {...u} />
            ))}
          </div>
        </Step>

        <div ref={priceBox} id="print-price" className="border-chalk/10 border-t pt-5" aria-live="polite">
          {allReady ? (
            <>
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-chalk/70">
                    {totalGrams.toFixed(1)} g of {mat.label}{extra > 0 && ` (${extra === 1 ? 'double price' : `${Math.round(extra * 100)}% more`} for ${printExtra.nozzle[nozzle] >= extra ? `the ${nozzle} mm nozzle` : `${layer} mm layers`})`}, {pieces} {pieces === 1 ? 'piece' : 'pieces'}
                    {supportGrams >= 0.05 && ` (supports ${supportGrams.toFixed(1)} g)`}
                  </dt>
                  <dd className="font-semibold">{rupees(printing)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-chalk/70">Delivery in India{delivery ? `, free from ${rupees(store.shipping.freeAbove)}` : ''}</dt>
                  <dd className="font-semibold">{delivery ? rupees(delivery) : 'Free'}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 pt-2">
                  <dt className="text-base font-bold">Total</dt>
                  <dd className="text-gold-grad font-display text-3xl font-bold">{rupees(printing + delivery)}</dd>
                </div>
              </dl>

              {missing > 0 ? (
                <div className="bg-gold/15 border-gold mt-4 rounded-2xl border-2 p-4">
                  <p className="text-base font-bold">Add {rupees(missing)} more to order</p>
                  <div className="bg-chalk/10 mt-2.5 h-2 overflow-hidden rounded-full">
                    <div className="bg-accent h-full rounded-full transition-[width]" style={{ width: `${(100 * printing) / printPrices.minOrder}%` }} />
                  </div>
                  <p className="text-chalk/75 mt-2.5 text-sm leading-relaxed">
                    You have {rupees(printing)}. The smallest order is {rupees(printPrices.minOrder)} of printing. Take more pieces, add another file or make it bigger.
                  </p>
                  {rows.length === 1 && Math.ceil(printPrices.minOrder / rows[0].each) <= PRINT_LIMITS.pieces && (
                    <button type="button" onClick={() => change(parts[0].id, (q) => ({ ...q, qty: Math.ceil(printPrices.minOrder / rows[0].each) }))} className={`${small} bg-ink mt-3`}>
                      Make it {Math.ceil(printPrices.minOrder / rows[0].each)} pieces
                    </button>
                  )}
                </div>
              ) : (
                printOrdersOpen ? (
                <>
                  <button type="button" onClick={startOrder} className={`${primary} mt-4 w-full`}>
                    {packing ? 'Packing your files…' : 'Place order'} <ArrowIcon />
                  </button>
                  <p className="text-chalk/70 mt-3 text-sm leading-relaxed">No payment now. We check your files, then you pay. All files of one order together: up to {MAIL_MB} MB in a zip, which we make for you.</p>
                  {problems.length > 0 && <p role="alert" className="mt-2 text-sm font-semibold text-[#e5484d]">{problems[0]}</p>}
                  <a href={whatsappPrintHelp()} target="_blank" rel="noreferrer noopener" className="text-chalk/65 hover:text-accent mt-1 inline-block min-h-9 content-center text-[13px] underline underline-offset-4">
                    Ask a question on WhatsApp
                  </a>
                </>
                ) : (
                <>
                  <a href={orderLink!} target="_blank" rel="noreferrer noopener" onClick={() => setSent(true)} className={`${primary} mt-4 w-full`}>
                    Order on WhatsApp <ArrowIcon />
                  </a>
                  <p className={`mt-3 text-sm leading-relaxed ${sent ? 'bg-gold/15 border-gold rounded-2xl border-2 p-4 font-semibold' : 'text-chalk/70'}`}>
                    {sent ? 'Now attach ' : 'In WhatsApp, attach '}
                    {files.length === 1 ? files[0] : `your ${files.length} files`}
                    {sent ? ' in the WhatsApp chat and send.' : ' to the message. No payment now: we check your file and confirm the price first.'}
                  </p>
                </>
                )
              )}
            </>
          ) : (
            <p role="status" className="text-chalk/75 text-base font-semibold">
              {rows.some((r) => r.tooBig)
                ? 'One part is too big. Fix it or remove it to see the price.'
                : rows.some((r) => r.failed)
                  ? 'One part has no price. Remove it to order the others here.'
                  : `Working out the weight… ${working ? `${Math.round(working.share * 100)}%` : ''} A part with a lot of detail can take a minute.`}
            </p>
          )}
        </div>
      </div>

      {/* On top of the whole page: inside <main> the menu bar would cover it. */}
      {ordering &&
        createPortal(
          <SafePart onFail={() => setOrdering(null)}>
            <Suspense fallback={null}>
              <OrderDialog print={ordering} onClose={() => setOrdering(null)} />
            </Suspense>
          </SafePart>,
          document.body,
        )}

      {/* The price stays in sight while the full one is off the screen. */}
      {!priceSeen && (
        <div className="pointer-events-none sticky bottom-3 z-30 px-3 pb-3 lg:col-span-2">
          <button
            type="button"
            onClick={() => scrollToId('print-price', 120)}
            className="bg-chalk text-ink pointer-events-auto mx-auto flex w-full max-w-xl items-center justify-between gap-4 rounded-2xl px-5 py-3.5 text-left shadow-xl"
          >
            <span className="text-sm font-semibold">
              {allReady ? (
                <>
                  <span className="text-lg font-bold">{rupees(printing)}</span> · {totalGrams.toFixed(1)} g
                </>
              ) : rows.some((r) => r.tooBig || r.failed) ? (
                'Look at the part marked red'
              ) : (
                'Working out the weight…'
              )}
            </span>
            {allReady && <span className="text-sm font-semibold">{missing ? `Add ${rupees(missing)} more` : 'See total and order'}</span>}
          </button>
        </div>
      )}
    </div>
  )
}
