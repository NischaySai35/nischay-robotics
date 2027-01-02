// REUSE-CHECKED: catalog|shop|sku|review|rating|merchant -> only `products` in site.ts (2 R&D price cards); this wraps them and adds everything else the shop sells.

/* ============================================================================
   SHOP CATALOG — every product the site sells, and the store's policies.
   Prices and kit contents are in prices.ts; this file adds photos and text.

   ┌────────────────────────────────────────────────────────────────────────┐
   │  TO ADD A PRODUCT: copy the EXAMPLE block at the bottom of `catalog`,  │
   │  fill it in, put its photos in public/products/<slug>/, push. The shop │
   │  grid, the product page, Google's product data, the sitemap and the    │
   │  Merchant Center feed all update on the next deploy — nothing else to  │
   │  touch.                                                                │
   └────────────────────────────────────────────────────────────────────────┘

   Products live in the repo, not in Firestore, on purpose: the build bakes
   each one into its own HTML page with its price and stock in it, which is
   what Google indexes most reliably. Reviews are the only shop data in
   Firestore, because customers write them (see lib/reviews.ts).

   This file is imported by the build (scripts/prerender.ts) as well as the
   app, so it must only use relative imports — no '@/'.
   ========================================================================= */

import { products as moduleProducts } from './site.ts'
import { canDrive, countText, kitContents, kitContentsText, kits, moduleCount, parts, rupees, servoPrices, so101Prices } from './prices.ts'
import type { Kit, KitId, PartId } from './prices.ts'
import { renderSrc } from './renders.ts'
import { print } from './print.ts'
import { wires } from './wires.ts'

/* -- Store policies ---------------------------------------------------------
   Shown on every product page and on the policy pages, AND sent to Google as
   shipping / return data. Google checks these against what the pages say, so
   change them here and nowhere else.

   Delivery is promised in 10–14 days, India-wide (user, 2026-12-31).      */

export const store = {
  currency: 'INR',
  /** Legal Metrology rules: the shown price must be the full price. */
  priceNote: 'Inclusive of all taxes',
  shipsFrom: 'Bengaluru, Karnataka, India',
  shipping: {
    /** Flat fee below the free-shipping threshold, in rupees. */
    fee: 79,
    freeAbove: 999,
    /** Days from order to delivery: the promise shown everywhere on the site. */
    deliveryDays: [10, 14] as [number, number],
    /** The same promise split for Google, which wants two numbers. The two must add up to deliveryDays. */
    handlingDays: [7, 9] as [number, number],
    transitDays: [3, 5] as [number, number],
    /** Products on backorder (all SO-101 items, and the ST3215 servo except 12V strong): delivered within this many days (Nischay, 2027-01-02). Google's two maximums must add up to it. */
    backorder: { days: 20, handlingDays: [12, 15] as [number, number], transitDays: [3, 5] as [number, number] },
    /** India only, all states and union territories. */
    country: 'IN',
  },
  /** Warranty on assembled SO-101 arms (servos and electronics), in months from delivery. */
  armWarrantyMonths: 3,
  /** Warranty on TETROBOT V1.0 kits, modules and tool tips (motors and electronics), in months from delivery. */
  kitWarrantyMonths: 6,
  /** TETROBOT is lab equipment for this age and above, not a toy. */
  kitMinAge: 14,
  /**
   * No returns for a change of mind, on any product (Nischay, 2027-01-02).
   * An item that arrives damaged, faulty or wrong is repaired or replaced, or
   * refunded if that isn't possible: the Consumer Protection (E-Commerce)
   * Rules, 2020 do not let a seller refuse those, or an order delivered late.
   */
  returns: {
    /** Days after delivery to tell us that an item arrived damaged, faulty or wrong. */
    reportDays: 7,
    /** Orders placed before this day keep the 7-day return terms the site showed then. */
    noReturnsFrom: '2 January 2027',
  },
} as const

export const SHOP_DESCRIPTION = `TETROBOT modular robot kits from ${rupees(kits.small.price)}, single modules and tool tips, LeRobot SO-101 robot arms, ST3215 bus servos, custom wires and 3D printing. Built in Bengaluru, delivered across India.`

export const freeShippingLine = `Free shipping on orders over ${rupees(store.shipping.freeAbove)}`
export const deliveryLine = `Delivered anywhere in India in ${store.shipping.deliveryDays.join('–')} days, shipped from Bengaluru`
export const backorderLine = `Delivered anywhere in India within ${store.shipping.backorder.days} days, shipped from Bengaluru`
/** For pages that speak about the whole shop, where both promises apply. */
export const shopDeliveryLine = `Delivered anywhere in India in ${store.shipping.deliveryDays.join('–')} days. SO-101 items and some servos are on backorder: within ${store.shipping.backorder.days} days`

/* -- Types ----------------------------------------------------------------- */

export type CategoryId = 'arms' | 'modules' | 'kits' | 'components' | 'accessories' | 'rnd'

/** The sections of the shop. A new one must also be added to a button in departments.ts. */
export const categories: Record<CategoryId, { label: string; blurb: string }> = {
  kits: { label: 'Tetrobot kits', blurb: 'Everything in one box. You join the parts by hand.' },
  modules: { label: 'Tetrobot modules & Master Box', blurb: 'Add parts to your kit, or start your own set.' },
  accessories: { label: 'Tool tips & accessories', blurb: 'Grippers, wheels, camera & light tips and custom end effectors.' },
  arms: { label: 'LeRobot SO-101', blurb: 'Assembled arms, DIY kits and 3D-printed parts.' },
  components: { label: 'Motors & actuators', blurb: 'Motors we use and trust.' },
  rnd: { label: 'R&D pre-orders', blurb: 'The self-reconfiguring research line. Not TETROBOT V1.0, and not shipping yet: join the waitlist.' },
}

/**
 * - in_stock       → can be bought now
 * - backorder      → can be ordered now, delivered within store.shipping.backorder.days
 * - out_of_stock   → listed, but not buyable right now
 * - preorder       → coming soon; visitors join the waitlist
 * - made_to_order  → built after you order; `price: null` means a quote per design
 */
export type Availability = 'in_stock' | 'backorder' | 'out_of_stock' | 'preorder' | 'made_to_order'

/**
 * How someone buys it:
 * - link      → a real checkout page (a Razorpay Payment Page / Payment Link
 *               works well). Required for Google Shopping listings.
 * - whatsapp  → "Order on WhatsApp" with a prefilled message
 * - waitlist  → the site's waitlist form (pre-release products)
 */
export type Checkout =
  | { type: 'link'; url: string }
  | { type: 'whatsapp' }
  | { type: 'waitlist'; product: string }

/** One version of a product sold at its own price, e.g. the 7.4V and the 12V build. */
export type Variant = {
  /** Short name on the button and on the card chip, e.g. '7.4V'. */
  label: string
  /** Rupees, including all taxes. `null` = not decided yet: shown as "Price on request", with no stock or delivery promise. */
  price: number | null
  /** Stock code for this version. Must be unique. */
  sku: string
  /** One line under the buttons: who this version is for. */
  note: string
  /** Spec rows that differ in this version; each replaces the row with the same name, or is added on top. */
  specs?: readonly (readonly [string, string])[]
  /** Photos of this version. Leave out when the product's photos fit every version. */
  images?: readonly string[]
  brand?: string
  datasheet?: Datasheet
  /** Only when this version differs from the product's own availability. */
  availability?: Availability
}

/** A PDF or maker's page with the technical data. */
export type Datasheet = { label: string; url: string }

export type CatalogItem = {
  /** URL name: /shop/<slug>. Lowercase-and-dashes; never change it once live. */
  slug: string
  name: string
  /** The name in the browser tab and in search results, when it should carry words people search that the name on the page leaves out. */
  searchName?: string
  /** Other pages of ours that go with this product: shown as links on its page. */
  seeAlso?: readonly { to: string; label: string }[]
  brand: string
  category: CategoryId
  /** Your own stock code. Must be unique. */
  sku: string
  /** Rupees, including all taxes. `null` = price not announced / on request. */
  price: number | null
  /**
   * Versions at different prices, CHEAPEST FIRST. `price` above must equal the
   * first one's price: cards, search and Google show it as "From ₹…", and the
   * product page opens on it with buttons to switch. Versions without a price
   * yet come after the ones with a price.
   */
  variants?: readonly Variant[]
  /** What the versions differ in, e.g. 'Servo voltage'. */
  variantLabel?: string
  /** Shown in place of a photo when `images` is empty. */
  noPhoto?: { title: string; points: readonly string[] }
  availability: Availability
  /** Shown in place of the delivery-time promise, e.g. for made-to-order products. */
  stockNote?: string
  checkout: Checkout
  /** Set on TETROBOT V1.0 kits: the page gets the kit layout, with contents and saving from prices.ts. */
  kit?: KitId
  /** Set on single TETROBOT V1.0 parts. */
  part?: PartId
  /**
   * First image is the main one (card + Google): a real photo when there is
   * one, a render only if there isn't. Then 2nd–3rd: the best renders, then
   * the other real photos, then the remaining renders. At least 800px wide.
   */
  images: readonly string[]
  /** 1200×630 picture for WhatsApp, LinkedIn and other link previews. Defaults to the first image. */
  shareImage?: string
  /** One sentence. Shown on cards and in Google results. */
  short: string
  description: readonly string[]
  highlights: readonly string[]
  specs: readonly (readonly [string, string])[]
  /** Link to the technical data, shown next to the buy button. */
  datasheet?: Datasheet
  inBox: readonly string[]
  /** Required by Indian e-commerce rules. */
  countryOfOrigin: string
  /** Printed in the customer's choice of colour: shown on the page and asked in the order message. */
  anyColour?: boolean
  /** Shown in the Shop menu and the footer. Keep it to about four. */
  featured?: boolean
  /** Barcode on the retail box (for products you resell). Leave out for your own. */
  gtin?: string
  /** Manufacturer part number (for products you resell). */
  mpn?: string
  /** Hide from the shop without deleting it. */
  draft?: boolean
}

