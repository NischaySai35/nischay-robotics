/* Turns STEP, IGES and BREP into triangles, away from the page so it does not freeze.
   Uses occt-import-js (Open CASCADE, LGPL-2.1) as it is. */

import occtimportjs from 'occt-import-js'
import wasmUrl from 'occt-import-js/dist/occt-import-js.wasm?url'

type Result = { success: boolean; meshes: { name?: string; attributes: { position: { array: number[] } }; index: { array: number[] } }[] }

self.onmessage = async ({ data }: MessageEvent<{ buf: ArrayBuffer; kind: 'step' | 'iges' | 'brep' }>) => {
  try {
    const occt = await occtimportjs({ locateFile: () => wasmUrl })
    const read = { step: occt.ReadStepFile, iges: occt.ReadIgesFile, brep: occt.ReadBrepFile }[data.kind]
    const made = read(new Uint8Array(data.buf), { linearUnit: 'millimeter', linearDeflectionType: 'absolute_value', linearDeflection: 0.05, angularDeflection: 0.3 }) as Result
    if (!made.success) throw new Error('This CAD file could not be read.')
    const parts = made.meshes.map((m) => {
      const p = m.attributes.position.array
      const mesh = new Float32Array(m.index.array.length * 3)
      m.index.array.forEach((v, i) => mesh.set([p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], i * 3))
      return { name: m.name ?? '', mesh }
    })
    self.postMessage({ parts }, { transfer: parts.map((p) => p.mesh.buffer) })
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) })
  }
}
