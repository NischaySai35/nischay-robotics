// REUSE-CHECKED: three|ExtrudeGeometry|TubeGeometry -> DropletField is a shader and PrintScene shows uploaded files; nothing builds a plug or a wire.

/* ============================================================================
   The plugs and the wire as 3D shapes, in millimetres.
   Sizes: JST drawings of XH, PH and GH housings; Amass drawings of XT60-F and
   XT60-M; KiCad's XT30 outline. The ST3215 plug is measured from Waveshare's
   photo of the servo. Small details (windows, ribs) are simplified.

   scripts/plug_pictures makes the still pictures from this same file.

   A plug is built with u across the pins, v up, w along the wire: the mating
   side is at w = 0 and the wires leave at w = depth.
   ========================================================================= */

import {
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LineCurve3,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  RepeatWrapping,
  Shape,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three'
import type { BufferGeometry, Curve, Material } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { awgMm, coverMm } from '@/content/wires'
import type { Plug, WireSpec } from '@/content/wires'

type End = { group: Group; depth: number; u: (i: number) => number; lead: number }

const plastic = (color: string, more = {}) => new MeshPhysicalMaterial({ color, roughness: 0.42, specularIntensity: 0.6, ...more })
const metal = (color: string) => new MeshStandardMaterial({ color, metalness: 1, roughness: 0.24 })

function materials() {
  return {
    white: plastic('#f1ece0', { roughness: 0.38, sheen: 0.3 }),
    whiteIn: plastic('#b9b2a1', { roughness: 0.7 }),
    black: plastic('#34333a', { roughness: 0.42 }),
    yellow: plastic('#f7b500', { roughness: 0.36 }),
    yellowIn: plastic('#c98c00', { roughness: 0.6 }),
    tin: metal('#d7d8da'),
    gold: metal('#e2b04a'),
    copper: metal('#d98a57'),
    dark: new MeshStandardMaterial({ color: '#15141a', roughness: 0.9 }),
    red: plastic('#d3262c', { roughness: 0.5 }),
    shrink: plastic('#2e2d33', { roughness: 0.55 }),
  }
}
type Mats = ReturnType<typeof materials>

/* -- Small builders --------------------------------------------------------- */

const outline = (pts: readonly (readonly [number, number])[]) => {
  const s = new Shape()
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  return s
}

function roundRect(w: number, h: number, r: number, cx = 0, cy = 0) {
  const s = new Shape()
  const [l, b, R, t] = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]
  s.moveTo(l + r, b).lineTo(R - r, b).quadraticCurveTo(R, b, R, b + r).lineTo(R, t - r).quadraticCurveTo(R, t, R - r, t)
  s.lineTo(l + r, t).quadraticCurveTo(l, t, l, t - r).lineTo(l, b + r).quadraticCurveTo(l, b, l + r, b)
  return s
}

const square = (cx: number, cy: number, w: number, h: number) => {
  const p = new Path()
  p.moveTo(cx - w / 2, cy - h / 2).lineTo(cx - w / 2, cy + h / 2).lineTo(cx + w / 2, cy + h / 2).lineTo(cx + w / 2, cy - h / 2).closePath()
  return p
}
const round = (cx: number, cy: number, r: number) => {
  const p = new Path()
  p.absarc(cx, cy, r, 0, Math.PI * 2, true)
  return p
}

/** A cross-section pushed from w0 to w1, with slightly softened edges. */
function slab(g: Group, shape: Shape, holes: Path[], w0: number, w1: number, mat: Material, bevel = 0.12) {
  shape.holes.push(...holes)
  const geo = new ExtrudeGeometry(shape, {
    depth: w1 - w0 - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments: 20,
  })
  geo.translate(0, 0, w0 + bevel)
  return add(g, geo, mat)
}

function add(g: Group, geo: BufferGeometry, mat: Material) {
  const m = new Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  g.add(m)
  return m
}

/** A box given by its centre and size in u, v, w. */
function box(g: Group, mat: Material, c: [number, number, number], s: [number, number, number], r = 0.1) {
  const geo = r ? new RoundedBoxGeometry(s[0], s[1], s[2], 2, Math.min(r, ...s.map((x) => x / 2.1))) : new BoxGeometry(...s)
  add(g, geo, mat).position.set(...c)
}

