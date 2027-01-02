// REUSE-CHECKED: faq|llms|blog|howto|FAQPage|use-cases|how-it-works -> nothing existed (only blog URLs in CSS comments); site.ts holds section copy for the original pages, this adds the new content pages + canonical facts.

/* ============================================================================
   CONTENT PAGES — the TETROBOT product page, how it works, build guides, use
   cases, FAQ, about, blog and contact. One source of truth for:

     - the pages themselves (components/ContentPage.tsx renders these),
     - their <head> and JSON-LD (scripts/prerender.ts bakes them in),
     - /llms.txt and /llms-full.txt (generated from the same text),

   so what Google, AI assistants and visitors read can never drift apart.

   HARD RULES for anything written here:
     1. Connector details may be written, but only from the real files or
        from Nischay, never guessed. There is no patent.
     2. TETROBOT V1 is joined BY HAND. Never call it self-reconfiguring or
        automatic. Self-reconfiguration is the R&D line / long-term vision.
     3. No invented facts, reviews, customers or numbers. Unsure → a
        `TODO(verify)` comment here, never on the page.
     4. Product company: no services or hourly work.

   Inline formatting in any string: [text](/path) for a link, **bold**.
   Relative imports only — the build imports this file too.
   ========================================================================= */

import { imageAlt, store } from './catalog.ts'
import { canDrive, countText, kitContentsText, kitList, kits, partIds, parts, printPrices, rupees, saving, separatePrice, servoPrices, so101Prices } from './prices.ts'
import { print } from './print.ts'
import { wires } from './wires.ts'
import type { Kit } from './prices.ts'
import { renderSrc } from './renders.ts'
import { ROVER_PATH, ROVER_PATH_OLD, guidesOn } from './drafts.ts'
import { buildGuides, gettingStartedSections, ros2Sections, so101IndiaPostSections, so101Sections, st3215PostSections } from './guides.ts'
import type { BuildGuide } from './guides.ts'
import { contact, kitVideo, links, videos } from './site.ts'

/* -- Canonical facts --------------------------------------------------------
   Repeated WORD FOR WORD wherever the site states them (pages, FAQ, schema,
   llms.txt). Change a fact here and it changes everywhere.                 */

/** One sentence per kit, from prices.ts: contents, price, what it saves, and anything missing. */
const kitFact = (k: Kit) =>
  `**${k.size}, ${rupees(k.price)}:** ${kitContentsText(k)}. ${rupees(separatePrice(k))} if bought separately, so you save ${rupees(saving(k))}.${k.notIncluded ? ` ${k.notIncluded}` : ''}${k.madeToOrder ? ` ${k.madeToOrder}` : ''}`

export const social = {
  linkedinCompany: 'https://www.linkedin.com/company/145547922',
  youtube: 'https://www.youtube.com/@nischaysai35',
  github: links.github,
  linktree: 'https://linktr.ee/nischay35',
  discord: links.discord,
  linkedinFounder: links.linkedin,
  instagram: links.instagram,
  x: links.x,
} as const

export const facts = {
  oneLiner: 'TETROBOT is modular robot building blocks: Lego for real robots.',
  what:
    'TETROBOT is a modular robot building kit made by Nischay Robotics in Bengaluru, India. Motorised modules join by hand through identical universal connector faces, and power and data pass through the connectors to one central master box — so the same parts rebuild into a robot arm, a rover, a desk lamp or a shape of your own.',
  module:
    'TETROBOT modules come in two types: the cylinder, with 2 connector faces, and the cuboid, with 4. Every module carries two ST3215 serial bus servos — one twists, one bends — so each module adds two degrees of freedom.',
  master:
    'The master box is the brain and the battery: an ESP32-C3 controller and a rechargeable battery that power and control every module and tool tip joined to it.',
  connector:
    'Modules join by hand, and power and data flow through the connectors automatically — there are no cables to plug in.',
  tips: 'Tool tips give a build its job: the Gripper Tip, the Mecanum Wheel Tip, and the Camera & Light Tip (an ESP32-CAM camera and 16 colour LEDs, which also work as a desk light).',
  app:
    'You control TETROBOT from the free Tetrobot app for Windows and Android. It shows the shape you built, gives every joint its own slider (half a turn of bend, a full turn of twist), and plays saved poses back as a motion.',
  manual:
    'TETROBOT V1 is not self-reconfiguring and does not rebuild itself: you join and separate the modules by hand. Self-reconfiguring robots are a long-term research direction at Nischay Robotics, not a feature of V1.',
  maker:
    'TETROBOT is designed and built by Nischay Robotics, a robotics product company in Bengaluru, India, founded by Nischay Sai D R, robotics engineer.',
  founder: 'Nischay Sai D R, robotics engineer and founder of Nischay Robotics, Bengaluru.',
  founderStudy:
    'Nischay Sai D R is also a final-year Information Science and Engineering (ISE) student at RNS Institute of Technology (RNSIT), Bengaluru.',
  audience:
    'TETROBOT is for robotics workshops and labs in schools and colleges, students, makers, R&D teams, and demos and exhibitions.',
  builds:
    'Builds include a pick-and-place arm, a rover on two or four wheels, a rover with a gripper and a camera, and an adjustable desk lamp.',
  milestones: [
    '2nd place at TechGium by L&T Technology Services, with a solo-built modular robotic arm.',
  ],
  offer: `Robotics workshop companies, schools and colleges can rent TETROBOT kits per workshop or buy them. To book a demo or rent kits, email ${contact.email} or use the form at nischayrobotics.in/contact.`,
  kit: `Tetrobot Kit V1.0 comes in three sizes. ${kitList.map((k) => `${k.size} is ${rupees(k.price)}: ${kitContentsText(k)}.`).join(' ')} Prices include all taxes. We ship from Bengaluru to anywhere in India.`,
  vision: 'The long-term vision is a palm-sized shape-changing robot for everyday tasks.',
  rd: 'Separately from TETROBOT V1, Nischay Robotics is researching a self-reconfiguring generation of modules. It is an R&D line, open only for pre-order on a waitlist, and is not shipping.',
} as const

/** The call to action shown on every page. */
export const cta = {
  title: 'Book a demo / Rent a kit for your workshop',
  body: 'TETROBOT kits for robotics workshops, school and college labs, and exhibitions — rent per workshop or buy. Tell us what you are planning and we will get back to you.',
  button: 'Book a demo',
  secondary: 'Rent a kit',
  to: '/contact',
} as const

/* -- Types ----------------------------------------------------------------- */

export type Block =
  | { p: string }
  | { ul: readonly string[] }
  | { steps: readonly { title: string; body: string }[] }
  /** Commands to copy, shown in a fixed-width box. */
  | { code: string }
  /** Something that is not there yet: the shared grey Upcoming button with this name on it. */
  | { upcoming: string }
  | { cards: readonly { title: string; body: string; to?: string; src?: string; alt?: string }[] }
  | { image: { src: string; alt: string; caption?: string } }
  | { video: { id: string; title: string; caption: string } }
  | { qa: readonly { q: string; a: string }[] }
  | { facts: readonly (readonly [string, string])[] }
  | { form: 'contact' }
  /** The three kits with prices, and the comparison table under them. Content comes from prices.ts. */
  | { kits: 'compare' }

