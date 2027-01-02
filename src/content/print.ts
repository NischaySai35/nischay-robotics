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

import { printPrices, rupees } from './prices.ts'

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
  title: '3D printing service: upload your file, see the price | Nischay Robotics',
  description: `Online 3D printing in PLA (${rupees(printPrices.pla)} per gram) and TPU (${rupees(printPrices.tpu)} per gram). Upload STL, STEP, 3MF or OBJ and see the weight and price at once. Up to 180 mm, ready in 4 to 5 days, delivered across India.`,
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
  { id: 'tpu', label: 'TPU', hint: 'Bends like rubber. For grips and springs.', perGram: printPrices.tpu, colours: [{ id: 'green', label: 'Green', hex: '#35a853' }] },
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
  finishes: [{ label: 'Extra smooth', hint: 'The thinnest layers' }],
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
  { id: 'normal', label: 'Normal', hint: '2 walls, 15% filled' },
  { id: 'strong', label: 'Strong', hint: '4 walls, 40% filled' },
]

export type Finish = 'normal' | 'fine'
export const finishes: readonly { id: Finish; label: string; hint: string }[] = [
  { id: 'normal', label: 'Normal', hint: '0.2 mm layers' },
  { id: 'fine', label: 'Smoother', hint: '0.12 mm layers' },
]

/** What the file picker accepts. Reading each one: src/lib/print/load.ts */
export const PRINT_FORMATS = ['stl', '3mf', 'step', 'stp', 'obj', 'iges', 'igs', 'brep', 'ply', 'amf', 'off', 'glb', 'gltf', 'fbx', 'dae', '3ds', 'wrl'] as const

/** All files of one order together, in a zip. A mail can carry 25 MB, and a file grows by a third inside a mail. Same number in print-mail/Code.gs. */
export const MAIL_MB = 14
export const PRINT_LIMITS = { fileMb: 100, pieces: 999, triangles: 3_000_000 } as const
