/* ============================================================================
   SITE CONTENT — single source of truth.
   Everything the site says lives here. Components render it; they don't own it.

   ┌────────────────────────────────────────────────────────────────────────┐
   │  PLACEHOLDERS TO SWAP LATER — search for "TODO:" in this file.         │
   │   1. links.docs        — Tetrobot docs, once written                   │
   │   2. videos[1..]       — YouTube IDs for the other prototype clips     │
   │   3. contact.*         — hello@ / support@ / nischay@ (Zoho Mail)      │
   │  The logo mark lives in src/components/ui/Logo.tsx (one file, one SVG).│
   └────────────────────────────────────────────────────────────────────────┘
   ========================================================================= */

import { kitContentsText, kits, rndPrices, rupees, so101Prices } from './prices.ts'

export const company = {
  name: 'Nischay Robotics',
  short: 'NR',
  founded: 2026,
  location: 'Bengaluru, Karnataka, India',
  descriptor: 'TETROBOT · modular robot building blocks',
  tagline: 'Robots that can be any shape.',
} as const

export const links = {
  github: 'https://github.com/NischaySai35',
  // The earlier graph-runtime desktop demo, with its source. The app's own source is private.
  githubTetrobot: 'https://github.com/NischaySai35/robo4',
  // Earlier work: the wireless web interface for the modular arm.
  githubArmInterface: 'https://github.com/NischaySai35/Tetrobot_robotic_arm',
  linkedin: 'https://www.linkedin.com/in/nischaysai35',
  youtube: 'https://www.youtube.com/channel/UCAeIffBz9DDeHo-DKEr1x7g',
  instagram: 'https://www.instagram.com/nischay_sai_35',
  x: 'https://x.com/sai_nischay',
  // wa.me needs the full international number with no "+", spaces or leading 0.
  whatsapp: 'https://wa.me/918147447343',
  // TODO: point at real docs once they exist. `null` renders the button as
  // "Docs — coming soon" and disables it, rather than shipping a dead link.
  docs: null as string | null,
  // Permanent invite (never expires) into #welcome. Set to `null` and every
  // "Join the Discord" button renders as "opening soon" instead.
  discord: 'https://discord.gg/XuX7EaHkw2' as string | null,
} as const

export const contact = {
  /** General questions. */
  email: 'hello@nischayrobotics.in',
  /** Orders, delivery, repairs, refunds, complaints. */
  support: 'support@nischayrobotics.in',
  /** The founder directly: partnerships, incubation, press. */
  founder: 'nischay@nischayrobotics.in',
  phone: '+91 8147447343',
} as const

/* -- Hero ------------------------------------------------------------------ */

export const hero = {
  eyebrow: 'Modular shape-changing robotics · Bengaluru',
  titleLines: ['Robots that', 'can be', 'any shape.'],
  body: 'TETROBOT is Lego for real robots. Join modules, a Master Box and tool tips by hand into a rover, an arm, a desk lamp or your own shape, and control it from a free app. Three kits: Small, Large and Mega.',
  stats: [
    { value: '3 kits', label: 'Small, Large and Mega, all joined by hand' },
    { value: '21', label: 'configurations from one hardware set' },
    { value: '2-DOF', label: 'every module bends and twists — add more for more shapes' },
  ],
} as const

/* -- Pillars --------------------------------------------------------------- */

export const pillars = [
  {
    id: 'swarm',
    index: '01',
    title: 'Shape-changing swarms',
    body: 'Interconnected microbot units that latch, release and re-latch to become a different machine. Collective movement, adaptive structures, one hardware set with many bodies.',
    accent: 'gold',
  },
  {
    id: 'modular',
    index: '02',
    title: 'Modular manipulators',
    body: 'Robotic arms built from repeating segments with flexible extension and self-locking joints. Add modules for reach, remove them for a tighter envelope — same controller either way.',
    accent: 'aqua',
  },
  {
    id: 'software',
    index: '03',
    title: 'Graph-native software',
    body: 'Tetrobot treats a robot as a live graph of modules and latches, not a fixed kinematic tree. Reconfiguration becomes a graph edit instead of a restart.',
    accent: 'iris',
  },
] as const

/* -- Tetrobot: the differentiator ------------------------------------------ */