export type DocSection = { id: string; label: string; blocks: readonly Block[] }

export type Doc = {
  path: string
  /** Short name for menus and breadcrumbs. */
  label: string
  kicker: string
  /** <title> — keep under ~60 characters. */
  title: string
  /** Meta description — keep to ~150–160 characters. */
  description: string
  h1: string
  lead: string
  image: string
  imageAlt: string
  /** Breadcrumb parent, when the page sits below another (blog post, guide). */
  parent?: { label: string; path: string }
  kind: 'page' | 'product' | 'faq' | 'about' | 'howto' | 'article' | 'index' | 'contact'
  /** ISO date, for blog posts. */
  date?: string
  /** Unpublished: not routed, not in the sitemap, not in llms.txt. */
  draft?: boolean
  sections: readonly DocSection[]
}

/* -- Shared bits ----------------------------------------------------------- */

/** A 3D render from public/products/tetrobot-renders/, with its alt text from the shop catalog. */
const shape = (name: string) => {
  const src = renderSrc(`${name}.jpg`)
  return { src, alt: imageAlt[src] }
}

const IMG = {
  kit: { src: '/products/tetrobot-lock/kit-parts.jpg', alt: 'TETROBOT V1.0 parts standing on the floor: the Master Box, two Cylinder Modules and the Gripper Tip' },
  rover: { src: '/products/tetrobot-v1/rover-gripper-camera.jpg', alt: imageAlt['/products/tetrobot-v1/rover-gripper-camera.jpg'] },
  roverGripper: { src: '/products/tetrobot-v1/rover-gripper.jpg', alt: imageAlt['/products/tetrobot-v1/rover-gripper.jpg'] },
  roverCross: { src: '/products/tetrobot-v1/rover-four-wheel.jpg', alt: imageAlt['/products/tetrobot-v1/rover-four-wheel.jpg'] },
  roverCamera: { src: '/products/tetrobot-v1/rover-camera-side.jpg', alt: imageAlt['/products/tetrobot-v1/rover-camera-side.jpg'] },
  arm: { src: '/products/tetrobot-lock/arm-gripper.jpg', alt: 'TETROBOT modules joined into a robot arm, bending forward with the gripper tip on the end' },
  armReach: { src: '/products/tetrobot-lock/arm-reach.jpg', alt: 'TETROBOT robot arm reaching forward with its gripper open, ready to pick something up' },
  line: { src: '/products/tetrobot-lock/line.jpg', alt: 'TETROBOT master box with a module straightened out on each side, all in one line' },
  bend: { src: '/products/tetrobot-lock/bend.jpg', alt: 'TETROBOT master box with a module bent down on each side' },
  modules: { src: '/products/tetrobot-lock/modules.jpg', alt: 'TETROBOT modules and the gripper tip standing separately, ready to be joined' },
  tower: { src: '/products/tetrobot-lock/tower.jpg', alt: 'TETROBOT modules stacked straight up into a tall tower' },
  towerHead: { src: '/products/tetrobot-lock/tower-head.jpg', alt: 'TETROBOT modules stacked into a column with a tool tip on top, the shape of a desk lamp' },
  towerStart: { src: '/products/tetrobot-lock/tower-start.jpg', alt: 'A TETROBOT tower being built by hand, with a spare module and the gripper waiting beside it' },
} as const

// Shown while the real steps (guides.ts) are still switched off.
const STEPS_COMING_SOON =
  '**Step-by-step instructions coming soon.** Want to see this build in action? [Book a demo](/contact).'

const v1Video = videos.find((v) => v.id === 'uAA7hWnqpAw')
const techgiumVideo = videos.find((v) => v.id === '7i2y1PvKCtw')

/** A picture and name for a single part, as a card that opens its shop page. */
const partCard = (id: (typeof partIds)[number], body: string) => ({
  title: `${parts[id].name}, ${rupees(parts[id].price)}`,
  body,
  to: `/shop/${parts[id].slug}`,
  src: parts[id].image,
  alt: imageAlt[parts[id].image],
})

/** Which kits have the parts for a build. */
const kitsFor = (needs: (k: Kit) => boolean) => kitList.filter(needs).map((k) => `[${k.size}](/shop/${k.slug})`).join(', ')

/** Setup every build guide starts with. */
const SETUP_STEPS = [
  { title: 'Charge the master box', body: 'The master box holds the battery and the ESP32-C3 controller. Charge it before you start building.' },
  { title: 'Get the app', body: 'While you have internet, install the free [Tetrobot app](/software#download) on a Windows computer or an Android phone or tablet.' },
  { title: 'Switch on and connect', body: 'Switch the master box on and join its Wi-Fi, as the kit manual describes. “No internet” is normal: stay connected. Then press **Auto-detect robot** in the app.' },
] as const

/** A build guide. Real steps are not written yet, so it says so instead of guessing. */
function guide(g: {
  path: string
  label: string
  title: string
  description: string
  h1: string
  lead: string
  img: { src: string; alt: string; caption?: string }
  about: string
  /** Which kit to get for it. */
  kit: string
  /** The real steps (guides.ts). Shown only while the guides are switched on. */
  real?: {
    path?: string
    label?: string
    title: string
    description: string
    h1?: string
    lead?: string
    about?: string
    main: BuildGuide
    /** A second build on the same page. */
    more?: { id: string; label: string; intro: string; img?: { src: string; alt: string; caption?: string }; guide: BuildGuide }
  }
}): Doc {
  if (g.real && guidesOn) {
    const r = g.real
    const part = (x: BuildGuide, id: string, name?: string): DocSection[] =>
      (
        [
          [`${id}parts`, 'What you need', [{ ul: x.parts }, { p: x.kitLine }]],
          [`${id}steps`, 'Build it', [{ steps: x.build }]],
          [`${id}use`, 'Use it', [{ steps: x.use }]],
          [`${id}notes`, 'Good to know', [{ ul: x.notes }]],
        ] as const
      ).map(([sid, label, blocks]) => ({ id: sid, label: name ? `${name}: ${label.toLowerCase()}` : label, blocks }))
    return {
      path: r.path ?? g.path,
      label: r.label ?? g.label,
      kicker: 'Build guide',
      kind: 'howto',
      parent: { label: 'Build guides', path: '/build' },
      title: r.title,
      description: r.description,
      h1: r.h1 ?? g.h1,
      lead: r.lead ?? g.lead,
      image: g.img.src,
      imageAlt: g.img.alt,
      sections: [
        { id: 'what', label: 'What you build', blocks: [{ p: r.about ?? g.about }, { image: g.img }] },
        ...part(r.main, ''),
        ...(r.more
          ? [
              { id: r.more.id, label: r.more.label, blocks: [{ p: r.more.intro }, ...(r.more.img ? [{ image: r.more.img }] : [])] },
              ...part(r.more.guide, `${r.more.id}-`, r.more.label),
            ]
          : []),
      ],
    }
  }
  return {
    path: g.path,
    label: g.label,
    kicker: 'Build guide',
    kind: 'page',
    parent: { label: 'Build guides', path: '/build' },
    title: g.title,
    description: g.description,
    h1: g.h1,
    lead: g.lead,
    image: g.img.src,
    imageAlt: g.img.alt,
    sections: [
      { id: 'what', label: 'What you build', blocks: [{ p: g.about }, { p: g.kit }, { image: g.img }] },
      { id: 'setup', label: 'Before you start', blocks: [{ steps: SETUP_STEPS }] },
      { id: 'steps', label: 'Build steps', blocks: [{ p: STEPS_COMING_SOON }] },
    ],
  }
}