/** A round bar along w. */
function rod(g: Group, mat: Material, u: number, v: number, w0: number, w1: number, r: number, r2 = r, open = false) {
  const m = add(g, new CylinderGeometry(r2, r, w1 - w0, 28, 1, open), mat)
  m.rotation.x = Math.PI / 2
  m.position.set(u, v, (w0 + w1) / 2)
}

const pinsAt = (n: number, pitch: number) => (i: number) => ((n - 1) / 2 - i) * pitch
const all = (n: number) => Array.from({ length: n }, (_, i) => i)

/* -- White crimp plugs ------------------------------------------------------ */

/** Metal contacts seen in the mouth of a white or black plug. */
function contacts(g: Group, m: Mats, n: number, u: (i: number) => number, v: number, size: number, depth: number, w0 = 0.55) {
  for (const i of all(n)) {
    box(g, m.tin, [u(i), v, w0 + depth / 2], [size, size, depth], 0.06)
    box(g, m.dark, [u(i), v, w0], [size * 0.52, size * 0.52, 0.06], 0)
  }
}

/** An opening in the side of a plug where the metal contact shows. */
function windowIn(g: Group, m: Mats, inner: Material, c: [number, number, number], w: number, len: number, up: 1 | -1) {
  box(g, inner, [c[0], c[1] - up * 0.02, c[2]], [w, 0.1, len], 0)
  box(g, m.tin, [c[0], c[1], c[2] + len * 0.08], [w * 0.62, 0.1, len * 0.6], 0.04)
}

function xh(m: Mats, n: number): End {
  const g = new Group()
  const u = pinsAt(n, 2.5)
  const B = 2.5 * (n - 1) + 3.2
  const C = B + 1.6
  slab(g, roundRect(B, 4.1, 0.3), all(n).map((i) => square(u(i), 0.2, 1.75, 2)), 0, 7.1, m.white)
  slab(g, roundRect(C, 5, 0.35, 0, 0.25), all(n).map((i) => square(u(i), 0.2, 1.9, 2.1)), 6.9, 7.75, m.white)
  // The two guide ribs with their hooks, joined by a bar at the back.
  for (const s of [1, -1]) {
    box(g, m.white, [s * (B / 2 - 0.55), 2.35, 4.4], [1.1, 0.8, 5.2])
    box(g, m.white, [s * (B / 2 - 0.3), 2.35, 2.6], [1.4, 0.8, 1.5], 0.25)
  }
  box(g, m.white, [0, 2.35, 6.5], [B, 0.8, 0.8])
  for (const i of all(n)) windowIn(g, m, m.whiteIn, [u(i), -2.05, 3.1], 1.3, 2.3, -1)
  contacts(g, m, n, u, 0.2, 1.6, 4)
  return { group: g, depth: 7.75, u, lead: 2 }
}

function ph(m: Mats, n: number): End {
  const g = new Group()
  const u = pinsAt(n, 2)
  const B = 2 * (n - 1) + 3.8
  const body = B - 1.1
  slab(g, roundRect(body, 3.9, 0.2), all(n).map((i) => square(u(i), 0, 1.35, 1.9)), 0, 5.4, m.white)
  // It gets wider towards the wires.
  const wide = add(
    g,
    new ExtrudeGeometry(outline([[-body / 2, 4.3], [-B / 2, 5.4], [-B / 2, 6.1], [B / 2, 6.1], [B / 2, 5.4], [body / 2, 4.3]]), { depth: 0.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelOffset: -0.06 }),
    m.white,
  )
  wide.rotation.x = Math.PI / 2
  wide.position.y = 2.3
  slab(g, roundRect(B, 4.5, 0.25), all(n).map((i) => square(u(i), 0, 1.5, 2)), 5.4, 6.35, m.white)
  for (const i of all(n + 1)) box(g, m.white, [u(0) + 1 - i * 2, 2.05, 6.55], [0.7, 0.5, 0.5])
  for (const i of all(n)) {
    windowIn(g, m, m.whiteIn, [u(i), 1.95, 2.9], 1.05, 2.1, 1)
    windowIn(g, m, m.whiteIn, [u(i), -1.95, 1.3], 0.8, 1.2, -1)
  }
  contacts(g, m, n, u, 0, 1.25, 3.4)
  return { group: g, depth: 6.6, u, lead: 2 }
}

