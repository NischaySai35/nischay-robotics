// REUSE-CHECKED: triangle|mesh|stl|volume -> nothing in the site works on 3D files; DropletField is a shader.

/* Plain maths on triangle lists (9 numbers per triangle, in mm, Z up). No three.js, so it can be tested in Node. */

export type Tri = Float32Array
export type Vec3 = [number, number, number]

export function bounds(p: Tri): { min: Vec3; max: Vec3; size: Vec3 } {
  const min: Vec3 = [Infinity, Infinity, Infinity]
  const max: Vec3 = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < p.length; i += 3)
    for (let a = 0; a < 3; a++) {
      const v = p[i + a]
      if (v < min[a]) min[a] = v
      if (v > max[a]) max[a] = v
    }
  return { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] }
}

/** Middle of the part at x = 0, y = 0, and its lowest point on the bed. The slicer needs exactly this. */
export function seat(p: Tri): Tri {
  const { min, max } = bounds(p)
  const cx = (min[0] + max[0]) / 2
  const cy = (min[1] + max[1]) / 2
  const out = new Float32Array(p.length)
  for (let i = 0; i < p.length; i += 3) {
    out[i] = p[i] - cx
    out[i + 1] = p[i + 1] - cy
    out[i + 2] = p[i + 2] - min[2]
  }
  return out
}

/** Volume in cm³. */
export function volume(p: Tri): number {
  let v = 0
  for (let i = 0; i < p.length; i += 9) {
    v += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7])
    v -= p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6])
    v += p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6])
  }
  return Math.abs(v) / 6000
}

export function scaled(p: Tri, k: number): Tri {
  return seat(p.map((v) => v * k))
}

/** `m` is a 3×3 matrix, row by row. */
export function turned(p: Tri, m: readonly number[]): Tri {
  const out = new Float32Array(p.length)
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i]
    const y = p[i + 1]
    const z = p[i + 2]
    out[i] = m[0] * x + m[1] * y + m[2] * z
    out[i + 1] = m[3] * x + m[4] * y + m[5] * z
    out[i + 2] = m[6] * x + m[7] * y + m[8] * z
  }
  return seat(out)
}

export const QUARTER = {
  x: [1, 0, 0, 0, 0, -1, 0, 1, 0],
  y: [0, 0, 1, 0, 1, 0, -1, 0, 0],
  z: [0, -1, 0, 1, 0, 0, 0, 0, 1],
} as const

/** The turn that makes direction `n` (length 1) point straight down. */
export function turnDown(n: Vec3): number[] {
  const [x, y, z] = n
  if (z < -0.99999) return [1, 0, 0, 0, 1, 0, 0, 0, 1]
  if (z > 0.99999) return [1, 0, 0, 0, -1, 0, 0, 0, -1]
  // Rodrigues, axis = n × (0, 0, −1) = (−y, x, 0)
  const c = -z
  const k = 1 / (1 + c)
  const vx = -y
  const vy = x
  return [c + vx * vx * k, vx * vy * k, vy, vx * vy * k, c + vy * vy * k, -vx, -vy, vx, c]
}

/** Binary STL, the slicer's input. */
export function toStl(p: Tri): ArrayBuffer {
  const n = p.length / 9
  const buf = new ArrayBuffer(84 + n * 50)
  const view = new DataView(buf)
  view.setUint32(80, n, true)
  let o = 84
  for (let i = 0; i < p.length; i += 9) {
    o += 12
    for (let k = 0; k < 9; k++, o += 4) view.setFloat32(o, p[i + k], true)
    o += 2
  }
  return buf
}

export const fits = (size: readonly number[], bed: number) => size.every((s) => s <= bed + 0.05)

/**
 * The best side to lie on: big flat side down, little hanging in the air, not too tall.
 * Looks at the part's own large faces. Sides that do not fit the printer are left out if any side fits.
 */