export const tetrobot = {
  name: 'Tetrobot',
  kicker: 'The software',
  headline: 'A tree cannot describe a robot that rebuilds itself.',
  intro:
    'Conventional robotics stacks describe a machine as a kinematic tree: one root, and every link with exactly one parent, fixed the moment the description is loaded. That is a fine model for an arm bolted to a floor. It is the wrong model for a robot whose body is not decided yet.',
  problem: {
    title: 'What a tree assumes',
    points: [
      'One permanent root, chosen before the robot ever moves.',
      'Every link has exactly one parent — so no closed loops.',
      'The structure is fixed at load time and never changes.',
    ],
  },
  solution: {
    title: 'What a shape-changer actually does',
    points: [
      'Modules join and leave while the robot is running.',
      'Modules latch to each other, closing kinematic loops.',
      'Any module can become the base — the root moves.',
    ],
  },
  capabilities: [
    {
      title: 'Dynamic topology',
      body: 'Modules hot-join and drop out at runtime. The graph is rewritten in place; nothing respawns, nothing reloads.',
    },
    {
      title: 'Cycles are first-class',
      body: 'When modules latch into a ring, the closed loop is a legal state — not a validation error to be worked around.',
    },
    {
      title: 'Floating root',
      body: 'No baked base frame. Whichever module is anchored right now is the root, and transforms resolve relative to it per query.',
    },
    {
      title: 'Morphology as data',
      body: 'A target shape is a graph state. Getting there is a solved sequence of node and edge transitions — planning over structure, not just over joint angles.',
    },
  ],
  status:
    'The Tetrobot app is out for Windows and Android. Earlier work is public on GitHub: the graph-runtime desktop demo and the wireless control interface for the modular arm.',
} as const

/* -- Software downloads ----------------------------------------------------
   The Tetrobot app ships as GitHub releases (public repo, releases only). The site always asks GitHub for
   the LATEST release and picks each platform's installer by filename (see
   lib/releases.ts) — publish a new release and the buttons update by
   themselves. Change `repo` only if the releases move to another repository. */

export const software = {
  name: 'Tetrobot app',
  repo: 'NischaySai35/tetrobot-releases',
  releasesUrl: 'https://github.com/NischaySai35/tetrobot-releases/releases/latest',
  blurb:
    'Drive your TETROBOT from a phone, tablet or computer. The app finds the shape you built and shows the controls that fit it. No robot yet? Tap “Try the demo robot” and look around.',
  firstLaunch:
    'Windows: if SmartScreen warns about an unknown publisher, choose “More info → Run anyway”. Android: open the .apk and allow the install when your phone asks. There is no app for iPhone or iPad.',
} as const

/* -- Prototype videos ------------------------------------------------------
   `id` is the YouTube video ID. Thumbnails are pulled from YouTube's CDN, and
   the player iframe only loads on click — so the page carries no YouTube
   JavaScript until someone actually asks to watch something.
   Add more entries as you upload; the grid reflows on its own.             */

export type Video = {
  /** YouTube video ID — the part after `youtu.be/`. `null` renders a "coming soon" tile. */
  id: string | null
  title: string
  caption: string
  /** Renders full-width at the top of the grid. Exactly one should be featured. */
  featured?: boolean
}

export const videos: readonly Video[] = [
  {
    id: 'RQwUj5jST9s',
    title: 'This is just the START | TETROBOT: One Robot Kit, Any Shape',
    caption: 'Real TETROBOT V1.0 hardware, joined by hand',
    featured: true,
  },
  {
    id: 'uAA7hWnqpAw',
    title: 'TETROBOT V1 — one modular robot kit, any shape',
    caption: 'The TETROBOT V1 demo: one kit, joined by hand into different shapes',
  },
  {
    id: '7i2y1PvKCtw',
    title: 'Solo-built modular robotic arm',
    caption: '2nd place at TechGium by L&T Technology Services — designed, printed and wired alone',
  },
  {
    id: 'v6UweSmTuP4',
    title: 'Early shape-morphing prototype',
    caption: 'Where the latching mechanism started',
  },
  // TODO: send more IDs as you upload and they slot straight into the grid.
] as const

/** The real TETROBOT V1.0 hardware film: the hero button, the kit pages and /tetrobot. */
export const kitVideo = { id: 'RQwUj5jST9s', title: 'This is just the START | TETROBOT: One Robot Kit, Any Shape' } as const