function gh(m: Mats, n: number): End {
  const g = new Group()
  const u = pinsAt(n, 1.25)
  const B = 1.25 * (n - 1) + 2.5
  slab(g, roundRect(B, 2.9, 0.2), all(n).map((i) => square(u(i), -0.1, 0.85, 1.3)), 0, 5.7, m.white, 0.08)
  slab(g, roundRect(B + 0.02, 3.1, 0.25), all(n).map((i) => square(u(i), -0.1, 0.95, 1.4)), 4.6, 5.72, m.white, 0.08)
  // The big latch on top: press its back end to let go.
  const W = Math.max(1.5, B - 2.5)
  box(g, m.white, [0, 1.75, 2.6], [W, 0.45, 5.1], 0.12)
  box(g, m.white, [0, 2.05, 5.1], [W, 0.9, 1.15], 0.3)
  box(g, m.white, [0, 1.95, 1.0], [W * 0.8, 0.5, 0.7], 0.15)
  for (const s of [1, -1]) box(g, m.white, [s * (B / 2 - 0.25), 1.6, 2.6], [0.45, 0.5, 5], 0.1)
  for (const i of all(n)) windowIn(g, m, m.whiteIn, [u(i), -1.45, 2.4], 0.62, 1.7, -1)
  contacts(g, m, n, u, -0.1, 0.78, 3)
  return { group: g, depth: 5.72, u, lead: 1.6 }
}

/** ST3215: Molex 5264 style, 2.5 mm between pins, two cut corners on the latch side. */
function st3215(m: Mats, n: number): End {
  const g = new Group()
  const u = pinsAt(n, 2.5)
  const B = 2.5 * (n - 1) + 3.7
  const h = 1.8
  const cut = 1.1
  const shape = (e: number) => outline([[-B / 2 - e, -h], [B / 2 + e, -h], [B / 2 + e, h - cut], [B / 2 - cut, h + e], [-B / 2 + cut, h + e], [-B / 2 - e, h - cut]])
  slab(g, shape(0), all(n).map((i) => square(u(i), -0.1, 1.7, 1.9)), 0, 8.5, m.white, 0.14)
  slab(g, shape(0.3), all(n).map((i) => square(u(i), -0.1, 1.85, 2.05)), 7.3, 8.6, m.white, 0.14)
  for (const s of [1, -1]) box(g, m.white, [s * (B / 2 + 0.1), -0.7, 3.8], [0.5, 0.6, 7.2])
  box(g, m.white, [0, h + 0.15, 4.6], [B * 0.42, 0.5, 0.9], 0.2)
  for (const i of all(n)) windowIn(g, m, m.whiteIn, [u(i), -h, 3.6], 1.3, 2.5, -1)
  contacts(g, m, n, u, -0.1, 1.55, 4.6)
  return { group: g, depth: 8.6, u, lead: 2 }
}

/* -- Hobby servo ------------------------------------------------------------ */

function servo(m: Mats, n: number, male: boolean): End {
  const g = new Group()
  const u = pinsAt(n, 2.54)
  const B = 2.54 * n + 0.1
  const h = 2.5
  const c = 0.55
  const shape = outline([[-B / 2, -h / 2], [B / 2, -h / 2], [B / 2, h / 2 - c], [B / 2 - c, h / 2], [-B / 2, h / 2]])
  slab(g, shape, all(n).map((i) => square(u(i), 0, 1.1, 1.1)), 0, 14, m.black, 0.14)
  for (const i of all(n)) {
    // The little tongue that holds each contact.
    box(g, m.dark, [u(i), h / 2, 8.4], [1.5, 0.06, 4.2], 0)
    box(g, m.black, [u(i), h / 2, 8.8], [1.1, 0.24, 3.4], 0.08)
    box(g, m.tin, [u(i), h / 2 - 0.02, 6.7], [0.8, 0.1, 0.5], 0)
    if (male) box(g, m.gold, [u(i), 0, -2.6], [0.64, 0.64, 7], 0.12)
    else box(g, m.gold, [u(i), 0, 3.1], [0.95, 0.95, 5], 0.05)
    if (!male) box(g, m.dark, [u(i), 0, 0.6], [0.62, 0.62, 0.06], 0)
    box(g, m.tin, [u(i), 0, 11.5], [1.05, 1.05, 4], 0.05)
  }
  return { group: g, depth: 14, u, lead: 2.5 }
}