/* -- The catalog ----------------------------------------------------------- */

/* -- Rendered product images ------------------------------------------------
   3D renders. A real photo stays first (it is the card image and the one
   Google uses); the best renders come 2nd and 3rd, the rest at the end.
   Each render has its own alt text here; any image not listed falls back to
   "<product name>, photo N".                                                */

const r = renderSrc
/** A file in public/products/tetrobot-v1/: real photos. */
const v1 = (file: string) => `/products/tetrobot-v1/${file}`

export const imageAlt: Readonly<Record<string, string>> = {
  '/products/st3215/st3215-front.jpg': 'ST3215 12V serial bus servo with its brass output gear on top',
  '/products/st3215/st3215-back.jpg': 'ST3215 servo from behind, with the free-turning shaft and the two cable sockets',
  '/products/st3215/st3215-horn.jpg': 'ST3215 servo with a round metal horn fitted',
  '/products/st3215/st3215-inside.jpg': 'Inside the ST3215 servo: motor, control board and cable sockets',
  '/products/st3215/hs-front.jpg': 'ST3215-HS fast 12V serial bus servo',
  '/products/st3215/hs-horn.jpg': 'ST3215-HS servo with a round metal horn fitted',
  '/products/st3215/hs-back.jpg': 'ST3215-HS servo from behind, with the free-turning shaft',
  '/products/st3215/hs-connectors.jpg': 'Back of the ST3215-HS servo, with its two cable sockets',
  '/products/st3215/7v4-front.jpg': 'Feetech STS3215 7.4V serial bus servo',
  '/products/st3215/7v4-box.jpg': 'STS3215 7.4V servo with its two metal horns, screws and bus cable',
  '/products/st3215/7v4-back.jpg': 'Back of the STS3215 servo, with its two cable sockets',
  '/products/st3215/7v4-side.jpg': 'STS3215 servo from the side, showing the shafts on both sides',
  '/products/st3215/7v4-label.jpg': 'STS3215 servo from the front, with the output gear and label',
  [r('2027/kit-large-box.jpg')]: `Tetrobot Kit V1.0 Large in its open box, with the manual beside it: ${kitContentsText(kits.large)}`,
  [r('2027/kit-large-box-top.jpg')]: 'Tetrobot Kit V1.0 Large in its open box, seen from above',
  [r('2027/kit-large-parts.jpg')]: `Every part of the Tetrobot Kit V1.0 Large set out on a table: ${kitContentsText(kits.large)}, and the manual`,
  [r('2027/kit-mega-box.jpg')]: `Tetrobot Kit V1.0 Mega in its open box, with the manual beside it: ${kitContentsText(kits.mega)}`,
  [r('2027/kit-mega-box-top.jpg')]: 'Tetrobot Kit V1.0 Mega in its open box, seen from above',
  [r('2027/kit-mega-parts.jpg')]: `Every part of the Tetrobot Kit V1.0 Mega set out on a table: ${kitContentsText(kits.mega)}, and the manual`,
  [r('2027/kit-small-box.jpg')]: `Tetrobot Kit V1.0 Small in its open box, with the manual beside it: ${kitContentsText(kits.small)}`,
  [r('2027/kit-small-box-top.jpg')]: 'Tetrobot Kit V1.0 Small in its open box, seen from above',
  [r('2027/kit-small-parts.jpg')]: `Every part of the Tetrobot Kit V1.0 Small set out on a table: ${kitContentsText(kits.small)}, and the manual`,
  [r('2027/all-parts.jpg')]: 'One of each TETROBOT V1.0 part: Cuboid Module, Cylinder Module, Mecanum Wheel Tip, Master Box, Gripper Tip and Camera & Light Tip',
  [r('2027/mega-two-arm-rover.jpg')]: 'TETROBOT rover on six mecanum wheels with two arms, each with a green gripper, built from the Mega kit',
  [r('2027/mega-two-arm-rover-side.jpg')]: 'TETROBOT six-wheel rover with two gripper arms, seen from the side',
  [r('2027/rover-large-kit.jpg')]: 'Low TETROBOT rover on four mecanum wheels, with the camera & light tip in front and the gripper at the back',
  [r('2027/rover-arm-large-kit.jpg')]: 'TETROBOT four-wheel rover with a gripper arm standing at one end and the camera & light tip at the other',
  [r('2027/four-wheel-rover.jpg')]: 'TETROBOT Master Box with a mecanum wheel tip on each of its four sides, making a cross-shaped rover',
  [r('2027/arm-small-kit.jpg')]: 'TETROBOT robot arm standing on the Master Box, with a Cuboid Module, a Cylinder Module and the green gripper on the end',
  [r('2027/lamp-small-kit.jpg')]: 'TETROBOT camera lamp: two modules standing on the Master Box, with the camera & light tip lit on top',
  [r('2027/cuboid-module-front.jpg')]: 'Tetrobot V1.0 Cuboid Module on its own: a white module with four teal connector faces',
  [r('2027/cuboid-module-bent.jpg')]: 'Tetrobot V1.0 Cuboid Module with its top joint bent forward',
  [r('2027/cuboid-module-back.jpg')]: 'Tetrobot V1.0 Cuboid Module from the back, showing one of its servos',
  [r('2027/cylinder-module-front.jpg')]: 'Tetrobot V1.0 Cylinder Module on its own: a white module with a teal connector face at each end',
  [r('2027/cylinder-module-bent.jpg')]: 'Tetrobot V1.0 Cylinder Module with its top joint bent forward, showing the connector face',
  [r('2027/cylinder-module-back.jpg')]: 'Tetrobot V1.0 Cylinder Module from the back, showing one of its servos',
  [r('2027/master-box-front.jpg')]: 'Tetrobot V1.0 Master Box on its own: a white box with four teal connector faces, its power switch and status lights',
  [r('2027/master-box-flat.jpg')]: 'Tetrobot V1.0 Master Box lying flat, with the power switch on top',
  [r('2027/master-box-back.jpg')]: 'Tetrobot V1.0 Master Box from the back, with the Nischay Robotics name',
  [r('2027/mecanum-wheel-tip-front.jpg')]: 'Tetrobot V1.0 Mecanum Wheel Tip from the wheel side, showing its black rollers',
  [r('2027/mecanum-wheel-tip-side.jpg')]: 'Tetrobot V1.0 Mecanum Wheel Tip from the side: a teal body with a black mecanum wheel',
  [r('2027/mecanum-wheel-tip-standing.jpg')]: 'Tetrobot V1.0 Mecanum Wheel Tip standing with its wheel on top',
  [r('2027/camera-light-tip-front.jpg')]: 'Tetrobot V1.0 Camera & Light Tip on its own: a round teal tip with the camera opening and a 4 × 4 grid of LEDs on top',
  [r('2027/camera-light-tip-on.jpg')]: 'Tetrobot V1.0 Camera & Light Tip with its 16 LEDs lit',
  [r('2027/camera-light-tip-side.jpg')]: 'Tetrobot V1.0 Camera & Light Tip from the side, with its connector ring at the base',
  [r('2027/gripper-tip-open.jpg')]: 'Tetrobot V1.0 Gripper Tip with its two green flexible fingers open',
  [r('2027/gripper-tip-top.jpg')]: 'Tetrobot V1.0 Gripper Tip from above, with its two green flexible fingers open',
  [r('2027/gripper-tip-closed.jpg')]: 'Tetrobot V1.0 Gripper Tip with its two green flexible fingers closed',
  [r('2027/custom-tool-tip-base.jpg')]: 'The base of a custom tool tip: a teal body with its own servo and a round mounting plate on top, where your tool goes',
  [v1('rover-gripper-camera.jpg')]: 'TETROBOT rover on four mecanum wheels, with the gripper on one end and the camera & light tip on the other',
  [v1('rover-gripper.jpg')]: 'TETROBOT four-wheel rover with its gripper in front',
  [v1('rover-four-wheel.jpg')]: 'TETROBOT Master Box with a mecanum wheel tip on each of its four sides, seen from above',
  [v1('rover-camera-side.jpg')]: 'TETROBOT rover with the camera & light tip on its side',
  [v1('rover-long-gripper.jpg')]: 'TETROBOT rover with wheels at both ends and the gripper reaching out',
  [v1('rover-camera-front.jpg')]: 'TETROBOT four-wheel rover from above, with the camera & light tip in front',
  [v1('camera-light-tip.jpg')]: 'Tetrobot V1.0 Camera & Light Tip: the camera lens above a 4 × 4 grid of LEDs',
  [v1('gripper-tip.jpg')]: 'Tetrobot V1.0 Gripper Tip standing on its own, with the earlier straight white fingers',
  [v1('mecanum-wheel-tip.jpg')]: 'Tetrobot V1.0 Mecanum Wheel Tip on a robot, showing its black rollers',
  [v1('master-box.jpg')]: 'Tetrobot V1.0 Master Box with a part joined on each of its four sides and its power switch on top',
  [v1('cuboid-module.jpg')]: 'Tetrobot V1.0 Cuboid Module in the middle of a robot, with parts joined on all sides',
  ['/products/tetrobot-lock/arm-gripper.jpg']: 'TETROBOT robot arm bending forward, with the gripper on the end',
  ['/products/tetrobot-lock/arm-reach.jpg']: 'TETROBOT robot arm reaching out with its gripper open',
  ['/products/tetrobot-lock/tower-head.jpg']: 'TETROBOT modules standing tall on the Master Box with a tool tip on top',
  ['/products/tetrobot-lock/module-single.jpg']: 'Tetrobot V1.0 Cylinder Module standing on its own',
  [r('dual-arm-cell.jpg')]: 'Two TETROBOT robot arms with grippers working side by side over a tray of parts',
}

