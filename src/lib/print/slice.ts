// REUSE-CHECKED: worker|slicer -> none on the site.

/* Talks to the slicer, which runs in its own worker in the customer's browser. The file never leaves their computer.

   The slicer is the package `three-slicer` (made from OrcaSlicer, AGPL-3.0). It is used as it is, as a separate
   program: only messages go in and out, and none of its code is imported here. The page links to its source. */

import SlicerWorker from 'three-slicer/worker?worker'
import { smallOverhangs } from './overhangs'
import { grams, isSupport, sliceParams } from './params'
import type { FileSupports, SliceChoice } from './params'
import { toStl, volume } from './mesh'
import type { Tri } from './mesh'

export type Sliced = { part: number; support: number; lines: Float32Array }

type Reply =
  | { type: 'progress'; done: number; total: number }
  | { type: 'layer'; z: number; idx: number; paths: Float32Array; widths: Float32Array }
  | { type: 'done'; result: { error?: string; warnings?: string[]; stats?: { filament_mm?: number } } }
  | { type: 'error'; error: string }
  | { type: 'prepared' | 'painted' | 'warm' | 'supsab' }

/** Support lines kept for the picture. More than this only slows the phone down. */
const MAX_LINES = 250_000

let worker: Worker | null = null
/** A worker remembers painted supports and keeps the memory a detailed part took, so after those the next part gets a new one. */
let spent = false
/** Triangles from which a part counts as detailed. */
const DETAILED = 50_000

const stop = () => {
  worker?.terminate()
  worker = null
  spent = false
}

/** Loads the slicer early, so the first price comes sooner. */
export function warmUp() {
  if (worker) return
  worker = new SlicerWorker()
  worker.postMessage({ cmd: 'warmup' })
}

/** There is one slicer, and its answers do not say which part they belong to: one part at a time, the others wait. */
let last: Promise<unknown> = Promise.resolve()

export function slice(...job: Parameters<typeof sliceNow>): Promise<Sliced> {
  const mine = last.then(() => sliceNow(...job))
  last = mine.catch(() => {})
  return mine
}

function sliceNow(mesh: Tri, choice: SliceChoice, file: FileSupports | null, onProgress: (share: number) => void, signal: AbortSignal): Promise<Sliced> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException('Stopped', 'AbortError'))
    if (spent) stop()
    warmUp()
    const w = worker!
    const settings = sliceParams(choice, file)
    const painted = choice.supports === 'file' && file?.on ? file.paint : null
    // Automatic supports leave out small overhangs, except where the customer painted supports by hand.
    const small = settings.enable_support && settings.support_auto && !painted ? smallOverhangs(mesh, settings.first_layer_height, settings.layer_height, settings.line_width) : null
    // '8' is the slicer's mark for "no support here".
    const paint = small?.facets.length ? { facets: small.facets, hex: new Array(small.facets.length).fill('8').join('\n') } : painted
    const part = small?.mesh ?? mesh
    const params = JSON.stringify(settings)
    const roles: Record<number, number> = {}
    const lines: number[] = []
    let lastZ = 0

    const end = (broken: boolean) => {
      w.removeEventListener('message', onMessage)
      w.removeEventListener('error', onError)
      signal.removeEventListener('abort', onAbort)
      if (broken) stop()
    }
    const fail = (why: string) => {
      end(true)
      reject(new Error(why))
    }
    const onAbort = () => {
      end(true)
      reject(new DOMException('Stopped', 'AbortError'))
    }
    const onError = (e: ErrorEvent) => fail(e.message || 'The slicer stopped.')
    const go = () => {
      const stl = toStl(part)
      w.postMessage({ stl, params }, [stl])
    }

    const onMessage = ({ data }: MessageEvent<Reply>) => {
      if (data.type === 'progress') onProgress(data.total ? data.done / data.total : 0)
      else if (data.type === 'prepared' && paint) w.postMessage({ cmd: 'importPaint', facets: paint.facets, hex: paint.hex })
      else if (data.type === 'painted') go()
      else if (data.type === 'layer') {
        const { paths, widths } = data
        const h = Math.max(0.05, data.z - lastZ)
        lastZ = data.z
        for (let k = 0; k < paths.length; k += 8) {
          const role = paths[k + 3] & 15
          if (!role) continue
          const len = Math.hypot(paths[k + 4] - paths[k], paths[k + 5] - paths[k + 1])
          roles[role] = (roles[role] ?? 0) + len * h * (widths[k / 8] - h * 0.215)
          if (isSupport(role) && lines.length < MAX_LINES * 6) lines.push(paths[k], paths[k + 1], data.z, paths[k + 4], paths[k + 5], data.z)
        }
      } else if (data.type === 'error') fail(data.error)
      else if (data.type === 'done') {
        const mm = data.result.stats?.filament_mm
        if (data.result.error || !mm) return fail(data.result.error ?? 'Nothing to print in this file.')
        end(mesh.length > DETAILED * 9)
        resolve({ ...grams(mm, roles, choice, volume(mesh)), lines: new Float32Array(lines) })
      }
    }

    w.addEventListener('message', onMessage)
    w.addEventListener('error', onError)
    signal.addEventListener('abort', onAbort)
    if (paint) {
      spent = true
      const stl = toStl(part)
      w.postMessage({ cmd: 'prepare', stl }, [stl])
    } else go()
  })
}
