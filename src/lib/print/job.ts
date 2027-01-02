// REUSE-CHECKED: print order|spec|parts list -> lib/print/order.ts writes the WhatsApp text; lib/account/types.ts holds the order itself. This is what we print: the files, parts and choices inside one order.

/* ============================================================================
   One 3D printing job, kept as text in `print` of an order.

   It is made in the customer's browser, so the admin page treats every value as
   a claim: it reads the real file again and works the weight out itself.
   No Firebase code here, so any page may import it.
   ========================================================================= */

import { PRINT_ORDERS_LIVE } from '@/content/switches'
import { fitting, layers, materials, nozzles, print, strengths } from '@/content/print'
import type { Layer, MaterialId, Nozzle, Strength } from '@/content/print'
import { STATUS_TEXT, accountsOpen } from '@/lib/account/types'
import type { Order, OrderItem, OrderStatus } from '@/lib/account/types'
import { isFirebaseConfigured } from '@/lib/firebase.config'
import type { Supports } from '@/lib/print/params'

/** VITE_PRINT_ORDERS=1 shows it on this computer for testing. */
export const printOrdersOpen = accountsOpen && isFirebaseConfigured && (PRINT_ORDERS_LIVE || import.meta.env.VITE_PRINT_ORDERS === '1')

/** Same numbers in firestore.rules (text) and storage.rules (files; the size of one file is PRINT_LIMITS.fileMb). */
export const JOB_LIMITS = { files: 10, text: 30_000 } as const

/** Files are deleted this many days after upload, by the bucket itself (storage/lifecycle.json). */
export const FILE_DAYS = 90

export type JobFile = { name: string; bytes: number }
export type JobPart = {
  name: string
  qty: number
  /** Colour id of the material. */
  colour: string
  /** mm, as it will be printed. */
  size: [number, number, number]
  /** One piece. */
  grams: number
  /** Of that, supports. */
  support: number
  /** Rupees for one piece. */
  each: number
  /** Percent the customer typed. */
  scale: number
  /** How to get this part out of the file again: file, part in the file, loose body in the part, factor, 3×3 turn. */
  file: number
  part: number
  body: number | null
  factor: number
  turn: number[] | null
}
export type PrintJob = {
  v: 1
  material: MaterialId
  strength: Strength
  layer: Layer
  nozzle: Nozzle
  supports: Supports
  files: JobFile[]
  parts: JobPart[]
}

export const packJob = (job: PrintJob) => JSON.stringify(job)

const num = (v: unknown, min: number, max: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : or)
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const oneOf = <T extends string | number>(v: unknown, all: readonly T[]): T => (all.includes(v as T) ? (v as T) : all[0])

/** Null when this is not a print order, or the text is broken. Never throws: the text came from a browser. */
export function readJob(packed: string | undefined): PrintJob | null {
  if (!packed) return null
  try {
    const d = JSON.parse(packed) as Record<string, unknown>
    const files = (Array.isArray(d.files) ? d.files : []).slice(0, JOB_LIMITS.files) as Record<string, unknown>[]
    const parts = (Array.isArray(d.parts) ? d.parts : []) as Record<string, unknown>[]
    if (!files.length || !parts.length) return null
    const material = oneOf(d.material, materials.map((m) => m.id))
    return {
      v: 1,
      material,
      strength: oneOf(d.strength, strengths.map((s) => s.id)),
      ...fitting(material, oneOf(d.nozzle, nozzles.map((n) => n.mm)), oneOf(d.layer, layers.map((l) => l.mm))),
      supports: oneOf(d.supports, ['auto', 'none', 'file'] as const),
      files: files.map((f) => ({ name: text(f?.name, 200), bytes: num(f?.bytes, 0, 1e9, 0) })),
      parts: parts.map((p) => {
        const size = Array.isArray(p?.size) ? p.size : []
        const turn = Array.isArray(p?.turn) && p.turn.length === 9 && p.turn.every((n) => typeof n === 'number' && Math.abs(n) <= 1.001) ? (p.turn as number[]) : null
        return {
          name: text(p?.name, 200),
          qty: Math.round(num(p?.qty, 1, 999, 1)),
          colour: text(p?.colour, 30),
          size: [0, 1, 2].map((i) => num(size[i], 0, 1e5, 0)) as [number, number, number],
          grams: num(p?.grams, 0, 1e6, 0),
          support: num(p?.support, 0, 1e6, 0),
          each: Math.round(num(p?.each, 0, 1e7, 0)),
          scale: num(p?.scale, 0, 1e6, 100),
          file: Math.round(num(p?.file, 0, files.length - 1, 0)),
          part: Math.round(num(p?.part, 0, 1e4, 0)),
          body: typeof p?.body === 'number' ? Math.round(num(p.body, 0, 1e4, 0)) : null,
          factor: num(p?.factor, 1e-6, 1e6, 1),
          turn,
        }
      }),
    }
  } catch {
    return null
  }
}

export const jobPieces = (j: PrintJob) => j.parts.reduce((n, p) => n + p.qty, 0)
export const jobGrams = (j: PrintJob) => j.parts.reduce((n, p) => n + p.qty * p.grams, 0)
export const jobPrice = (j: PrintJob) => j.parts.reduce((n, p) => n + p.qty * p.each, 0)
export const colourName = (j: PrintJob, id: string) => materials.find((m) => m.id === j.material)?.colours.find((c) => c.id === id)?.label ?? id

/** "PLA, normal strength, 0.2 mm layers, 0.4 mm nozzle, automatic supports" */
export const jobChoices = (j: PrintJob) => [
  materials.find((m) => m.id === j.material)!.label,
  `${strengths.find((s) => s.id === j.strength)!.label.toLowerCase()} strength`,
  `${j.layer} mm layers`,
  `${j.nozzle} mm nozzle`,
  { auto: 'automatic supports', none: 'no supports', file: 'supports from the file' }[j.supports],
].join(', ')

const SLUG = print.path.slice(1)
export const isPrintItem = (i: Pick<OrderItem, 'slug'>) => i.slug === SLUG
export const isPrintOrder = (o: Pick<Order, 'items'>) => o.items.some(isPrintItem)

/** The words for a status. A print is printed, not built. */
export function statusText(o: Pick<Order, 'items'>, s: OrderStatus): { label: string; help: string } {
  if (isPrintOrder(o)) {
    if (s === 'placed') return { label: STATUS_TEXT.placed.label, help: 'We check your files and confirm the price. Then you can pay here.' }
    if (s === 'building') return { label: 'Printing', help: 'Your parts are being printed, checked and packed.' }
  }
  return STATUS_TEXT[s]
}

/** The whole job is one line of an order, so the order sums and rules stay as they are. */
export function jobItem(j: PrintJob): OrderItem {
  const n = jobPieces(j)
  const m = materials.find((x) => x.id === j.material)!
  return { sku: `PRINT-${m.id.toUpperCase()}`, slug: SLUG, name: print.name, variant: `${m.label}, ${n} ${n === 1 ? 'piece' : 'pieces'}, ${jobGrams(j).toFixed(1)} g`, qty: 1, unitPrice: jobPrice(j) }
}

/** Where file number `i` lies. The name the customer gave stays in the order, never in the path. */
export const jobFilePath = (uid: string, orderNo: string, i: number, name: string) =>
  `prints/${uid}/${orderNo}/${i}.${name.slice(name.lastIndexOf('.') + 1).toLowerCase()}`