/** The photos a product card slides through, in order. */
export const cardPhotos = (item: Pick<CatalogItem, 'images'>) => item.images.slice(0, 4)

export const imageAltFor = (item: Pick<CatalogItem, 'name'>, src: string, n: number) =>
  imageAlt[src] ?? (n === 0 ? item.name : `${item.name}, photo ${n + 1}`)

/**
 * A line under a photo on a kit page, when the photo shows a build that is not
 * exactly what this kit holds. Keyed by image, then by kit.
 */
const ARM_PHOTO = (k: Kit) => `The robot in the real photo has 2 Cylinder Modules. This kit has ${countText('cylinder', k.contents.cylinder)} and ${countText('cuboid', k.contents.cuboid)}.`
const ROVER_PHOTO = 'The rover in the real photo is a smaller build. Every part in it is in this kit.'
const imageNotes: Readonly<Record<string, Partial<Record<KitId, string>>>> = {
  '/products/tetrobot-lock/arm-gripper.jpg': { large: ARM_PHOTO(kits.large), small: ARM_PHOTO(kits.small) },
  '/products/tetrobot-lock/arm-reach.jpg': { large: ARM_PHOTO(kits.large), small: ARM_PHOTO(kits.small) },
  '/products/tetrobot-lock/tower-head.jpg': { large: ARM_PHOTO(kits.large), small: ARM_PHOTO(kits.small) },
  [v1('rover-gripper-camera.jpg')]: { mega: ROVER_PHOTO },
  [v1('rover-gripper.jpg')]: { mega: ROVER_PHOTO },
  [v1('rover-camera-side.jpg')]: { mega: ROVER_PHOTO },
  [v1('rover-four-wheel.jpg')]: { mega: ROVER_PHOTO },
}
export const imageNote = (src: string, kit?: KitId) => (kit ? imageNotes[src]?.[kit] : undefined)

const mod = (slug: string) => moduleProducts.find((p) => p.slug === slug)!
const tetrobotSpecs = [
  ['Control', 'Wireless, from the Tetrobot runtime'],
  ['Interface', 'Latching face on both ends'],
] as const

const module_ = mod('module')
const kit = mod('kit')

/** Made from this file by scripts/so101_datasheet.ts. Run it again after changing an SO-101 fact. */
const SO101_DATASHEET: Datasheet = { label: 'SO-101 datasheet (PDF)', url: '/datasheets/so101-nischay-robotics.pdf' }

/** Links on the SO-101 pages to what goes with an arm. */
const SO101_SEE_ALSO = [
  { to: '/shop/feetech-st3215-servo-12v-30kg', label: 'Spare ST3215 servos' },
  { to: wires.path, label: 'Servo cables in any length' },
  { to: '/shop#so101', label: 'All SO-101 arms, kits and printed parts' },
] as const
const SO101_PARTS_SEE_ALSO = [
  { to: '/shop/feetech-st3215-servo-12v-30kg', label: 'ST3215 servos for your arm' },
  ...(print.live ? [{ to: print.path, label: '3D printing of your own parts' }] : []),
  { to: '/shop#so101', label: 'All SO-101 arms, kits and printed parts' },
] as const

const SO101_CREDIT =
  'SO-101, also written SO-ARM101 or SO101, is an open-source design by TheRobotStudio and Hugging Face (Apache-2.0); product photos are from that project. Built, tested and sold by Nischay Robotics.'

/* Each SO-101 arm comes in a 7.4V and a 12V version; the 7.4V one is cheaper
   and is the default. Prices: prices.ts.                                     */
const so101Voltage = (sku: string, { v7, v12 }: { v7: number; v12: number }): readonly Variant[] => [
  {
    label: '7.4V',
    price: v7,
    sku: `${sku}-7V`,
    note: 'Standard build, about 19.5 kg·cm per servo. Right for learning, teleoperation and light objects.',
    specs: [['Servos', 'Feetech STS3215 serial bus servos, 7.4V, about 19.5 kg·cm, 6 per arm']],
  },
  {
    label: '12V',
    price: v12,
    sku: `${sku}-12V`,
    note: 'Stronger build, about 30 kg·cm per servo. Lifts heavier objects and holds a pose more firmly.',
    specs: [['Servos', 'ST3215 serial bus servos, 12V, about 30 kg·cm, 6 per arm']],
  },
]

/* ST3215 versions. Figures are the maker's own: Feetech datasheets of each
   model, and waveshare.com for the 12V fast one (ST3215-HS), whose gear ratio
   Waveshare does not publish. Feetech has put out two sheets for the C044 with
   different torque (16 and 27.4 kg·cm); the lower one, which also fits its
   sister models, is used and linked.
   Photos: st3215-* and hs-* from waveshare.com, 7v4-* from feetechrc.com. The
   three 7.4V versions look the same from outside.
   Cheapest version first.                                                   */
