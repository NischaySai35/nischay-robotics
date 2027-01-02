// REUSE-CHECKED: STLLoader|STEP|3mf|file upload -> none on the site.

/* Reads a customer's file into parts. Everything happens in their browser; nothing is uploaded. */

import { PRINT_FORMATS, PRINT_LIMITS } from '@/content/print'
import type { Group, Object3D } from 'three'
import { countSame, joinTouching, seat } from './mesh'
import type { Tri } from './mesh'
import type { FileSupports } from './params'

export type LoadedPart = { name: string; mesh: Tri; supports: FileSupports | null; count: number }

/** A message for the customer. Any other error means the file could not be read. */
export class FileProblem extends Error {}

const CAD_ONLY = ['sldprt', 'sldasm', 'f3d', 'f3z', 'ipt', 'iam', 'catpart', 'prt', 'x_t', 'x_b', '3dm', 'skp', 'fcstd', 'blend', 'scad', 'dwg', 'dxf']

const ext = (name: string) => name.slice(name.lastIndexOf('.') + 1).toLowerCase()
const plainName = (name: string) => name.replace(/\.[^.]+$/, '')

/** Every mesh in a three.js scene, in mm with Z up. */
async function fromScene(root: Object3D, toMm: number, yUp: boolean): Promise<Tri> {
  const { Mesh, Vector3 } = await import('three')
  root.updateMatrixWorld(true)
  const out: number[] = []
  const v = new Vector3()
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return
    const pos = o.geometry.getAttribute('position')
    if (!pos) return
    const index = o.geometry.index
    const n = index ? index.count : pos.count
    const mirrored = o.matrixWorld.determinant() < 0
    for (let i = 0; i + 2 < n; i += 3)
      for (const c of mirrored ? [0, 2, 1] : [0, 1, 2]) {
        v.fromBufferAttribute(pos, index ? index.getX(i + c) : i + c).applyMatrix4(o.matrixWorld).multiplyScalar(toMm)
        if (yUp) out.push(v.x, -v.z, v.y)
        else out.push(v.x, v.y, v.z)
      }
  })
  return new Float32Array(out)
}

/** STEP, IGES and BREP: real CAD files. Each body becomes its own part. */
async function fromCad(buf: ArrayBuffer, kind: 'step' | 'iges' | 'brep') {
  const { default: CadWorker } = await import('./cad.worker?worker')
  const worker = new CadWorker()
  try {
    return await new Promise<{ name: string; mesh: Tri }[]>((resolve, reject) => {
      worker.onmessage = ({ data }) => (data.parts ? resolve(data.parts) : reject(new Error(data.error)))
      worker.onerror = (e) => reject(new Error(e.message))
      worker.postMessage({ buf, kind }, [buf])
    })
  } finally {
    worker.terminate()
  }
}