export function bestTurn(p: Tri, bed: number): number[] | null {
  const groups = new Map<string, { n: Vec3; area: number }>()
  const count = p.length / 9
  const normals = new Float32Array(count * 4)
  let total = 0
  for (let t = 0; t < count; t++) {
    const i = t * 9
    const ux = p[i + 3] - p[i]
    const uy = p[i + 4] - p[i + 1]
    const uz = p[i + 5] - p[i + 2]
    const vx = p[i + 6] - p[i]
    const vy = p[i + 7] - p[i + 1]
    const vz = p[i + 8] - p[i + 2]
    const nx = uy * vz - uz * vy
    const ny = uz * vx - ux * vz
    const nz = ux * vy - uy * vx
    const len = Math.hypot(nx, ny, nz)
    if (len < 1e-9) continue
    const n: Vec3 = [nx / len, ny / len, nz / len]
    const area = len / 2
    normals.set([...n, area], t * 4)
    total += area
    const key = n.map((v) => Math.round(v * 50)).join()
    const g = groups.get(key)
    if (g) g.area += area
    else groups.set(key, { n, area })
  }
  if (!total) return null
  const axes: Vec3[] = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]
  const big = [...groups.values()].sort((a, b) => b.area - a.area).slice(0, 14).map((g) => g.n)
  // Large files: every few triangles are enough to compare sides.
  const step = Math.max(1, Math.floor(count / 60_000))

  const tried = [...axes, ...big].map((n) => {
    const m = turnDown(n)
    let low = Infinity
    const lo = [Infinity, Infinity, Infinity]
    const hi = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < p.length; i += 3)
      for (let a = 0; a < 3; a++) {
        const v = m[a * 3] * p[i] + m[a * 3 + 1] * p[i + 1] + m[a * 3 + 2] * p[i + 2]
        if (v < lo[a]) lo[a] = v
        if (v > hi[a]) hi[a] = v
      }
    low = lo[2]
    let contact = 0
    let hanging = 0
    for (let t = 0; t < count; t += step) {
      const nz = m[6] * normals[t * 4] + m[7] * normals[t * 4 + 1] + m[8] * normals[t * 4 + 2]
      if (nz > -0.5) continue
      const i = t * 9
      const z = (q: number) => m[6] * p[i + q] + m[7] * p[i + q + 1] + m[8] * p[i + q + 2] - low
      const mid = (z(0) + z(3) + z(6)) / 3
      const area = normals[t * 4 + 3] * step
      if (mid < 0.3) contact += nz < -0.99 ? area : 0
      // Support costs area × height below it.
      else hanging += area * -nz * Math.min(mid, 60)
    }
    const size = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]
    const foot = size[0] * size[1]
    const shaky = contact < foot * 0.05 ? total * 2 : 0
    return { m, ok: fits(size, bed), cost: hanging * 0.35 + shaky + size[2] * 15 - contact * 0.8 }
  })
  const usable = tried.some((t) => t.ok) ? tried.filter((t) => t.ok) : tried
  return usable.reduce((a, b) => (b.cost < a.cost - 1e-6 ? b : a)).m
}

/** Puts rectangles on as few beds as it can, in rows. Returns the middle of each one, in the order given. */
export function arrange(boxes: readonly (readonly [number, number])[], bed: number, gap = 5): { x: number; y: number; bed: number }[] {
  const out = boxes.map(() => ({ x: 0, y: 0, bed: 0 }))
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[b][1] - boxes[a][1])
  type Row = { y: number; h: number; x: number }
  const beds: { rows: Row[]; top: number }[] = []
  for (const i of order) {
    const [w, d] = boxes[i]
    let placed = false
    for (let b = 0; !placed; b++) {
      const sheet = (beds[b] ??= { rows: [], top: 0 })
      let row = sheet.rows.find((r) => r.x + w <= bed && d <= r.h)
      if (!row && (sheet.top + d <= bed || !sheet.rows.length)) {
        row = { y: sheet.top, h: d, x: 0 }
        sheet.rows.push(row)
        sheet.top += d + gap
      }
      if (!row) continue
      out[i] = { x: row.x + w / 2, y: row.y + d / 2, bed: b }
      row.x += w + gap
      placed = true
    }
  }
  // Move each bed's parts to its middle.
  beds.forEach((sheet, b) => {
    const wide = Math.max(...sheet.rows.map((r) => r.x - gap))
    const deep = sheet.top - gap
    for (const o of out) if (o.bed === b) { o.x -= wide / 2; o.y -= deep / 2 }
  })
  return out
}