const st3215Photos = (...names: readonly string[]) => names.map((n) => `/products/st3215/${n}.jpg`)
const PHOTOS_7V4 = st3215Photos('7v4-front', '7v4-box', '7v4-back', '7v4-side', '7v4-label')
const st3215Versions: readonly Variant[] = [
  {
    label: '7.4V strong',
    price: servoPrices.v7,
    sku: 'NR-ST3215-7V',
    brand: 'Feetech',
    note: '19.5 kg·cm with 1:345 gears. The standard servo of the 7.4V SO-101 follower arm.',
    images: PHOTOS_7V4,
    specs: [
      ['Model', 'STS3215 (ST-3215-C001)'],
      ['Supply voltage', '4 to 7.4V'],
      ['Stall torque', '19.5 kg·cm at 7.4V'],
      ['Speed, no load', '52 RPM at 7.4V (0.192 s per 60°)'],
      ['Gear ratio', '1:345'],
      ['Stall current', '2.5 A'],
    ],
    datasheet: { label: "Maker's datasheet (PDF)", url: 'https://files.seeedstudio.com/products/Feetech/108090023_STS3215-C001_Datasheet.pdf' },
  },
  {
    label: '7.4V medium',
    price: servoPrices.v7mid,
    sku: 'NR-ST3215-7V-191',
    brand: 'Feetech',
    note: '16 kg·cm with 1:191 gears. Faster, and easier to turn by hand. Used in SO-101 leader arms.',
    images: PHOTOS_7V4,
    specs: [
      ['Model', 'STS3215 (ST-3215-C044)'],
      ['Supply voltage', '5 to 8.4V'],
      ['Stall torque', '16 kg·cm at 7.4V'],
      ['Speed, no load', '86 RPM at 7.4V (0.116 s per 60°)'],
      ['Gear ratio', '1:191'],
      ['Stall current', '3.8 A'],
    ],
    datasheet: { label: "Maker's datasheet (PDF)", url: 'https://akizukidenshi.com/goodsaffix/ST-3215-C044%20SEPC.pdf' },
  },
  {
    label: '7.4V fast',
    price: servoPrices.v7fast,
    sku: 'NR-ST3215-7V-147',
    brand: 'Feetech',
    note: '14.4 kg·cm with 1:147 gears. The fastest 7.4V one and the easiest to turn by hand. Used in SO-101 leader arms.',
    images: PHOTOS_7V4,
    specs: [
      ['Model', 'STS3215 (ST-3215-C046)'],
      ['Supply voltage', '5 to 8.4V'],
      ['Stall torque', '14.4 kg·cm at 7.4V'],
      ['Speed, no load', '106 RPM at 7.4V (0.094 s per 60°)'],
      ['Gear ratio', '1:147'],
      ['Stall current', '3.3 A'],
    ],
    datasheet: { label: "Maker's datasheet (PDF)", url: 'https://files.seeedstudio.com/products/Feetech/101090142_Feetech_ST-3215-C046_Datasheet.pdf' },
  },
  {
    label: '12V fast',
    price: servoPrices.v12fast,
    sku: 'NR-ST3215-12V-HS',
    brand: 'Waveshare',
    note: '20 kg·cm and more than twice the speed of the strong one. For walking robots and wheels.',
    images: st3215Photos('hs-front', 'hs-horn', 'hs-back', 'hs-connectors'),
    specs: [
      ['Model', 'ST3215-HS'],
      ['Supply voltage', '6 to 12.6V, made for 12V'],
      ['Stall torque', '20 kg·cm at 12V'],
      ['Speed, no load', '106 RPM at 12V (0.094 s per 60°)'],
      ['Stall current', '2.4 A'],
    ],
    datasheet: { label: "Maker's technical page", url: 'https://www.waveshare.com/wiki/ST3215-HS_Servo_Motor' },
  },
  {
    label: '12V strong',
    price: servoPrices.v12,
    sku: 'NR-ST3215-12V',
    availability: 'in_stock',
    brand: 'Waveshare',
    note: '30 kg·cm. The strongest one, for follower arms and joints that lift. 1:345 gears.',
    images: st3215Photos('st3215-front', 'st3215-horn', 'st3215-back', 'st3215-inside'),
    specs: [
      ['Model', 'ST3215 (Feetech ST-3215-C018 / C047)'],
      ['Supply voltage', '6 to 12.6V, made for 12V'],
      ['Stall torque', '30 kg·cm at 12V'],
      ['Speed, no load', '45 RPM at 12V (0.222 s per 60°)'],
      ['Gear ratio', '1:345'],
      ['Stall current', '2.7 A'],
    ],
    datasheet: { label: "Maker's datasheet (PDF)", url: 'https://files.seeedstudio.com/products/Feetech/108090003_FEETECH_ST-3215-C047-Datasheet.pdf' },
  },
]

/** Last spec rows of every TETROBOT V1.0 product. */
const V1_SPECS = [
  ['Warranty', `${store.kitWarrantyMonths} months on motors and electronics`],
  ['Age', `${store.kitMinAge} and above. Lab equipment, not a toy`],
] as const

const NEEDS_MASTER_BOX = ['Needs', 'A Tetrobot V1.0 Master Box, which powers and controls it. Every kit has one'] as const

/** Said the same way on every kit page. */
const JOIN_TEXT =
  'You join the parts by hand. Every part has the same connector face, so any part fits any other part. Power and data pass through the connectors, so there are no wires to plug.'
const APP_TEXT =
  'Switch the Master Box on, join its Wi-Fi and open the free Tetrobot app on a Windows computer or an Android phone or tablet. The app shows the shape you built, gives every joint its own slider, and plays saved poses back as a motion.'

/** What every kit product shares; all of it from prices.ts. */
const kitBase = (k: Kit) => ({
  slug: k.slug,
  name: k.name,
  searchName: `${k.name}: Modular Robot Kit`,
  brand: 'Nischay Robotics',
  category: 'kits' as const,
  kit: k.id,
  shareImage: `/share/${k.id}.jpg`,
  sku: k.sku,
  price: k.price,
  checkout: { type: 'whatsapp' as const },
  ...(k.madeToOrder && { stockNote: k.madeToOrder }),
  inBox: [...kitContents(k), 'Manual: connecting parts, Wi-Fi setup and first steps'],
  countryOfOrigin: 'India',
})

const kitSpecs = (k: Kit): (readonly [string, string])[] => [
  ['Version', 'Tetrobot V1.0, joined by hand'],
  ['In the kit', kitContentsText(k)],
  ['Can it drive?', canDrive(k) ? `Yes, on ${countText('wheel', k.contents.wheel)}` : (k.notIncluded ?? 'No')],
  ['Controller', 'ESP32-C3 on the Master Box’s own PCB'],
  ['Connection', 'Wi-Fi, from the Tetrobot app'],
  ['Power', 'Rechargeable battery in the Master Box'],
  ['Master Box faces', '4 connectors, one on each side'],
  ['Modules', '2 degrees of freedom each — twist and bend (2 × ST3215 serial bus servos)'],
  ['Module types', 'Cylinder: 2 connector faces. Cuboid: 4 connector faces, so parts join on any of its 4 sides'],
  ['Joint range', 'Bend: half a turn (180°). Twist: a full turn (360°)'],
  ['Connector', 'Identical universal faces; join by hand; power and data pass through'],
  ['App', 'Tetrobot app for Windows and Android (no iPhone or iPad app)'],
  ['Programming', 'Open — program any shape the way you want'],
  ...V1_SPECS,
]

const SO101_ASSEMBLED_PROMISES = [
  'Assembled, motor numbers set and tested in LeRobot — we send you the test video before dispatch',
  'Setup call and WhatsApp support from our Bengaluru team',
  `${store.armWarrantyMonths}-month warranty on servos and electronics`,
  `On backorder: delivered within ${store.shipping.backorder.days} days, printed in any colour you choose`,
] as const

const SO101_DIY_PROMISES = [
  'Build help on WhatsApp from our Bengaluru team',
  `On backorder: delivered within ${store.shipping.backorder.days} days, printed in any colour you choose`,
] as const

const SO101_SPECS = [
  ['Degrees of freedom', '6 per arm — 5 joints plus the gripper'],
  ['Servos', 'STS3215 serial bus servos, 7.4V or 12V, 6 per arm'],
  ['Warranty', `${store.armWarrantyMonths} months on servos and electronics`],
  ['Connection', 'USB to your computer through a bus servo driver board'],
  ['Table clamps', 'Not included'],
  ['Software', 'Hugging Face LeRobot (Python, open source)'],
  ['Condition', 'Assembled, motor numbers set and tested before dispatch'],
  ['Colour', 'Any colour — tell us when you order'],
  ['Design', 'Open-source SO-101 by TheRobotStudio & Hugging Face (Apache-2.0)'],
] as const