/* -- Configurations --------------------------------------------------------
   Every photo below is the SAME two module chains, rebuilt into a different
   body. Nothing was added between shots — that's the entire point, and it is
   the strongest evidence on the site. Images live in public/visuals/, resized
   from the 4000x3000 originals (see README).                                */

export type Family = 'loop' | 'walker' | 'reach' | 'arch' | 'serpentine' | 'tower'

export const families: Record<Family, { label: string; blurb: string }> = {
  loop: {
    label: 'Closed loops',
    blurb: 'Head latched to tail. A kinematic tree cannot represent these at all.',
  },
  walker: { label: 'Walkers', blurb: 'Multiple ground contacts from a single pair of chains.' },
  reach: { label: 'Reach', blurb: 'One chain anchored, the other working above it.' },
  arch: { label: 'Arches', blurb: 'Both ends anchored, load path closing through the floor.' },
  serpentine: { label: 'Serpentine', blurb: 'Low, continuous curves for crawling and squeezing.' },
  tower: { label: 'Towers', blurb: 'Stacked vertically, standing on the smallest possible base.' },
}

export type Configuration = {
  slug: string
  family: Family
  title: string
  note: string
  /** Portrait source; the grid reserves a taller cell for these. */
  portrait?: boolean
  /** Called out elsewhere on the page as hardware proof of the graph model. */
  keystone?: boolean
}

export const configurations: readonly Configuration[] = [
  { slug: 'cfg-01', family: 'reach', title: 'Manipulator over a chassis', note: 'One chain anchored flat as a base, the other working above it.' },
  { slug: 'cfg-02', family: 'reach', title: 'Overhead reach', note: 'Vertical extension from a low, stable anchor.' },
  { slug: 'cfg-03', family: 'arch', title: 'Braced arch', note: 'Raised span with the body flat behind it for counterweight.' },
  { slug: 'cfg-04', family: 'reach', title: 'High vertical reach', note: 'Near-full extension straight up from the base chain.' },
  { slug: 'cfg-05', family: 'reach', title: 'Crane stance', note: 'Base chain wide, working chain lifted and cantilevered.' },
  { slug: 'cfg-06', family: 'serpentine', title: 'Low crawler', note: 'Flat profile — the shape for getting underneath things.' },
  { slug: 'cfg-07', family: 'loop', title: 'Rectangular frame', note: 'Two chains latched at both ends. A closed loop, not a tree.' },
  { slug: 'cfg-08', family: 'loop', title: 'Chassis frame, head-on', note: 'The same closed frame seen down its axis.' },
  { slug: 'cfg-09', family: 'walker', title: 'Quadruped stance', note: 'Four ground contacts built from two chains.' },
  { slug: 'cfg-10', family: 'walker', title: 'Wide quadruped', note: 'Stance widened for stability over speed.' },
  { slug: 'cfg-11', family: 'walker', title: 'Arched walker', note: 'Body lifted clear of the ground between contact points.' },
  { slug: 'cfg-12', family: 'tower', title: 'Standing column', note: 'Balanced vertically on a base the width of one module.', portrait: true },
  { slug: 'cfg-13', family: 'arch', title: 'Raised head, braced body', note: 'Sensor-forward posture with the mass kept low and back.' },
  { slug: 'cfg-14', family: 'tower', title: 'Full-height tower', note: 'Every module stacked — the tallest the pair will stand.', portrait: true },
  { slug: 'cfg-15', family: 'reach', title: 'Maximum extension', note: 'Every joint straight. The longest span these modules allow.' },
  { slug: 'cfg-16', family: 'reach', title: 'Extended diagonal', note: 'Full length, angled across the floor.' },
  { slug: 'cfg-17', family: 'serpentine', title: 'S-curve', note: 'Opposing bends — the basis of serpentine locomotion.' },
  {
    slug: 'cfg-18',
    family: 'loop',
    title: 'Closed ring',
    note: 'Head latched to tail. This is the cycle a kinematic tree cannot express — and the reason Tetrobot models a graph instead.',
    keystone: true,
  },
  { slug: 'cfg-19', family: 'arch', title: 'Bridge span', note: 'Both ends anchored, spanning a gap under load.' },
  { slug: 'cfg-20', family: 'serpentine', title: 'Coil', note: 'Wound in on itself into the smallest footprint.' },
  { slug: 'cfg-21', family: 'serpentine', title: 'Serpentine crawl', note: 'Travelling wave posture, mid-stride.' },
] as const

