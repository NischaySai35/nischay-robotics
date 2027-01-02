// REUSE-CHECKED: overhang|bridge|support -> only in params.ts and slice.ts, which ask for supports and count them.

/* The slicer in the browser puts supports under every overhang, also under the top of a 3 mm hole. The slicer we print
   with leaves small ones out: they hold by themselves. This finds the small ones, so the browser leaves them out too.
   The limits are measured: 192 holes and ledges of different sizes sliced in Bambu Studio (2027-01-02). */

/** Flatter than 30° counts as an overhang: the normal points down by more than cos 30°. */
const FLAT = Math.cos(Math.PI / 6)
/** Limits in mm. A thicker line bridges more, so they grow with three line widths. */
const limits = (line: number) => ({
  /** A flat overhang is small when it is narrower than the first or shorter than the second. */
  narrow: 1.14 + 3 * line,
  short: 3.24 + 3 * line,
  /** The top of a round hole is small when the hole is small, or when it is not wide and the wall is thin. */
  round: 1 + 3 * line,
  thin: 2 + 3 * line,
  wide: 6,
})
/** A ledge that sticks out further than this is never small (mm). */
const LEDGE = 3.75
/** Overhangs at the same height with less than this between them count as one (mm). */
const GAP = 1.7

type Group = { tri: number[]; points: Map<number, number>; box: [number, number, number, number]; low: number; high: number; area: number; lean: [number, number, number]; bend: number }

/**
 * Triangle numbers of the small overhangs, and the part to slice with them. `mesh` is 9 numbers per triangle, in print
 * position. The slicer misses a flat ceiling that lies between two layers, so those move to the layer that prints them:
 * less than half a layer, and every layer stays as it was.
 */
export function smallOverhangs(mesh: Float32Array, first: number, layer: number, line: number): { mesh: Float32Array; facets: Int32Array } {
  const n = mesh.length / 9
  const limit = limits(line)
  let floor = Infinity
  for (let i = 2; i < mesh.length; i += 3) floor = Math.min(floor, mesh[i])

  // Corners at the same place are one corner.
  const ids = new Map<string, number>()
  const corner = new Int32Array(n * 3)
  for (let i = 0; i < n * 3; i++) {
    const key = `${Math.round(mesh[i * 3] * 500)},${Math.round(mesh[i * 3 + 1] * 500)},${Math.round(mesh[i * 3 + 2] * 500)}`
    let id = ids.get(key)
    if (id === undefined) ids.set(key, (id = ids.size))
    corner[i] = id
  }

  /** How far each triangle faces down: 1 = flat ceiling, 0 = wall or top. */
  const down = new Float32Array(n)
  const size = new Float32Array(n)
  const lean = new Float32Array(n * 2)
  const over: number[] = []
  for (let t = 0; t < n; t++) {
    const k = t * 9
    const ax = mesh[k + 3] - mesh[k], ay = mesh[k + 4] - mesh[k + 1], az = mesh[k + 5] - mesh[k + 2]
    const bx = mesh[k + 6] - mesh[k], by = mesh[k + 7] - mesh[k + 1], bz = mesh[k + 8] - mesh[k + 2]
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx
    const len = Math.hypot(nx, ny, nz)
    // The bottom that lies on the bed is not in the air.
    if (!len || nz >= 0 || Math.max(mesh[k + 2], mesh[k + 5], mesh[k + 8]) < floor + 0.05) continue
    down[t] = -nz / len
    size[t] = len / 2
    lean[t * 2] = nx / len
    lean[t * 2 + 1] = ny / len
    if (down[t] >= FLAT) over.push(t)
  }
  if (!over.length) return { mesh, facets: new Int32Array() }

  // Overhangs that share a corner belong together.
  const parent = Int32Array.from({ length: ids.size }, (_, i) => i)
  const root = (i: number) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  for (const t of over) {
    parent[root(corner[t * 3 + 1])] = root(corner[t * 3])
    parent[root(corner[t * 3 + 2])] = root(corner[t * 3])
  }

  // A corner is held when a wall goes down from it.
  const held = new Uint8Array(ids.size)
  for (let t = 0; t < n; t++) {
    if (down[t] >= FLAT) continue
    const low = Math.min(mesh[t * 9 + 2], mesh[t * 9 + 5], mesh[t * 9 + 8])
    for (let v = 0; v < 3; v++) if (mesh[t * 9 + v * 3 + 2] > low + 0.01) held[corner[t * 3 + v]] = 1
  }

  const byRoot = new Map<number, Group>()
  for (const t of over) {
    const r = root(corner[t * 3])
    let g = byRoot.get(r)
    if (!g) byRoot.set(r, (g = { tri: [], points: new Map(), box: [Infinity, Infinity, -Infinity, -Infinity], low: Infinity, high: -Infinity, area: 0, lean: [0, 0, 0], bend: 0 }))
    g.tri.push(t)
    g.area += size[t]
    g.lean[0] += lean[t * 2] ** 2 * size[t]
    g.lean[1] += lean[t * 2] * lean[t * 2 + 1] * size[t]
    g.lean[2] += lean[t * 2 + 1] ** 2 * size[t]
    for (let v = 0; v < 3; v++) {
      const k = t * 9 + v * 3
      g.points.set(corner[t * 3 + v], k)
      g.box = [Math.min(g.box[0], mesh[k]), Math.min(g.box[1], mesh[k + 1]), Math.max(g.box[2], mesh[k]), Math.max(g.box[3], mesh[k + 1])]
      g.low = Math.min(g.low, mesh[k + 2])
      g.high = Math.max(g.high, mesh[k + 2])
    }
  }

  const groups = [...byRoot.values()]
  // The top of a hole leans to its middle (minus), the underside of something round leans away from it (plus).
  for (const g of groups) {
    const mid = (t: number, a: number) => (mesh[t * 9 + a] + mesh[t * 9 + 3 + a] + mesh[t * 9 + 6 + a]) / 3
    const mean = [0, 0]
    for (const t of g.tri) for (const a of [0, 1]) mean[a] += (mid(t, a) * size[t]) / g.area
    for (const t of g.tri) for (const a of [0, 1]) g.bend += ((mid(t, a) - mean[a]) * lean[t * 2 + a] * size[t]) / g.area
  }
  const small = groups.map((g) => isSmall(mesh, g, held, limit))

  // Many small ceilings in a row, with only thin walls between them, are one big one.
  const rows = new Map<number, number[]>()
  groups.forEach((g, i) => {
    if (small[i] && g.high - g.low < 0.1) {
      const z = Math.round(g.high * 10)
      rows.set(z, [...(rows.get(z) ?? []), i])
    }
  })
  for (const row of rows.values()) {
    if (row.length < 2) continue
    row.sort((a, b) => groups[a].box[0] - groups[b].box[0])
    for (let i = 0; i < row.length; i++) {
      const a = groups[row[i]].box
      for (let j = i + 1; j < row.length; j++) {
        const b = groups[row[j]].box
        if (b[0] - a[2] > GAP) break
        if (Math.max(b[0] - a[2], b[1] - a[3], a[1] - b[3]) > GAP) continue
        // Side by side: together they are as wide as the narrower one, measured along the wall between them.
        const along = b[0] >= a[2] ? Math.min(a[3], b[3]) - Math.max(a[1], b[1]) : Math.min(a[2], b[2]) - Math.max(a[0], b[0])
        if (along >= limit.narrow) small[row[i]] = small[row[j]] = false
      }
    }
  }

  // The sides of a small overhang go with it, down to the steep part, but never into a big one.
  const skip = new Uint8Array(n)
  const big = new Uint8Array(ids.size)
  const edge = new Uint8Array(ids.size)
  const out: number[] = []
  groups.forEach((g, i) => {
    for (const id of g.points.keys()) (small[i] ? edge : big)[id] = 1
    for (const t of g.tri) skip[t] = 1
    if (small[i]) for (const t of g.tri) out.push(t)
  })
  for (let grew = true, round = 0; grew && round < 12; round++) {
    grew = false
    for (let t = 0; t < n; t++) {
      if (skip[t] || down[t] < 0.1) continue
      const c = [corner[t * 3], corner[t * 3 + 1], corner[t * 3 + 2]]
      if (c.some((id) => big[id]) || !c.some((id) => edge[id])) continue
      skip[t] = 1
      out.push(t)
      for (const id of c) edge[id] = 1
      grew = true
    }
  }
  const level = new Map<number, number>()
  groups.forEach((g, i) => {
    if (!small[i] || g.high - g.low > 0.1) return
    const z = first + (Math.floor((g.high - first) / layer + 0.5) + 0.05) * layer
    for (const id of g.points.keys()) level.set(id, z)
  })
  const moved = mesh.slice()
  if (level.size) for (let i = 0; i < corner.length; i++) moved[i * 3 + 2] = level.get(corner[i]) ?? moved[i * 3 + 2]
  return { mesh: moved, facets: Int32Array.from(out) }
}