export const catalog: readonly CatalogItem[] = [
  /* -- TETROBOT V1.0 — joined by hand, on sale now ---------------------------
     Prices and kit contents: prices.ts. The Master Box holds the ESP32-C3
     controller and battery. Every module is 2-DOF (twist + bend, 2 × ST3215).
     Any module joins any module, the Master Box or a tool tip, by hand; power
     and data pass through.                                                   */
  {
    ...kitBase(kits.large),
    availability: 'in_stock',
    images: [
      v1('rover-gripper-camera.jpg'),
      r('2027/kit-large-box.jpg'),
      r('2027/rover-arm-large-kit.jpg'),
      v1('rover-gripper.jpg'),
      r('2027/kit-large-box-top.jpg'),
      r('2027/kit-large-parts.jpg'),
      v1('rover-camera-side.jpg'),
      v1('rover-four-wheel.jpg'),
      v1('rover-long-gripper.jpg'),
      v1('rover-camera-front.jpg'),
      '/products/tetrobot-lock/arm-gripper.jpg',
      r('2027/rover-large-kit.jpg'),
      r('2027/four-wheel-rover.jpg'),
    ],
    short: `${kits.large.line} ${kitContentsText(kits.large)}. Join the parts by hand into a rover, an arm, a desk lamp or your own shape.`,
    description: [
      `Tetrobot Kit V1.0 Large is the main TETROBOT kit. In the box: ${kitContentsText(kits.large)}.`,
      'Four Mecanum Wheel Tips make it drive. The Gripper Tip picks things up. The Camera & Light Tip lets it see. Take the parts off and the same kit becomes an arm or a desk lamp.',
      JOIN_TEXT,
      APP_TEXT,
    ],
    highlights: [
      'Drives on four Mecanum Wheel Tips',
      'Picks things up with the Gripper Tip',
      'Sees with the Camera & Light Tip (ESP32-CAM and 16 colour LEDs)',
      `${moduleCount(kits.large)} modules, each one bends and twists`,
      'Join by hand, no wiring. Rebuild it any time',
      'Free app for Windows and Android',
    ],
    specs: kitSpecs(kits.large),
    featured: true,
  },
  {
    ...kitBase(kits.mega),
    availability: 'made_to_order',
    // No photo of the whole Mega kit exists yet, so the render of its box comes first. Put the real one before it when it does.
    images: [
      r('2027/kit-mega-box.jpg'),
      v1('rover-gripper-camera.jpg'),
      r('2027/mega-two-arm-rover.jpg'),
      r('2027/kit-mega-box-top.jpg'),
      r('2027/kit-mega-parts.jpg'),
      r('2027/mega-two-arm-rover-side.jpg'),
      v1('rover-gripper.jpg'),
      v1('rover-camera-side.jpg'),
      v1('rover-four-wheel.jpg'),
    ],
    short: `${kits.mega.line} ${kitContentsText(kits.mega)}. ${kits.mega.madeToOrder}`,
    description: [
      `Tetrobot Kit V1.0 Mega is the biggest TETROBOT kit. In the box: ${kitContentsText(kits.mega)}.`,
      `It has ${moduleCount(kits.mega)} modules, ${kits.mega.contents.wheel} Mecanum Wheel Tips and ${kits.mega.contents.gripper} Gripper Tips, so a lab or a team can build longer arms, wider rovers and shapes with two grippers.`,
      JOIN_TEXT,
      APP_TEXT,
    ],
    highlights: [
      `${moduleCount(kits.mega)} modules: ${countText('cuboid', kits.mega.contents.cuboid)} and ${countText('cylinder', kits.mega.contents.cylinder)}`,
      `${countText('wheel', kits.mega.contents.wheel)}, so it drives`,
      `${countText('gripper', kits.mega.contents.gripper)}`,
      'Sees with the Camera & Light Tip (ESP32-CAM and 16 colour LEDs)',
      'Join by hand, no wiring. Rebuild it any time',
      'Free app for Windows and Android',
    ],
    specs: kitSpecs(kits.mega),
    featured: true,
  },
  {
    ...kitBase(kits.small),
    availability: 'in_stock',
    // The box render comes first: every arm photo shows 2 Cylinder Modules, and this kit has 1.
    images: [
      r('2027/kit-small-box.jpg'),
      '/products/tetrobot-lock/arm-gripper.jpg',
      r('2027/arm-small-kit.jpg'),
      r('2027/lamp-small-kit.jpg'),
      r('2027/kit-small-box-top.jpg'),
      r('2027/kit-small-parts.jpg'),
      '/products/tetrobot-lock/arm-reach.jpg',
      '/products/tetrobot-lock/tower-head.jpg',
      v1('camera-light-tip.jpg'),
      r('2027/gripper-tip-open.jpg'),
      v1('master-box.jpg'),
    ],
    short: `${kits.small.line} ${kitContentsText(kits.small)}. ${kits.small.notIncluded}`,
    description: [
      `Tetrobot Kit V1.0 Small is the starter kit. In the box: ${kitContentsText(kits.small)}.`,
      `Put the Gripper Tip on the end and it is an arm. Swap it for the Camera & Light Tip and it is a camera lamp. ${kits.small.notIncluded}`,
      JOIN_TEXT,
      APP_TEXT,
    ],
    highlights: [
      'Build an arm that picks things up',
      'Build a camera lamp that you aim from the app',
      `${moduleCount(kits.small)} modules, each one bends and twists`,
      'Join by hand, no wiring. Rebuild it any time',
      'Free app for Windows and Android',
      'Add wheels and more modules later',
    ],
    specs: kitSpecs(kits.small),
    featured: true,
  },
  {
    slug: parts.cuboid.slug,
    name: 'Tetrobot V1.0 Cuboid Module — 2-DOF, 4 Connectors',
    brand: 'Nischay Robotics',
    category: 'modules',
    part: 'cuboid',
    sku: parts.cuboid.sku,
    price: parts.cuboid.price,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: [
      v1('cuboid-module.jpg'),
      r('2027/cuboid-module-front.jpg'),
      r('2027/cuboid-module-bent.jpg'),
      r('2027/cuboid-module-back.jpg'),
      v1('rover-camera-front.jpg'),
    ],
    short: 'An extra Cuboid Module: 2-DOF (twist + bend, two ST3215 servos) with 4 connector faces, so parts join on any of its 4 sides. For shapes that branch out.',
    description: [
      'The Cuboid Module adds two degrees of freedom — twist and bend, from two ST3215 serial bus servos — and four connector faces. Parts can join on any of its four sides, so one module can carry a leg on each side, a pair of wheels or a second arm: shapes that branch out instead of just growing longer.',
      'It joins by hand onto the Master Box, other modules and tool tips, and every V1.0 module fits every other V1.0 part.',
    ],
    highlights: ['2 degrees of freedom — twist and bend', '4 connector faces: parts join on any of its 4 sides', 'Builds shapes that branch out — legs, wheels, extra arms', 'Power and signal pass through the connector'],
    specs: [
      ['Version', 'Tetrobot V1.0'],
      ['Type', 'Cuboid Module'],
      ['Degrees of freedom', '2 — twist and bend'],
      ['Servos', '2 × ST3215 serial bus servos'],
      ['Connector faces', '4, one on each side'],
      ['Connector', 'Identical universal faces; join by hand; power and data pass through'],
      NEEDS_MASTER_BOX,
      ...V1_SPECS,
    ],
    inBox: ['1 × Tetrobot V1.0 Cuboid Module (2-DOF)'],
    countryOfOrigin: 'India',
  },
  {
    // Kept the original slug (/shop/tetrobot-v1-module) so existing links still work.
    slug: parts.cylinder.slug,
    name: 'Tetrobot V1.0 Cylinder Module — 2-DOF, 2 Connectors',
    brand: 'Nischay Robotics',
    category: 'modules',
    part: 'cylinder',
    sku: parts.cylinder.sku,
    price: parts.cylinder.price,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: [
      '/products/tetrobot-lock/module-single.jpg',
      r('2027/cylinder-module-front.jpg'),
      r('2027/cylinder-module-bent.jpg'),
      r('2027/cylinder-module-back.jpg'),
    ],
    short: 'An extra Cylinder Module: 2-DOF (twist + bend, two ST3215 servos) with 2 connector faces. More reach, more legs, taller shapes.',
    description: [
      'The Cylinder Module adds two degrees of freedom — twist and bend, from two ST3215 serial bus servos — to your robot. It has two connector faces, so it joins into a chain: onto the Master Box, another module or a tool tip. Use it to make a longer arm, more legs or a taller tower, and take it off again just as easily.',
      'Buy as many as your build needs. Every V1.0 module fits every other V1.0 part. Need a part that branches out to the side? See the Cuboid Module, with four connector faces.',
    ],
    highlights: ['2 degrees of freedom — twist and bend', '2 connector faces: builds chains, arms and legs', 'Joins the Master Box, other modules and tool tips by hand', 'Power and signal pass through the connector'],
    specs: [
      ['Version', 'Tetrobot V1.0'],
      ['Type', 'Cylinder Module'],
      ['Degrees of freedom', '2 — twist and bend'],
      ['Servos', '2 × ST3215 serial bus servos'],
      ['Connector faces', '2'],
      ['Connector', 'Identical universal faces; join by hand; power and data pass through'],
      NEEDS_MASTER_BOX,
      ...V1_SPECS,
    ],
    inBox: ['1 × Tetrobot V1.0 Cylinder Module (2-DOF)'],
    countryOfOrigin: 'India',
  },
  {
    slug: parts.masterBox.slug,
    name: 'Tetrobot V1.0 Master Box — Controller and Battery',
    brand: 'Nischay Robotics',
    category: 'modules',
    part: 'masterBox',
    sku: parts.masterBox.sku,
    price: parts.masterBox.price,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: [
      v1('master-box.jpg'),
      r('2027/master-box-front.jpg'),
      r('2027/master-box-flat.jpg'),
      v1('rover-four-wheel.jpg'),
      r('2027/master-box-back.jpg'),
    ],
    short: 'The brain and the battery of TETROBOT: an ESP32-C3 controller and a rechargeable battery in one box, with a connector on each of its 4 sides.',
    description: [
      'The Master Box is the brain and the battery of every TETROBOT build. It powers and controls every module and tool tip joined to it, over its own Wi-Fi, from the free Tetrobot app.',
      'Every Tetrobot Kit V1.0 already has one. Buy another to run a second robot at the same time, or to start your own set part by part. The Master Box has no moving joints: it needs modules and tool tips to become a robot.',
    ],
    highlights: ['ESP32-C3 controller and rechargeable battery in one box', '4 connector faces, one on each side', 'Its own Wi-Fi and its own ID, so two robots do not mix', 'Powers and controls every part joined to it'],
    specs: [
      ['Version', 'Tetrobot V1.0'],
      ['Controller', 'ESP32-C3 on the Master Box’s own PCB'],
      ['Connection', 'Wi-Fi, from the Tetrobot app'],
      ['Power', 'Rechargeable battery inside'],
      ['Connector faces', '4, one on each side'],
      ['Connector', 'Identical universal faces; join by hand; power and data pass through'],
      ['Fits', 'All Tetrobot V1.0 modules and tool tips'],
      ...V1_SPECS,
    ],
    inBox: ['1 × Tetrobot V1.0 Master Box (controller, battery, unique ID)'],
    countryOfOrigin: 'India',
  },
  {
    slug: parts.wheel.slug,
    name: 'Tetrobot V1.0 Mecanum Wheel Tip — Motor Driven',
    brand: 'Nischay Robotics',
    category: 'accessories',
    part: 'wheel',
    sku: parts.wheel.sku,
    price: parts.wheel.price,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: [
      v1('mecanum-wheel-tip.jpg'),
      r('2027/mecanum-wheel-tip-front.jpg'),
      r('2027/mecanum-wheel-tip-side.jpg'),
      v1('rover-four-wheel.jpg'),
      v1('rover-gripper.jpg'),
      r('2027/mecanum-wheel-tip-standing.jpg'),
    ],
    short: 'A motor-driven mecanum wheel that joins your robot so it can drive. Make a car, a rover, or anything that rolls. Sold one by one.',
    description: [
      'The Mecanum Wheel Tip is a mecanum wheel with its own motor. It joins a module or the Master Box like any other part, taking power and signal through the connector. Add wheels and your robot drives: build a car, a rover or a rolling shape of your own, and program how it moves.',
      'The price is for one wheel. A four-wheel rover needs four.',
    ],
    highlights: ['Motor-driven mecanum wheel', 'Joins by hand like a module — no wiring', 'Make cars, rovers and rolling robots'],
    specs: [['Version', 'Tetrobot V1.0'], ['Wheel', 'Mecanum'], ['Drive', 'Built-in motor'], ['Sold as', '1 wheel'], ['Fits', 'Tetrobot V1.0 Master Box and modules'], ...V1_SPECS],
    inBox: ['1 × Mecanum Wheel Tip'],
    countryOfOrigin: 'India',
  },
  {
    slug: parts.gripper.slug,
    name: 'Tetrobot V1.0 Gripper Tip',
    brand: 'Nischay Robotics',
    category: 'accessories',
    part: 'gripper',
    sku: parts.gripper.sku,
    price: parts.gripper.price,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    // A render first: the gripper now has green flexible fingers, and the real photos still show the earlier straight white ones. Put a new photo first when there is one.
    images: [
      r('2027/gripper-tip-open.jpg'),
      r('2027/gripper-tip-top.jpg'),
      r('2027/gripper-tip-closed.jpg'),
      v1('gripper-tip.jpg'),
      v1('rover-gripper.jpg'),
    ],
    short: 'A gripper that joins the end of your robot so it can pick things up. It turns any chain of modules into an arm.',
    description: [
      'The Gripper Tip joins the end of your robot like any other part, taking power and signal through the connector. Put it on the end of a chain of modules and the build becomes a robot arm that picks things up.',
      'It has two green flexible fingers. The photos on this page show an earlier version with straight white fingers.',
      `Gripper Tips in the kits: Small ${kits.small.contents.gripper}, Large ${kits.large.contents.gripper}, Mega ${kits.mega.contents.gripper}. Buy another to give your robot a second hand.`,
    ],
    highlights: ['Turns the end of a build into a hand', 'Two flexible fingers', 'Joins by hand like a module — no wiring', 'Make arms, pick-and-place builds and more'],
    specs: [['Version', 'Tetrobot V1.0'], ['Fits', 'Tetrobot V1.0 Master Box and modules'], ...V1_SPECS],
    inBox: ['1 × Gripper Tip'],
    countryOfOrigin: 'India',
  },
  {
    slug: parts.camera.slug,
    name: 'Tetrobot V1.0 Camera & Light Tip — ESP32-CAM + 16 Colour LEDs',
    brand: 'Nischay Robotics',
    category: 'accessories',
    part: 'camera',
    sku: parts.camera.sku,
    price: parts.camera.price,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: [
      v1('camera-light-tip.jpg'),
      r('2027/camera-light-tip-front.jpg'),
      r('2027/camera-light-tip-on.jpg'),
      v1('rover-camera-side.jpg'),
      r('2027/camera-light-tip-side.jpg'),
    ],
    short: 'An ESP32-CAM camera and 16 colour LEDs in one tip: your robot can see, and it also works as a desk light.',
    description: [
      'The Camera & Light Tip joins the end of your robot like any other part. It carries an ESP32-CAM camera and 16 colour LEDs, so the robot can see where it points and light it up.',
      'Build a tall shape and it becomes an adjustable desk light that points where you want.',
    ],
    highlights: ['ESP32-CAM camera', '16 colour LEDs', 'Also works as an adjustable desk light'],
    specs: [['Version', 'Tetrobot V1.0'], ['Camera', 'ESP32-CAM'], ['Light', '16 colour (RGB) LEDs'], ['Fits', 'Tetrobot V1.0 Master Box and modules'], ...V1_SPECS],
    inBox: ['1 × Camera & Light Tip (ESP32-CAM + 16 colour LEDs)'],
    countryOfOrigin: 'India',
  },

  {
    slug: 'custom-tool-tips',
    name: 'Custom Tool Tips',
    brand: 'Nischay Robotics',
    category: 'accessories',
    sku: 'NR-TIP-CUSTOM',
    price: null,
    availability: 'made_to_order',
    checkout: { type: 'whatsapp' },
    images: [r('2027/custom-tool-tip-base.jpg')],
    short: 'End effectors designed for your task — longer fingers, prismatic fingers, crab-style opening and more.',
    description: [
      'Tell us what the robot has to hold or do, and we design, print and test a tip for it. Send a photo or the size of the object on WhatsApp and you get a quote, usually within a day.',
    ],
    highlights: [
      'Longer fingers — for reach into boxes and bins',
      'Prismatic fingers — parallel jaws that slide straight together',
      'Dual crab-style opening — two pairs of jaws',
      'Candy fingers',
      'Your own idea — send a sketch',
    ],
    specs: [['Made', 'To order, to your spec'], ['Price', 'Quoted per design']],
    inBox: ['Your custom tip, tested before dispatch'],
    countryOfOrigin: 'India',
    anyColour: true,
  },

  /* -- SO-101 robot arms --------------------------------------------------- */
  {
    slug: 'so101-leader-follower-kit',
    name: 'SO-101 Robot Arm Kit — Leader + Follower',
    searchName: 'LeRobot SO-101 Robot Arm Kit — Leader + Follower, Assembled',
    seeAlso: SO101_SEE_ALSO,
    brand: 'Nischay Robotics',
    category: 'arms',
    sku: 'NR-SO101-LF',
    price: so101Prices.leaderFollower.v7,
    variants: so101Voltage('NR-SO101-LF', so101Prices.leaderFollower),
    variantLabel: 'Servo voltage',
    availability: 'backorder',
    datasheet: SO101_DATASHEET,
    checkout: { type: 'whatsapp' },
    images: ['/products/so101/SO101_Follower.webp', '/products/so101/SO101_Leader.webp'],
    short: 'The open-source LeRobot arm pair, assembled, with motor numbers set and tested: move the leader by hand, the follower copies it.',
    description: [
      'SO-101 is the robot arm the LeRobot community learns on. The leader arm has a handle and is moved by hand; the follower arm copies every motion in real time. Use the pair to teleoperate, record demonstrations, and train an imitation-learning policy that then runs the follower by itself.',
      'Both arms arrive assembled, with motor numbers set, and tested together in Bengaluru, so you skip the build and the servo setup and go straight to the LeRobot tutorials.',
      SO101_CREDIT,
    ],
    highlights: [
      'Teleoperate by hand — the follower mirrors the leader live',
      'Record datasets and train policies with Hugging Face LeRobot',
      ...SO101_ASSEMBLED_PROMISES,
    ],
    specs: [['Arms', 'Leader (hand-guided) + follower'], ...SO101_SPECS],
    inBox: [
      'SO-101 leader arm, assembled, motor numbers set and tested',
      'SO-101 follower arm, assembled, motor numbers set and tested',
      'Bus servo driver board for each arm',
      'Power supply and USB cable for each arm',
      'Setup guide for LeRobot',
    ],
    countryOfOrigin: 'India',
    anyColour: true,
    featured: true,
  },
  {
    slug: 'so101-follower-arm',
    name: 'SO-101 Follower Arm',
    searchName: 'LeRobot SO-101 Follower Arm, Assembled',
    seeAlso: SO101_SEE_ALSO,
    brand: 'Nischay Robotics',
    category: 'arms',
    sku: 'NR-SO101-F',
    price: so101Prices.follower.v7,
    variants: so101Voltage('NR-SO101-F', so101Prices.follower),
    variantLabel: 'Servo voltage',
    availability: 'backorder',
    datasheet: SO101_DATASHEET,
    checkout: { type: 'whatsapp' },
    images: ['/products/so101/SO101_Follower.webp'],
    short: 'The SO-101 working arm on its own, assembled, with motor numbers set and tested — for code, AI policies, or a leader you already own.',
    description: [
      'The follower is the SO-101 arm that does the work: six servos, a gripper, and a USB connection to your computer. Drive it from Python, from a trained LeRobot policy, or from a leader arm you already have.',
      'It arrives assembled, with motor numbers set, and tested in Bengaluru.',
      SO101_CREDIT,
    ],
    highlights: [
      'Runs LeRobot policies and your own Python code',
      'Pairs with any SO-100 / SO-101 leader arm',
      ...SO101_ASSEMBLED_PROMISES,
    ],
    specs: [['Arms', 'Follower only'], ...SO101_SPECS],
    inBox: [
      'SO-101 follower arm, assembled, motor numbers set and tested',
      'Bus servo driver board',
      'Power supply and USB cable',
      'Setup guide for LeRobot',
    ],
    countryOfOrigin: 'India',
    anyColour: true,
  },

  {
    slug: 'so101-diy-kit-leader-follower',
    name: 'SO-101 DIY Kit — Leader + Follower (Unassembled)',
    searchName: 'LeRobot SO-101 DIY Kit — Leader + Follower',
    seeAlso: SO101_SEE_ALSO,
    brand: 'Nischay Robotics',
    category: 'arms',
    sku: 'NR-SO101-LF-DIY',
    price: so101Prices.diyLeaderFollower.v7,
    variants: so101Voltage('NR-SO101-LF-DIY', so101Prices.diyLeaderFollower),
    variantLabel: 'Servo voltage',
    availability: 'backorder',
    datasheet: SO101_DATASHEET,
    checkout: { type: 'whatsapp' },
    images: ['/products/so101/SO101_Follower.webp', '/products/so101/SO101_Leader.webp'],
    short: 'Every part for both SO-101 arms — printed parts, servos, driver boards and screws. You build it; we pre-check the parts.',
    description: [
      'Build the SO-101 leader and follower yourself and learn every joint on the way. The kit has everything the official build guide asks for, so you can follow the LeRobot assembly tutorial step by step.',
      'Printed parts come cleaned and test-fitted, and every servo is checked before it ships. Photos show the arms once assembled.',
      SO101_CREDIT,
    ],
    highlights: [
      'Complete parts set for leader and follower',
      'Printed parts cleaned and test-fitted; servos checked',
      'Follow the open LeRobot assembly guide',
      ...SO101_DIY_PROMISES,
    ],
    specs: [['Arms', 'Leader + follower, unassembled'], ['Assembly', 'By you — about an evening per arm'], ...SO101_SPECS.filter(([k]) => k !== 'Condition' && k !== 'Warranty')],
    inBox: [
      'Printed parts for the leader and follower arms',
      '12 × serial bus servos (6 per arm), 7.4V or 12V as ordered',
      'Bus servo driver board for each arm',
      'Power supply and USB cable for each arm',
      'All screws and fasteners',
      'Link to the step-by-step assembly guide',
    ],
    countryOfOrigin: 'India',
    anyColour: true,
  },
  {
    slug: 'so101-diy-kit-follower',
    name: 'SO-101 DIY Kit — Follower Arm (Unassembled)',
    searchName: 'LeRobot SO-101 DIY Kit — Follower Arm',
    seeAlso: SO101_SEE_ALSO,
    brand: 'Nischay Robotics',
    category: 'arms',
    sku: 'NR-SO101-F-DIY',
    price: so101Prices.diyFollower.v7,
    variants: so101Voltage('NR-SO101-F-DIY', so101Prices.diyFollower),
    variantLabel: 'Servo voltage',
    availability: 'backorder',
    datasheet: SO101_DATASHEET,
    checkout: { type: 'whatsapp' },
    images: ['/products/so101/SO101_Follower.webp'],
    short: 'Every part for one SO-101 follower arm — printed parts, 6 servos, driver board and screws. You build it.',
    description: [
      'The parts for the SO-101 working arm, ready to assemble with the LeRobot build guide. Pair it with a leader arm, or drive it from your own code and trained policies.',
      'Printed parts come cleaned and test-fitted, and every servo is checked before it ships. Photos show the arm once assembled.',
      SO101_CREDIT,
    ],
    highlights: [
      'Complete parts set for one follower arm',
      'Printed parts cleaned and test-fitted; servos checked',
      'Follow the open LeRobot assembly guide',
      ...SO101_DIY_PROMISES,
    ],
    specs: [['Arms', 'Follower only, unassembled'], ['Assembly', 'By you — about an evening'], ...SO101_SPECS.filter(([k]) => k !== 'Condition' && k !== 'Warranty')],
    inBox: [
      'Printed parts for the follower arm',
      '6 × serial bus servos, 7.4V or 12V as ordered',
      'Bus servo driver board',
      'Power supply and USB cable',
      'All screws and fasteners',
      'Link to the step-by-step assembly guide',
    ],
    countryOfOrigin: 'India',
    anyColour: true,
  },
  {
    slug: 'so101-printed-parts-leader-follower',
    name: 'SO-101 3D-Printed Parts — Leader + Follower Set',
    seeAlso: SO101_PARTS_SEE_ALSO,
    brand: 'Nischay Robotics',
    category: 'arms',
    sku: 'NR-SO101-PRINT-LF',
    price: so101Prices.printedPair,
    availability: 'backorder',
    datasheet: SO101_DATASHEET,
    checkout: { type: 'whatsapp' },
    images: ['/products/so101/SO101_Leader.webp', '/products/so101/SO101_Follower.webp'],
    short: 'All printed parts for both SO-101 arms, in PLA+ or PETG and your colour — cleaned and test-fitted. Bring your own servos.',
    description: [
      'Every 3D-printed part for the SO-101 leader and follower arms, printed in PLA+ or PETG in the colour you choose. Supports removed, holes cleaned and parts test-fitted, so assembly goes smoothly.',
      'Printed parts only: servos, driver boards and screws are not included. Need servos too? Add the ST3215 servos, or take the DIY kit instead. Photos show the arms once assembled.',
      SO101_CREDIT,
    ],
    highlights: [
      'Complete printed set for leader and follower',
      'PLA+ or PETG, any colour',
      'Supports removed, holes cleaned, test-fitted',
    ],
    specs: [
      ['Material', 'PLA+ or PETG'],
      ['Colour', 'Any colour — tell us when you order'],
      ['Includes', 'Printed parts only'],
      ['Design', 'Open-source SO-101 by TheRobotStudio & Hugging Face (Apache-2.0)'],
    ],
    inBox: ['Printed parts for the SO-101 leader arm', 'Printed parts for the SO-101 follower arm'],
    countryOfOrigin: 'India',
    anyColour: true,
  },
  {
    slug: 'so101-printed-parts-single-arm',
    name: 'SO-101 3D-Printed Parts — One Arm',
    seeAlso: SO101_PARTS_SEE_ALSO,
    brand: 'Nischay Robotics',
    category: 'arms',
    sku: 'NR-SO101-PRINT-1',
    price: so101Prices.printedSingle,
    availability: 'backorder',
    datasheet: SO101_DATASHEET,
    checkout: { type: 'whatsapp' },
    images: ['/products/so101/SO101_Follower.webp', '/products/so101/SO101_Leader.webp'],
    short: 'Printed parts for one SO-101 arm — leader or follower, your choice — in PLA+ or PETG and your colour.',
    description: [
      'All 3D-printed parts for one SO-101 arm. Tell us leader or follower when you order. Printed in PLA+ or PETG in the colour you choose, with supports removed and parts test-fitted.',
      'Printed parts only: servos, driver boards and screws are not included. Photos show the arms once assembled.',
      SO101_CREDIT,
    ],
    highlights: ['Leader or follower — you choose', 'PLA+ or PETG, any colour', 'Supports removed, holes cleaned, test-fitted'],
    specs: [
      ['Arm', 'Leader or follower — tell us when you order'],
      ['Material', 'PLA+ or PETG'],
      ['Colour', 'Any colour — tell us when you order'],
      ['Includes', 'Printed parts only'],
      ['Design', 'Open-source SO-101 by TheRobotStudio & Hugging Face (Apache-2.0)'],
    ],
    inBox: ['Printed parts for one SO-101 arm (leader or follower)'],
    countryOfOrigin: 'India',
    anyColour: true,
  },
  {
    slug: 'feetech-st3215-servo-12v-30kg',
    name: 'Waveshare / Feetech ST3215 Serial Bus Servo — 12V and 7.4V',
    searchName: 'ST3215 Serial Bus Servo Motor (Feetech STS3215, Waveshare) — 12V and 7.4V',
    seeAlso: [
      { to: '/shop#so101', label: 'LeRobot SO-101 arms and kits that use this servo' },
      { to: wires.path, label: 'Servo cables in any length' },
      { to: '/blog/st3215-servo-setup', label: 'ST3215 servo setup guide' },
    ],
    brand: 'Feetech',
    category: 'components',
    sku: 'NR-ST3215-7V',
    price: servoPrices.v7,
    variants: st3215Versions,
    variantLabel: 'Version',
    // The four versions added on 2027-01-02 are on backorder; only 12V strong is in stock.
    availability: 'backorder',
    checkout: { type: 'whatsapp' },
    images: PHOTOS_7V4,
    short: 'The smart servo used in SO-100 and SO-101 robot arms. It turns a full circle and reports its position, speed and load. In 12V and 7.4V versions.',
    description: [
      'The ST3215 is a serial bus servo. Many servos share one 3-wire cable: each has its own ID, and your controller can move each one and read back its position, speed, load, voltage and temperature. A magnetic sensor measures the angle over the full circle in 4,096 steps, without a contact that wears out.',
      'It works in two ways: as a servo that goes to an exact angle, or as a motor that keeps turning. It has an output shaft on one side and a free-turning one on the other, so a joint can be held from both sides.',
      'Which version to take: 12V gives the most torque and is the one for arms that lift. 7.4V runs from a 2-cell battery. In the same size, a lower gear ratio turns faster and is easier to move by hand, but holds less. That is why many SO-101 leader arms mix the three 7.4V versions.',
      'Feetech makes this servo and Waveshare sells it under its own label. Every servo is checked before it ships.',
    ],
    highlights: [
      'Position, speed, load, voltage and temperature feedback',
      'Full-circle magnetic sensor, 4,096 steps (0.088° each)',
      'Up to 253 servos on one bus, each with its own ID',
      'Servo mode or continuous motor mode',
      'Used in SO-100 / SO-101 arms and supported by LeRobot',
    ],
    specs: [
      ['Angle sensor', '12-bit magnetic, 360°, 4,096 steps'],
      ['Interface', 'Half-duplex TTL serial bus, 38,400 bps to 1 Mbps'],
      ['Feedback', 'Position, speed, load, voltage, temperature'],
      ['Size', '45.2 × 24.7 × 35 mm'],
      ['Gears', 'Metal'],
      ['Output shaft', '25 teeth, 5.9 mm'],
    ],
    inBox: ['1 × ST3215 servo in the version you choose', 'Horn, screws and bus cable'],
    countryOfOrigin: 'China',
  },

  /* -- Self-reconfiguring R&D line — PRE-ORDER / waitlist only, not TETROBOT V1 (prices in prices.ts) */
  {
    slug: 'tetrobot-module',
    name: 'Tetrobot Self-Reconfiguring Module — Pre-order (R&D)',
    brand: 'Nischay Robotics',
    category: 'rnd',
    sku: 'NR-MODULE',
    price: module_.inr,
    availability: 'preorder',
    checkout: { type: 'waitlist', product: 'module' },
    images: ['/visuals/cfg-15.jpg', '/visuals/cfg-17.jpg', '/visuals/cfg-06.jpg'],
    short: module_.tagline,
    description: [module_.summary],
    highlights: module_.bestFor,
    specs: [['Status', module_.statusLabel], ...tetrobotSpecs],
    inBox: module_.includes,
    countryOfOrigin: 'India',
  },
  {
    slug: 'tetrobot-kit',
    name: 'Tetrobot Self-Reconfiguring Kit, 3 Modules — Pre-order (R&D)',
    brand: 'Nischay Robotics',
    category: 'rnd',
    sku: 'NR-KIT3',
    price: kit.inr,
    availability: 'preorder',
    checkout: { type: 'waitlist', product: 'kit' },
    images: ['/visuals/cfg-09.jpg', '/visuals/cfg-18.jpg', '/visuals/cfg-14.jpg', '/visuals/cfg-05.jpg'],
    short: kit.tagline,
    description: [kit.summary],
    highlights: kit.bestFor,
    specs: [['Modules', '3'], ['Status', kit.statusLabel], ...tetrobotSpecs],
    inBox: kit.includes,
    countryOfOrigin: 'India',
  },

  /* EXAMPLE — copy this block (without the comment marks) to add a product.
  {
    slug: 'mg996r-servo-motor',
    name: 'MG996R Metal Gear Servo Motor',
    brand: 'TowerPro',
    category: 'components',
    sku: 'NR-MG996R',
    price: 349,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: ['/products/mg996r-servo-motor/1.jpg', '/products/mg996r-servo-motor/2.jpg'],
    short: 'High-torque metal-gear servo for arms, legs and grippers.',
    description: ['Paragraph one.', 'Paragraph two.'],
    highlights: ['Metal gears', '11 kg·cm at 6 V', 'Standard 3-pin connector'],
    specs: [['Torque', '11 kg·cm @ 6 V'], ['Weight', '55 g'], ['Voltage', '4.8–7.2 V']],
    inBox: ['1 × servo', 'Horn set', 'Screws'],
    countryOfOrigin: 'China',
    mpn: 'MG996R',
  },
  */
]