function fromOff(text: string): Tri {
  const t = text.replace(/#.*/g, '').trim().split(/\s+/)
  let i = /^C?OFF$/i.test(t[0]) ? 1 : 0
  const nv = +t[i++]
  const nf = +t[i++]
  i++
  const v = t.slice(i, i + nv * 3).map(Number)
  i += nv * 3
  const out: number[] = []
  for (let f = 0; f < nf; f++) {
    const k = +t[i++]
    const face = t.slice(i, i + k).map(Number)
    i += k
    for (let c = 1; c + 1 < k; c++) for (const q of [face[0], face[c], face[c + 1]]) out.push(v[q * 3], v[q * 3 + 1], v[q * 3 + 2])
  }
  return new Float32Array(out)
}

const isOn = (v: unknown) => v === true || v === 1 || v === '1' || v === 'true'

type Project = { settings?: Record<string, unknown> }
type PaintMap = Map<number, string>

/** What a slicer-written 3MF says about supports. A 3MF from a CAD program says nothing. */
function supportsFrom(o: { paint?: unknown; project?: unknown }, project: Project | undefined): FileSupports | null {
  const map = (o.paint as { supports?: PaintMap } | null | undefined)?.supports
  const paint = map?.size ? { facets: Int32Array.from(map.keys()), hex: [...map.values()].join('\n') } : null
  const s = project?.settings
  const said = s && 'enable_support' in s
  if (!said && !paint) return null
  return { on: said ? isOn(s.enable_support) : true, auto: said ? !String(s.support_type ?? '').includes('manual') : false, paint }
}

export async function loadFile(file: File): Promise<LoadedPart[]> {
  const kind = ext(file.name)
  if (CAD_ONLY.includes(kind)) throw new FileProblem(`We can't open .${kind} files. In your 3D program, save or export it as STEP or STL, then add it here.`)
  if (!(PRINT_FORMATS as readonly string[]).includes(kind)) throw new FileProblem(`.${kind} is not a 3D file we can open. Use STL, STEP, 3MF or OBJ.`)
  if (file.size > PRINT_LIMITS.fileMb * 1e6) throw new FileProblem(`This file is bigger than ${PRINT_LIMITS.fileMb} MB. Send it to us on WhatsApp.`)

  const title = plainName(file.name)
  let found: { name: string; mesh: Tri; supports?: FileSupports | null }[]

  if (kind === 'step' || kind === 'stp') found = await fromCad(await file.arrayBuffer(), 'step')
  else if (kind === 'iges' || kind === 'igs') found = await fromCad(await file.arrayBuffer(), 'iges')
  else if (kind === 'brep') found = await fromCad(await file.arrayBuffer(), 'brep')
  else if (kind === 'off') found = [{ name: title, mesh: fromOff(await file.text()) }]
  else if (['glb', 'gltf', 'fbx', 'dae', '3ds', 'wrl'].includes(kind)) {
    const buf = await file.arrayBuffer()
    const text = () => new TextDecoder().decode(buf)
    let mesh: Tri
    if (kind === 'glb' || kind === 'gltf') {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
      mesh = await fromScene((await new GLTFLoader().parseAsync(buf, '')).scene, 1000, true)
    } else if (kind === 'fbx') {
      const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js')
      const g: Group = new FBXLoader().parse(buf, '')
      // FBX counts in cm unless it says otherwise.
      mesh = await fromScene(g, 10 * (Number(g.userData.unitScaleFactor) || 1), true)
    } else if (kind === 'dae') {
      const { ColladaLoader } = await import('three/examples/jsm/loaders/ColladaLoader.js')
      const made = new ColladaLoader().parse(text(), '')
      if (!made) throw new Error('empty')
      mesh = await fromScene(made.scene, 1000, true)
    } else if (kind === '3ds') {
      const { TDSLoader } = await import('three/examples/jsm/loaders/TDSLoader.js')
      mesh = await fromScene(new TDSLoader().parse(buf, ''), 1, false)
    } else {
      const { VRMLLoader } = await import('three/examples/jsm/loaders/VRMLLoader.js')
      mesh = await fromScene(new VRMLLoader().parse(text(), ''), 1, false)
    }
    found = [{ name: title, mesh }]
  } else {
    const { loadModel } = await import('three-slicer-viewer/loaders')
    const objects = (await loadModel(file.name, file)) as { name: string; modelPos: Float32Array; paint?: unknown; project?: Project }[]
    const project = objects.find((o) => o.project)?.project
    found = objects.map((o) => ({ name: o.name, mesh: o.modelPos, supports: kind === '3mf' ? supportsFrom(o, project) : null }))
  }

  const parts = countSame(
    found
      .filter((p) => p.mesh.length >= 36 && p.mesh.every(Number.isFinite))
      .map((p) => ({ name: plainName(p.name || title) || title, mesh: seat(p.mesh), supports: p.supports ?? null })),
  )
  // Several parts with one name get a number, so the customer can tell them apart.
  const names = parts.map((p) => p.name)
  for (const [i, p] of parts.entries()) if (names.filter((n) => n === names[i]).length > 1) p.name = `${names[i]} (${names.slice(0, i + 1).filter((n) => n === names[i]).length})`
  if (!parts.length) throw new FileProblem('There is no solid 3D shape in this file.')
  if (parts.reduce((n, p) => n + p.mesh.length / 9, 0) > PRINT_LIMITS.triangles) throw new FileProblem('This file has too much detail for the browser. Send it to us on WhatsApp and we tell you the price.')
  return parts
}

/** One file with several loose bodies -> one part each. Null when there is only one body. */
export async function splitBodies(mesh: Tri): Promise<{ mesh: Tri; count: number }[] | null> {
  const { splitConnectedComponents } = await import('three-slicer-viewer/loaders')
  const shells = splitConnectedComponents(mesh)
  const bodies = shells && joinTouching(shells).filter((b) => b.length >= 36)
  return bodies && bodies.length > 1 ? countSame(bodies.map((b) => ({ mesh: seat(b) }))) : null
}