export const keystoneConfig = configurations.find((c) => c.keystone) ?? configurations[0]

export const shapeShiftClip = {
  webm: '/visuals/shape-shift.webm',
  poster: '/visuals/shape-shift-poster.jpg',
  title: 'R&D prototype rolling: four wheels, three, two',
  caption:
    'R&D prototype, not TETROBOT V1: the same two chains reconfiguring on the floor into a four-wheeled vehicle, then three, then two — without a human touching them between shapes. TETROBOT V1 modules are joined by hand.',
  duration: '0:29',
}

export const configSection = {
  kicker: 'Evidence',
  headline: 'Two modules. Every one of these.',
  lead: 'These are the R&D prototype chains, the research line behind TETROBOT. Nothing was added between these photographs. The same two chains were rebuilt, by hand and by command, into every body below — walkers, arches, towers, closed rings, a rolling vehicle. Two chains, and every shape on this page.',
  ask: 'Two modules already make all of these. More modules make bigger shapes.',
}

/* -- Founder --------------------------------------------------------------- */

export const founder = {
  name: 'Nischay Sai D R',
  role: 'Robotics engineer & founder · Nischay Robotics, Bengaluru',
  current: {
    title: 'Robotics Engineer',
    period: 'Present',
  },
  education: {
    degree: 'B.E. Information Science & Engineering',
    org: 'RNS Institute of Technology',
    period: '2023 — present',
    note: 'CGPA 9.2',
  },
  bio: [
    'I build robots at home. Not in a lab, not with a grant — on a desk in Bengaluru, with printed parts, off-the-shelf servos and more than a year of building, breaking and fixing.',
    'The hardware taught me the software problem. Every existing stack wanted me to declare my robot\'s body up front and never change it, which is precisely the one thing my robots do. So I started writing my own runtime around a graph instead of a tree.',
    'That work became TETROBOT: modular robot building blocks you join by hand into an arm, a rover or a desk lamp. Nischay Robotics is the product company that makes it.',
  ],
  skills: [
    'ROS 2',
    'Isaac Sim / Isaac ROS',
    'ESP32 / Arduino',
    'BLDC & servo drives',
    'Python',
    'Fusion 360',
    'Blender',
    'AI + robotics integration',
    'Data structures & algorithms',
    'Electromagnetics',
  ],
} as const

/* -- Collaborate ----------------------------------------------------------- */

/* -- Partnerships ----------------------------------------------------------
   Deliberately NOT a headline band any more. Nischay Robotics reads as a
   company with a product; the incubation ask lives inside the company section,
   behind a disclosure, for the people who go looking for it.               */

export const collaborate = {
  kicker: 'Partnerships',
  headline: 'Working with us',
  body: "Nischay Robotics is early and independent. Everything on this page was designed, printed, wired and written in-house, and every shape came out of just two modules. Here is how we can work together.",
  seeking: [
    {
      title: 'Incubation',
      body: 'A programme, an accelerator or a university lab willing to take on early hardware and give it a bench, mentorship and a runway.',
    },
    {
      title: 'Lab & fabrication access',
      body: 'Machining, better printers, motor test rigs, measurement equipment. Access beats ownership at this stage.',
    },
    {
      title: 'Funding',
      body: 'Grants, pre-seed or sponsored research for components and new versions of our robots.',
    },
    {
      title: 'Collaborators',
      body: 'Engineers who find self-reconfiguring machines worth their evenings — controls, mechanical design, or the Tetrobot runtime itself.',
    },
    {
      title: 'Research partnership',
      body: 'Labs working in modular robotics, swarm systems or reconfigurable topology.',
    },
    {
      title: 'Hardware sponsorship',
      body: 'Actuators, controllers, materials, compute. Parts move this forward faster than almost anything else.',
    },
  ],
} as const

/* -- Products --------------------------------------------------------------
   Real prices, from prices.ts. Deliberately no invented hardware specs — torque figures,
   battery life and materials are NOT listed because they are not finalised,
   and publishing numbers that later change is how a hardware company loses
   its first customers. Capability claims below are limited to behaviour that
   is demonstrated in the photographs and videos on this same page.

   USD figures are indicative, converted at ~₹95.2/$ (Aug 2026). INR is the
   price of record — update `usd` in prices.ts if the rate moves materially.        */

export const currency = {
  inrPerUsd: 95.24,
  note: 'Indicative USD conversion. INR is the price of record.',
}

