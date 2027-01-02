// REUSE-CHECKED: getting started|build steps|troubleshooting|guides -> docs.ts had the three build pages with "Steps coming soon" and a three-step setup list; nothing else. This file holds the real steps; docs.ts wraps them into pages.

/* ============================================================================
   GUIDES — the real steps for the build guides and the Getting started page.

   Where every fact comes from (check there before changing a word):
     - Button and page names: the public Tetrobot app 0.1.6.
     - Safety and first start: /policies/safety on this site, and the app's
       own Connect page.
     - Shapes: the cross rover was driven on the real robot on 2026-12-27, the
       rover with an arm was reported by a real hub on 2026-12-29, the arm and
       the tower are in our real photos.
     - Kit contents: prices.ts.

   HARD RULES, on top of those in docs.ts:
     1. Nothing that was not tried on a real robot is written as a promise.
        No run time, no lifting weight, no charging time: they are not measured.
     2. The home Wi-Fi login is not in customers' robots yet. Do not describe it.
     3. The app calls the Master Box "the hub". Say so once per page.

   Everything here is a DRAFT behind the switch in drafts.ts.
   Relative imports only — the build imports this file too.
   ========================================================================= */

import { store } from './catalog.ts'
import { ROVER_PATH } from './drafts.ts'
import type { DocSection } from './docs.ts'
import { canDrive, countText, kitList, kits } from './prices.ts'
import type { Kit, PartId } from './prices.ts'
import { contact } from './site.ts'

/* -- Names in the app --------------------------------------------------------
   The words the public app 0.1.6 shows. The next app version renames the two
   Control tabs ("Joints" and "Drive & tools"): change them here on the day it
   is released, and every guide follows.                                      */

const APP = {
  manual: '**Control > Manual**',
  capabilities: '**Control > Capabilities**',
  shape: '**Shape**',
  motions: '**Motions**',
} as const

const SAFETY = '/policies/safety'
const START = '/getting-started'

type Step = { title: string; body: string }

/** '1 Master Box', from the part names in prices.ts. */
const need = (id: PartId, n: number) => countText(id, n)

/** Which kits hold at least these parts. */
const kitsWith = (needs: Partial<Record<PartId, number>>) =>
  kitList.filter((k: Kit) => (Object.keys(needs) as PartId[]).every((id) => k.contents[id] >= (needs[id] ?? 0)))

const kitLinks = (list: readonly Kit[]) => list.map((k) => `[${k.size}](/shop/${k.slug})`).join(', ')

/* -- Steps every build shares ------------------------------------------------ */

const OFF_FIRST: Step = {
  title: 'Charge, then switch the Master Box off',
  body: `Start with a charged Master Box and the app on your device: the [Getting started page](${START}) shows how. Every part is joined and taken off with the switch **off**. Joining with the power on can destroy the electronics. Read the [safety page](${SAFETY}) once before your first build.`,
}

const JOIN_HOW = 'Push it on straight and fully.'
const JOIN_ALL = 'Push each one on straight and fully.'

const SWITCH_ON: Step = {
  title: 'Switch on and connect the app',
  body: `Keep hands, hair and cables away from the robot and switch it on. Join its Wi-Fi and press **Auto-detect robot** in the app. The steps are on the [Getting started page](${START}#connect).`,
}

const CHECK_SHAPE = (what: string): Step => ({
  title: 'Check that the app sees every part',
  body: `Open ${APP.shape}. You should see ${what}. Is a part missing? Switch off, push that part on again, switch on and wait 15 seconds.`,
})

const WAKE: Step = {
  title: 'Wake the joints',
  body: `After switching on, the joints are loose. That is on purpose. Open ${APP.manual} and move one slider a little: all joints start to hold, then the joint moves. Start with small moves.`,
}

const FINISH: Step = {
  title: 'When you are done',
  body: 'Bring the robot to a pose where nothing can fall, then switch the Master Box off. To build the next shape, take the parts off with the switch off. The app finds the new shape by itself.',
}