/* -- Yellow battery plugs --------------------------------------------------- */

type Xt = { w: number; h: number; pitch: number; cutU: number; cutV: number; bore: number; len: number; nose: number; cup: number }
const XT60: Xt = { w: 15.5, h: 8.1, pitch: 7.2, cutU: 2.8, cutV: 2.5, bore: 1.75, len: 15.7, nose: 7.7, cup: 2.1 }
const XT30: Xt = { w: 10.2, h: 5.2, pitch: 5, cutU: 1.7, cutV: 1.3, bore: 1, len: 11, nose: 5.2, cup: 1.35 }

function xt(m: Mats, s: Xt, male: boolean): End {
  const g = new Group()
  const u = pinsAt(2, s.pitch)
  // The − side has the two cut corners, so the plug only goes in one way.
  const shape = (e: number) => {
    const [L, R, T] = [-s.w / 2 + e, s.w / 2 - e, s.h / 2 - e]
    return outline([[L, -T + s.cutV], [L + s.cutU, -T], [R, -T], [R, T], [L + s.cutU, T], [L, T - s.cutV]])
  }
  const k = s.h / 8.1
  const tubes = (r: number) => [0, 1].map((i) => round(u(i), 0, r))
  const wall = 0.85 * k
  if (male) {
    const inner = shape(wall)
    const hole = new Path(inner.getPoints())
    slab(g, shape(0), [hole], 0, 9 * k, m.yellow, 0.18)
    slab(g, shape(0.02), [], 8.6 * k, s.len, m.yellow, 0.18)
    for (const i of [0, 1]) {
      rod(g, m.gold, u(i), 0, 1.1 * k, 9 * k, s.bore * 0.97)
      rod(g, m.gold, u(i), 0, 0.8 * k, 1.1 * k, s.bore * 0.97, s.bore * 0.8)
      // Each pin is split in four, like a banana plug.
      box(g, m.dark, [u(i), 0, 0.8 * k], [s.bore * 1.9, 0.3 * k, 0.12], 0)
      box(g, m.dark, [u(i), 0, 0.8 * k], [0.3 * k, s.bore * 1.9, 0.12], 0)
      box(g, m.dark, [u(i), 0, 4.4 * k], [0.28 * k, s.bore * 1.97, 6.6 * k], 0)
      box(g, m.dark, [u(i), 0, 4.4 * k], [s.bore * 1.97, 0.28 * k, 6.6 * k], 0)
    }
  } else {
    // The small XT30 has a waist between its two tubes.
    const [e, dip] = [wall, s === XT30 ? 0.85 : 0]
    const [l, R, T] = [-s.w / 2 + e, s.w / 2 - e, s.h / 2 - e]
    const nose = dip
      ? outline([[l, -T + s.cutV], [l + s.cutU, -T], [-0.9, -T], [-0.35, -T + dip], [0.35, -T + dip], [0.9, -T], [R, -T], [R, T], [0.9, T], [0.35, T - dip], [-0.35, T - dip], [-0.9, T], [l + s.cutU, T], [l, T - s.cutV]])
      : shape(wall)
    slab(g, nose, tubes(s.bore * 1.25), 0, s.nose + 0.4, m.yellow, 0.18)
    slab(g, shape(0), [], s.nose, s.len, m.yellow, 0.18)
    for (const i of [0, 1]) {
      const ring = new Shape()
      ring.absarc(u(i), 0, s.bore * 1.24, 0, Math.PI * 2, false)
      slab(g, ring, [round(u(i), 0, s.bore)], 0.25, s.nose, m.gold, 0.08)
      rod(g, m.dark, u(i), 0, 3 * k, 3.1 * k, s.bore * 1.02)
    }
    if (!dip) box(g, m.yellow, [0, s.h / 2 - wall, s.nose * 0.5], [1.1 * k, 0.9 * k, s.nose], 0.1)
  }
  // The ribbed grip on both wide sides.
  const grip0 = male ? s.len - 6.2 * k : s.nose + 1.1 * k
  for (const side of [1, -1])
    for (const r of all(6)) box(g, m.yellow, [0.9 * k, side * s.h * 0.5, grip0 + (r + 0.5) * 0.95 * k], [s.w * 0.56, 0.34 * k, 0.5 * k], 0.12)
  for (const i of [0, 1]) {
    rod(g, m.gold, u(i), 0, s.len - 0.3, s.len + 2, s.cup)
    // Heat-shrink over each soldered joint: red for +, black for −.
    rod(g, i ? m.shrink : m.red, u(i), 0, s.len + 0.15, s.len + 9 * k, s.cup * 1.22, s.cup * 1.12)
  }
  return { group: g, depth: s.len, u, lead: 9 * k }
}