export type Product = {
  slug: string
  name: string
  tagline: string
  inr: number | null
  usd: number | null
  /** What the same modules cost one by one. */
  compareInr?: number
  status: 'waitlist' | 'development'
  statusLabel: string
  summary: string
  includes: readonly string[]
  bestFor: readonly string[]
  accent: 'gold' | 'aqua' | 'iris'
  featured?: boolean
}

export const products: readonly Product[] = [
  {
    slug: 'module',
    name: 'Tetrobot Self-Reconfiguring Module (Pre-order)',
    tagline: 'R&D line, pre-order waitlist. One unit, the smallest thing that changes shape.',
    inr: rndPrices.module.inr,
    usd: rndPrices.module.usd,
    status: 'waitlist',
    statusLabel: 'Pre-order · waitlist',
    summary:
      'Pre-order only: a future-generation R&D product, separate from TETROBOT V1 and not shipping yet. A single self-contained module: powered joints, a latching face on each end, and wireless control. On its own it bends, drives and latches. Chained with others it becomes whatever the task needs.',
    includes: [
      'One assembled module, tested and calibrated',
      'Latching interface on both ends',
      'Wireless control, driven from the Tetrobot runtime',
      'Getting-started guide and example configurations',
    ],
    bestFor: [
      'Adding reach or a degree of freedom to an existing chain',
      'Bench experiments with latching and reconfiguration',
      'Replacing or extending a kit you already own',
    ],
    accent: 'aqua',
  },
  {
    slug: 'kit',
    name: 'Tetrobot Self-Reconfiguring Kit (Pre-order)',
    tagline: 'R&D line, pre-order waitlist. Three modules, for bigger shapes with more reach.',
    inr: rndPrices.kit.inr,
    usd: rndPrices.kit.usd,
    compareInr: rndPrices.module.inr * rndPrices.kit.modules,
    status: 'waitlist',
    statusLabel: 'Pre-order · waitlist',
    summary:
      'Pre-order only: a future-generation R&D product, separate from TETROBOT V1 and not shipping yet. Three modules and everything needed to run them together. Two modules already produce walkers, arches, towers, closed rings and a rolling vehicle — every shape documented on this site. The third adds reach, legs and bigger loops.',
    includes: [
      'Three assembled modules, tested and calibrated',
      'Controller and power setup for running them as one body',
      'Tetrobot runtime with the documented configuration library',
      'Assembly, latching and reconfiguration documentation',
      'Direct support from the person who built them',
    ],
    bestFor: [
      'University and lab research into modular robotics',
      'Teaching reconfigurable systems with hardware, not slides',
      'Serious prototyping of task-specific morphologies',
    ],
    accent: 'gold',
    featured: true,
  },
] as const

export const productSection = {
  kicker: 'Modules',
  headline: 'Buy the parts. Build any body.',
  lead: `These are R&D pre-orders, not TETROBOT V1.0. The self-reconfiguring modules below are a separate research line, open on a waitlist only: join it and you will be told if and when they ship. Looking for the kit you can order now? Tetrobot Kit V1.0 Large is ${rupees(kits.large.price)}: ${kitContentsText(kits.large)}. You join the parts by hand. See it in the shop.`,
  shippingNote:
    'The R&D line is not shipping yet. When a unit is ready, it ships from Bengaluru to anywhere in India, and you are asked to pay only then.',
}

export const waitlist = {
  title: 'Join the waitlist',
  blurb:
    'No spam, no newsletter. One email when the modules are ready, and nothing else. Your details go to Nischay directly.',
  success: "You're on the list.",
  successBlurb:
    "You'll hear from me directly when the modules are ready to ship. If you added a note, I'll answer that too.",
  confirmationNote: 'A confirmation is on its way to your inbox — check spam if it hides.',
  /* The same form for things the shop shows as "Upcoming". No price and no date: nothing is fixed yet. */
  notifyTitle: 'Tell me when it is here',
  notifyBlurb:
    'This is not for sale yet, and it has no price or date so far. Leave your email and you get one email when it can be ordered, and nothing else. Your details go to Nischay directly.',
  notifySuccess: 'You get one email from me when it can be ordered. If you added a note, I will answer that too.',
}

/* -- Community ------------------------------------------------------------- */