/** What visitors see: everything that isn't a draft. */
export const listed = catalog.filter((p) => !p.draft)

export const findProduct = (slug: string) => listed.find((p) => p.slug === slug)

/**
 * Guides, downloads and answers for a product page: the same block on every
 * page, filled by the KIND of product, never by one product. Only pages that
 * exist on this site.
 */
const TETROBOT_HELP = [
  { to: '/getting-started', label: 'Getting started: from the box to the first move' },
  { to: '/build', label: 'Build guides, step by step' },
  { to: '/how-it-works', label: 'How the parts join and work together' },
  { to: '/software#download', label: 'Download the free Tetrobot app' },
] as const
const HELP: Record<CategoryId, readonly { to: string; label: string }[]> = {
  kits: TETROBOT_HELP,
  modules: TETROBOT_HELP,
  accessories: TETROBOT_HELP,
  arms: [
    { to: '/so101-setup', label: 'SO-101 setup guide: from the box to the first move' },
    { to: '/blog/so101-in-india-what-to-buy', label: 'SO-101 in India: what to buy' },
  ],
  components: [],
  rnd: [{ to: '/modules', label: 'About the self-reconfiguring research line' }],
}
export const helpFor = (item: CatalogItem): readonly { to: string; label: string }[] => [...HELP[item.category], { to: '/faq', label: 'Questions and answers' }]