/* -- No plug ---------------------------------------------------------------- */

function bare(m: Mats, n: number, wire: WireSpec): End {
  const g = new Group()
  const od = coverMm(wire)
  const u = pinsAt(n, Math.max(od * 1.7, 2))
  const r = (awgMm(wire.awg) / 2) * (wire.core === 'solid' ? 1 : 1.13)
  for (const i of all(n)) strands(g, m, wire, u(i), r, 0, 7)
  return { group: g, depth: 7, u, lead: 2 }
}

/** Copper at a cut end: one solid core, or a twist of thin ones. */
function strands(g: Group, m: Mats, wire: WireSpec, u: number, r: number, w0: number, w1: number) {
  if (wire.core === 'solid') {
    rod(g, m.copper, u, 0, w0, w1 + 0.5, r)
    return
  }
  const thin = r / 5
  for (const [count, ring] of [[1, 0], [6, 2], [12, 4]] as const)
    for (const k of all(count)) {
      const pts = all(9).map((j) => {
        const a = (k / count) * Math.PI * 2 + (j / 8) * 1.7
        return new Vector3(u + Math.cos(a) * ring * thin, Math.sin(a) * ring * thin, w0 + (j / 8) * (w1 + 0.5 - w0) + (((k * 7) % 5) / 5) * thin * 1.5)
      })
      add(g, new TubeGeometry(new CatmullRomCurve3(pts), 12, thin * 1.04, 7), m.copper)
    }
}

/** Closes the cut end of a cover, so you do not look into an empty tube. */
function cutEnd(g: Group, mat: Material, at: Vector3, od: number) {
  const c = add(g, new CylinderGeometry(od / 2, od / 2, 0.02, 32), mat)
  c.rotation.x = Math.PI / 2
  c.position.copy(at)
}

function ghost(n: number, sign: boolean): End {
  const g = new Group()
  const u = pinsAt(n, 2.5)
  const B = 2.5 * (n - 1) + 5
  const mat = plastic('#a9a4b5', { transparent: true, opacity: 0.35, depthWrite: false })
  const body = add(g, new RoundedBoxGeometry(B, 4.4, 9, 3, 0.9), mat)
  body.position.z = 4.5
  body.receiveShadow = false
  if (sign) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const x = c.getContext('2d')!
    x.font = 'bold 110px sans-serif'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillStyle = '#8f5e00'
    x.fillText('?', 64, 70)
    const map = new CanvasTexture(c)
    map.colorSpace = SRGBColorSpace
    for (const s of [1, -1]) {
      const q = add(g, new BoxGeometry(5, 5, 0.01), new MeshStandardMaterial({ map, transparent: true, roughness: 1, side: DoubleSide }))
      q.castShadow = false
      // Upright for the reader on both ends of the cable and on both faces.
      q.rotation.set((-s * Math.PI) / 2, 0, (-s * Math.PI) / 2)
      q.position.set(0, s * 2.35, 4.5)
    }
  }
  return { group: g, depth: 9, u, lead: 2 }
}

