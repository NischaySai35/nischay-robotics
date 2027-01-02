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
  title: 'Custom Wires and Cables: JST, XT30, XT60 and Servo Plugs, Any Length | Tetro-Wires',
  description:
    'Custom wires and cables with the plugs you need: JST XH, PH and GH, XT30, XT60, hobby servo and ST3215 servo plugs. Any length, even 1 piece. Choose the plugs and get the price on WhatsApp.',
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
  /** Wire sizes its metal contacts are made for (AWG), thinnest first. Left out = any. */
  awg?: readonly [number, number]
  /** Widest and thinnest wire cover that fits its contacts, in mm. */
  cover?: readonly [number, number]
  /** What the maker promises. Only from a maker's or seller's data sheet, never a guess. */
  rating?: string
}

export const plugs: readonly Plug[] = [
  { id: 'st3215', label: 'ST3215 servo plug', short: 'ST3215', sub: 'Bus servo', look: 'white', pins: 3, awg: [28, 22], cover: [0.9, 1.9] },
  { id: 'xh', label: 'JST XH (2.5 mm)', short: 'JST XH', sub: '2.5 mm', look: 'white', awg: [30, 22], cover: [0.9, 1.9], rating: 'Up to 3 A per wire with 22 AWG wire, says the maker JST.' },
  { id: 'ph', label: 'JST PH (2.0 mm)', short: 'JST PH', sub: '2.0 mm', look: 'white', awg: [30, 24], cover: [0.9, 1.5], rating: 'Up to 2 A per wire with 24 AWG wire, says the maker JST.' },
  { id: 'gh', label: 'JST GH (1.25 mm)', short: 'JST GH', sub: '1.25 mm', look: 'white', awg: [30, 26], cover: [0.76, 1], rating: 'Up to 1 A per wire with 26 AWG wire, says the maker JST.' },
  { id: 'servo', label: 'Hobby servo plug', short: 'Hobby servo', sub: '3 wires', look: 'black', pins: 3, genders: true, awg: [28, 22] },
  { id: 'xt30', label: 'XT30', short: 'XT30', sub: 'Battery', look: 'yellow', pins: 2, genders: true, marks: ['+', '−'], awg: [20, 18], rating: 'Made for up to 15 A.' },
  { id: 'xt60', label: 'XT60', short: 'XT60', sub: 'Battery', look: 'yellow', pins: 2, genders: true, marks: ['+', '−'], awg: [16, 12], rating: 'Up to 30 A with 12 AWG wire, says the maker Amass.' },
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

/** Shown in grey after the real ones. No price, date or details until we sell them. */
export const upcoming = {
  plugs: ['JST SH', 'JST SM', 'Molex', 'Dupont', 'XT90', 'T-plug (Deans)', 'USB-C', 'Barrel jack'],
  wires: ['Shielded cable', 'Coiled cable', 'Rainbow ribbon', 'High-flex cable'],
  readyMade: ['JST XH extension', 'JST GH drone cable', 'Hobby servo extension', 'XT60 extension', 'XT60 Y-cable', 'XT30 to XT60'],
} as const

/* -- The wire itself -------------------------------------------------------- */

export type WireSpec = {
  /** Thickness. A smaller number is a thicker wire. */
  awg: number
  core: 'stranded' | 'solid'
  cover: 'pvc' | 'silicone'
  style: 'loose' | 'flat' | 'twisted' | 'braided'
}

/** Copper area from the AWG standard. `silicone` and `pvc` are usual outside widths in mm, for the picture and to check what fits a plug. */
export const gauges: readonly { awg: number; mm2: string; use: string; pvc: number; silicone: number }[] = [
  { awg: 30, mm2: '0.05', use: 'Tiny signals', pvc: 0.9, silicone: 0.8 },
  { awg: 28, mm2: '0.08', use: 'Signals', pvc: 1, silicone: 1.2 },
  { awg: 26, mm2: '0.13', use: 'Signals, small servos', pvc: 1.2, silicone: 1.5 },
  { awg: 24, mm2: '0.20', use: 'Small boards', pvc: 1.4, silicone: 1.6 },
  { awg: 22, mm2: '0.33', use: 'Servos', pvc: 1.6, silicone: 1.7 },
  { awg: 20, mm2: '0.52', use: 'Strong servos', pvc: 1.8, silicone: 1.8 },
  { awg: 18, mm2: '0.82', use: 'Small batteries', pvc: 2.2, silicone: 2.3 },
  { awg: 16, mm2: '1.3', use: 'Batteries', pvc: 2.6, silicone: 3 },
  { awg: 14, mm2: '2.1', use: 'Big motors', pvc: 3.2, silicone: 3.5 },
  { awg: 12, mm2: '3.3', use: 'Big batteries', pvc: 3.9, silicone: 4.5 },
]

const gauge = (awg: number) => gauges.find((g) => g.awg === awg) ?? gauges[4]
/** Width of the copper, in mm (AWG formula). */
export const awgMm = (awg: number) => 0.127 * 92 ** ((36 - awg) / 39)
export const coverMm = (w: WireSpec) => gauge(w.awg)[w.cover]

export const cores = [
  { id: 'stranded', name: 'Many thin strands', help: 'Soft and bends many times. Best for robots.' },
  { id: 'solid', name: 'One solid core', help: 'Stiff. Only for wires that never move.' },
] as const
export const covers = [
  { id: 'silicone', name: 'Silicone', help: 'Very soft. Takes more heat.' },
  { id: 'pvc', name: 'PVC', help: 'The normal plastic cover. Costs less.' },
] as const
export const styles = [
  { id: 'loose', name: 'Loose', help: 'Each wire is free.' },
  { id: 'flat', name: 'Flat', help: 'Joined side by side, like a ribbon.' },
  { id: 'twisted', name: 'Twisted', help: 'Turned together. Neat, less noise.' },
  { id: 'braided', name: 'Braided sleeve', help: 'A woven cover protects the wires.' },
] as const

/** A cut end with no plug can take any wire, also a solid one. */
const open = (p: Plug | null) => !p || p.look === 'bare' || p.look === 'unknown'
export const solidFits = (a: Plug | null, b: Plug | null, awg: number) => open(a) && open(b) && awg >= 18

/** Thicknesses that fit both plugs, thinnest first. Empty when the two plugs need different wire. */
export function gaugesFor(a: Plug | null, b: Plug | null, cover: WireSpec['cover']) {
  return gauges.filter((g) =>
    [a, b].every((p) => {
      if (!p?.awg) return true
      const size = g.awg <= p.awg[0] && g.awg >= p.awg[1]
      // Thin PVC wire is made in many widths, so there only the copper decides.
      return size && (cover === 'pvc' || !p.cover || (g.silicone >= p.cover[0] && g.silicone <= p.cover[1]))
    }),
  )
}

/** What we draw when the customer leaves the wire to us: the thickest that fits, but no thicker than 22 AWG for a wire without plugs. */
export function usualWire(a: Plug | null, b: Plug | null): WireSpec {
  const cover = a?.look === 'yellow' || b?.look === 'yellow' ? 'silicone' : 'pvc'
  const fit = gaugesFor(a, b, cover).filter((g) => a?.awg || b?.awg || g.awg >= 22)
  return { awg: fit.at(-1)?.awg ?? 22, core: 'stranded', cover, style: 'loose' }
}

/** Pictures of our own 3D plugs and wires, made by scripts/plug_pictures. Raise the number after making them again. */
export const wirePicture = (name: string) => `/products/wires/${name}.webp?v=1`

/* -- Colours ---------------------------------------------------------------- */

const WIRE_COLOURS = ['#d3262c', '#2b2a30', '#f5b800', '#1f6fd0', '#2f9a55', '#8a55d6', '#f07f13', '#8a5a3a'] as const
const KNOWN: Record<string, readonly string[]> = {
  st3215: ['#2b2a30', '#d3262c', '#ece7da'],
  servo: ['#6b3f26', '#d3262c', '#f07f13'],
  xt30: ['#d3262c', '#2b2a30'],
  xt60: ['#d3262c', '#2b2a30'],
}
/** Wire colours in pin order. Plugs with usual colours bring their own. */
export function cableColours(a: Plug | null, b: Plug | null, n: number): string[] {
  const own = KNOWN[a?.id ?? ''] ?? KNOWN[b?.id ?? '']
  return Array.from({ length: n }, (_, i) => (own?.length === n ? own[i] : WIRE_COLOURS[i % WIRE_COLOURS.length]))
}

/** One tap lengths, in cm. Any other length can be typed. */
export const wireLengths = [10, 20, 30, 50, 100] as const

export const WIRE_LIMITS = { minCm: 1, maxCm: 2000, maxPins: 12, maxQty: 9999, note: 400 } as const