const STOP_NOTE_WHEELS = '**To stop at once:** let go of the stick. If that is not enough, press the emergency stop on the Master Box or **E-STOP** in the app (space bar or Esc on a computer).'

const STOP_NOTE = `**To stop at once:** press the emergency stop on the Master Box or **E-STOP** in the app (space bar or Esc on a computer). The motors go limp, so a lifted arm falls. Keep clear of it.`

const NOT_MEASURED = 'How much this build lifts and how long it runs on one charge are not measured yet, so we give no numbers. The app estimates the load for your shape and tells you when a joint has too much.'

const HELP = `Something does not work? See [fixes for common problems](${START}#problems), or write to ${contact.support}.`

/* -- The three builds --------------------------------------------------------- */

export type BuildGuide = {
  /** What you need, one line per part. */
  parts: readonly string[]
  /** Shown under the parts list. */
  kitLine: string
  build: readonly Step[]
  use: readonly Step[]
  /** Good to know, after the steps. */
  notes: readonly string[]
}

const armNeeds = { masterBox: 1, cuboid: 1, cylinder: 1, gripper: 1 } as const
const crossNeeds = { masterBox: 1, wheel: 4 } as const
const roverArmNeeds = { masterBox: 1, cuboid: 1, cylinder: 1, gripper: 1, wheel: 4 } as const
const lampNeeds = { masterBox: 1, cuboid: 1, cylinder: 1, camera: 1 } as const

const partLines = (needs: Partial<Record<PartId, number>>) => (Object.keys(needs) as PartId[]).map((id) => need(id, needs[id] ?? 0))

const ALWAYS = ['The Tetrobot app on a Windows computer or an Android phone or tablet']

