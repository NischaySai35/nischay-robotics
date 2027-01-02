// REUSE-CHECKED: 3d print|printing service|upload -> catalog.ts sells finished products with a fixed price; here the customer's own file decides the price, so words, options and limits live here.

/* ============================================================================
   3D PRINTING SERVICE: every word and choice on /3d-printing.

   Prices per gram and the smallest order are in prices.ts.
   TO ADD A COLOUR: add a line to `colours` of that material.

   `live`: while false, the page and every link to it are left out of the
   published site. It still opens with `npm run dev`. Set to true only after
   Nischay says yes.

   Imported by the build (scripts/prerender.ts), so relative imports only.
   ========================================================================= */

import { printExtra, printPrices, rupees } from './prices.ts'

/** The page shows when it is live, and always on this laptop (`npm run dev`, or a test build with VITE_SHOW_UNFINISHED=1). */
const env = (import.meta as { env?: { DEV?: boolean; VITE_SHOW_UNFINISHED?: string } }).env
const onLaptop = Boolean(env?.DEV || env?.VITE_SHOW_UNFINISHED)

export const print = {
  live: true as boolean,
  path: '/3d-printing',
  name: '3D printing',
  line: 'Upload your file, see the price',
  lead: 'We print it in Bengaluru and deliver anywhere in India.',
  ready: 'Ready in 4 to 5 days',
  title: 'Online 3D Printing Service (FDM, PLA and TPU): Upload Your File, See the Price | Nischay Robotics',
  description: `Online FDM 3D printing: PLA ${rupees(printPrices.pla)} per gram, flexible TPU 95A ${rupees(printPrices.tpu)} per gram. Upload STL, STEP, 3MF or OBJ and see the price at once. Printed in Bengaluru, delivered across India.`,
} as const

export const printOpen = print.live || onLaptop

/** Largest part, in mm, on every side. */
export const BED = 180

export type Colour = { id: string; label: string; hex: string }
export type MaterialId = 'pla' | 'tpu'
export type Material = { id: MaterialId; label: string; hint: string; perGram: number; colours: readonly Colour[] }

export const materials: readonly Material[] = [
  {
    id: 'pla',
    label: 'PLA',
    hint: 'Hard plastic. Right for most parts.',
    perGram: printPrices.pla,
    colours: [
      { id: 'yellow', label: 'Yellow', hex: '#f5c518' },
      { id: 'blue', label: 'Blue', hex: '#2f6fe0' },
      { id: 'red', label: 'Red', hex: '#d93636' },
      { id: 'white', label: 'White', hex: '#f4f2ec' },
      { id: 'green', label: 'Green', hex: '#35a853' },
    ],
  },
  { id: 'tpu', label: 'TPU 95A', hint: 'Bends like rubber. For grips and springs.', perGram: printPrices.tpu, colours: [{ id: 'green', label: 'Green', hex: '#35a853' }] },
]

/**
 * Shown grey, can't be picked: things Nischay may offer later (his wish, 2027-01-02).
 * Names only. No price, date or numbers here until he offers it; then it moves to the lists above and below.
 */
export const upcoming = {
  methods: [{ label: 'SLA resin printing', hint: 'Very fine detail' }],
  materials: [
    { label: 'PETG', hint: 'Tougher than PLA' },
    { label: 'ABS', hint: 'Takes more heat' },
    { label: 'ASA', hint: 'For outdoors' },
    { label: 'Nylon', hint: 'For gears and hinges' },
    { label: 'Carbon fibre', hint: 'Stiff and light' },
    { label: 'Wood PLA', hint: 'Looks like wood' },
  ],
  colours: {
    pla: [
      { label: 'Black', hex: '#1d1d1f' },
      { label: 'Grey', hex: '#8b8f96' },
      { label: 'Orange', hex: '#f07c1f' },
      { label: 'Light blue', hex: '#62c3ee' },
      { label: 'Purple', hex: '#7c4bc4' },
      { label: 'Pink', hex: '#ee7fb0' },
      { label: 'Brown', hex: '#7d5236' },
      { label: 'Silk gold', hex: '#c9a13b' },
      { label: 'Silk silver', hex: '#c3c7cc' },
      { label: 'Glow in the dark', hex: '#d5f5c0' },
    ],
    tpu: [
      { label: 'Black', hex: '#1d1d1f' },
      { label: 'White', hex: '#f4f2ec' },
      { label: 'Clear', hex: '#e4eef2' },
      { label: 'Red', hex: '#d93636' },
      { label: 'Blue', hex: '#2f6fe0' },
      { label: 'Yellow', hex: '#f5c518' },
    ],
  },
  strengths: [{ label: 'Solid', hint: 'Filled all the way' }],
  /** Of TPU: how soft it is, on the Shore A scale. Only 95A is here today. */
  hardness: [{ label: '85A', hint: 'Very soft' }, { label: '90A', hint: 'Softer' }, { label: '98A', hint: 'Firmer' }],
  extras: [
    { label: 'Many colours in one print' },
    { label: 'Bigger parts in one piece' },
    { label: 'Sanding' },
    { label: 'Painting' },
    { label: 'Metal thread inserts' },
    { label: 'Joining the parts for you' },
  ],
} as const satisfies { [k: string]: readonly { label: string; hint?: string }[] | Record<MaterialId, readonly { label: string; hex: string }[]> }

export type Strength = 'normal' | 'strong'
export const strengths: readonly { id: Strength; label: string; hint: string }[] = [
  { id: 'normal', label: 'Normal', hint: '15% filled' },
  { id: 'strong', label: 'Strong', hint: '6 walls, 30% filled' },
]