export const community = {
  kicker: 'Community & contact',
  headline: 'Build alongside us.',
  lead: 'The Discord is the front door — that is where questions get answered fastest and where everything lands first. Every other way to reach us is right beside it.',
  body: 'The Discord is where builds get shared, configurations get argued about, and early hardware news lands first. Ask the person who designed the modules anything, see work-in-progress before it ships, and help decide what gets built next.',
  points: [
    'Early looks at modules, kits and Tetrobot releases',
    'Share what you build — or what you wish you could',
    'Direct line to the founder, not a support queue',
  ],
  cta: 'Join the Discord',
  pending: 'Discord opening soon',
  othersTitle: 'Other ways to reach us',
}

/**
 * Every channel besides Discord, in the order they're listed. `icon` keys map
 * to components/ui/SocialIcons.tsx. Reorder or delete freely.
 */
export const channels = [
  { icon: 'mail', label: 'Email', handle: contact.email, href: `mailto:${contact.email}`, note: 'General questions' },
  { icon: 'mail', label: 'Orders & support', handle: contact.support, href: `mailto:${contact.support}`, note: 'Orders, delivery, repairs' },
  { icon: 'mail', label: 'Founder', handle: contact.founder, href: `mailto:${contact.founder}`, note: 'Partnerships, incubation, press' },
  { icon: 'whatsapp', label: 'WhatsApp', handle: contact.phone, href: links.whatsapp, note: 'Quick questions' },
  { icon: 'linkedin', label: 'LinkedIn', handle: 'in/nischaysai35', href: links.linkedin, note: 'Company updates' },
  { icon: 'instagram', label: 'Instagram', handle: '@nischay_sai_35', href: links.instagram, note: 'Behind the build' },
  { icon: 'x', label: 'X', handle: '@sai_nischay', href: links.x, note: 'Short updates' },
  { icon: 'youtube', label: 'YouTube', handle: 'Demos & prototypes', href: links.youtube, note: 'Watch them move' },
  { icon: 'github', label: 'GitHub', handle: 'NischaySai35', href: links.github, note: 'Tetrobot code' },
] as const

export type ChannelIcon = (typeof channels)[number]['icon']

/* -- Navigation ------------------------------------------------------------ */

/**
 * Every page except Home. Drives the home-page cards, the next/previous links
 * at the bottom of each page and the site search. `image` is the home-page
 * card cover (null = Discord tile).
 */
/** In the browser tab and in search results. Also used by the shop page itself. */
export const SHOP_TITLE_TEXT = 'Robotics Shop: TETROBOT Kits, SO-101 Arms, ST3215 Servos, 3D Printing | Nischay Robotics'

export const pages = [
  {
    path: '/shop',
    label: 'Shop',
    kicker: 'Shop',
    title: SHOP_TITLE_TEXT,
    blurb: 'Tetrobot kits, single modules and tool tips, SO-101 robot arms and the parts we build with, with prices and delivery details.',
    image: '/products/tetrobot-v1/hero-rover.jpg',
  },
  {
    path: '/modules',
    label: 'R&D pre-orders',
    kicker: 'R&D pre-orders',
    title: 'Self-Reconfiguring Robot Modules: R&D Pre-orders | Nischay Robotics',
    blurb: 'The self-reconfiguring R&D line, open for pre-order on a waitlist: prices, what would ship in the box, and how the waitlist works.',
    image: '/visuals/cfg-09-thumb.jpg',
  },
  {
    path: '/shapes',
    label: 'Shapes',
    kicker: 'Evidence',
    title: `${configurations.length} Robot Shapes from the Same Two Module Chains | Nischay Robotics`,
    blurb: `${configurations.length} bodies rebuilt from the same two module chains, plus the clip of them rolling on four, three and two wheels.`,
    image: '/visuals/cfg-05-thumb.jpg',
  },
  {
    path: '/software',
    label: 'Software',
    kicker: 'The software',
    title: 'Tetrobot App Download (Windows, Android) and Robot Software | Nischay Robotics',
    description: 'Download the free Tetrobot app for Windows and Android and control your TETROBOT from a phone or computer. Plus the graph-native runtime, our research on robots that rebuild themselves.',
    blurb: "Why a kinematic tree can't describe a robot that rebuilds itself, and the graph-native runtime built to do it instead.",
    image: '/visuals/cfg-18-thumb.jpg',
  },
  {
    path: '/prototypes',
    label: 'Prototypes',
    kicker: 'Build videos',
    title: 'TETROBOT Videos: Real Robot Demos and Prototypes | Nischay Robotics',
    blurb: 'TETROBOT V1.0 on film, the R&D prototype, the award-winning modular arm and where it all started.',
    image: '/visuals/shape-shift-poster.jpg',
  },
  {
    path: '/company',
    label: 'Company',
    kicker: 'Company',
    title: 'Company and Partnerships: Nischay Robotics, Bengaluru',
    blurb: 'Partnerships, background and how it started, plus ways to work with us: incubation, lab access and funding.',
    image: '/visuals/cfg-14-thumb.jpg',
  },
  {
    path: '/community',
    label: 'Community',
    kicker: 'Community & contact',
    title: 'Contact and Community: Discord, WhatsApp, Email | Nischay Robotics',
    blurb: 'Join the Discord, the main place to talk to us, or reach us by email, WhatsApp, LinkedIn and the rest.',
    image: null,
  },
] as const