/**
 * Is b the same part as a, only moved or turned? True for the eight equal screws of an assembly.
 * Compares the same corners in both: distances, and a signed volume that is negative for a mirrored part.
 */
export function sameShape(a: Tri, b: Tri): boolean {
  if (a.length !== b.length) return false
  const n = a.length / 3
  const from = (p: Tri, i: number): Vec3 => [p[i * 3] - p[0], p[i * 3 + 1] - p[1], p[i * 3 + 2] - p[2]]
  const size = Math.max(...bounds(a).size)
  const close = (x: number, y: number, unit: number) => Math.abs(x - y) <= unit * 2e-3
  const steps = Math.min(n, 400)
  for (let s = 0; s < steps; s++) {
    const i = Math.floor((s * n) / steps)
    const j = Math.floor((i + n / 3) % n)
    const k = Math.floor((i + n / 2 + 1) % n)
    const [a1, a2, a3, b1, b2, b3] = [from(a, i), from(a, j), from(a, k), from(b, i), from(b, j), from(b, k)]
    if (!close(Math.hypot(...a1), Math.hypot(...b1), size)) return false
    const det = (u: Vec3, v: Vec3, w: Vec3) => u[0] * (v[1] * w[2] - v[2] * w[1]) - u[1] * (v[0] * w[2] - v[2] * w[0]) + u[2] * (v[0] * w[1] - v[1] * w[0])
    if (!close(det(a1, a2, a3), det(b1, b2, b3), size ** 3)) return false
  }
  return true
}

/** Equal parts become one part with a count. Parts with painted supports stay apart: the paint may differ. */
export function countSame<T extends { mesh: Tri; supports?: { paint: unknown } | null }>(parts: readonly T[]): (T & { count: number })[] {
  const out: (T & { count: number })[] = []
  for (const p of parts) {
    const same = p.supports?.paint ? undefined : out.find((q) => !q.supports?.paint && sameShape(q.mesh, p.mesh))
    if (same) same.count++
    else out.push({ ...p, count: 1 })
  }
  return out
}

/** Loose shells that belong together: a hole's inner wall, or a rib drawn into a part. A shell that lies mostly inside another's box joins it. */
export function joinTouching(bodies: readonly Tri[]): Tri[] {
  const all = bodies.map((mesh) => ({ mesh: [mesh], ...bounds(mesh) })).sort((a, b) => b.size[0] * b.size[1] * b.size[2] - a.size[0] * a.size[1] * a.size[2])
  const out: typeof all = []
  for (const b of all) {
    const home = out.find((a) => {
      let inside = 1
      for (let i = 0; i < 3; i++) {
        const shared = Math.min(a.max[i], b.max[i]) - Math.max(a.min[i], b.min[i]) + 0.1
        inside *= Math.min(1, Math.max(0, shared / (b.size[i] + 0.1)))
      }
      return inside > 0.5
    })
    if (home) home.mesh.push(...b.mesh)
    else out.push(b)
  }
  return out.map(({ mesh }) => {
    const joined = new Float32Array(mesh.reduce((n, m) => n + m.length, 0))
    let at = 0
    for (const m of mesh) {
      joined.set(m, at)
      at += m.length
    }
    return joined
  })
}