function buildPlug(m: Mats, plug: Plug | null, n: number, male: boolean, wire: WireSpec): End {
  switch (plug?.id) {
    case 'st3215':
      return st3215(m, n)
    case 'xh':
      return xh(m, n)
    case 'ph':
      return ph(m, n)
    case 'gh':
      return gh(m, n)
    case 'servo':
      return servo(m, n, male)
    case 'xt30':
      return xt(m, XT30, male)
    case 'xt60':
      return xt(m, XT60, male)
    case 'bare':
      return bare(m, n, wire)
    default:
      return ghost(n, true)
  }
}

/* -- The wire --------------------------------------------------------------- */

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

function coverMaterial(color: string, wire: WireSpec) {
  // Silicone is soft and dull, PVC is smoother and shines a little.
  return wire.cover === 'silicone' ? plastic(color, { roughness: 0.68, sheen: 0.5, sheenRoughness: 0.6 }) : plastic(color, { roughness: 0.22, clearcoat: 0.5, clearcoatRoughness: 0.2 })
}

/** A woven black sleeve, painted on a small square that repeats. */
function braidMaterial(turns: number, along: number) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')!
  x.fillStyle = '#17161b'
  x.fillRect(0, 0, 64, 64)
  x.lineWidth = 9
  for (const [dir, tone] of [[1, '#3c3a44'], [-1, '#57545f']] as const)
    for (const o of [-64, 0, 64]) {
      x.strokeStyle = tone
      x.beginPath()
      x.moveTo(dir > 0 ? o : o + 64, 0)
      x.lineTo(dir > 0 ? o + 64 : o, 64)
      x.stroke()
    }
  const map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace
  map.wrapS = map.wrapT = RepeatWrapping
  map.repeat.set(along, turns)
  map.anisotropy = 8
  return new MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 2, roughness: 0.55 })
}

export type CableLook = {
  a: Plug | null
  b: Plug | null
  pins: number
  pinsB: number
  map: readonly (number | null)[]
  maleA: boolean
  maleB: boolean
  wire: WireSpec
  colours: readonly string[]
}