/* -- FAQ ------------------------------------------------------------------- */

export const faq: readonly { q: string; a: string }[] = [
  { q: 'What is TETROBOT?', a: `${facts.oneLiner} ${facts.what}` },
  { q: 'Who makes TETROBOT?', a: `${facts.maker} ${facts.founder}` },
  { q: 'Is TETROBOT self-reconfiguring?', a: `No. ${facts.manual}` },
  { q: 'How do TETROBOT modules connect?', a: `${facts.connector} Every module has identical universal connector faces, so any module joins any other module, the master box or a tool tip.` },
  { q: 'What is inside a TETROBOT module?', a: facts.module },
  { q: 'What is the TETROBOT Master Box?', a: `${facts.master} Every build connects back to it. Every kit has one, and it is also [sold on its own](/shop/${parts.masterBox.slug}) for ${rupees(parts.masterBox.price)}.` },
  { q: 'What tool tips are available?', a: `${facts.tips} See prices in the [shop](/shop).` },
  { q: 'What can I build with TETROBOT?', a: `${facts.builds} Step-by-step guides are on the [build page](/build).` },
  { q: 'How do I control TETROBOT?', a: `${facts.app} There is no app for iPhone or iPad.` },
  { q: 'Do I need to know how to code?', a: 'No. In the Tetrobot app you move every joint with a slider and play saved poses back as a motion, without writing code.' },
  { q: 'Who is TETROBOT for?', a: facts.audience },
  { q: 'How do I buy or rent TETROBOT?', a: `${facts.offer} You can also order a kit directly in the [shop](/shop), on WhatsApp or by email.` },
  { q: 'How much does TETROBOT cost?', a: `${facts.kit} Single parts: ${partIds.map((id) => `${parts[id].name} ${rupees(parts[id].price)}`).join(', ')}. Rental per workshop and bulk kit pricing are quoted on request: [contact us](/contact).` },
  { q: 'Which TETROBOT kit should I buy?', a: `Most people should take the [Large kit](/shop/${kits.large.slug}). ${kits.large.line} Take [Small](/shop/${kits.small.slug}) if you only want to try TETROBOT with an arm or a camera lamp. Take [Mega](/shop/${kits.mega.slug}) if you are a lab or a team that wants to build bigger.` },
  { q: 'Can the Small kit drive?', a: `No. ${kits.small.notIncluded} You can add [Mecanum Wheel Tips](/shop/${parts.wheel.slug}) later, or take the [Large kit](/shop/${kits.large.slug}), which has ${countText('wheel', kits.large.contents.wheel)}.` },
  { q: 'Can I add more parts to my kit later?', a: 'Yes. Every new module works with the kit you already have. Modules and tool tips are sold one by one in the [shop](/shop).' },
  { q: 'How long does delivery take?', a: `Small, Large and single parts are delivered anywhere in India in ${store.shipping.deliveryDays.join('–')} days. Mega: ${kits.mega.madeToOrder} Shipping is free on every kit.` },
  { q: 'Can I book a TETROBOT demo for my school, college or workshop?', a: `Yes. Tell us about your workshop, lab or event on the [contact page](/contact) or email ${contact.email}.` },
  { q: 'What warranty does TETROBOT have?', a: `${store.kitWarrantyMonths} months from delivery on the motors and electronics of kits, modules and tool tips. See [what is covered](/policies/warranty).` },
  { q: 'What age is TETROBOT for?', a: `Age ${store.kitMinAge} and above. It is lab equipment, not a toy. Read the [safety page](/policies/safety) before you switch it on.` },
  {
    q: 'Do you sell LeRobot SO-101 robot arms in India?',
    a: `Yes. The SO-101 (also written SO-ARM101) is sold as an assembled and calibrated [leader + follower pair](/shop/so101-leader-follower-kit) from ${rupees(so101Prices.leaderFollower.v7)}, as a [follower arm alone](/shop/so101-follower-arm) from ${rupees(so101Prices.follower.v7)}, as DIY kits you build yourself, and as 3D-printed parts only. Each arm comes with 7.4V or 12V servos. SO-101 items are on backorder: delivered anywhere in India within ${store.shipping.backorder.days} days. See [all SO-101 items](/shop#so101).`,
  },
  {
    q: 'Do you sell ST3215 servo motors?',
    a: `Yes. The [ST3215 serial bus servo](/shop/feetech-st3215-servo-12v-30kg) (Feetech STS3215, also sold by Waveshare) comes in five versions, 7.4V and 12V, from ${rupees(Math.min(...Object.values(servoPrices)))}. It is the servo inside TETROBOT modules and SO-101 arms. The product page compares the versions and shows which are in stock.`,
  },
  ...(print.live
    ? [
        {
          q: 'Do you offer 3D printing?',
          a: `Yes. Our [3D printing service](${print.path}) is FDM printing in PLA (${rupees(printPrices.pla)} per gram) and flexible TPU 95A (${rupees(printPrices.tpu)} per gram). You add your STL, STEP, 3MF or OBJ file on the page and see the weight and the price at once. ${print.lead}`,
        },
      ]
    : []),
  {
    q: 'Do you make custom wires and cables?',
    a: `Yes. [${wires.name}](${wires.path}) makes wires with the plugs you choose, in any length, even 1 piece: JST XH, PH and GH, XT30, XT60, hobby servo and ST3215 servo plugs. You choose the plugs on the page and get the price on WhatsApp.`,
  },
  { q: 'Do you ship outside India?', a: 'Not yet. Orders ship from Bengaluru to every state and union territory in India.' },
  { q: 'Where is Nischay Robotics based?', a: 'Bengaluru, Karnataka, India.' },
  { q: 'Has TETROBOT won any awards?', a: facts.milestones[0] },
  { q: 'What is the long-term vision for TETROBOT?', a: `${facts.vision} ${facts.rd}` },
  { q: 'Who founded Nischay Robotics?', a: facts.founder },
]

/* -- Pages ----------------------------------------------------------------- */

