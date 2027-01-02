// REUSE-CHECKED: kit faq|what you can build|reassurance -> docs.ts has the site-wide FAQ and /build cards; the kit pages need their own short answers that differ per kit.

/* ============================================================================
   Words for the kit pages (/shop/tetrobot-kit-v1 and friends): what you can
   build, how it works, the kit's own FAQ, and the promises next to the buy
   button. Counts and prices come from prices.ts, promises from `store` in
   catalog.ts, which the policy pages use too.

   Rules: TETROBOT V1.0 is joined BY HAND. No numbers that are not already
   on the site.
   ========================================================================= */

import { deliveryLine, imageAlt, imageNote, store } from './catalog.ts'
import { ROVER_PATH } from './drafts.ts'
import { countText, kits, parts, rupees, saving } from './prices.ts'
import type { Kit, KitId } from './prices.ts'

/* -- Next to every TETROBOT buy button ------------------------------------- */

export const promises: readonly { text: string; to?: string }[] = [
  { text: 'Free shipping across India', to: '/policies/shipping' },
  { text: 'Damaged, faulty or wrong on arrival: repaired, replaced or refunded free', to: '/policies/returns' },
  { text: `${store.kitWarrantyMonths}-month warranty on motors and electronics`, to: '/policies/warranty' },
  { text: 'Built and tested in Bengaluru' },
  { text: 'Free app for Windows and Android', to: '/software#download' },
  { text: 'Support on WhatsApp' },
]

/* -- What you can build ---------------------------------------------------- */

export type Build = { title: string; body: string; src: string; alt: string; note?: string; to?: string }

const V1 = '/products/tetrobot-v1/'
const LOCK = '/products/tetrobot-lock/'
const build = (kit: KitId, title: string, body: string, src: string, to?: string): Build => ({
  title,
  body,
  src,
  alt: imageAlt[src],
  note: imageNote(src, kit),
  to,
})

const drivingBuilds = (kit: KitId): Build[] => [
  build(kit, 'Rover', 'Four wheels and a gripper. It drives up and picks things up.', `${V1}rover-gripper.jpg`, ROVER_PATH),
  build(kit, 'Arm', 'Modules in a chain, with the Gripper Tip on the end.', `${LOCK}arm-gripper.jpg`, '/build/pick-and-place-arm'),
  build(kit, 'Desk lamp', 'A tall build with the Camera & Light Tip on top. Aim the light from the app.', `${LOCK}tower-head.jpg`, '/build/desk-lamp'),
  build(kit, 'Camera robot', 'A rover with the Camera & Light Tip, so you see what it sees.', `${V1}rover-camera-side.jpg`),
]

export const kitBuilds: Readonly<Record<KitId, readonly Build[]>> = {
  large: drivingBuilds('large'),
  mega: drivingBuilds('mega'),
  small: [
    build('small', 'Arm', 'Modules in a chain, with the Gripper Tip on the end.', `${LOCK}arm-gripper.jpg`, '/build/pick-and-place-arm'),
    build('small', 'Camera lamp', 'A tall build with the Camera & Light Tip on top. Aim the light from the app.', `${LOCK}tower-head.jpg`, '/build/desk-lamp'),
  ],
}

/* -- How it works ---------------------------------------------------------- */

export const howItWorks: readonly { title: string; body: string }[] = [
  { title: 'Push', body: 'With the Master Box switched off, line up the marks on the two faces and push the part straight on. Any part fits any other part.' },
  { title: 'Click', body: 'It clicks into place. No tools and no screws.' },
  { title: 'Locked', body: 'The part is held, and power and data pass through. No wires to plug. To take it off, press all four buttons on the connector and pull.' },
  { title: 'The app detects the shape', body: 'Switch on, join the robot’s Wi-Fi and press Auto-detect robot. The app shows what you built.' },
]

/* -- FAQ ------------------------------------------------------------------- */

export const kitFaq = (k: Kit): readonly { q: string; a: string }[] => {
  const { large, mega, small } = kits
  const choose = {
    large: {
      q: 'Is Large the right kit for me?',
      a: `For most builders, colleges and prototype teams, yes. It drives, grips and sees. Only want to try TETROBOT? Take [Small](/shop/${small.slug}). Need ${mega.contents.gripper} grippers and more modules? Take [Mega](/shop/${mega.slug}).`,
    },
    mega: {
      q: 'Do I need Mega, or is Large enough?',
      a: `[Large](/shop/${large.slug}) is enough for one robot that drives, grips and sees. Mega has ${countText('cuboid', mega.contents.cuboid)}, ${countText('cylinder', mega.contents.cylinder)}, ${countText('wheel', mega.contents.wheel)} and ${countText('gripper', mega.contents.gripper)}, for bigger builds.`,
    },
    small: {
      q: 'Can the Small kit drive?',
      a: `No. ${small.notIncluded} You can add [Mecanum Wheel Tips](/shop/${parts.wheel.slug}) later, or take the [Large kit](/shop/${large.slug}).`,
    },
  }[k.id]
  return [
    choose,
    { q: 'Does it change shape by itself?', a: 'No. You join and separate the parts by hand. Then you control the robot from the app.' },
    { q: 'Do I need to know coding?', a: 'No. In the app you move every joint with a slider, save poses and play them back as a motion. If you want to code, you can program it the way you like.' },
    { q: 'Which devices does the app run on?', a: 'Windows computers, and Android phones and tablets. The app is free. There is no app for iPhone or iPad. [Get the app](/software#download).' },
    { q: 'Can I add more parts later?', a: 'Yes. Every new module works with the kit you already have. Modules and tool tips are sold one by one.' },
    { q: 'How much do I save with the kit?', a: `You save ${rupees(saving(k))} compared with buying the same parts one by one.` },
    { q: 'When will it reach me?', a: k.madeToOrder ?? `${deliveryLine}. Shipping is free.` },
    { q: 'What if something fails?', a: `Motors and electronics have a ${store.kitWarrantyMonths}-month warranty from the day of delivery. See [what is covered](/policies/warranty), or message us on WhatsApp.` },
    { q: 'What age is it for?', a: `Age ${store.kitMinAge} and above. It is lab equipment. Read the [safety page](/policies/safety) before you switch it on.` },
  ]
}