function isSmall(mesh: ArrayLike<number>, g: Group, held: Uint8Array, limit: ReturnType<typeof limits>): boolean {
  const all = [...g.points]
  const walls = all.filter(([id]) => held[id]).map(([, k]) => k)
  // Hangs on nothing: the lowest point of something that starts in the air.
  if (!walls.length) return false

  /** Length of the group in a direction. */
  const along = (x: number, y: number) => {
    let a = Infinity
    let b = -Infinity
    for (const [, k] of all) {
      const d = mesh[k] * x + mesh[k + 1] * y
      a = Math.min(a, d)
      b = Math.max(b, d)
    }
    return b - a
  }

  // The underside of something round starts in the air or on the bed: always supported.
  if (g.bend > 0.02) return false

  if (g.high - g.low > 0.25 && g.bend < -0.02) {
    // Round: across the curve, and along it.
    const turn = Math.atan2(2 * g.lean[1], g.lean[0] - g.lean[2]) / 2
    const across = along(Math.cos(turn), Math.sin(turn))
    return across < limit.round || (across < limit.wide && along(-Math.sin(turn), Math.cos(turn)) < limit.thin)
  }

  let width = Infinity
  let length = 0
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 18
    const w = along(Math.cos(a), Math.sin(a))
    if (w < width) {
      width = w
      length = along(-Math.sin(a), Math.cos(a))
    }
  }
  if (width >= limit.narrow && length >= limit.short) return false

  // A ledge: far from the wall, and no wall on the other side.
  return !all.some(([, k]) => {
    let near = Infinity
    let wx = 0
    let wy = 0
    for (const h of walls) {
      const d = Math.hypot(mesh[h] - mesh[k], mesh[h + 1] - mesh[k + 1])
      if (d < near) [near, wx, wy] = [d, mesh[h] - mesh[k], mesh[h + 1] - mesh[k + 1]]
    }
    return near > LEDGE && !walls.some((h) => (mesh[h] - mesh[k]) * wx + (mesh[h + 1] - mesh[k + 1]) * wy < 0)
  })
}
