// REUSE-CHECKED: catalog|shop|sku|review|rating|merchant -> only `products` in site.ts (2 R&D price cards); this wraps them and adds everything else the shop sells.

/* ============================================================================
   SHOP CATALOG — every product the site sells, and the store's policies.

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
import { renderSrc } from './renders.ts'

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
    /** India only, all states and union territories. */
    country: 'IN',
  },
  /** Warranty on assembled SO-101 arms (servos and electronics), in months from delivery. */
  armWarrantyMonths: 3,
  /** Warranty on TETROBOT V1.0 kits, modules and tool tips (motors and electronics), in months from delivery. */
  kitWarrantyMonths: 6,
  /** TETROBOT is lab equipment for this age and above, not a toy. */
  kitMinAge: 14,
  returns: {
    /** Days after delivery to ask for a return. */
    days: 7,
    /** Who pays return shipping when the item isn't faulty. */
    customerPaysReturnShipping: true,
  },
} as const

const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')

export const SHOP_DESCRIPTION =
  'Buy Tetrobot Kit V1.0, Small or Large — a modular robot that locks into any shape — plus extra 2-DOF modules and tool tips, plus assembled SO-101 robot arms for LeRobot from Nischay Robotics, Bengaluru. Prices include all taxes; delivered across India.'

export const freeShippingLine = `Free shipping on orders over ${rupees(store.shipping.freeAbove)}`
export const deliveryLine = `Delivered anywhere in India in ${store.shipping.deliveryDays.join('–')} days, shipped from Bengaluru`

/* -- Types ----------------------------------------------------------------- */

export type CategoryId = 'arms' | 'modules' | 'kits' | 'components' | 'tools' | 'accessories'

export const categories: Record<CategoryId, { label: string; blurb: string }> = {
  kits: { label: 'Tetrobot kits', blurb: 'Everything needed to build any shape, in one box.' },
  modules: { label: 'Tetrobot modules', blurb: 'Extra modules to make your robot bigger.' },
  accessories: { label: 'Tool tips & accessories', blurb: 'Grippers, wheels, camera & light tips and custom end effectors.' },
  arms: { label: 'Robotic arms', blurb: 'Assembled, calibrated arms ready for teleoperation and AI.' },
  components: { label: 'Components', blurb: 'Motors, boards and parts we use and trust.' },
  tools: { label: 'Tools', blurb: 'For building and repairing robots.' },
}

/**
 * - in_stock       → can be bought now
 * - out_of_stock   → listed, but not buyable right now
 * - preorder       → coming soon; visitors join the waitlist
 * - made_to_order  → built to the customer's spec; price on request
 */
export type Availability = 'in_stock' | 'out_of_stock' | 'preorder' | 'made_to_order'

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
  /** Rupees, including all taxes. */
  price: number
  /** Stock code for this version. Must be unique. */
  sku: string
  /** One line under the buttons: who this version is for. */
  note: string
  /** Spec rows that differ in this version; each replaces the row with the same name. */
  specs?: readonly (readonly [string, string])[]
}

