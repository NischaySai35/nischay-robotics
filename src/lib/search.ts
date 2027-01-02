// REUSE-CHECKED: search|synonym|fuzzy|typo -> SiteSearch.tsx and Shop.tsx each matched exact letters only, with their own copy of the code; nothing knew other names or typing mistakes.

/* ============================================================================
   ONE WAY TO MATCH WHAT PEOPLE TYPE, for the site search (Ctrl K) and the
   shop search.

   It accepts:
     - other spellings of the same thing: "so 101", "so-101", "so101", "st 3215";
     - other names: "fdm" finds 3D printing, "lerobot" finds SO-101,
       "motor" finds servos, "cable" finds wires, "tetra" finds TETROBOT;
     - typing mistakes: "trtrobot", "griper", "mecanam".

   TO TEACH IT A NEW WORD: add it to OTHER_NAMES below. Left side: what people
   type. Right side: a word that is really on the site.

   No imports, so the build and a plain `node` test can load it too.
   ========================================================================= */

/** Lower case, and everything that is not a letter or a number becomes a space. */
export const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const squeeze = (s: string) => s.replace(/ /g, '')

/** What people type -> words that are on the site. */
const OTHER_NAMES: Record<string, readonly string[]> = {
  // The name, as people hear or mistype it
  tetra: ['tetrobot'],
  tetro: ['tetrobot', 'tetro wires'],
  tetrabot: ['tetrobot'],
  tetrobots: ['tetrobot'],
  tetrobotics: ['tetrobot'],
  tetrabotics: ['tetrobot'],
  tetris: ['tetrobot'],
  nischay: ['tetrobot', 'nischay'],

  // 3D printing
  fdm: ['3d printing'],
  fff: ['3d printing'],
  filament: ['3d printing', 'pla'],
  print: ['3d printing', 'printed'],
  printer: ['3d printing'],
  prints: ['3d printing', 'printed'],
  printed: ['printed', '3d printing'],
  '3dprint': ['3d printing'],
  '3dprinting': ['3d printing'],
  stl: ['3d printing', 'stl'],
  step: ['3d printing'],
  '3mf': ['3d printing'],
  obj: ['3d printing'],
  prototype: ['3d printing', 'prototype'],
  prototyping: ['3d printing'],
  plastic: ['pla', '3d printing'],
  rubber: ['tpu'],
  flexible: ['tpu', 'flexible'],

  // Servos and motors
  motor: ['servo', 'motor'],
  motors: ['servo', 'motor'],
  actuator: ['servo', 'actuator'],
  actuators: ['servo', 'actuator'],
  servos: ['servo'],
  sts3215: ['st3215'],
  sts: ['st3215'],
  feetech: ['st3215', 'feetech'],
  waveshare: ['st3215', 'waveshare'],
  bus: ['serial bus', 'bus'],
  smart: ['st3215', 'smart'],

  // SO-101
  lerobot: ['so 101', 'lerobot'],
  huggingface: ['so 101'],
  hugging: ['so 101'],
  so100: ['so 101', 'so 100'],
  soarm: ['so 101'],
  soarm101: ['so 101'],
  soarm100: ['so 101'],
  arm101: ['so 101'],
  leader: ['leader', 'so 101'],
  follower: ['follower', 'so 101'],
  teleoperation: ['so 101', 'teleoperate'],
  teleop: ['so 101'],
  manipulator: ['arm'],
  robotic: ['robot'],

  // Wires
  cable: ['wire', 'cable'],
  cables: ['wire', 'cable'],
  wiring: ['wire'],
  harness: ['wire'],
  connector: ['plug', 'connector'],
  connectors: ['plug', 'connector'],
  lead: ['wire'],
  extension: ['wire'],
  jst: ['wire', 'jst'],
  xt30: ['wire', 'xt30'],
  xt60: ['wire', 'xt60'],
  crimp: ['wire'],

  // TETROBOT parts, as people call them
  hub: ['master box'],
  brain: ['master box'],
  controller: ['master box', 'controller'],
  battery: ['master box', 'battery'],
  cube: ['cuboid'],
  cubmod: ['cuboid'],
  cilmod: ['cylinder'],
  round: ['cylinder'],
  joint: ['module'],
  claw: ['gripper'],
  grabber: ['gripper'],
  hand: ['gripper'],
  fingers: ['gripper'],
  wheels: ['wheel'],
  tyre: ['wheel'],
  tire: ['wheel'],
  car: ['wheel', 'rover'],
  vehicle: ['wheel', 'rover'],
  omni: ['mecanum'],
  cam: ['camera'],
  webcam: ['camera'],
  led: ['light', 'led'],
  leds: ['light', 'led'],
  lamp: ['light', 'lamp'],
  torch: ['light'],
  kits: ['kit'],
  set: ['kit'],
  starter: ['small', 'kit'],
  biggest: ['mega'],
  modular: ['tetrobot', 'modular'],
  lego: ['tetrobot'],

  // Guides
  ros: ['ros 2'],
  ros2: ['ros 2'],
  gazebo: ['ros 2'],
  moveit: ['ros 2'],
  rviz: ['ros 2'],
  urdf: ['ros 2'],
  manual: ['getting started', 'build'],
  instructions: ['getting started', 'build'],
  tutorial: ['getting started', 'build', 'setup'],
  howto: ['getting started', 'build'],
  assemble: ['build'],
  assembly: ['build'],
  calibrate: ['so 101 setup'],
  calibration: ['so 101 setup'],
  wifi: ['getting started'],
  connect: ['getting started'],
  charge: ['getting started'],
  charging: ['getting started'],

  // Buying and help
  cost: ['price'],
  rate: ['price'],
  rates: ['price'],
  pricing: ['price'],
  courier: ['shipping'],
  delivery: ['shipping', 'delivery'],
  dispatch: ['shipping'],
  refund: ['returns', 'refund'],
  return: ['returns'],
  replace: ['returns'],
  guarantee: ['warranty'],
  repair: ['warranty', 'repair'],
  apk: ['app', 'apk'],
  exe: ['app', 'exe'],
  install: ['app', 'download'],
  software: ['app', 'software'],
  phone: ['whatsapp', 'android', 'phone'],
  call: ['whatsapp', 'contact'],
  mail: ['email'],
  address: ['seller', 'contact'],
  login: ['account'],
  signin: ['account'],
  orders: ['account', 'order'],
  track: ['account', 'shipping'],
  tracking: ['account', 'shipping'],
  school: ['workshop', 'school'],
  college: ['workshop', 'college'],
  rent: ['rent', 'workshop'],
  rental: ['rent', 'workshop'],
  video: ['video', 'watch'],
  videos: ['video', 'watch'],
  demo: ['demo'],
}

