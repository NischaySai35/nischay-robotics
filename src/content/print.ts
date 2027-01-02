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
    ],
  },
  { id: 'tpu', label: 'TPU', hint: 'Bends like rubber. For grips and springs.', perGram: printPrices.tpu, colours: [{ id: 'green', label: 'Green', hex: '#35a853' }] },
]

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

export const PRINT_LIMITS = { fileMb: 150, pieces: 999, triangles: 3_000_000 } as const