/** The whole cable lying on a table: x along the wire, y up, z towards you. */
export function buildCable(look: CableLook): Group {
  const { pins: n, pinsB: k, wire } = look
  const m = materials()
  const root = new Group()
  const od = coverMm(wire)
  const A = buildPlug(m, look.a, n, look.maleA, wire)
  const B = buildPlug(m, look.b, k, look.maleB, wire)

  // The right plug is the same one turned half way round, so pin 1 is at the back on both ends.
  const left = new Group()
  const right = new Group()
  A.group.rotation.y = B.group.rotation.y = Math.PI / 2
  left.add(A.group)
  right.add(B.group)
  right.rotation.z = Math.PI
  const rest = (g: Group) => {
    g.updateMatrixWorld(true)
    let low = 0
    g.traverse((o) => {
      if (!(o instanceof Mesh)) return
      o.geometry.computeBoundingBox()
      low = Math.min(low, o.geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld).min.y)
    })
    return -low
  }
  const ya = Math.max(rest(left), od / 2)
  const yb = Math.max(rest(right), od / 2)

  const spread = Math.max(Math.abs(A.u(0)), Math.abs(B.u(0))) * 2
  const L = 26 + spread * 1.5 + A.lead + B.lead + od * 4
  left.position.set(-L / 2 - A.depth, ya, 0)
  right.position.set(L / 2 + B.depth, yb, 0)
  root.add(left, right)

  const lanes = look.map.map((to, i) => ({ i, to })).filter((w): w is { i: number; to: number } => w.to !== null && w.to < k)
  const count = lanes.length
  const bundle = wire.style === 'flat' ? od / 2 : wire.style === 'twisted' ? (count > 1 ? od / 2 / Math.sin(Math.PI / Math.max(2, count)) : 0) + od / 2 : wire.style === 'braided' ? od * 0.62 * Math.sqrt(count) + 0.35 : od / 2
  const bend = L * 0.08
  const fan = Math.min(0.3, (A.lead + 7 + spread * 0.3) / L)
  const fanB = Math.min(0.3, (B.lead + 7 + spread * 0.3) / L)
  const leadA = A.lead / L
  const leadB = B.lead / L

  const centre = (t: number) => {
    const s = smooth((t - leadA) / (1 - leadA - leadB))
    const into = smooth((t - leadA * 0.6) / fan)
    const out = smooth((1 - t - leadB * 0.6) / fanB)
    const z = Math.sin(s * Math.PI * 2) * bend
    const y = bundle + (ya - bundle) * (1 - into) + (yb - bundle) * (1 - out)
    return new Vector3(-L / 2 + t * L, y, z)
  }
  const side = (t: number) => {
    const d = centre(Math.min(1, t + 0.004)).sub(centre(Math.max(0, t - 0.004)))
    return new Vector3(d.z, 0, -d.x).normalize()
  }

  const turns = Math.max(2, Math.round(L / (od * 7 * Math.max(1, count * 0.45))))
  const STEPS = wire.style === 'twisted' ? Math.max(120, turns * 18) : 90
  lanes.forEach(({ i, to }, lane) => {
    const row = (count - 1) / 2 - lane
    const pts = all(STEPS + 1).map((j) => {
      const t = j / STEPS
      const wa = 1 - smooth((t - leadA) / fan)
      const wb = 1 - smooth((1 - t - leadB) / fanB)
      const mid = Math.max(0, 1 - wa - wb)
      let p = 0
      let q = 0
      if (wire.style === 'flat') p = row * od
      else if (wire.style === 'twisted') {
        const a = (lane / count) * Math.PI * 2 + t * turns * Math.PI * 2
        const r = bundle - od / 2
        p = Math.cos(a) * r
        q = Math.sin(a) * r
      } else if (wire.style === 'braided') {
        const a = lane * 2.4
        const r = count > 1 ? (bundle - od / 2 - 0.3) * Math.sqrt((lane + 0.5) / count) : 0
        p = Math.cos(a) * r
        q = Math.sin(a) * r
      } else {
        // Loose wires never lie perfectly side by side.
        p = row * od * 1.35 + Math.sin(t * 7 + lane * 2.1) * od * 0.35
        q = count > 1 ? (Math.sin(t * 9 + lane * 1.7) + 1) * od * 0.18 : 0
      }
      // Wires that change places go over each other, not through.
      const over = lane === to || count < 2 ? 0 : Math.sin(Math.PI * Math.min(1, wb)) * od * 1.15 * lane
      const at = centre(t)
      const s = side(t)
      return at.addScaledVector(s, A.u(i) * wa + B.u(to) * wb + p * mid).add(new Vector3(0, q * mid + over, 0))
    })
    // The cover goes a little way into the plug.
    const inA = look.a?.id === 'bare' ? 0 : Math.min(3, A.depth * 0.35)
    const inB = look.b?.id === 'bare' ? 0 : Math.min(3, B.depth * 0.35)
    pts.unshift(new Vector3(-L / 2 - inA - 0.01, ya, -A.u(i)))
    pts.push(new Vector3(L / 2 + inB + 0.01, yb, -B.u(to)))
    const mat = coverMaterial(look.colours[i], wire)
    add(root, tube(new CatmullRomCurve3(pts, false, 'centripetal'), STEPS * 2, od / 2, 16), mat)
    for (const end of [pts[0], pts[pts.length - 1]]) {
      const cap = new Group()
      cap.rotation.y = Math.PI / 2
      cap.position.copy(end)
      cutEnd(cap, mat, new Vector3(), od)
      root.add(cap)
    }
  })

  if (wire.style === 'braided' && count) {
    const from = leadA + fan * 0.85
    const to = 1 - leadB - fanB * 0.85
    const line = (a: number, b: number) => new CatmullRomCurve3(all(41).map((j) => centre(a + ((b - a) * j) / 40)))
    const across = Math.max(5, Math.round(bundle * 5))
    add(root, tube(line(from, to), 160, bundle, 28), braidMaterial(across, Math.round(((to - from) * L * across) / (bundle * 6.3))))
    const cap = Math.max(3.5, bundle * 2) / L
    for (const t of [from, to]) add(root, tube(line(t - cap / 2, t + cap / 2), 24, bundle * 1.1 + 0.1, 28), m.shrink)
  }
  return root
}