export const productPath = (p: Pick<CatalogItem, 'slug'>) => `/shop/${p.slug}`

export const inr = rupees

/** True when versions have different prices, so the lowest one must be shown with "From". */
export const hasPriceRange = (p: Pick<CatalogItem, 'variants'>) => new Set(p.variants?.map((v) => v.price).filter((n) => n !== null)).size > 1

/** '₹4,999', or 'from ₹29,999' when the product has versions; null when there is no price. */
export const priceText = (p: Pick<CatalogItem, 'price' | 'variants'>) =>
  p.price === null ? null : hasPriceRange(p) ? `from ${rupees(p.price)}` : rupees(p.price)

/** A product page's title in the browser tab and in search results: name, price, shop. */
export const productTitle = (p: Pick<CatalogItem, 'name' | 'searchName' | 'price' | 'variants'>) => {
  const cost = priceText(p)
  return `${p.searchName ?? p.name}${cost ? ` — ${cost}` : ''} | Nischay Robotics`
}

/** A product page's search-result description. Pre-orders never claim to ship. */
export const metaDescription = (p: CatalogItem) => {
  const cost = priceText(p)
  const priced = cost ? `${cost[0].toUpperCase()}${cost.slice(1)}, ${store.priceNote.toLowerCase()}.` : ''
  if (p.kit) {
    const k = kits[p.kit]
    return `${k.name}: ${kitContentsText(k)}. ${priced} ${k.notIncluded ?? k.madeToOrder ?? k.line}`
  }
  return `${p.short} ${priced} ${p.availability === 'preorder' ? 'Not shipping yet.' : p.availability === 'backorder' ? `On backorder: delivered across India within ${store.shipping.backorder.days} days.` : 'Ships from Bengaluru across India.'}`
}

