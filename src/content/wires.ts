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

/** `look` picks the drawing in the preview. `pins` is set when the plug always has the same number of wires. */
export type Plug = { id: string; label: string; look: 'white' | 'black' | 'yellow' | 'bare' | 'unknown'; pins?: number }

export const plugs: readonly Plug[] = [
  { id: 'st3215', label: 'ST3215 servo plug', look: 'white', pins: 3 },
  { id: 'xh', label: 'JST XH (2.5 mm)', look: 'white' },
  { id: 'ph', label: 'JST PH (2.0 mm)', look: 'white' },
  { id: 'gh', label: 'JST GH (1.25 mm)', look: 'white' },
  { id: 'servo', label: 'Hobby servo plug', look: 'black', pins: 3 },
  { id: 'xt30', label: 'XT30', look: 'yellow', pins: 2 },
  { id: 'xt60', label: 'XT60', look: 'yellow', pins: 2 },
  { id: 'bare', label: 'Bare wire, no plug', look: 'bare' },
  { id: 'other', label: 'Another plug / not sure', look: 'unknown' },
]

export const WIRE_LIMITS = { minCm: 1, maxCm: 2000, maxPins: 12, maxQty: 9999, note: 400 } as const