export const buildGuides = {
  arm: {
    parts: [...partLines(armNeeds), ...ALWAYS, 'Something small and light to pick up, and a wide table or the floor'],
    kitLine: `**Kits with these parts:** ${kitLinks(kitsWith(armNeeds))}.`,
    build: [
      OFF_FIRST,
      { title: 'Stand the Master Box upright', body: 'Stand it on one of its two end faces, on a wide table or on the floor, away from the edge. It is the foot of the arm. Keep an arm’s length free around it.' },
      { title: 'Join the Cuboid Module on top', body: `Put one end face of the Cuboid Module on the top face of the Master Box. ${JOIN_HOW}` },
      { title: 'Join the Cylinder Module', body: `It goes on the free end face of the Cuboid Module. ${JOIN_HOW} Now the arm has four joints: each module twists and bends.` },
      { title: 'Join the Gripper Tip', body: `It goes on the free face of the Cylinder Module. ${JOIN_HOW} No wires: power and signal pass through the connectors.` },
      SWITCH_ON,
      CHECK_SHAPE('the hub (that is the Master Box), two modules and the gripper'),
    ],
    use: [
      WAKE,
      { title: 'Move one joint at a time', body: `In ${APP.manual} every module has a **bend** slider (half a turn) and a **twist** slider (a full turn). The app shows 180° for straight. If a slider stops by itself, the app says why: it keeps the robot from hitting itself and from tipping over.` },
      { title: 'Open and close the gripper', body: 'The gripper has two buttons: **Open** and **Grip**. Grip closes with limited force, so the fingers stop on the thing between them and hold it. If the app says the gripper does not know its two ends yet, follow the steps it shows once. The gripper remembers them.' },
      { title: 'Pick something up by hand first', body: 'Open the gripper, bend the arm down over your object, press **Grip**, bend the arm up again, twist to the side, bend down and press **Open**. Do it slowly once, so you know the poses.' },
      { title: 'Save it as a motion', body: `Open ${APP.motions} and press **New motion**. Bring the arm into the first pose and press **Capture pose**. Repeat for every pose of your pick and place. Give the motion a name.` },
      { title: 'Play it', body: 'Clear the space and press **Play once**. The app asks before the robot moves. The arm goes through your poses in order.' },
      FINISH,
    ],
    notes: [
      STOP_NOTE,
      NOT_MEASURED,
      `With the ${kits.large.size} or ${kits.mega.size} kit you can add the second Cuboid Module for a longer arm. A longer arm lifts less.`,
      HELP,
    ],
  },

  rover: {
    parts: [...partLines(crossNeeds), ...ALWAYS, 'A clean, flat floor with about 2 metres of free space'],
    kitLine: `**Kits with four wheels:** ${kitLinks(kitList.filter(canDrive))}. ${kits.small.size}: ${kits.small.notIncluded}`,
    build: [
      OFF_FIRST,
      { title: 'Lay the Master Box flat on the floor', body: 'Lay it down with the power switch facing up. All four connector faces now point sideways: two end faces and two side faces.' },
      { title: 'Join a Mecanum Wheel Tip on each face', body: `Four faces, four wheels: the robot looks like a plus sign. ${JOIN_ALL} A wheel tip joins like a module and has its own motor.` },
      { title: 'Check that it stands on all four wheels', body: 'All four wheels touch the floor and the Master Box hangs between them. Nothing else touches the floor.' },
      SWITCH_ON,
      CHECK_SHAPE('the hub (that is the Master Box) with a wheel on each of its four faces'),
    ],
    use: [
      { title: 'Open the drive page', body: `Open ${APP.capabilities}. The app works out the drive from the shape you built and says in one line what this robot can do, for example “It drives every way.”` },
      { title: 'Drive slowly first', body: 'Drag the stick a little and the robot goes that way. Let go and it stops. The buttons around the stick drive or turn for as long as you hold them.' },
      { title: 'Sideways and turning', body: 'Mecanum wheels have small rollers, so this rover also drives sideways and turns on the spot. Try each move on its own before you mix them.' },
      { title: 'If the app gives a wheel tip', body: 'Mecanum wheels come as left-hand and right-hand wheels. With some mixes the robot loses one move. It still drives, and the app names the two wheels to exchange to get every move. Switch off before you exchange them.' },
      FINISH,
    ],
    notes: [
      STOP_NOTE_WHEELS,
      'Drive on a hard, flat floor. On carpet, sand or a slope the rollers slip and the robot does not go where you point it.',
      `Two wheels alone are not a rover: the robot cannot stand on two wheels and loses moves. Use all four.`,
      HELP,
    ],
  },

  roverArm: {
    parts: [...partLines(roverArmNeeds), `${need('camera', 1)}, if you want to see where it drives`],
    kitLine: `**Kits with these parts:** ${kitLinks(kitsWith(roverArmNeeds))}.`,
    build: [
      OFF_FIRST,
      { title: 'Take the wheels off the two end faces', body: 'Start from the rover above. Keep the wheels on the two side faces of the Master Box and take the other two off.' },
      { title: 'Join the Cuboid Module on one end face', body: `${JOIN_HOW} The Cuboid Module has four connector faces: two ends and two sides.` },
      { title: 'Put the two wheels on the sides of the Cuboid Module', body: `${JOIN_ALL} The robot now stands on four wheels like a car: two on the Master Box, two on the Cuboid Module.` },
      { title: 'Join the Cylinder Module, then the Gripper Tip', body: `The Cylinder Module goes on the free end face of the Cuboid Module, the Gripper Tip on the free face of the Cylinder Module. ${JOIN_ALL}` },
      { title: 'Add the camera, if you like', body: `The Camera & Light Tip fits on any free face, for example the free end of the Master Box. After switching on, the camera needs up to a minute before its picture shows in the app.` },
      SWITCH_ON,
      CHECK_SHAPE('the hub, two modules, four wheels and the gripper'),
    ],
    use: [
      WAKE,
      { title: 'Lift the arm before you drive', body: `With the arm straight out, the gripper can touch the floor. Use the bend sliders in ${APP.manual} to lift it. The app tells you when a part of the body touches the floor.` },
      { title: 'Drive and grip from one page', body: `Open ${APP.capabilities}. The stick and the hold buttons drive the robot, and the gripper has **Open** and **Grip** beside them.` },
      { title: 'Fetch something', body: 'Drive up to a small, light object, lower the arm, grip it, lift the arm and drive it somewhere else.' },
      FINISH,
    ],
    notes: [
      STOP_NOTE,
      'Which moves this rover can do depends on where the left-hand and right-hand wheels sit. The app tells you, and names the two wheels to exchange if a move is missing.',
      NOT_MEASURED,
    ],
  },

  lamp: {
    parts: [...partLines(lampNeeds), ...ALWAYS, 'A desk with a free corner'],
    kitLine: `**Kits with these parts:** ${kitLinks(kitsWith(lampNeeds))}.`,
    build: [
      OFF_FIRST,
      { title: 'Stand the Master Box upright', body: 'Stand it on one of its two end faces, at the back of your desk and away from the edge. It is the foot of the lamp.' },
      { title: 'Join the Cuboid Module on top', body: `Put one end face of the Cuboid Module on the top face of the Master Box. ${JOIN_HOW}` },
      { title: 'Join the Cylinder Module', body: `It goes on the free end face of the Cuboid Module. ${JOIN_HOW} The two modules are the neck of the lamp.` },
      { title: 'Join the Camera & Light Tip on top', body: `It goes on the free face of the Cylinder Module. ${JOIN_HOW} It carries 16 colour LEDs and a camera.` },
      SWITCH_ON,
      CHECK_SHAPE('the hub (that is the Master Box) and two modules. The camera shows up by itself, up to a minute after switching on'),
    ],
    use: [
      WAKE,
      { title: 'Bend the neck over your desk', body: `In ${APP.manual}, use the bend sliders to bring the head forward and down, and a twist slider to turn it. Go in small steps. If a slider stops, the app says why: it keeps the lamp from tipping over.` },
      { title: 'Switch the light on', body: `Open ${APP.capabilities} and find the camera. Its **Lights** panel sets the colour and the brightness of the 16 LEDs.` },
      { title: 'Look through the camera', body: 'The same card shows what the camera sees. The picture goes to one viewer at a time.' },
      { title: 'Save your favourite poses', body: `In ${APP.motions}, press **New motion** and **Capture pose** for each position you like, for example “reading” and “up”. Play the motion to move between them.` },
      FINISH,
    ],
    notes: [
      STOP_NOTE,
      'The motors hold the pose only while the Master Box is on, and that uses the battery. How long one charge lasts as a lamp is not measured yet.',
      `With the ${kits.large.size} or ${kits.mega.size} kit, add the second Cuboid Module for a taller lamp.`,
      HELP,
    ],
  },
} as const satisfies Record<string, BuildGuide>

