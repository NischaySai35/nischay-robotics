// REUSE-CHECKED: price|kit contents|saving -> prices sat inside catalog.ts and site.ts, and kit contents were typed by hand in six files. This is now the only place for both.

/* ============================================================================
   PRICES AND KIT CONTENTS — the one data file.

   Every price on the site, and what is inside each TETROBOT kit, is written
   here and nowhere else. The shop, the product pages, the comparison table,
   the home page, the FAQ, Google's product data, the WhatsApp and email order
   text, llms.txt and the share images all read from this file.

   "If bought separately" and "You save" are calculated below from the part
   prices. Never type them by hand.

   After changing a kit or a price, run `python scripts/share_images.py` so the
   link-preview pictures match, then build. The build stops if you forget.

   All prices are in rupees and include all taxes.
   No imports on purpose: every other content file imports this one.
   ========================================================================= */

/** ₹1,54,999 — Indian number format. */
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')

/* -- Single TETROBOT V1.0 parts -------------------------------------------- */

export type PartId = 'masterBox' | 'cuboid' | 'cylinder' | 'wheel' | 'gripper' | 'camera'

export type Part = {
  name: string
  plural: string
  price: number
  slug: string
  sku: string
  /** Picture of the part. A file under /tetrobot-renders/ is shown with a "Render" label. */
  image: string
}

/** In the order every list and table shows them. */
export const parts: Readonly<Record<PartId, Part>> = {
  masterBox: { name: 'Master Box', plural: 'Master Boxes', price: 5999, slug: 'tetrobot-v1-master-box', sku: 'NR-TB-V1-BOX', image: '/products/tetrobot-v1/master-box.jpg' },
  cuboid: { name: 'Cuboid Module', plural: 'Cuboid Modules', price: 15999, slug: 'tetrobot-v1-cuboid-module', sku: 'NR-TB-V1-MOD-C', image: '/products/tetrobot-renders/2027/cuboid-module-front.jpg' },
  cylinder: { name: 'Cylinder Module', plural: 'Cylinder Modules', price: 14999, slug: 'tetrobot-v1-module', sku: 'NR-TB-V1-MOD', image: '/products/tetrobot-lock/module-single.jpg' },
  wheel: { name: 'Mecanum Wheel Tip', plural: 'Mecanum Wheel Tips', price: 7999, slug: 'tetrobot-v1-wheel-tip', sku: 'NR-TB-V1-WHEEL', image: '/products/tetrobot-v1/mecanum-wheel-tip.jpg' },
  gripper: { name: 'Gripper Tip', plural: 'Gripper Tips', price: 5999, slug: 'tetrobot-v1-gripper-tip', sku: 'NR-TB-V1-GRIP', image: '/products/tetrobot-renders/2027/gripper-tip-open.jpg' },
  camera: { name: 'Camera & Light Tip', plural: 'Camera & Light Tips', price: 3499, slug: 'tetrobot-v1-camera-light-tip', sku: 'NR-TB-V1-CAMLIGHT', image: '/products/tetrobot-v1/camera-light-tip.jpg' },
}

export const partIds = Object.keys(parts) as PartId[]

/* -- Kits ------------------------------------------------------------------ */

export type KitId = 'large' | 'mega' | 'small'

export type Kit = {
  id: KitId
  /** Exact product name, used everywhere, order messages included. */
  name: string
  size: string
  slug: string
  sku: string
  price: number
  badge?: string
  line: string
  contents: Readonly<Record<PartId, number>>
  /** Said clearly next to the price, when something important is NOT in the kit. */
  notIncluded?: string
  bestFor: string
  /** Set = no stock or delivery-time promise; this sentence is shown instead. */
  madeToOrder?: string
}