export const docs: readonly Doc[] = [
  /* ---------------------------------------------------------------- product */
  {
    path: '/tetrobot',
    label: 'TETROBOT',
    kicker: 'The product',
    kind: 'product',
    title: 'TETROBOT — Modular Robot Building Blocks | Nischay Robotics',
    description:
      `TETROBOT is Lego for real robots: modules join by hand into arms, rovers and lamps. Three kits: Small ${rupees(kits.small.price)}, Large ${rupees(kits.large.price)}, Mega ${rupees(kits.mega.price)}.`,
    h1: 'TETROBOT: modular robot building blocks',
    lead: facts.what,
    image: IMG.rover.src,
    imageAlt: IMG.rover.alt,
    sections: [
      {
        id: 'what',
        label: 'What it is',
        blocks: [
          { image: { ...IMG.rover, caption: 'A TETROBOT V1.0 rover with four wheels, a gripper and a camera. You can build it with the Large kit.' } },
          { p: `${facts.oneLiner} It has four kinds of part, and every build uses the same ones:` },
          {
            ul: [
              `**Modules.** ${facts.module}`,
              `**The master box.** ${facts.master}`,
              `**Tool tips.** ${facts.tips}`,
              `**The app.** ${facts.app}`,
            ],
          },
          { p: `${facts.connector} [How it works](/how-it-works) explains the whole system at a high level.` },
        ],
      },
      {
        id: 'unique',
        label: 'What makes it different',
        blocks: [
          {
            ul: [
              '**Few parts, many robots.** Every part has the same connector face, so any module joins any other module, the master box or a tool tip. Rebuilding an arm into a rover means rearranging the same parts, not buying new ones.',
              '**No wiring.** Power and data flow through the connectors to the master box, so there are no cables to plug, route or lose.',
              '**Real actuators.** Each module moves on two ST3215 serial bus servos, the kind used in real robot arms, not hobby toys.',
              '**Control from an app.** Free for Windows and Android: move each joint with a slider, save poses and play them back as a motion.',
              '**Built to be rebuilt.** Join by hand, take apart by hand — made for a workshop where every group builds something different.',
            ],
          },
          { p: `Good to know: ${facts.manual}` },
        ],
      },
      {
        id: 'tool-tips',
        label: 'Tool tips',
        blocks: [
          { p: facts.tips },
          { image: { ...shape('2027/all-parts'), caption: 'One of each TETROBOT V1.0 part. The three tool tips are the wheel, the gripper and the camera + light.' } },
          {
            cards: [
              partCard('gripper', 'Turns the end of a chain into a hand that picks things up. In every kit, and sold on its own.'),
              partCard('wheel', `A wheel with its own motor, so a build can drive. In the ${kitList.filter(canDrive).map((k) => k.size).join(' and ')} kits, and sold one by one.`),
              partCard('camera', 'An ESP32-CAM camera and 16 colour LEDs on the end of a build. It also works as a desk light. In every kit.'),
            ],
          },
        ],
      },
      {
        id: 'builds',
        label: 'What you can build',
        blocks: [
          { p: facts.builds },
          {
            cards: [
              { title: 'Pick-and-place arm', body: 'Modules joined into an arm, gripper on the end.', to: '/build/pick-and-place-arm', ...IMG.arm },
              { title: 'Rover', body: 'The Master Box with a wheel on each side.', to: ROVER_PATH, ...IMG.roverCross },
              { title: 'Rover with a gripper', body: 'Four wheels to drive, and a gripper in front.', to: guidesOn ? `${ROVER_PATH}#with-arm` : ROVER_PATH, ...IMG.roverGripper },
              { title: 'Camera robot', body: 'A rover with the Camera & Light Tip, so it sees where it goes.', to: '/how-it-works', ...IMG.roverCamera },
              { title: 'Adjustable desk lamp', body: 'A tall build with the camera + light tip on top.', to: '/build/desk-lamp', ...IMG.towerHead },
            ],
          },
        ],
      },
      {
        id: 'shapes',
        label: 'Shapes',
        blocks: [
          { p: 'More shapes the same parts can make. These are 3D renders of TETROBOT V1 parts.' },
          {
            cards: [
              { title: 'Rover with a gripper', body: 'Four wheel tips to drive, a gripper arm at one end and the camera + light tip at the other.', ...shape('2027/rover-arm-large-kit') },
              { title: 'Cross rover', body: 'A wheel tip on each side of the master box: the smallest robot that drives.', ...shape('2027/four-wheel-rover') },
              { title: 'Dual-arm work cell', body: 'Two arms with grippers working side by side over a tray.', ...shape('dual-arm-cell') },
            ],
          },
        ],
      },
      {
        id: 'videos',
        label: 'Videos',
        blocks: [
          { video: { ...kitVideo, caption: 'Real TETROBOT V1.0 hardware, joined by hand.' } },
          // V1 demo next; the one after it is an earlier prototype. Add more V1 build videos here as they go up.
          ...(v1Video?.id
            ? [{ video: { id: v1Video.id, title: v1Video.title, caption: 'The TETROBOT V1 demo: one modular robot kit, joined by hand into different shapes.' } }]
            : []),
          ...(techgiumVideo?.id
            ? [{ video: { id: techgiumVideo.id, title: techgiumVideo.title, caption: 'Earlier prototype: the solo-built modular robotic arm that took 2nd place at TechGium by L&T Technology Services.' } }]
            : []),
          { p: `More on the [YouTube channel](${social.youtube}) and the [build videos page](/prototypes).` },
        ],
      },
      {
        id: 'buy',
        label: 'Kits and prices',
        blocks: [
          { kits: 'compare' },
          { p: facts.offer },
          {
            facts: [
              ['Controller', 'ESP32-C3 in the master box'],
              ['Actuators', '2 × ST3215 serial bus servos per module (twist + bend)'],
              ['Joining', 'By hand; power and data pass through the connectors'],
              ['Control', 'Tetrobot app for Windows and Android'],
              ['Ships from', 'Bengaluru, to anywhere in India'],
              ['Warranty', `${store.kitWarrantyMonths} months on motors and electronics`],
            ],
          },
        ],
      },
    ],
  },

  /* ----------------------------------------------------------- how it works */
  {
    path: '/how-it-works',
    label: 'How it works',
    kicker: 'How it works',
    kind: 'page',
    title: 'How TETROBOT Works — Modules, Master Box, App',
    description:
      'How TETROBOT works: 2-DOF modules join by hand, power and data flow to an ESP32-C3 master box, and you control it all from an app for Windows and Android.',
    h1: 'How TETROBOT works',
    lead: 'Four parts, one idea: build a robot out of a few kinds of block, then rebuild it into a different robot with the same blocks.',
    image: IMG.line.src,
    imageAlt: IMG.line.alt,
    sections: [
      {
        id: 'modules',
        label: 'Modules',
        blocks: [
          { p: `${facts.module} Chain two modules and you have four degrees of freedom; add more for longer arms, more legs or taller towers.` },
          { image: { ...IMG.bend, caption: 'Each module twists and bends.' } },
        ],
      },
      {
        id: 'connecting',
        label: 'Joining parts',
        blocks: [
          { p: facts.connector },
          { p: 'Every part has the same universal connector faces, so any part can join any other part: module to module, module to master box, module to tool tip. Use a cylinder module to make a chain longer, and a cuboid module where the shape branches.' },
        ],
      },
      {
        id: 'master-box',
        label: 'The master box',
        blocks: [
          { p: `${facts.master} Every build connects back to this one box, so there is one thing to charge and one thing to switch on.` },
        ],
      },
      {
        id: 'tool-tips',
        label: 'Tool tips',
        blocks: [{ p: `${facts.tips} A tip joins the end of a chain the same way a module does.` }],
      },
      {
        id: 'app',
        label: 'The app',
        blocks: [
          { p: facts.app },
          { ul: ['**Sliders** move one joint at a time, so you can pose a build step by step. Bend covers half a turn, twist a full turn.', '**Motions** string saved poses together into a movement you can play back.', '**No internet needed to drive:** the app talks to the master box over its own Wi-Fi. Get it on the [software page](/software#download).'] },
        ],
      },
      {
        id: 'workflow',
        label: 'From parts to robot',
        blocks: [
          {
            steps: [
              { title: 'Pick a shape', body: 'An arm, a rover, a lamp — or something new. The [build guides](/build) are a good start.' },
              { title: 'Join the parts by hand', body: 'Modules and tool tips join onto the master box and each other. No wiring.' },
              ...SETUP_STEPS.slice(1),
              { title: 'Pose and animate', body: 'Move each joint with its slider, then save poses and play them back as a motion.' },
              { title: 'Rebuild', body: 'Take it apart by hand and build the next shape from the same parts.' },
            ],
          },
          { p: `Good to know: ${facts.manual}` },
        ],
      },
    ],
  },

  /* ----------------------------------------------------------------- build */
  {
    path: '/build',
    label: 'Build guides',
    kicker: 'Build',
    kind: 'index',
    title: 'TETROBOT Build Guides — Rover, Desk Lamp, Robot Arm',
    description:
      'Step-by-step TETROBOT build guides: a two-wheeled rover, an adjustable desk lamp and a pick-and-place robot arm, all from the same modular robot parts.',
    h1: 'TETROBOT build guides',
    lead: guidesOn
      ? 'Three builds from the same parts, step by step. New to TETROBOT? Start with the Getting started page.'
      : 'Three builds from the same parts. Each one starts the same way — charge, get the app, connect. Full step-by-step instructions are coming soon.',
    image: IMG.armReach.src,
    imageAlt: IMG.armReach.alt,
    sections: [
      {
        id: 'guides',
        label: 'Guides',
        blocks: [
          {
            cards: [
              guidesOn
                ? { title: 'Build a four-wheel rover', body: 'Four mecanum wheels on the Master Box, then the same rover with a gripper arm. Needs wheels: Large or Mega kit.', to: ROVER_PATH, ...IMG.roverCross }
                : { title: 'Build a 2-wheel rover', body: 'A rover on mecanum wheel tips, and the same rover with a gripper arm. Needs wheels: Large or Mega kit.', to: ROVER_PATH, ...IMG.roverGripper },
              { title: 'Make a desk lamp', body: 'An adjustable desk lamp with the Camera & Light Tip, aimed from the app. Works with every kit.', to: '/build/desk-lamp', ...IMG.towerHead },
              { title: 'Pick-and-place arm', body: 'A robot arm with the Gripper Tip that picks something up and puts it down. Works with every kit.', to: '/build/pick-and-place-arm', ...IMG.arm },
            ],
          },
        ],
      },
      ...(guidesOn
        ? [
          {
            id: 'more',
            label: 'More guides',
            blocks: [
              {
                cards: [
                  { title: 'Getting started', body: 'Charge, connect, first move, and fixes for common problems.', to: '/getting-started' },
                  { title: 'TETROBOT with ROS 2', body: 'What the ROS 2 package does and how it is used. The download is upcoming.', to: '/ros2' },
                  { title: 'SO-101 setup guide', body: 'LeRobot install, calibration and the first run of an SO-101 arm.', to: '/so101-setup' },
                ],
              },
            ],
          },
          ]
        : []),
      {
        id: 'setup',
        label: 'Before every build',
        blocks: guidesOn
          ? [{ steps: SETUP_STEPS }, { p: 'First time? The [Getting started page](/getting-started) goes through charging, connecting and your first move, with fixes for common problems.' }]
          : [{ steps: SETUP_STEPS }],
      },
    ],
  },
  guide({
    path: '/build/pick-and-place-arm',
    label: 'Pick-and-place arm',
    title: 'Build a Pick-and-Place Robot Arm with TETROBOT',
    description:
      'Build guide: a TETROBOT pick-and-place robot arm with the gripper tip, controlled from the Tetrobot app. Full steps coming soon.',
    h1: 'Build a pick-and-place robot arm',
    lead: 'TETROBOT modules joined into a robot arm with the gripper tip, to pick an object up and put it somewhere else.',
    img: IMG.arm,
    kit: `**Kits with the parts for an arm:** ${kitsFor((k) => k.contents.gripper > 0)}.`,
    about: 'A pick-and-place arm is one of the TETROBOT demo builds: modules joined by hand into an arm, with the gripper tip on the end. You pose it with the joint sliders in the app and play the poses back as a motion.',
    real: {
      title: 'Build a Pick-and-Place Robot Arm with TETROBOT',
      description: 'Step by step: join a TETROBOT Master Box, two modules and the Gripper Tip into a robot arm, then pick something up and save the move in the app.',
      main: buildGuides.arm,
    },
  }),
  guide({
    path: ROVER_PATH_OLD,
    label: '2-wheel rover',
    title: 'Build a Two-Wheeled Rover with TETROBOT',
    description:
      'Build guide: a two-wheeled TETROBOT rover with mecanum wheel tips, plus the wheeled rover with a gripper arm. Full steps coming soon.',
    h1: 'Build a 2-wheel rover',
    lead: 'A TETROBOT that rolls on mecanum wheel tips — and the same rover with a gripper arm on top.',
    img: guidesOn
      ? { ...IMG.roverCross, caption: 'Photo: the cross rover. A Mecanum Wheel Tip on each face of the Master Box.' }
      : { ...IMG.roverGripper, caption: 'Photo: a rover with four wheels and the gripper, built from the Large kit.' },
    kit: `**Kits with wheels:** ${kitsFor(canDrive)}. ${kits.small.size}: ${kits.small.notIncluded}`,
    about: 'The two-wheeled rover and the wheeled rover with a gripper arm are TETROBOT demo builds. Both use the mecanum wheel tip; the second adds the gripper.',
    real: {
      path: ROVER_PATH,
      label: 'Rover',
      title: 'Build a Four-Wheel Rover with TETROBOT (was the Two-Wheel Rover Guide)',
      description: 'The four-wheel rover guide, earlier called the two-wheel rover. Step by step: four Mecanum Wheel Tips on the TETROBOT Master Box make a rover that drives forward, sideways and turns. Then add an arm with a gripper.',
      h1: 'Build a four-wheel rover',
      lead: 'Four Mecanum Wheel Tips on the Master Box: the smallest TETROBOT that drives. Then the same rover with an arm and a gripper.',
      about: 'This guide was called the 2-wheel rover before. The rover stands on four wheels, so that is its name now. The cross rover is the quickest TETROBOT build: the Master Box and four Mecanum Wheel Tips, no modules. It drives forward, sideways and turns on the spot. Further down, the same wheels carry an arm with a gripper.',
      main: buildGuides.rover,
      more: {
        id: 'with-arm',
        label: 'Rover with an arm',
        intro: 'The next step: the same four wheels, with an arm and a gripper in front. It drives up to something, picks it up and carries it away.',
        img: { ...IMG.rover, caption: 'Photo: a rover with four wheels, a gripper and a camera.' },
        guide: buildGuides.roverArm,
      },
    },
  }),
  guide({
    path: '/build/desk-lamp',
    label: 'Desk lamp',
    title: 'Make an Adjustable Robotic Desk Lamp with TETROBOT',
    description:
      'Build guide: an adjustable TETROBOT desk lamp with the ESP32-CAM camera + colour LED tip, aimed from the app. Full steps coming soon.',
    h1: 'Make a desk lamp',
    lead: 'TETROBOT modules built into a tall shape with the camera + light tip on top: an adjustable desk lamp you aim from the app.',
    img: IMG.towerHead,
    kit: `**Kits with the Camera & Light Tip:** ${kitsFor((k) => k.contents.camera > 0)}.`,
    about: 'The adjustable desk lamp is a TETROBOT demo build. The camera + light tip carries an ESP32-CAM camera and 16 colour LEDs, and also works as a desk light.',
    real: {
      title: 'Make an Adjustable Robotic Desk Lamp with TETROBOT',
      description: 'Step by step: stack TETROBOT modules on the Master Box, put the Camera & Light Tip on top, then aim the lamp and set its light from the app.',
      main: buildGuides.lamp,
    },
  }),

  /* ------------------------------------------------------- getting started */
  {
    path: '/getting-started',
    label: 'Getting started',
    kicker: 'Getting started',
    kind: 'page',
    draft: !guidesOn,
    title: 'Getting Started with TETROBOT — Charge, Connect, First Move',
    description:
      'Your first hour with a TETROBOT kit: get the app, charge, join the parts, connect over the robot’s own Wi-Fi, make the first move, and fix common problems.',
    h1: 'Getting started with TETROBOT',
    lead: 'From the box to the first move: get the app, charge, build, connect and drive. With fixes for the problems people meet first.',
    image: IMG.kit.src,
    imageAlt: IMG.kit.alt,
    sections: gettingStartedSections,
  },

  /* ------------------------------------------------------------------ ROS 2 */
  {
    path: '/ros2',
    label: 'ROS 2',
    kicker: 'For developers',
    kind: 'page',
    draft: !guidesOn,
    title: 'TETROBOT and ROS 2 — What the Package Does (Download Upcoming)',
    description:
      'The tetrobot_ros2 package: ros2_control, a robot model built from the shape you joined, cmd_vel, Gazebo and a pretend robot. The download is upcoming; the details and the honest status are here.',
    h1: 'TETROBOT with ROS 2',
    lead: 'A ROS 2 package for a robot whose shape is not fixed: the model, the joints and the drive follow the parts you joined. The download is upcoming. This page shows what it does and how it is used.',
    image: IMG.rover.src,
    imageAlt: IMG.rover.alt,
    sections: ros2Sections,
  },

  /* ------------------------------------------------------------ SO-101 setup */
  {
    path: '/so101-setup',
    label: 'SO-101 setup guide',
    kicker: 'Setup guide',
    kind: 'howto',
    draft: !guidesOn,
    title: 'SO-101 Setup Guide — LeRobot Install, Calibrate, First Run',
    description:
      'Set up an SO-101 leader and follower arm with Hugging Face LeRobot: install, find the USB ports, set motor IDs, calibrate and teleoperate. With the exact commands.',
    h1: 'SO-101 setup guide',
    lead: 'From the box to the follower arm copying the leader arm, with LeRobot. For assembled arms and DIY kits.',
    image: '/products/so101/SO101_Follower.webp',
    imageAlt: imageAlt['/products/so101/SO101_Follower.webp'] ?? 'SO-101 follower arm',
    sections: so101Sections,
  },

  /* ------------------------------------------------------------- use cases */
  {
    path: '/use-cases',
    label: 'Use cases',
    kicker: 'Who it’s for',
    kind: 'page',
    title: 'TETROBOT Use Cases — Robotics Workshops, Schools, Labs',
    description:
      'Where TETROBOT fits: robotics workshops, school and college labs, students and makers, R&D teams, and demos and exhibitions. Rent per workshop or buy kits.',
    h1: 'Where TETROBOT fits',
    lead: facts.audience,
    image: IMG.roverGripper.src,
    imageAlt: IMG.roverGripper.alt,
    sections: [
      {
        id: 'workshops',
        label: 'Robotics workshops',
        blocks: [
          { p: 'For companies that run robotics workshops in schools and colleges, one set of TETROBOT parts covers many sessions: an arm in one, a rover in the next, a lamp after that. Groups build different robots from the same kit, and the kit goes back in the box at the end — no wiring to undo.' },
          { p: `Kits can be rented per workshop or bought. The [Large kit](/shop/${kits.large.slug}), ${rupees(kits.large.price)}, covers the arm, the rover and the lamp. [Book a demo](/contact) to see one.` },
        ],
      },
      {
        id: 'schools-colleges',
        label: 'School & college labs',
        blocks: [
          { p: 'A robotics lab gets real actuators (ST3215 serial bus servos), a real controller (ESP32-C3) and an app students can use on day one. The same kit teaches joints and degrees of freedom, kinematics, and planning a movement as a sequence of poses — then gets rebuilt for the next batch.' },
          { p: `The [Large kit](/shop/${kits.large.slug}), ${rupees(kits.large.price)}, suits most colleges. Labs that want bigger builds or two grippers can take [Mega](/shop/${kits.mega.slug}), ${rupees(kits.mega.price)}.` },
        ],
      },
      {
        id: 'students-makers',
        label: 'Students & makers',
        blocks: [
          { p: 'Build a robot without designing a chassis, printing brackets or wiring a harness. Start from the [build guides](/build), then make a shape nobody has tried. Want to try TETROBOT first? The [Small kit](/shop/tetrobot-kit-v1-small) makes an arm or a camera lamp. Extra modules and tool tips are in the [shop](/shop).' },
        ],
      },
      {
        id: 'rnd',
        label: 'R&D teams',
        blocks: [
          { p: 'Try a robot shape before you commit to custom hardware: an arm with more reach, a different wheel layout, a camera on a moving head. Change the shape by rearranging the same modules instead of redesigning parts.' },
        ],
      },
      {
        id: 'exhibitions',
        label: 'Demos & exhibitions',
        blocks: [
          { p: `A robot that turns into a different robot in front of a crowd makes a good demo.` },
        ],
      },
    ],
  },

  /* ------------------------------------------------------------------- FAQ */
  {
    path: '/faq',
    label: 'FAQ',
    kicker: 'FAQ',
    kind: 'faq',
    title: 'TETROBOT FAQ — Modular Robot Kit Questions Answered',
    description:
      'Answers about TETROBOT: what it is, who makes it, whether it is self-reconfiguring, how modules connect, what it costs, and how to buy or rent kits.',
    h1: 'TETROBOT: frequently asked questions',
    lead: 'Straight answers about TETROBOT and Nischay Robotics. Something missing? Ask on the contact page.',
    image: IMG.modules.src,
    imageAlt: IMG.modules.alt,
    sections: [{ id: 'questions', label: 'Questions', blocks: [{ qa: faq }] }],
  },

  /* ----------------------------------------------------------------- about */
  {
    path: '/about',
    label: 'About',
    kicker: 'About',
    kind: 'about',
    title: 'About Nischay Robotics — Founder Nischay Sai D R',
    description:
      'Nischay Robotics is a Bengaluru robotics product company making TETROBOT, founded by Nischay Sai D R. The story, the milestones and the long-term vision.',
    h1: 'About Nischay Robotics',
    lead: facts.maker,
    image: IMG.towerStart.src,
    imageAlt: IMG.towerStart.alt,
    sections: [
      {
        id: 'company',
        label: 'The company',
        blocks: [
          { p: `Nischay Robotics makes [TETROBOT](/tetrobot). ${facts.oneLiner} Everything is designed, printed, assembled and tested in Bengaluru.` },
        ],
      },
      {
        id: 'founder',
        label: 'The founder',
        blocks: [
          { p: `${facts.founder} ${facts.founderStudy}` },
          { p: 'TETROBOT came out of more than a year of building, breaking and fixing robots at home, on a desk in Bengaluru, with printed parts and off-the-shelf servos.' },
          { p: 'The full story is on the blog: [the TETROBOT origin story](/blog/tetrobot-origin-story).' },
        ],
      },
      {
        id: 'milestones',
        label: 'Milestones',
        blocks: [{ ul: facts.milestones }],
      },
      {
        id: 'vision',
        label: 'Vision',
        blocks: [{ p: facts.vision }, { p: facts.rd }],
      },
      {
        id: 'find-us',
        label: 'Find us',
        blocks: [
          {
            ul: [
              `Email: ${contact.email}`,
              `[LinkedIn company page](${social.linkedinCompany})`,
              `[YouTube](${social.youtube})`,
              `[GitHub](${social.github})`,
              ...(social.discord ? [`[Discord](${social.discord})`] : []),
              `[Linktree](${social.linktree})`,
            ],
          },
        ],
      },
    ],
  },

  /* ------------------------------------------------------------------ blog */
  {
    path: '/blog',
    label: 'Blog',
    kicker: 'Blog',
    kind: 'index',
    title: 'Blog — Nischay Robotics',
    description:
      'Notes from building TETROBOT at Nischay Robotics: the origin story and lessons from a year of failed robot locks.',
    h1: 'The Nischay Robotics blog',
    lead: 'Notes from building TETROBOT.',
    image: IMG.towerStart.src,
    imageAlt: IMG.towerStart.alt,
    sections: [{ id: 'posts', label: 'Posts', blocks: [] /* ContentPage lists `posts` here */ }],
  },
  {
    path: '/blog/tetrobot-origin-story',
    label: 'The TETROBOT origin story',
    kicker: 'Blog',
    kind: 'article',
    date: '2026-12-03',
    parent: { label: 'Blog', path: '/blog' },
    title: 'The TETROBOT Origin Story — Nischay Robotics',
    description:
      'How TETROBOT started: more than a year of building, breaking and fixing robots at home in Bengaluru, a 2nd place at TechGium, and Lego for real robots.',
    h1: 'The TETROBOT origin story',
    lead: 'How TETROBOT came out of more than a year of building, breaking and fixing robots at home in Bengaluru.',
    image: IMG.kit.src,
    imageAlt: IMG.kit.alt,
    sections: [
      {
        id: 'start',
        label: 'A desk in Bengaluru',
        blocks: [
          { p: 'I am Nischay Sai D R, robotics engineer and founder of Nischay Robotics, Bengaluru, and a final-year Information Science and Engineering student at RNS Institute of Technology. I build robots at home — on a desk, with printed parts and off-the-shelf servos, not in a lab.' },
        ],
      },
      {
        id: 'arm',
        label: 'A modular arm',
        blocks: [
          { p: 'I built a modular robotic arm — designed, printed and wired alone — that took 2nd place at TechGium by L&T Technology Services.' },
        ],
      },
      {
        id: 'year',
        label: 'Building, breaking, fixing',
        blocks: [{ p: 'For more than a year after that, I kept building, breaking and fixing. The lessons are in [what I learned from 1 year of failed robot locks](/blog/lessons-from-a-year-of-failed-robot-locks).' }],
      },
      {
        id: 'tetrobot',
        label: 'TETROBOT',
        blocks: [
          { p: `What came out of it is TETROBOT. ${facts.oneLiner} ${facts.what}` },
          { p: `${facts.module} ${facts.master} ${facts.app}` },
          { p: facts.manual },
        ],
      },
      {
        id: 'next',
        label: 'What is next',
        blocks: [{ p: facts.offer }, { p: facts.kit }, { p: facts.vision }],
      },
    ],
  },
  {
    path: '/blog/lessons-from-a-year-of-failed-robot-locks',
    label: 'What I learned from 1 year of failed robot locks',
    kicker: 'Blog',
    kind: 'article',
    date: '2026-12-03',
    parent: { label: 'Blog', path: '/blog' },
    title: 'What I Learned from 1 Year of Failed Robot Locks',
    description:
      'Lessons from a year of failed modular robot locks: precision, PLA flex, torque vs weight, magnets, electromagnets, flyback spikes, and why TETROBOT V1 is joined by hand.',
    h1: 'What I learned from 1 year of failed robot locks',
    lead: 'The connector between modules took more than a year of building, breaking and fixing. These are the lessons, in my own words.',
    image: IMG.modules.src,
    imageAlt: IMG.modules.alt,
    sections: [
      {
        id: 'lessons',
        label: 'Lessons',
        blocks: [
          // The founder's own words (sent 2026-12-03). Publish as written.
          {
            steps: [
              { title: 'Precision is the whole game.', body: 'A shape-changing joint needs roughly 0.01 mm and 0.1° accuracy, at low weight. Affordable motors and home-printed PLA can’t easily give that.' },
              { title: '1 mm of bend is a huge error.', body: 'PLA parts have layer lines, crack along them and flex under load. In a chain of modules, small flex adds up.' },
              { title: 'Torque vs weight is a loop.', body: 'Stronger motors are heavier, and heavier modules need stronger motors.' },
              { title: 'Alignment magnets snap hard on approach and need a hard pull to separate.', body: 'That jerk shakes the whole robot.' },
              { title: 'My electromagnet lock looked perfect on paper.', body: 'In real life, a tiny bend in the joint pulled it off its face, because electromagnets are only strong straight-on.' },
              { title: 'A lock that only grips at the centre lets the joint bend and one edge open up.', body: 'A good lock has to hold the outer edge too, like a space-station docking ring.' },
              { title: 'One electromagnet’s flyback spike kept crashing my ESP32’s Wi-Fi.', body: 'A diode and a capacitor fixed what looked like a software bug.' },
              { title: 'Split big parts into small screwed pieces.', body: 'When something breaks, I reprint one small piece, not the whole module.' },
              { title: 'That’s why V1 is joined by hand:', body: 'get a reliable product into people’s hands now, and keep the automatic version as research.' },
            ],
          },
        ],
      },
      {
        id: 'result',
        label: 'Where it ended up',
        blocks: [
          { p: `${facts.connector} ${facts.manual}` },
          { p: 'See [how TETROBOT works](/how-it-works), or read [the TETROBOT origin story](/blog/tetrobot-origin-story).' },
        ],
      },
    ],
  },

  {
    path: '/blog/st3215-servo-setup',
    label: 'ST3215 servo setup: what to know before you power it',
    kicker: 'Blog',
    kind: 'article',
    date: '2027-01-02',
    draft: !guidesOn,
    parent: { label: 'Blog', path: '/blog' },
    title: 'ST3215 Servo Setup — IDs, Power and Five Rules',
    description:
      'How to set up an ST3215 (Feetech STS3215) serial bus servo: what you need, 7.4 V or 12 V, setting IDs one by one, and five rules that save servos.',
    h1: 'ST3215 servo setup: what to know before you power it',
    lead: 'The ST3215 is the servo inside SO-101 arms and TETROBOT modules. Here is what to know before you power the first one.',
    image: '/products/st3215/st3215-front.jpg',
    imageAlt: imageAlt['/products/st3215/st3215-front.jpg'],
    sections: st3215PostSections,
  },
  {
    path: '/blog/so101-in-india-what-to-buy',
    label: 'SO-101 in India: what to buy',
    kicker: 'Blog',
    kind: 'article',
    date: '2027-01-02',
    draft: !guidesOn,
    parent: { label: 'Blog', path: '/blog' },
    title: 'SO-101 Robot Arm in India — What to Buy',
    description:
      'Buying an SO-101 LeRobot arm in India: assembled or DIY, leader and follower or follower only, 7.4 V or 12 V, and what else you need to start.',
    h1: 'SO-101 in India: what to buy',
    lead: 'Assembled or DIY, one arm or two, 7.4 V or 12 V: a short guide to choosing an SO-101 arm and what else you need.',
    image: '/products/so101/SO101_Follower.webp',
    imageAlt: imageAlt['/products/so101/SO101_Follower.webp'] ?? 'SO-101 follower arm',
    sections: so101IndiaPostSections,
  },

  /* --------------------------------------------------------------- contact */
  {
    path: '/contact',
    label: 'Contact',
    kicker: 'Contact',
    kind: 'contact',
    title: 'Book a TETROBOT Demo or Rent Kits — Nischay Robotics',
    description:
      'Book a TETROBOT demo or rent modular robot kits for your workshop, school or college lab. Email hello@nischayrobotics.in or send the form.',
    h1: 'Book a demo / Rent a kit for your workshop',
    lead: cta.body,
    image: IMG.arm.src,
    imageAlt: IMG.arm.alt,
    sections: [
      { id: 'form', label: 'Send a request', blocks: [{ form: 'contact' }] },
      {
        id: 'email',
        label: 'Email & other ways',
        blocks: [
          { p: `Email **${contact.email}** — it reaches the founder directly.` },
          { p: `Orders and deliveries: ${contact.support}. Quick questions: [WhatsApp](${links.whatsapp}). Everything else: the [community page](/community).` },
        ],
      },
    ],
  },
]