/* -- Getting started ---------------------------------------------------------- */

export const gettingStartedSections: readonly DocSection[] = [
  {
    id: 'need',
    label: 'What you need',
    blocks: [
      {
        ul: [
          '**A TETROBOT kit**, or a Master Box with at least one module or tool tip.',
          '**An Android phone or tablet (Android 7 or newer), or a Windows computer.** There is no app for iPhone or iPad.',
          '**Internet once**, to download the app. Driving the robot needs no internet and no account.',
          '**A wide table or a clear floor**, with an arm’s length free around the robot.',
        ],
      },
      { p: `TETROBOT is lab equipment for age ${store.kitMinAge} and above. It is not a toy. Read the [safety page](${SAFETY}) **before you switch it on**. It takes three minutes.` },
      { p: 'One word before you start: the app calls the Master Box **the hub**. It is the same part.' },
    ],
  },
  {
    id: 'app',
    label: '1. Get the app',
    blocks: [
      {
        steps: [
          { title: 'Download it', body: 'While you have internet, get the free [Tetrobot app](/software#download) for Windows or Android.' },
          { title: 'Install it', body: 'Windows: run the installer. If SmartScreen warns about an unknown publisher, choose **More info > Run anyway**. Android: open the .apk file and allow the install when your phone asks.' },
          { title: 'Look around with the demo robot', body: 'Open the app and press **Try the demo robot**. A pretend robot runs inside the app, so you can try every page before the real one is on the table.' },
        ],
      },
    ],
  },
  {
    id: 'charge',
    label: '2. Charge the Master Box',
    blocks: [
      {
        ul: [
          'Charge with the Master Box switched **off**, and only with the charger that came with your kit.',
          'Stay in the room while it charges. Not on a bed or carpet, and not near anything that burns easily.',
          'Unplug the charger when it is full, and before you use the robot.',
        ],
      },
    ],
  },
  {
    id: 'build',
    label: '3. Build your first robot',
    blocks: [
      {
        steps: [
          { title: 'Switch off', body: 'Always join and take off parts with the Master Box switched **off**.' },
          { title: 'Join the parts by hand', body: 'Every part has the same connector face, so any part fits any other. Push each part on straight and fully. There are no wires to plug: power and signal pass through the connectors.' },
          { title: 'Pick a first build', body: `A good start: the [rover](${ROVER_PATH}) if your kit has wheels, or the [pick-and-place arm](/build/pick-and-place-arm). ${kits.small.size} kit: ${kits.small.notIncluded}` },
          { title: 'Put it down safely', body: 'On the floor or a wide table, away from the edge. Fingers, hair and loose clothes stay away from the joints, the gripper and the wheels.' },
        ],
      },
      { p: '**Never turn a twist joint by hand more than half a turn from straight**, even when the robot is off. The wires inside can break. If it feels stiff, do not force it.' },
    ],
  },
  {
    id: 'connect',
    label: '4. Switch on and connect',
    blocks: [
      {
        steps: [
          { title: 'Switch the robot on', body: 'The green light starts blinking.' },
          { title: 'Join the robot’s Wi-Fi', body: 'On your phone or computer, open the Wi-Fi settings and join the network **Tetrobot-XXXX** (the last four letters are different on every robot). The password is on the label under the Master Box.' },
          { title: '“No internet” is normal', body: 'The robot makes its own small network, and it has no internet. Android: tap **Stay connected** or **Keep Wi-Fi connection**. Windows: just stay connected.' },
          { title: 'Find the robot', body: 'Go back to the app and press **Auto-detect robot**.' },
        ],
      },
      { p: 'Keep the Wi-Fi password to yourself. Anyone on the robot’s network can drive it and see its camera.' },
    ],
  },
  {
    id: 'move',
    label: '5. Your first move',
    blocks: [
      {
        steps: [
          { title: 'See your shape', body: `Open ${APP.shape}. The app shows the parts it found and how they are joined. **3D** shows the robot as a model.` },
          { title: 'Know the stop first', body: 'The red **E-STOP** is on every page of the app (space bar or Esc on a computer), and there is an emergency stop on the Master Box. It makes the motors go limp. It does not cut the power. A lifted arm falls.' },
          { title: 'Move one joint', body: `Open ${APP.manual}. After switching on, the joints are loose. Move one slider a little: all joints start to hold, then that joint moves. Bend covers half a turn, twist a full turn.` },
          { title: 'Use what your shape can do', body: `Open ${APP.capabilities}. The app shows the controls that fit your shape: a stick for wheels, **Open** and **Grip** for a gripper, picture and lights for the camera. It also says what is wrong with the shape, or what would make it better.` },
          { title: 'Save a motion', body: `In ${APP.motions}, press **New motion**, bring the robot into a pose and press **Capture pose**. Repeat for each step, then press **Play once**.` },
        ],
      },
    ],
  },
  {
    id: 'off',
    label: '6. Stop and put away',
    blocks: [
      {
        ul: [
          'Bring the robot to a pose where nothing can fall. An arm drops when the motors switch off.',
          'Switch the Master Box off at its power switch. A battery left on for days runs flat and is damaged.',
          'To build something else: switch off, change the parts, switch on. The app finds the new shape by itself.',
        ],
      },
    ],
  },
  {
    id: 'battery',
    label: 'When the battery gets low',
    blocks: [
      {
        ul: [
          '**Low:** the robot stops moving but the motors keep holding. The Master Box beeps and the app says so. Put the arm down safely, switch off and charge.',
          '**Nearly empty:** the Master Box beeps, then the motors go limp and the robot goes to sleep. A lifted arm falls. Switch off at the power switch and charge.',
        ],
      },
    ],
  },
  {
    id: 'problems',
    label: 'Fixes for common problems',
    blocks: [
      {
        qa: [
          { q: 'The app does not find the robot', a: 'Check three things. Is the robot on and its green light blinking? Is your phone or computer on the Wi-Fi **Tetrobot-XXXX**, and not on your home Wi-Fi? Did you stay connected when the device said “No internet”? Then press **Auto-detect robot** again.' },
          { q: 'My phone keeps leaving the robot’s Wi-Fi', a: 'Phones do that when a network has no internet. Join **Tetrobot-XXXX** again and choose **Stay connected** or **Keep Wi-Fi connection** when Android asks.' },
          { q: 'A part does not show up in the app', a: 'Switch off and take the part off. Look at the contacts: clean, straight, nothing melted? If something is melted or dark, stop and write to us. Otherwise push the part on again, straight and fully, switch on and wait 15 seconds. Still nothing: switch off and try it on another face. Still nothing: send us a report (see below).' },
          { q: 'Nothing moves and the app says E-STOP is active', a: 'Release the emergency stop on the Master Box. Hold the arm or clear the space, then press **Motors on** in the app and confirm. The motors become stiff again.' },
          { q: 'The joints are loose after switching on', a: 'That is on purpose, so nothing jumps when you switch on. Move one slider a little: all joints start to hold.' },
          { q: 'A slider stops before the end', a: 'The app stops a joint before one part of the robot would hit another, or before the robot would tip over. It says which part in the module’s panel. Move another joint first, or choose a different pose.' },
          { q: 'The app says “Turned too far” at a twist joint', a: 'Its motor is off to save the wires inside. Switch off, turn the joint back by hand **the way it came**, and write to us before you go on.' },
          { q: 'The robot does not drive', a: `Open ${APP.capabilities} and read the line at the top: the app says why. Common reasons: a wheel does not touch the floor, the wheel motors are off, or only one wheel is joined. With two mecanum wheels the robot cannot stand and loses moves. Use four.` },
          { q: 'The gripper does not grip', a: 'If the app says the gripper does not know its two ends, follow the steps it shows once. If it says “Closed: nothing between the fingers”, the object is too thin or was missed: open, come closer and grip again.' },
          { q: 'The camera picture does not show', a: 'After switching on, the camera needs up to a minute before it shows in the app. It sends its picture to one viewer at a time, so close it on other devices.' },
          { q: 'The app says another app is in control', a: 'Only one app moves the robot at a time. Tap **Take control** in the app you want to use.' },
          { q: 'Something gets hot, smokes or smells', a: `Switch off, unplug the charger and take your hands away. Do not use that part again. Write to us with a photo. See the [safety page](${SAFETY}).` },
          { q: 'How do I send you a report?', a: `In the app, open **Settings > Send report**. Send it to ${contact.support} with one photo and a line about what happened.` },
        ],
      },
      { p: `Still stuck? Write to ${contact.support} or ask on [WhatsApp](/contact). For a broken part, see the [warranty page](/policies/warranty).` },
    ],
  },
  {
    id: 'next',
    label: 'What next',
    blocks: [
      {
        cards: [
          { title: 'Build guides', body: 'An arm, a rover and a desk lamp, step by step.', to: '/build' },
          { title: 'How it works', body: 'Modules, the Master Box, tool tips and the app.', to: '/how-it-works' },
          { title: 'FAQ', body: 'Short answers to the questions buyers ask.', to: '/faq' },
        ],
      },
    ],
  },
]