/** Phone order. On wide screens the layout shows Mega, Large, Small, with Large in the middle. */
export const kits: Readonly<Record<KitId, Kit>> = {
  large: {
    id: 'large',
    name: 'Tetrobot Kit V1.0 Large',
    size: 'Large',
    slug: 'tetrobot-kit-v1',
    sku: 'NR-TB-V1-KIT',
    price: 85999,
    badge: 'Recommended',
    line: 'One kit. It drives, grips and sees.',
    contents: { masterBox: 1, cuboid: 2, cylinder: 1, wheel: 4, gripper: 1, camera: 1 },
    bestFor: 'Most builders, colleges and prototype teams',
  },
  mega: {
    id: 'mega',
    name: 'Tetrobot Kit V1.0 Mega',
    size: 'Mega',
    slug: 'tetrobot-kit-v1-mega',
    sku: 'NR-TB-V1-KIT-M',
    price: 154999,
    badge: 'Biggest kit',
    line: 'For labs and teams that want to build bigger.',
    contents: { masterBox: 1, cuboid: 4, cylinder: 2, wheel: 6, gripper: 2, camera: 1 },
    bestFor: 'Labs and teams',
    madeToOrder: 'Made to order. We confirm the delivery date on WhatsApp.',
  },
  small: {
    id: 'small',
    name: 'Tetrobot Kit V1.0 Small',
    size: 'Small',
    slug: 'tetrobot-kit-v1-small',
    sku: 'NR-TB-V1-KIT-S',
    price: 39999,
    line: 'Start with an arm or a camera lamp.',
    contents: { masterBox: 1, cuboid: 1, cylinder: 1, wheel: 0, gripper: 1, camera: 1 },
    notIncluded: 'Wheels not included. This kit does not drive.',
    bestFor: 'Trying TETROBOT',
  },
}

export const kitList: readonly Kit[] = [kits.large, kits.mega, kits.small]

/** What the parts of a kit cost when bought one by one. */
export const separatePrice = (k: Kit) => partIds.reduce((sum, id) => sum + k.contents[id] * parts[id].price, 0)
export const saving = (k: Kit) => separatePrice(k) - k.price
export const canDrive = (k: Kit) => k.contents.wheel > 0
export const moduleCount = (k: Kit) => k.contents.cuboid + k.contents.cylinder

/** '2 Cuboid Modules' */
export const countText = (id: PartId, n: number) => `${n} ${n === 1 ? parts[id].name : parts[id].plural}`

/** ['1 Master Box', '2 Cuboid Modules', …], only what is in the box, without the manual. */
export const kitContents = (k: Kit) => partIds.filter((id) => k.contents[id] > 0).map((id) => countText(id, k.contents[id]))

/** '1 Master Box, 2 Cuboid Modules, … and a manual' */
export const kitContentsText = (k: Kit) => `${kitContents(k).join(', ')} and a manual`

/** The Small page's case for Large: Small + the same wheels, and what Large costs on top. */
export const smallToLarge = (() => {
  const { small, large } = kits
  const wheels = large.contents.wheel
  const withWheels = small.price + wheels * parts.wheel.price
  const extra = partIds
    .filter((id) => id !== 'wheel' && large.contents[id] > small.contents[id])
    .map((id) => ({ id, n: large.contents[id] - small.contents[id] }))
  return { wheels, withWheels, more: large.price - withWheels, extra }
})()

/** Everything the link-preview pictures print, so the build can tell when they are old. */
export const shareFacts: readonly string[] = kitList.map((k) => [k.name, k.line, rupees(k.price), rupees(separatePrice(k)), rupees(saving(k)), ...kitContents(k)].join(' | '))

/* -- Everything else the shop sells ---------------------------------------- */

/** SO-101 arms come in two servo voltages, each with its own price. */
export const so101Prices = {
  leaderFollower: { v7: 54299, v12: 61299 },
  follower: { v7: 27999, v12: 31499 },
  diyLeaderFollower: { v7: 41299, v12: 48299 },
  diyFollower: { v7: 20999, v12: 24499 },
  printedPair: 6999,
  printedSingle: 3999,
} as const

/** ST3215 servo versions (Nischay, 2027-01-02). `null` would show "Price on request" and a button that asks on WhatsApp. */
export const servoPrices = { v7: 4499, v7mid: 4499, v7fast: 4499, v12fast: 4699, v12: 4999 } as const

/** Self-reconfiguring R&D line: pre-order waitlist only, not TETROBOT V1.0. USD is indicative. */
export const rndPrices = {
  module: { inr: 55999, usd: 588 },
  kit: { inr: 149999, usd: 1575, modules: 3 },
} as const

/** 3D printing service, /3d-printing. Customer prices, per gram, and the smallest order. */
export const printPrices = { pla: 5, tpu: 9, minOrder: 150 } as const

/**
 * What thin layers and other nozzles add to the price per gram: 0.15 = 15% more, 1 = double.
 * They never add up: the higher one counts, so a print is never more than double.
 */
export const printExtra = {
  layer: { 0.2: 0, 0.16: 0.15, 0.12: 0.3, 0.1: 0.45, 0.08: 1 },
  nozzle: { 0.2: 1, 0.4: 0, 0.6: 1 },
} as const