/* -- Lookups --------------------------------------------------------------- */

export const publishedDocs = docs.filter((d) => !d.draft)
export const findDoc = (path: string) => publishedDocs.find((d) => d.path === path)
export const posts = publishedDocs
  .filter((d) => d.kind === 'article')
  .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))

/** Breadcrumb trail for a doc, Home first. */
export const trailFor = (d: Doc) => [
  { name: 'Home', path: '/' },
  ...(d.parent ? [{ name: d.parent.label, path: d.parent.path }] : []),
  { name: d.label, path: d.path },
]

/* -- Plain text (llms-full.txt) -------------------------------------------- */

/** Strips the inline markup: [text](/path) → text (url), **x** → x. */
export function plain(s: string, siteUrl: string) {
  return s
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text: string, href: string) =>
      `${text} (${href.startsWith('/') ? siteUrl + href : href})`,
    )
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
}

export function docToText(d: Doc, siteUrl: string): string {
  const out: string[] = [`## ${d.h1}`, `URL: ${siteUrl}${d.path}`, '', plain(d.lead, siteUrl)]
  for (const s of d.sections) {
    const lines: string[] = []
    for (const b of s.blocks) {
      if ('p' in b) lines.push(plain(b.p, siteUrl))
      else if ('code' in b) lines.push(b.code)
      else if ('upcoming' in b) lines.push(`${b.upcoming}: upcoming`)
      else if ('ul' in b) lines.push(b.ul.map((x) => `- ${plain(x, siteUrl)}`).join('\n'))
      else if ('steps' in b) lines.push(b.steps.map((x, i) => `${i + 1}. ${x.title}: ${plain(x.body, siteUrl)}`).join('\n'))
      else if ('cards' in b) lines.push(b.cards.map((x) => `- ${x.title}: ${plain(x.body, siteUrl)}`).join('\n'))
      else if ('facts' in b) lines.push(b.facts.map(([k, v]) => `- ${k}: ${v}`).join('\n'))
      else if ('qa' in b) lines.push(b.qa.map((x) => `Q: ${x.q}\nA: ${plain(x.a, siteUrl)}`).join('\n\n'))
      else if ('kits' in b) lines.push(kitList.map((k) => `- ${plain(kitFact(k), siteUrl)}`).join('\n'))
      else if ('video' in b) lines.push(`Video: ${b.video.title} — https://www.youtube.com/watch?v=${b.video.id} (${b.video.caption})`)
    }
    if (lines.length) out.push('', `### ${s.label}`, '', lines.join('\n\n'))
  }
  return out.join('\n')
}
