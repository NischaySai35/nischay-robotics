// REUSE-CHECKED: wire|cable|plug|connector -> catalog.ts sells finished products with a fixed price; custom wires have no fixed product, so the page words and the plug list live here.

/* ============================================================================
   TETRO-WIRES — every word on /tetro-wires, its card in the shop and its links.
   The servo cable pack has no price yet. When Nischay sets one, put it in
   prices.ts like every other price and pass it in as `priceText` below.

   Imported by the build (scripts/prerender.ts), so relative imports only.
   ========================================================================= */

export const wires = {
  path: '/tetro-wires',
  name: 'Tetro-Wires',
  line: 'Custom wires and plugs',
  promise: 'Any length. Even 1 piece.',
  lead: 'For robots, drones and other projects. Tell us the plugs and the length. We send you the price on WhatsApp, then make your wire and test it.',
  title: 'Tetro-Wires: custom wires and plugs, any length | Nischay Robotics',
  description:
    'Custom wires with the plugs you need, for robots, drones and other projects. Any length, even 1 piece. Choose the plugs and get the price on WhatsApp.',
} as const

/** The first ready-made product. Change `ready` to true once packs are made, tested and priced. */
export const servoPack = {
  ready: false as boolean,
  name: 'ST3215 / SO-101 servo cables',
  pack: 'Pack of 6',
  /** Empty = no price is shown anywhere. */
  priceText: '',
  lengths: [15, 30, 50],
  body: 'Fits ST3215 and STS3215 serial bus servos, the ones used in SO-101 robot arms. 3 wires, with a plug on both ends.',
}

/** `look` picks the drawing. `pins` is set when the plug always has the same number of wires. */
export type Plug = {
  id: string
  label: string
  /** Two short lines for the tile. */
  short: string
  sub: string
  look: 'white' | 'black' | 'yellow' | 'bare' | 'unknown'
  pins?: number
  /** Comes in two kinds: with metal pins (male) or with holes (female). */
  genders?: boolean
  /** Printed on the plug instead of 1, 2. */
  marks?: readonly string[]
}

export const plugs: readonly Plug[] = [
  { id: 'st3215', label: 'ST3215 servo plug', short: 'ST3215', sub: 'Bus servo', look: 'white', pins: 3 },
  { id: 'xh', label: 'JST XH (2.5 mm)', short: 'JST XH', sub: '2.5 mm', look: 'white' },
  { id: 'ph', label: 'JST PH (2.0 mm)', short: 'JST PH', sub: '2.0 mm', look: 'white' },
  { id: 'gh', label: 'JST GH (1.25 mm)', short: 'JST GH', sub: '1.25 mm', look: 'white' },
  { id: 'servo', label: 'Hobby servo plug', short: 'Hobby servo', sub: '3 wires', look: 'black', pins: 3, genders: true },
  { id: 'xt30', label: 'XT30', short: 'XT30', sub: 'Battery', look: 'yellow', pins: 2, genders: true, marks: ['+', '−'] },
  { id: 'xt60', label: 'XT60', short: 'XT60', sub: 'Battery', look: 'yellow', pins: 2, genders: true, marks: ['+', '−'] },
  { id: 'bare', label: 'Bare wire, no plug', short: 'Bare wire', sub: 'No plug', look: 'bare' },
  { id: 'other', label: 'Another plug / not sure', short: 'Another plug', sub: 'or not sure', look: 'unknown' },
]

/** The cards people tap first. Each opens the builder with these choices made; everything can be changed there. */
export type WireStart = { id: string; name: string; line: string; a: string | null; b: string | null; pins: number; maleB?: boolean }

export const wireStarts: readonly WireStart[] = [
  { id: 'servo', name: 'Servo cable', line: 'For ST3215 and SO-101 arms', a: 'st3215', b: 'st3215', pins: 3 },
  { id: 'battery', name: 'Battery cable', line: 'XT60 or XT30', a: 'xt60', b: 'xt60', pins: 2, maleB: true },
  { id: 'board', name: 'Board cable', line: 'Small JST plugs', a: 'xh', b: 'xh', pins: 4 },
  { id: 'own', name: 'Your own mix', line: 'Any two plugs', a: null, b: null, pins: 3 },
]

/** Drawing colours, in pin order. */
const WIRE_COLOURS = ['#e5484d', '#77757f', '#ffc93c', '#2f8fe0', '#3fa35b', '#a97bff', '#ff9a1f', '#c98a5b'] as const
export const wireColour = (i: number) => WIRE_COLOURS[i % WIRE_COLOURS.length]

/** One tap lengths, in cm. Any other length can be typed. */
export const wireLengths = [10, 20, 30, 50, 100] as const

export const WIRE_LIMITS = { minCm: 1, maxCm: 2000, maxPins: 12, maxQty: 9999, note: 400 } as const