/** Words that say nothing about WHAT is wanted. Left out, unless nothing else was typed. */
const FILLER = new Set(['a', 'an', 'the', 'for', 'of', 'in', 'to', 'and', 'or', 'with', 'my', 'me', 'i', 'buy', 'order', 'get', 'need', 'want', 'online', 'india', 'best', 'new'])

/** How many letters may be wrong, by the length of the word. Numbers are never guessed: "3216" must not find ST3215. */
const slack = (w: string) => (/\d/.test(w) || w.length < 4 ? 0 : w.length < 8 ? 1 : 2)

/** Letters to change, add, drop or swap to get from a to b. Stops counting above `max`. */
function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev2: number[] = []
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1]
      let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (same ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1)
      row.push(d)
      if (d < best) best = d
    }
    if (best > max) return max + 1
    prev2 = prev
    prev = row
  }
  return prev[b.length]
}

const KNOWN = Object.keys(OTHER_NAMES)

/** A text to search in, prepared once. */
export type Hay = { text: string; tight: string; words: readonly string[] }

export function hay(text: string): Hay {
  const t = plain(text)
  return { text: ` ${t} `, tight: squeeze(t), words: [...new Set(t.split(' '))] }
}

const has = (h: Hay, term: string) => h.text.includes(term) || h.tight.includes(squeeze(term))

/**
 * How well one typed word fits a text: 3 = the word itself is there,
 * 2 = another name for it is there, 1 = there with a typing mistake, 0 = not there.
 */
function fit(h: Hay, word: string): number {
  if (has(h, word)) return 3
  const names = OTHER_NAMES[word]
  if (names?.some((n) => has(h, n))) return 2
  const max = slack(word)
  if (!max) return 0
  // A mistyped word that is on the page: "griper" -> "gripper".
  if (h.words.some((w) => !/\d/.test(w) && distance(word, w, max) <= max)) return 1
  // A mistyped other name: "lerobt" -> "lerobot" -> SO-101.
  for (const k of KNOWN) {
    if (distance(word, k, max) <= max && OTHER_NAMES[k].some((n) => has(h, n))) return 1
  }
  return 0
}

/**
 * Prepares a typed search. Returns null when nothing was typed. The function it
 * gives back scores a text: 0 = does not fit, higher = fits better (every typed
 * word must fit).
 */
export function matcher(query: string): ((h: Hay) => number) | null {
  const all = plain(query).split(' ').filter(Boolean)
  if (!all.length) return null
  const meant = all.filter((w) => !FILLER.has(w))
  let words = meant.length ? meant : all
  // A name typed with a space is one name: "le robot", "tetra bot", "so 101".
  const joined = words.length > 1 ? words.join('') : null
  if (joined && OTHER_NAMES[joined]) words = [joined]
  return (h) => {
    let total = 0
    for (const w of words) {
      const s = fit(h, w)
      if (!s) {
        return joined && h.tight.includes(joined) ? 2 * words.length : 0
      }
      total += s
    }
    return total
  }
}
