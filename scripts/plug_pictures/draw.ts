// REUSE-CHECKED: share_images.py and thumbs.py only resize photos; this draws new pictures from plugModels.ts.
import { Box3, Group, PerspectiveCamera, Vector3 } from 'three'
import { makeStudio } from '../../src/components/wires/studio'
import { buildCable, buildPlugPicture, buildWireSample, dispose } from '../../src/components/wires/plugModels'
import { cableColours, plugs, usualWire } from '../../src/content/wires'
import type { WireSpec } from '../../src/content/wires'

const studio = makeStudio()
const byId = (id: string) => plugs.find((p) => p.id === id)!

function snap(root: Group, w: number, h: number, from: [number, number, number], focus?: [number, number, number, number], onTable = true) {
  root.updateMatrixWorld(true)
  const b = new Box3().setFromObject(root)
  if (onTable) root.position.y -= b.min.y
  root.updateMatrixWorld(true)
  b.setFromObject(root)
  const mid = focus ? new Vector3(focus[0], focus[1], focus[2]) : b.getCenter(new Vector3())
  const size = b.getSize(new Vector3())
  studio.table.visible = onTable
  studio.light(Math.max(size.x, size.y, size.z) * 1.6)
  studio.show(root)
  const cam = new PerspectiveCamera(24, w / h, 0.5, 2000)
  const dir = new Vector3(...from).normalize()
  // Step back until every corner is inside the picture.
  let d = focus ? focus[3] : 5
  const place = () => {
    cam.position.copy(mid).addScaledVector(dir, d)
    cam.lookAt(mid)
    cam.updateMatrixWorld(true)
  }
  place()
  if (!focus)
    for (; d < 1500; d *= 1.03) {
      place()
      let ok = true
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
        const p = new Vector3(x, y, z).project(cam)
        if (Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.93 || p.z > 1) ok = false
      }
      if (ok) break
    }
  studio.renderer.setPixelRatio(1)
  studio.renderer.setSize(w, h)
  studio.renderer.setClearColor(0, 0)
  studio.renderer.render(studio.scene, cam)
  const url = studio.renderer.domElement.toDataURL('image/png')
  studio.scene.remove(root)
  dispose(root)
  return url
}

const shots: Record<string, () => string> = {}

for (const p of plugs) {
  if (p.id === 'other') continue
  for (const male of p.genders ? [false, true] : [false]) {
    shots[`plug-${p.id}${male ? '-pins' : ''}`] = () => {
      const n = p.pins ?? (p.id === 'bare' ? 3 : 4)
      const wire = { ...usualWire(p, null), ...(p.id === 'bare' ? { awg: 22 } : {}) }
      const g = buildPlugPicture(p, n, male, wire, cableColours(p, null, n), p.look === 'yellow' ? 8 : 6)
      const root = new Group()
      g.rotation.y = Math.PI / 2
      root.add(g)
      return snap(root, 480, 360, [-0.95, 0.85, 1])
    }
  }
}

const cable = (a: string, b: string, n: number, maleB = false, wire?: Partial<WireSpec>) => () => {
  const [A, B] = [byId(a), byId(b)]
  const root = buildCable({ a: A, b: B, pins: A.pins ?? n, pinsB: B.pins ?? n, map: Array.from({ length: n }, (_, i) => i), maleA: false, maleB, wire: { ...usualWire(A, B), ...wire }, colours: cableColours(A, B, n) })
  return snap(root, 960, 420, [0, 1, 1.05], undefined, true)
}
shots['cable-servo'] = cable('st3215', 'st3215', 3)
shots['cable-battery'] = cable('xt60', 'xt60', 2, true)
shots['cable-board'] = cable('xh', 'xh', 4)
shots['cable-own'] = cable('ph', 'servo', 3)
shots['cable-braided'] = cable('xh', 'gh', 4, false, { awg: 26, style: 'braided' })

const sample = (w: Partial<WireSpec>, n: number, colours?: string[]) => () => {
  const wire: WireSpec = { awg: 20, core: 'stranded', cover: 'silicone', style: 'loose', ...w }
  const g = buildWireSample(wire, n, colours ?? ['#d3262c', '#2b2a30', '#f5b800'])
  const root = new Group()
  g.rotation.y = Math.PI / 2
  root.add(g)
  return snap(root, 480, 300, [-0.55, 0.75, 1])
}
shots['wire-stranded'] = sample({ awg: 16, cover: 'pvc' }, 1)
shots['wire-solid'] = sample({ awg: 16, core: 'solid', cover: 'pvc' }, 1, ['#1f6fd0'])
shots['wire-silicone'] = sample({ awg: 16 }, 1)
shots['wire-pvc'] = sample({ awg: 16, cover: 'pvc' }, 1, ['#f5b800'])
for (const style of ['loose', 'flat', 'twisted', 'braided'] as const) shots[`wire-${style}`] = sample({ style }, 3)

Object.assign(window, { shots: Object.keys(shots), shoot: (k: string) => shots[k]() })