const tube = (c: Curve<Vector3>, steps: number, r: number, around: number) => new TubeGeometry(c, steps, r, around)

/* -- For the still pictures ------------------------------------------------- */

/** One plug with short wires, mating side to the front. */
export function buildPlugPicture(plug: Plug | null, n: number, male: boolean, wire: WireSpec, colours: readonly string[], tail = 9): Group {
  const m = materials()
  const g = new Group()
  const P = buildPlug(m, plug, n, male, wire)
  g.add(P.group)
  const od = coverMm(wire)
  for (const i of all(n)) {
    const w0 = plug?.id === 'bare' ? P.depth : P.depth - 2
    const end = P.depth + P.lead + tail
    const mat = coverMaterial(colours[i], wire)
    add(g, tube(new LineCurve3(new Vector3(P.u(i), 0, w0), new Vector3(P.u(i), 0, end)), 1, od / 2, 28), mat)
    for (const w of [w0, end]) cutEnd(g, mat, new Vector3(P.u(i), 0, w), od)
  }
  return g
}

/** A short piece of wire with its end cut open, to show what is inside. */
export function buildWireSample(wire: WireSpec, n: number, colours: readonly string[]): Group {
  const m = materials()
  const root = new Group()
  const od = coverMm(wire)
  const r = (awgMm(wire.awg) / 2) * (wire.core === 'solid' ? 1 : 1.13)
  const len = od * 11
  const turns = 1.6
  // Silicone is so soft that it hangs in a curve.
  const soft = n === 1 && wire.cover === 'silicone' ? od * 1.1 : 0
  const R = n > 1 ? od / 2 / Math.sin(Math.PI / n) : 0
  for (const i of all(n)) {
    const at = (t: number) => {
      const row = ((n - 1) / 2 - i) * od
      if (wire.style === 'twisted') {
        const a = (i / n) * Math.PI * 2 + t * turns * Math.PI * 2
        return new Vector3(Math.cos(a) * R, Math.sin(a) * R, t * len)
      }
      if (wire.style === 'flat') return new Vector3(row, 0, t * len)
      if (wire.style === 'braided') return new Vector3(Math.cos(i * 2.1) * R * 0.9, Math.sin(i * 2.1) * R * 0.9, t * len)
      return new Vector3(row * (n > 1 ? 1.5 : 1) + Math.sin(t * 5 + i * 2) * od * (n > 1 ? 0.3 : 0) + soft * (1 - Math.cos(t * Math.PI * 2)), 0, t * len)
    }
    const mat = coverMaterial(colours[i], wire)
    add(root, tube(new CatmullRomCurve3(all(41).map((j) => at(j / 40))), 120, od / 2, 28), mat)
    for (const t of [0, 1]) cutEnd(root, mat, at(t), od)
    const tip = new Group()
    strands(tip, m, wire, 0, r, -od * 2.2, 0)
    tip.position.copy(at(0))
    root.add(tip)
  }
  if (wire.style === 'braided') {
    const Rs = R + od * 0.72
    const c = new LineCurve3(new Vector3(0, 0, len * 0.32), new Vector3(0, 0, len))
    add(root, tube(c, 2, Rs, 40), braidMaterial(10, 12))
    add(root, tube(new LineCurve3(new Vector3(0, 0, len * 0.26), new Vector3(0, 0, len * 0.42)), 2, Rs * 1.08, 40), m.shrink)
  }
  return root
}

export function dispose(root: Group) {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return
    o.geometry.dispose()
    for (const mat of [o.material].flat() as MeshStandardMaterial[]) {
      mat.map?.dispose()
      mat.dispose()
    }
  })
}

