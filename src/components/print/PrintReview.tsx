// REUSE-CHECKED: weigh|preview|PrintScene -> PrintStudio weighs the customer's own choices in their browser; this opens a saved order's files on the admin page and weighs them again, because the numbers in an order come from a browser.

import { useEffect, useRef, useState } from 'react'
import PrintScene from '@/components/print/PrintScene'
import type { Shown } from '@/components/print/PrintScene'
import { inr } from '@/content/catalog'
import { BED, materials } from '@/content/print'
import { totals } from '@/lib/account/types'
import type { Order } from '@/lib/account/types'
import { message } from '@/lib/account/ui'
import { jobFilePath, jobItem } from '@/lib/print/job'
import type { PrintJob } from '@/lib/print/job'
import { arrange, bounds, scaled, turned } from '@/lib/print/mesh'
import type { Tri } from '@/lib/print/mesh'
import type { FileSupports } from '@/lib/print/params'

type Checked = { mesh: Tri | null; lines?: Float32Array; grams: number; each: number; why?: string }

/** More pieces than this are counted, not drawn. */
const MAX_DRAWN = 40

export default function PrintReview({ order, job, onPrice }: { order: Order; job: PrintJob; onPrice: (total: number) => void }) {
  const [done, setDone] = useState<Checked[]>([])
  const [doing, setDoing] = useState('Loading the files…')
  const [zoom, setZoom] = useState(1)
  // A save reloads the order list; the files of one order never change, so they are read once.
  const first = useRef({ order, job })

  useEffect(() => {
    const { order, job } = first.current
    const stop = new AbortController()
    const mat = materials.find((m) => m.id === job.material)!
    void (async () => {
      try {
        const [{ getFile }, { loadFile, splitBodies }, { slice }] = await Promise.all([import('@/lib/print/files'), import('@/lib/print/load'), import('@/lib/print/slice')])
        const all: Checked[] = []
        for (const [f, file] of job.files.entries()) {
          if (stop.signal.aborted) return
          setDoing(`Opening ${file.name}…`)
          const blob = await getFile(jobFilePath(order.uid, order.orderNo, f, file.name))
          const parts = blob ? await loadFile(new File([blob], file.name)).catch(() => null) : null
          const split = new Map<number, Awaited<ReturnType<typeof splitBodies>>>()
          for (const [i, p] of job.parts.entries()) {
            if (p.file !== f || stop.signal.aborted) continue
            let base = parts?.[p.part]?.mesh ?? null
            const supports: FileSupports | null = p.body === null ? (parts?.[p.part]?.supports ?? null) : null
            if (base && p.body !== null) {
              if (!split.has(p.part)) split.set(p.part, await splitBodies(base))
              base = split.get(p.part)?.[p.body]?.mesh ?? null
            }
            if (!base) {
              all[i] = { mesh: null, grams: 0, each: 0, why: !blob ? 'File deleted' : !parts ? 'File cannot be read' : 'Part not found in the file' }
              continue
            }
            let mesh = p.factor === 1 ? base : scaled(base, p.factor)
            if (p.turn) mesh = turned(mesh, p.turn)
            setDoing(`Weighing ${p.name}…`)
            try {
              const r = await slice(mesh, { material: job.material, strength: job.strength, finish: job.finish, supports: job.supports === 'file' && !supports ? 'auto' : job.supports }, supports, () => {}, stop.signal)
              const grams = r.part + r.support
              all[i] = { mesh, lines: r.lines, grams, each: Math.max(1, Math.ceil(grams * mat.perGram)) }
            } catch {
              all[i] = { mesh, grams: 0, each: 0, why: 'No weight' }
            }
            if (!stop.signal.aborted) setDone([...all])
          }
        }
        if (!stop.signal.aborted) {
          setDone([...all])
          setDoing('')
        }
      } catch (e) {
        if (!stop.signal.aborted) setDoing(message(e))
      }
    })()
    return () => stop.abort()
  }, [])

  const pieces: { i: number; c: Checked; size: [number, number, number] }[] = []
  job.parts.forEach((p, i) => {
    const c = done[i]
    if (!c?.mesh) return
    const size = bounds(c.mesh).size
    for (let n = 0; n < p.qty && pieces.length < MAX_DRAWN; n++) pieces.push({ i, c, size })
  })
  const places = arrange(pieces.map((p) => [p.size[0], p.size[1]] as const), BED)
  const colours = materials.find((m) => m.id === job.material)!.colours
  const shown: Shown[] = pieces.map((p, n) => ({
    key: `${p.i}-${n}`,
    partId: String(p.i),
    mesh: p.c.mesh!,
    lines: p.c.lines,
    hex: colours.find((c) => c.id === job.parts[p.i].colour)?.hex ?? '#888888',
    ...places[n],
    dim: false,
  }))

  const ready = !doing && job.parts.every((_, i) => done[i] && !done[i].why)
  const printing = job.parts.reduce((s, p, i) => s + p.qty * (done[i]?.each ?? 0), 0)
  const ours = totals([{ ...jobItem(job), unitPrice: printing }], order.discountPercent).total

  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="bg-chalk/[0.04] relative h-72 overflow-hidden rounded-2xl">
        {shown.length > 0 && (
          <PrintScene
            shown={shown}
            beds={Math.max(1, ...places.map((p) => p.bed + 1))}
            height={Math.max(20, ...pieces.map((p) => p.size[2]))}
            zoom={zoom}
            isDark={document.documentElement.getAttribute('data-theme') === 'dark'}
            onPick={() => {}}
          />
        )}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          {([['+', 'Closer', 1.3], ['−', 'Further', 1 / 1.3]] as const).map(([sign, label, k]) => (
            <button key={sign} type="button" aria-label={label} onClick={() => setZoom((z) => Math.min(6, Math.max(0.5, z * k)))} className="border-chalk/15 bg-ink h-10 w-10 rounded-xl border text-lg font-semibold">
              {sign}
            </button>
          ))}
        </div>
      </div>
      {doing && (
        <p role="status" className="text-chalk/70 text-[13px]">
          {doing}
        </p>
      )}
      <ul className="grid gap-1 text-[13px]">
        {job.parts.map((p, i) => {
          const c = done[i]
          const differs = c && !c.why && Math.abs(c.each - p.each) > Math.max(1, p.each * 0.02)
          return (
            <li key={i} className={`flex justify-between gap-3 ${differs || c?.why ? 'font-semibold text-[#E5484D]' : ''}`}>
              <span className="min-w-0 truncate">{p.name}</span>
              <span className="shrink-0">{!c ? '…' : (c.why ?? `${c.grams.toFixed(1)} g, ${inr(c.each)}${differs ? ` (order says ${p.grams.toFixed(1)} g, ${inr(p.each)})` : ''}`)}</span>
            </li>
          )
        })}
      </ul>
      {ready &&
        (Math.abs(ours - order.total) <= Math.max(1, order.total * 0.02) ? (
          <p className="text-[13px] font-semibold">The weight and the price are right.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5484D]/50 bg-[#E5484D]/10 px-3 py-2 text-[13px]">
            <span>
              We get {inr(ours)} with delivery. The order says {inr(order.total)}.
            </span>
            <button type="button" onClick={() => onPrice(ours)} className="text-accent min-h-9 font-semibold">
              Use {inr(ours)}
            </button>
          </div>
        ))}
    </div>
  )
}