export type CatalogItem = {
  /** URL name: /shop/<slug>. Lowercase-and-dashes; never change it once live. */
  slug: string
  name: string
  brand: string
  category: CategoryId
  /** Your own stock code. Must be unique. */
  sku: string
  /** Rupees, including all taxes. `null` = price not announced / on request. */
  price: number | null
  /** Optional higher "was" price, shown struck through. Must be a real past price. */
  mrp?: number
  /**
   * Versions at different prices, CHEAPEST FIRST. `price` above must equal the
   * first one's price: cards, search and Google show it as "From ₹…", and the
   * product page opens on it with buttons to switch.
   */
  variants?: readonly Variant[]
  /** What the versions differ in, e.g. 'Servo voltage'. */
  variantLabel?: string
  /** Shown in place of a photo when `images` is empty. */
  noPhoto?: { title: string; points: readonly string[] }
  availability: Availability
  checkout: Checkout
  /**
   * First image is the main one (card + Google): a real photo when there is
   * one, a render only if there isn't. Then 2nd–3rd: the best renders, then
   * the other real photos, then the remaining renders. At least 800px wide.
   */
  images: readonly string[]
  /** One sentence. Shown on cards and in Google results. */
  short: string
  description: readonly string[]
  highlights: readonly string[]
  specs: readonly (readonly [string, string])[]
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
export const imageAlt: Readonly<Record<string, string>> = {
  [r('kit-large-box.jpg')]: 'Tetrobot Kit V1.0 Large box, open: the master box, modules, two wheel tips, the gripper and the camera & light tip, each in its own foam slot',
  [r('kit-large-box-top.jpg')]: 'Tetrobot Kit V1.0 Large box seen from above, with every part in its foam slot',
  [r('kit-layout.jpg')]: 'Tetrobot Kit V1.0 Large parts standing on their own: two cylinder modules, the cuboid module, a wheel tip, the gripper and the camera & light tip',
  [r('kit-layout-top.jpg')]: 'Tetrobot Kit V1.0 Large parts laid out, seen from above',
  [r('kit-small-box.jpg')]: 'Tetrobot Kit V1.0 Small box, open: the master box, two cylinder modules and the gripper in foam slots',
  [r('kit-small-box-top.jpg')]: 'Tetrobot Kit V1.0 Small box seen from above, with its four parts in foam slots',
  [r('mecanum-rover-front.jpg')]: 'TETROBOT rover on four wheel tips, with a gripper on the end of a module at the front',
  [r('mecanum-rover-top.jpg')]: 'TETROBOT four-wheeled rover with a gripper, seen from above',
  [r('mecanum-omni-cross.jpg')]: 'TETROBOT master box with a wheel tip on each of its four sides, making a cross-shaped rover',
  [r('mecanum-rover-side.jpg')]: 'TETROBOT four-wheeled rover with the camera & light tip at the front, its light on',
  [r('parts/wheel-tip-mecanum-front.jpg')]: 'Tetrobot V1.0 wheel tip on its own: a white body with a black mecanum wheel, seen from the wheel side',
  [r('parts/wheel-tip-mecanum-side.jpg')]: 'Tetrobot V1.0 wheel tip on its own, from the side, showing the angled rollers of the mecanum wheel and the teal connector ring',
  [r('parts/camera-light-tip-front.jpg')]: 'Tetrobot V1.0 camera & light tip on its own: a round white tip with the camera and a 4 × 4 grid of LEDs on top',
  [r('parts/camera-light-tip-top.jpg')]: 'Tetrobot V1.0 camera & light tip seen from above: the camera lens beside a 4 × 4 grid of LEDs',
  [r('parts/gripper-tip-front.jpg')]: 'Tetrobot V1.0 gripper tip on its own: a white cylinder with two gripper fingers on top',
  [r('parts/gripper-tip-side.jpg')]: 'Tetrobot V1.0 gripper tip on its own, from the side, with the teal connector ring at its base',
  [r('parts/cylinder-module.jpg')]: 'Tetrobot V1.0 cylinder module on its own: a white 2-DOF module with a teal connector face on top',
  [r('parts/cuboid-module.jpg')]: 'Tetrobot V1.0 cuboid module on its own, with teal connector faces on its sides',
  [r('parts/master-box.jpg')]: 'Tetrobot V1.0 master box on its own: a white cube with teal connector faces and its status lights',
  [r('dual-arm-cell.jpg')]: 'Two TETROBOT robot arms with grippers working side by side over a tray of parts',
}

export const imageAltFor = (item: Pick<CatalogItem, 'name'>, src: string, n: number) =>
  imageAlt[src] ?? (n === 0 ? item.name : `${item.name}, photo ${n + 1}`)

const mod = (slug: string) => moduleProducts.find((p) => p.slug === slug)!
const tetrobotSpecs = [
  ['Control', 'Wireless, from the Tetrobot runtime'],
  ['Interface', 'Latching face on both ends'],
] as const

const module_ = mod('module')
const kit = mod('kit')

const SO101_CREDIT =
  'SO-101 is an open-source design by TheRobotStudio and Hugging Face (Apache-2.0); product photos are from that project. Built, calibrated and sold by Nischay Robotics.'

/* SO-101 PRICING RULE (user, 2026-12-20): every SO-101 product is priced at a
   50% profit margin or better (price = at least 2 x everything it costs to
   make and ship), and above every other Indian seller. Each arm comes in a
   7.4V and a 12V version; the 7.4V one is cheaper and is the default.
   Keep: pair < 2 x single arm, and assembled = DIY kit + assembly charge.
   Prices end in 999 or 499.                                                 */
const so101Voltage = (sku: string, v7: number, v12: number): readonly Variant[] => [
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

/** Last spec rows of every TETROBOT V1.0 product. */
const V1_SPECS = [
  ['Warranty', `${store.kitWarrantyMonths} months on motors and electronics`],
  ['Age', `${store.kitMinAge} and above. Lab equipment, not a toy`],
] as const

const SO101_ASSEMBLED_PROMISES = [
  'Assembled, calibrated and tested in LeRobot — we send you the test video before dispatch',
  'Setup call and WhatsApp support from our Bengaluru team',
  `${store.armWarrantyMonths}-month warranty on servos and electronics`,
  `Delivered in ${store.shipping.deliveryDays.join('–')} days, printed in any colour you choose`,
] as const

const SO101_DIY_PROMISES = [
  'Build help on WhatsApp from our Bengaluru team',
  `Delivered in ${store.shipping.deliveryDays.join('–')} days, printed in any colour you choose`,
] as const

const SO101_SPECS = [
  ['Degrees of freedom', '6 per arm — 5 joints plus the gripper'],
  ['Servos', 'STS3215 serial bus servos, 7.4V or 12V, 6 per arm'],
  ['Warranty', `${store.armWarrantyMonths} months on servos and electronics`],
  ['Connection', 'USB to your computer through a bus servo driver board'],
  ['Table clamps', 'Not included'],
  ['Software', 'Hugging Face LeRobot (Python, open source)'],
  ['Condition', 'Assembled, calibrated and tested before dispatch'],
  ['Colour', 'Any colour — tell us when you order'],
  ['Design', 'Open-source SO-101 by TheRobotStudio & Hugging Face (Apache-2.0)'],
] as const

export const catalog: readonly CatalogItem[] = [
  /* -- Tetrobot Kit V1.0 — TETROBOT V1, joined by hand, shipping now --------
     The hub (the "master box") holds the ESP32-C3 controller and battery.
     Every module is 2-DOF (twist + bend, 2 × ST3215). Any module joins any
     module, the hub or a tool tip, by hand; power and data pass through.
     PATENT: never describe HOW the connector locks or releases, or its
     contact layout — only what it does. The hub is sold only inside a kit.
     Two kits: Large (the main one, slug tetrobot-kit-v1) and Small.
     PRICING RULE: parts bought one by one cost ~10% more than the kit they
     come in (the master box isn't sold alone, so it isn't even counted):
       Small: 2 cylinder + gripper                          = 37,497 vs 33,999 (+10%)
       Large: 2 cylinder + cuboid + 2 wheels + gripper + camera = 67,993 vs 59,999 (+13%)
     Cylinder module 16,999; cuboid = cylinder + 2,000 (user, 2026-12-12).
     Prices end in 999 or 499. Re-check both sums when any price changes.     */
  {
    slug: 'tetrobot-kit-v1',
    name: 'Tetrobot Kit V1.0 Large — Master Box + 3 Modules + Wheels, Gripper & Camera-Light Tip',
    brand: 'Nischay Robotics',
    category: 'kits',
    sku: 'NR-TB-V1-KIT',
    price: 59999,
    mrp: 64999,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: [
      '/products/tetrobot-lock/arm-gripper.jpg',
      r('kit-large-box.jpg'),
      r('kit-layout.jpg'),
      '/products/tetrobot-lock/kit-parts.jpg',
      '/products/tetrobot-lock/walker.jpg',
      '/products/tetrobot-lock/line.jpg',
      '/products/tetrobot-lock/arm-reach.jpg',
      r('kit-large-box-top.jpg'),
      r('kit-layout-top.jpg'),
      r('parts/master-box.jpg'),
    ],
    short: 'TETROBOT, Lego for real robots, all in one box: a master box, three modules (two cylinder, one cuboid), two wheel tips, a gripper and a camera & light tip that join by hand into any shape — an arm, a rover, a tower, a desk lamp — controlled from the free Tetrobot app.',
    description: [
      'Tetrobot Kit V1.0 Large is the full TETROBOT kit, a modular robot you rebuild by hand. The master box (the hub) is the brain and the battery: inside it are the controller board, an ESP32-C3 and a rechargeable battery. Join modules and tool tips onto any of its four sides, or onto each other, and the same parts become a robot arm, a rover, a tower or a shape nobody has tried yet.',
      'Every part has identical universal connector faces, so any part joins any other part by hand. Power and data pass through the connectors to the master box automatically, so there are no wires to plug. Taking a build apart is just as quick.',
      'Every master box has its own ID. Switch it on, join its Wi-Fi and open the free Tetrobot app on a Windows computer or an Android phone or tablet. The app shows the shape you built, gives every joint its own slider, and plays saved poses back as a motion. Every module carries two ST3215 serial bus servos — twist and bend — so each module you add makes the robot more capable.',
      'Everything comes in one box: two cylinder modules, a cuboid module, two motor-driven mecanum wheel tips, a gripper and a camera & light tip (ESP32-CAM + 16 colour LEDs), so you can build an arm that picks things up, a rover that drives, or a lamp that sees, straight away.',
      'Want a bigger robot? Add extra V1.0 modules and tool tips at any time. More module designs are on the way.',
    ],
    highlights: [
      'Build any shape — arm, rover, tower, desk lamp and more',
      'Join by hand, take apart by hand: rebuild in minutes',
      'Power and data flow through the connectors: no wiring',
      'Wireless master box: ESP32-C3 and battery, with its own Wi-Fi',
      'Free app for Windows and Android: a slider for every joint, and motions you save and replay',
      'Every module is 2-DOF — bend and twist',
      'Two motor-driven mecanum wheel tips included, so the robot can drive',
      'Gripper included, so the robot can pick things up',
      'Camera & light tip included (ESP32-CAM + 16 colour LEDs): the robot can see, or be a desk lamp',
      'Program it however you want',
    ],
    specs: [
      ['Version', 'Tetrobot V1.0 (manual shape-changing)'],
      ['In the kit', 'Master box (hub), 2 cylinder modules, 1 cuboid module, 2 mecanum wheel tips, gripper, camera & light tip'],
      ['Controller', 'ESP32-C3 on the master box’s own PCB'],
      ['Connection', 'Wi-Fi, from the Tetrobot app'],
      ['Power', 'Rechargeable battery in the master box'],
      ['Master box faces', '4 connectors, one on each side'],
      ['Modules', '2 degrees of freedom each — twist and bend (2 × ST3215 serial bus servos)'],
      ['Module types', 'Cylinder: 2 connector faces · Cuboid: 4 connector faces, so parts join on any of its 4 sides'],
      ['Connector', 'Identical universal faces; join by hand; power and data pass through'],
      ['App', 'Tetrobot app for Windows and Android (no iPhone or iPad app)'],
      ['Joint range', 'Bend: half a turn (180°). Twist: a full turn (360°)'],
      ['Programming', 'Open — program any shape the way you want'],
      ...V1_SPECS,
    ],
    inBox: [
      '1 × Tetrobot V1.0 master box (controller, battery, unique ID)',
      '2 × Tetrobot V1.0 cylinder modules',
      '1 × Tetrobot V1.0 cuboid module',
      '2 × Tetrobot V1.0 mecanum wheel tips (motor driven)',
      '1 × Tetrobot V1.0 gripper',
      '1 × Tetrobot V1.0 camera & light tip (ESP32-CAM + 16 colour LEDs)',
      'Manual — connecting parts, Wi-Fi setup and first steps',
    ],
    countryOfOrigin: 'India',
    featured: true,
  },
  {
    slug: 'tetrobot-kit-v1-small',
    name: 'Tetrobot Kit V1.0 Small — Master Box + 2 Cylinder Modules + Gripper',
    brand: 'Nischay Robotics',
    category: 'kits',
    sku: 'NR-TB-V1-KIT-S',
    price: 33999,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: [
      '/products/tetrobot-lock/kit-parts.jpg',
      r('kit-small-box.jpg'),
      r('kit-small-box-top.jpg'),
      '/products/tetrobot-lock/arm-gripper.jpg',
      '/products/tetrobot-lock/walker.jpg',
      '/products/tetrobot-lock/arm-reach.jpg',
      r('parts/master-box.jpg'),
    ],
    short: 'The starter TETROBOT: a master box, two cylinder modules and a gripper that join by hand into an arm, a tower or a shape of your own — controlled from the free Tetrobot app.',
    description: [
      'Tetrobot Kit V1.0 Small is the starter version of TETROBOT, the modular robot you rebuild by hand. The master box (the hub) is the brain and the battery: inside it are the controller board, an ESP32-C3 and a rechargeable battery. Join the two cylinder modules and the gripper onto its sides, or onto each other, and build a robot arm that picks things up, a tower, or a shape nobody has tried yet.',
      'Every part has identical universal connector faces, so any part joins any other part by hand. Power and data pass through the connectors to the master box automatically, so there are no wires to plug.',
      'Every master box has its own ID. Switch it on, join its Wi-Fi and open the free Tetrobot app on a Windows computer or an Android phone or tablet. The app shows the shape you built, gives every joint its own slider, and plays saved poses back as a motion.',
      'Want more? Add extra V1.0 modules, wheel tips and the camera & light tip at any time, or start with Tetrobot Kit V1.0 Large, which has them all in one box.',
    ],
    highlights: [
      'Build an arm, a tower and more',
      'Join by hand, take apart by hand: rebuild in minutes',
      'Power and data flow through the connectors: no wiring',
      'Wireless master box: ESP32-C3 and battery, with its own Wi-Fi',
      'Free app for Windows and Android: a slider for every joint, and motions you save and replay',
      'Gripper included, so the robot can pick things up',
      'Grows with you: add modules and tool tips any time',
    ],
    specs: [
      ['Version', 'Tetrobot V1.0 (manual shape-changing)'],
      ['In the kit', 'Master box (hub), 2 cylinder modules, gripper'],
      ['Controller', 'ESP32-C3 on the master box’s own PCB'],
      ['Connection', 'Wi-Fi, from the Tetrobot app'],
      ['Power', 'Rechargeable battery in the master box'],
      ['Master box faces', '4 connectors, one on each side'],
      ['Modules', '2 cylinder modules, 2 degrees of freedom each — twist and bend (2 × ST3215 serial bus servos), 2 connector faces each'],
      ['Connector', 'Identical universal faces; join by hand; power and data pass through'],
      ['App', 'Tetrobot app for Windows and Android (no iPhone or iPad app)'],
      ['Joint range', 'Bend: half a turn (180°). Twist: a full turn (360°)'],
      ['Programming', 'Open — program any shape the way you want'],
      ...V1_SPECS,
    ],
    inBox: [
      '1 × Tetrobot V1.0 master box (controller, battery, unique ID)',
      '2 × Tetrobot V1.0 cylinder modules',
      '1 × Tetrobot V1.0 gripper',
      'Manual — connecting parts, Wi-Fi setup and first steps',
    ],
    countryOfOrigin: 'India',
  },
  {
    // Kept the original slug (/shop/tetrobot-v1-module) so existing links still work.
    slug: 'tetrobot-v1-module',
    name: 'Tetrobot V1.0 Cylinder Module — 2-DOF, 2 Connectors',
    brand: 'Nischay Robotics',
    category: 'modules',
    sku: 'NR-TB-V1-MOD',
    price: 16999,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: ['/products/tetrobot-lock/module-single.jpg', r('parts/cylinder-module.jpg')],
    short: 'An extra cylinder module: 2-DOF (twist + bend, two ST3215 servos) with 2 connector faces — more reach, more legs, taller shapes.',
    description: [
      'The cylinder module adds two degrees of freedom — twist and bend, from two ST3215 serial bus servos — to your robot. It has two connector faces, so it joins into a chain: onto the master box, another module or a tool tip. Use it to make a longer arm, more legs or a taller tower, and take it off again just as easily.',
      'Buy as many as your build needs. Every V1.0 module fits every other V1.0 part. Need a part that branches out to the side? See the cuboid module, with four connector faces.',
    ],
    highlights: ['2 degrees of freedom — twist and bend', '2 connector faces: builds chains, arms and legs', 'Joins the master box, other modules and tool tips by hand', 'Power and signal pass through the connector'],
    specs: [
      ['Version', 'Tetrobot V1.0'],
      ['Type', 'Cylinder module'],
      ['Degrees of freedom', '2 — twist and bend'],
      ['Servos', '2 × ST3215 serial bus servos'],
      ['Connector faces', '2'],
      ['Connector', 'Identical universal faces; join by hand; power and data pass through'],
      ['Needs', 'Tetrobot Kit V1.0 (the master box powers and controls it)'],
      ...V1_SPECS,
    ],
    inBox: ['1 × Tetrobot V1.0 cylinder module (2-DOF)'],
    countryOfOrigin: 'India',
    featured: true,
  },
  {
    slug: 'tetrobot-v1-cuboid-module',
    name: 'Tetrobot V1.0 Cuboid Module — 2-DOF, 4 Connectors',
    brand: 'Nischay Robotics',
    category: 'modules',
    sku: 'NR-TB-V1-MOD-C',
    price: 18999,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: [r('parts/cuboid-module.jpg')],
    short: 'An extra cuboid module: 2-DOF (twist + bend, two ST3215 servos) with 4 connector faces, so parts join on any of its 4 sides — for shapes that branch out.',
    description: [
      'The cuboid module adds two degrees of freedom — twist and bend, from two ST3215 serial bus servos — and four connector faces. Parts can join on any of its four sides, so one module can carry a leg on each side, a pair of wheels or a second arm: shapes that branch out instead of just growing longer.',
      'It joins by hand onto the master box, other modules and tool tips, and every V1.0 module fits every other V1.0 part.',
    ],
    highlights: ['2 degrees of freedom — twist and bend', '4 connector faces: parts join on any of its 4 sides', 'Builds shapes that branch out — legs, wheels, extra arms', 'Power and signal pass through the connector'],
    specs: [
      ['Version', 'Tetrobot V1.0'],
      ['Type', 'Cuboid module'],
      ['Degrees of freedom', '2 — twist and bend'],
      ['Servos', '2 × ST3215 serial bus servos'],
      ['Connector faces', '4, one on each side'],
      ['Connector', 'Identical universal faces; join by hand; power and data pass through'],
      ['Needs', 'Tetrobot Kit V1.0 (the master box powers and controls it)'],
      ...V1_SPECS,
    ],
    inBox: ['1 × Tetrobot V1.0 cuboid module (2-DOF)'],
    countryOfOrigin: 'India',
  },
  {
    slug: 'tetrobot-v1-wheel-tip',
    name: 'Tetrobot V1.0 Mecanum Wheel Tip — Motor Driven',
    brand: 'Nischay Robotics',
    category: 'accessories',
    sku: 'NR-TB-V1-WHEEL',
    price: 4499,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    // No real photo of the tip on its own yet: renders of the tip first, then builds that use it.
    images: [
      r('parts/wheel-tip-mecanum-front.jpg'),
      r('parts/wheel-tip-mecanum-side.jpg'),
      r('mecanum-rover-front.jpg'),
      r('mecanum-omni-cross.jpg'),
      r('mecanum-rover-top.jpg'),
    ],
    short: 'A motor-driven mecanum wheel that joins your robot so it can drive — make a car, a rover, or anything that rolls.',
    description: [
      'The wheel tip is a mecanum wheel with its own motor. It joins a module or the master box like any other part, taking power and signal through the connector. Add wheels and your robot drives: build a car, a rover or a rolling shape of your own, and program how it moves.',
    ],
    highlights: ['Motor-driven mecanum wheel', 'Joins by hand like a module — no wiring', 'Make cars, rovers and rolling robots'],
    specs: [['Version', 'Tetrobot V1.0'], ['Wheel', 'Mecanum'], ['Drive', 'Built-in motor'], ['Fits', 'Tetrobot Kit V1.0 master box and modules'], ...V1_SPECS],
    inBox: ['1 × mecanum wheel tip'],
    countryOfOrigin: 'India',
  },
  {
    slug: 'tetrobot-v1-camera-light-tip',
    name: 'Tetrobot V1.0 Camera & Light Tip — ESP32-CAM + 16 Colour LEDs',
    brand: 'Nischay Robotics',
    category: 'accessories',
    sku: 'NR-TB-V1-CAMLIGHT',
    price: 2499,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    // No real photo of the tip on its own yet: renders of the tip first, then a build that uses it.
    images: [r('parts/camera-light-tip-front.jpg'), r('parts/camera-light-tip-top.jpg'), r('mecanum-rover-side.jpg')],
    short: 'An ESP32-CAM camera and 16 colour LEDs in one tip: your robot can see, and it also works as a desk light.',
    description: [
      'The camera & light tip joins the end of your robot like any other part. It carries an ESP32-CAM camera and 16 colour LEDs, so the robot can see where it points and light it up.',
      'Build a tall shape and it becomes an adjustable desk light that points where you want.',
    ],
    highlights: ['ESP32-CAM camera', '16 colour LEDs', 'Also works as an adjustable desk light'],
    specs: [['Version', 'Tetrobot V1.0'], ['Camera', 'ESP32-CAM'], ['Light', '16 colour (RGB) LEDs'], ['Fits', 'Tetrobot Kit V1.0 master box and modules'], ...V1_SPECS],
    inBox: ['1 × camera & light tip (ESP32-CAM + 16 colour LEDs)'],
    countryOfOrigin: 'India',
  },
  {
    slug: 'tetrobot-v1-gripper-tip',
    name: 'Tetrobot V1.0 Gripper Tip',
    brand: 'Nischay Robotics',
    category: 'accessories',
    sku: 'NR-TB-V1-GRIP',
    price: 3499,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: [r('parts/gripper-tip-front.jpg'), r('parts/gripper-tip-side.jpg')],
    short: 'A gripper that joins the end of your robot so it can pick things up — turn any chain of modules into an arm.',
    description: [
      'The gripper tip joins the end of your robot like any other part, taking power and signal through the connector. Put it on the end of a chain of modules and the build becomes a robot arm that picks things up.',
      'Both Tetrobot V1.0 kits include one gripper. Buy another to give a second arm a hand, or to replace a lost one.',
    ],
    highlights: ['Turns the end of a build into a hand', 'Joins by hand like a module — no wiring', 'Make arms, pick-and-place builds and more'],
    specs: [['Version', 'Tetrobot V1.0'], ['Fits', 'Tetrobot Kit V1.0 master box and modules'], ...V1_SPECS],
    inBox: ['1 × gripper tip'],
    countryOfOrigin: 'India',
  },

  /* -- Self-reconfiguring R&D line — PRE-ORDER / waitlist only, not TETROBOT V1 (prices in site.ts `products`) */
  {
    slug: 'tetrobot-module',
    name: 'Tetrobot Self-Reconfiguring Module — Pre-order (R&D)',
    brand: 'Nischay Robotics',
    category: 'modules',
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
    category: 'kits',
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
  {
    slug: 'custom-tool-tips',
    name: 'Custom Tool Tips',
    brand: 'Nischay Robotics',
    category: 'accessories',
    sku: 'NR-TIP-CUSTOM',
    price: null,
    availability: 'made_to_order',
    checkout: { type: 'whatsapp' },
    images: [],
    noPhoto: {
      title: 'A tip designed around your task',
      points: ['Longer fingers', 'Parallel jaws', 'Crab-style jaws', 'Your own idea'],
    },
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
    brand: 'Nischay Robotics',
    category: 'arms',
    sku: 'NR-SO101-LF',
    price: 63999,
    variants: so101Voltage('NR-SO101-LF', 63999, 70999),
    variantLabel: 'Servo voltage',
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: ['/products/so101/SO101_Follower.webp', '/products/so101/SO101_Leader.webp'],
    short: 'The open-source LeRobot arm pair, assembled and calibrated: move the leader by hand, the follower copies it.',
    description: [
      'SO-101 is the robot arm the LeRobot community learns on. The leader arm has a handle and is moved by hand; the follower arm copies every motion in real time. Use the pair to teleoperate, record demonstrations, and train an imitation-learning policy that then runs the follower by itself.',
      'Both arms arrive assembled, calibrated and tested together in Bengaluru, so you skip the build and the servo setup and go straight to the LeRobot tutorials.',
      SO101_CREDIT,
    ],
    highlights: [
      'Teleoperate by hand — the follower mirrors the leader live',
      'Record datasets and train policies with Hugging Face LeRobot',
      ...SO101_ASSEMBLED_PROMISES,
    ],
    specs: [['Arms', 'Leader (hand-guided) + follower'], ...SO101_SPECS],
    inBox: [
      'SO-101 leader arm, assembled and calibrated',
      'SO-101 follower arm, assembled and calibrated',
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
    brand: 'Nischay Robotics',
    category: 'arms',
    sku: 'NR-SO101-F',
    price: 32999,
    variants: so101Voltage('NR-SO101-F', 32999, 36499),
    variantLabel: 'Servo voltage',
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: ['/products/so101/SO101_Follower.webp'],
    short: 'The SO-101 working arm on its own, assembled and calibrated — for code, AI policies, or a leader you already own.',
    description: [
      'The follower is the SO-101 arm that does the work: six servos, a gripper, and a USB connection to your computer. Drive it from Python, from a trained LeRobot policy, or from a leader arm you already have.',
      'It arrives assembled, calibrated and tested in Bengaluru.',
      SO101_CREDIT,
    ],
    highlights: [
      'Runs LeRobot policies and your own Python code',
      'Pairs with any SO-100 / SO-101 leader arm',
      ...SO101_ASSEMBLED_PROMISES,
    ],
    specs: [['Arms', 'Follower only'], ...SO101_SPECS],
    inBox: [
      'SO-101 follower arm, assembled and calibrated',
      'Bus servo driver board',
      'Power supply and USB cable',
      'Setup guide for LeRobot',
    ],
    countryOfOrigin: 'India',
    anyColour: true,
    featured: true,
  },

  {
    slug: 'so101-diy-kit-leader-follower',
    name: 'SO-101 DIY Kit — Leader + Follower (Unassembled)',
    brand: 'Nischay Robotics',
    category: 'arms',
    sku: 'NR-SO101-LF-DIY',
    price: 58999,
    variants: so101Voltage('NR-SO101-LF-DIY', 58999, 65999),
    variantLabel: 'Servo voltage',
    availability: 'in_stock',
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
    brand: 'Nischay Robotics',
    category: 'arms',
    sku: 'NR-SO101-F-DIY',
    price: 29999,
    variants: so101Voltage('NR-SO101-F-DIY', 29999, 33499),
    variantLabel: 'Servo voltage',
    availability: 'in_stock',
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
    brand: 'Nischay Robotics',
    category: 'components',
    sku: 'NR-SO101-PRINT-LF',
    price: 6999,
    availability: 'in_stock',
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
    brand: 'Nischay Robotics',
    category: 'components',
    sku: 'NR-SO101-PRINT-1',
    price: 3999,
    availability: 'in_stock',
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
    name: 'Waveshare / Feetech ST3215 Serial Bus Servo — 12V, 30 kg·cm',
    brand: 'Waveshare',
    category: 'components',
    sku: 'NR-ST3215-12V',
    price: 4999,
    availability: 'in_stock',
    checkout: { type: 'whatsapp' },
    images: ['/products/st3215/st3215-front.jpg', '/products/st3215/st3215-back.jpg', '/products/st3215/st3215-horn.jpg', '/products/st3215/st3215-inside.jpg'],
    short: 'The 12V, 30 kg·cm serial bus servo used in SO-100 and SO-101 arms — with position, speed and load feedback.',
    description: [
      'A smart serial bus servo: daisy-chain many on one cable, give each an ID, and read back position, speed, load, voltage and temperature. It is the servo the SO-100 and SO-101 arms are built on, and works just as well in your own robots.',
      'Feetech makes this servo and Waveshare sells it under its own label — it is the same hardware as the Feetech STS3215. Every servo is checked before it ships.',
    ],
    highlights: [
      '12V, about 30 kg·cm of torque',
      '360° magnetic encoder with position feedback',
      'Daisy-chain servos on one bus, each with its own ID',
      'Drop-in for SO-100 / SO-101 arms and LeRobot',
    ],
    specs: [
      ['Voltage', '12V'],
      ['Torque', 'About 30 kg·cm'],
      ['Interface', 'Serial bus (TTL), daisy-chainable'],
      ['Feedback', 'Position, speed, load, voltage, temperature'],
      ['Encoder', '360° magnetic'],
      ['Gears', 'Metal'],
    ],
    inBox: ['1 × ST3215 servo', 'Horn, screws and bus cable'],
    countryOfOrigin: 'China',
  },

  /* EXAMPLE — copy this block (without the comment marks) to add a product.
  {
    slug: 'mg996r-servo-motor',
    name: 'MG996R Metal Gear Servo Motor',
    brand: 'TowerPro',
    category: 'components',
    sku: 'NR-MG996R',
    price: 349,
    mrp: 399,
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

export const productPath = (p: Pick<CatalogItem, 'slug'>) => `/shop/${p.slug}`

export const inr = rupees

/** '₹4,999', or 'from ₹29,999' when the product has versions; null when there is no price. */
export const priceText = (p: Pick<CatalogItem, 'price' | 'variants'>) =>
  p.price === null ? null : p.variants ? `from ${rupees(p.price)}` : rupees(p.price)

/** A product page's search-result description. Pre-orders never claim to ship. */
export const metaDescription = (p: CatalogItem) => {
  const cost = priceText(p)
  const priced = cost ? `${cost[0].toUpperCase()}${cost.slice(1)}, ${store.priceNote.toLowerCase()}.` : ''
  return `${p.short} ${priced} ${p.availability === 'preorder' ? 'Not shipping yet.' : 'Ships from Bengaluru across India.'}`
}

export const discountPct = (p: CatalogItem) =>
  p.price && p.mrp && p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0

export const availabilityLabel: Record<Availability, string> = {
  in_stock: 'In stock',
  out_of_stock: 'Out of stock',
  preorder: 'Pre-order · waitlist',
  made_to_order: 'Made to order',
}

/** Can Google Shopping send shoppers here? Only if it can be bought now, on a real checkout. */
export const isShoppable = (p: CatalogItem) =>
  p.price !== null && p.availability === 'in_stock' && p.checkout.type === 'link'