/** Layer heights in mm. Thinner = smoother and slower. The prices: printExtra in prices.ts. */
export type Layer = keyof typeof printExtra.layer
export const layers: readonly { mm: Layer; hint: string }[] = [
  { mm: 0.2, hint: 'Normal' },
  { mm: 0.16, hint: 'Smoother' },
  { mm: 0.12, hint: 'Fine' },
  { mm: 0.1, hint: 'Very fine' },
  { mm: 0.08, hint: 'Finest' },
]

/**
 * Nozzles Nischay has, and the thinnest and thickest layer each one can print (Bambu's own limits for the A1 mini).
 * `tpu`: Bambu has no TPU settings for the 0.2 nozzle.
 */
export type Nozzle = keyof typeof printExtra.nozzle
export const nozzles: readonly { mm: Nozzle; hint: string; min: number; max: number; tpu: boolean }[] = [
  { mm: 0.4, hint: 'Right for most parts', min: 0.08, max: 0.28, tpu: true },
  { mm: 0.2, hint: 'Small text and tiny details', min: 0.04, max: 0.14, tpu: false },
  { mm: 0.6, hint: 'Thick, tough lines', min: 0.12, max: 0.42, tpu: true },
]

/** Why a choice cannot be made, or null. */
export const noNozzle = (nozzle: Nozzle, m: MaterialId) => (m === 'tpu' && !nozzles.find((n) => n.mm === nozzle)!.tpu ? 'Too small for TPU' : null)
export const noLayer = (layer: Layer, nozzle: Nozzle) => {
  const n = nozzles.find((x) => x.mm === nozzle)!
  return layer > n.max ? `Too thick for the ${nozzle} nozzle` : layer < n.min ? `Too thin for the ${nozzle} nozzle` : null
}

/** The closest choice that works, after the material or the nozzle changed. */
export function fitting(m: MaterialId, nozzle: Nozzle, layer: Layer): { nozzle: Nozzle; layer: Layer } {
  const n = noNozzle(nozzle, m) ? nozzles[0].mm : nozzle
  const works = layers.map((l) => l.mm).filter((l) => !noLayer(l, n))
  return { nozzle: n, layer: works.reduce((a, b) => (Math.abs(b - layer) < Math.abs(a - layer) ? b : a)) }
}

/** The higher charge counts; they never add up. */
export const extraOf = (layer: Layer, nozzle: Nozzle) => Math.max(printExtra.layer[layer], printExtra.nozzle[nozzle])
export const extraText = (extra: number) => (extra === 0 ? 'No extra cost' : extra === 1 ? 'Double price' : `+${Math.round(extra * 100)}%`)

/** Rupees for one piece. The page and the admin page both use this. */
export const piecePrice = (grams: number, m: MaterialId, layer: Layer, nozzle: Nozzle) =>
  // The small step back keeps 20.000000001 rupees from becoming 21.
  Math.max(1, Math.ceil(grams * materials.find((x) => x.id === m)!.perGram * (1 + extraOf(layer, nozzle)) - 1e-6))

/** What the file picker accepts. Reading each one: src/lib/print/load.ts */
export const PRINT_FORMATS = ['stl', '3mf', 'step', 'stp', 'obj', 'iges', 'igs', 'brep', 'ply', 'amf', 'off', 'glb', 'gltf', 'fbx', 'dae', '3ds', 'wrl'] as const

/** All files of one order together, in a zip. A mail can carry 25 MB, and a file grows by a third inside a mail. Same number in print-mail/Code.gs. */
export const MAIL_MB = 14
export const PRINT_LIMITS = { fileMb: 100, pieces: 999, triangles: 3_000_000 } as const

/**
 * Questions and answers at the end of /3d-printing. Every number comes from the
 * lists above and from prices.ts, so an answer can never differ from the page.
 */
const list = (names: readonly string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0])

export const printFaq: readonly { q: string; a: string }[] = [
  {
    q: 'What kind of 3D printing do you do?',
    a: `FDM printing: the printer melts a plastic thread (filament) and builds your part layer by layer. We print in ${list(materials.map((m) => m.label))}. PLA is a hard plastic that is right for most parts. TPU bends like rubber.`,
  },
  {
    q: 'How much does a 3D print cost?',
    a: `${materials.map((m) => `${m.label} costs ${rupees(m.perGram)} per gram`).join(' and ')}. Add your file at the top of this page and you see the weight and the price before you order. The smallest order is ${rupees(printPrices.minOrder)} of printing.`,
  },
  {
    q: 'Which files can I upload?',
    a: 'STL, 3MF, STEP (.step or .stp) and OBJ are the common ones. IGES, PLY, AMF, GLB and a few more also open.',
  },
  {
    q: 'How big can a part be?',
    a: `Up to ${BED} × ${BED} × ${BED} mm for one part. A bigger thing can be printed in pieces.`,
  },
  {
    q: 'Which colours can I choose?',
    a: materials.map((m) => `${m.label}: ${list(m.colours.map((c) => c.label.toLowerCase()))}`).join('. ') + '.',
  },
  {
    q: 'How strong will my part be?',
    a: `You choose. ${strengths.map((x) => `${x.label}: ${x.hint}`).join('. ')}.`,
  },
  {
    q: 'Which layer height and nozzle can I choose?',
    a: `Layers of ${list(layers.map((l) => `${l.mm}`))} mm. Thinner layers look smoother and take longer. Nozzles of ${list(nozzles.map((n) => `${n.mm}`))} mm: ${nozzles.map((n) => `${n.mm} mm, ${n.hint.toLowerCase()}`).join('; ')}. Some choices cost extra, and the page shows the price before you order.`,
  },
  {
    q: 'Where do you print, and where do you deliver?',
    a: `${print.lead} Your part is ${print.ready.toLowerCase()}, then it is sent to you.`,
  },
]