export type PageInfo = (typeof pages)[number]

/** The title of a page in the browser tab and in search results. */
export const pageTitle = (p: { label: string; title?: string }) => p.title ?? `${p.label} — Nischay Robotics`
/** The line under that title in search results. `blurb` stays the short line shown on the site. */
export const pageDescription = (p: { blurb: string; description?: string }) => p.description ?? p.blurb

/** Look a page up by its path — immune to reordering `pages`. */
export const pageAt = (path: PageInfo['path']): PageInfo => pages.find((p) => p.path === path)!

export const seo = {
  title: 'Nischay Robotics — TETROBOT Modular Robot Kits, Built in Bengaluru',
  description: `TETROBOT: modular robot kits you join by hand into rovers, arms and lamps. Small ${rupees(kits.small.price)}, Large ${rupees(kits.large.price)}, Mega ${rupees(kits.mega.price)}. Built in Bengaluru.`,
  /** Link-preview picture for pages without their own. Made by scripts/share_images.py. */
  shareImage: '/share/kits.jpg',
  /** The live domain. Change it here AND in index.html and public/robots.txt
   *  (static files the build copies as-is). The sitemap, product pages and
   *  Merchant feed are generated from this value. */
  url: 'https://nischayrobotics.in',
} as const

/* -- Announcement strip ----------------------------------------------------
   The thin bar above the nav. Set `text` to null to hide it everywhere. Bump
   `id` when the message changes so people who closed the old one see it. */

export const announcement = {
  id: 'tetrobot-kits-2027-01',
  text: `Tetrobot kits from ${rupees(kits.small.price)} · SO-101 robot arms from ${rupees(so101Prices.follower.v7)}` as string | null,
  cta: 'Shop now',
  /** Where the button goes. `null` opens the waitlist form instead. */
  to: '/shop' as string | null,
}

/**
 * The jump-to sections on each inner page. Pages render their side menu from
 * this, and the site search indexes it — one list, so the two never drift.
 */
export const pageSections = {
  // The shop has a category list rather than sections; search indexes its products directly.
  '/shop': [],
  '/modules': [
    { id: 'pricing', label: 'Pricing' },
    { id: 'waitlist', label: 'How the waitlist works' },
    { id: 'shipping', label: 'Shipping & currency' },
  ],
  '/shapes': [
    { id: 'numbers', label: 'By the numbers' },
    { id: 'rolling', label: 'Watch them roll' },
    { id: 'gallery', label: 'All configurations' },
    { id: 'why', label: 'Why it matters' },
  ],
  '/software': [
    { id: 'download', label: 'Download' },
    { id: 'graph-vs-tree', label: 'Graph vs tree' },
    { id: 'proof', label: 'Hardware proof' },
    { id: 'assumptions', label: 'Assumption vs reality' },
    { id: 'capabilities', label: 'Capabilities' },
    { id: 'status', label: 'Status & source' },
  ],
  '/prototypes': [
    { id: 'main-demo', label: 'Main demo' },
    { id: 'builds', label: 'More builds' },
  ],
  '/company': [
    { id: 'founder', label: 'Founder' },
    { id: 'background', label: 'Background' },
    { id: 'partnerships', label: 'Partnerships' },
  ],
  '/community': [
    { id: 'discord', label: 'Discord' },
    { id: 'channels', label: community.othersTitle },
  ],
} as const satisfies Record<PageInfo['path'], readonly { id: string; label: string }[]>