/** What to call a product's delivery, next to the buy button. */
export const deliveryLineFor = (p: Pick<CatalogItem, 'stockNote' | 'availability'>) => p.stockNote ?? (p.availability === 'backorder' ? backorderLine : deliveryLine)

/**
 * The longest time the site promises for this product, in days from payment.
 * `null` = no fixed time: made to order, a quote, a pre-order, or sold out.
 * The same numbers as deliveryLineFor, so the date and the words cannot disagree.
 */
export const deliveryDaysFor = (p: Pick<CatalogItem, 'stockNote' | 'availability' | 'price'>): number | null =>
  p.stockNote || p.price === null || p.availability === 'preorder' || p.availability === 'out_of_stock' || p.availability === 'made_to_order'
    ? null
    : p.availability === 'backorder'
      ? store.shipping.backorder.days
      : store.shipping.deliveryDays[1]

export const availabilityLabel: Record<Availability, string> = {
  in_stock: 'In stock',
  backorder: 'On backorder',
  out_of_stock: 'Out of stock',
  preorder: 'Pre-order · waitlist',
  made_to_order: 'Made to order',
}

/** Can Google Shopping send shoppers here? Only if it can be bought now, on a real checkout. */
export const isShoppable = (p: CatalogItem) =>
  p.price !== null && p.availability === 'in_stock' && p.checkout.type === 'link'
