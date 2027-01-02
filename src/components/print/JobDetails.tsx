// REUSE-CHECKED: order lines|parts list -> PrintStudio shows parts while they are being chosen; this shows a saved job, for My account and the admin page.

import { useState } from 'react'
import { inr } from '@/content/catalog'
import type { Order } from '@/lib/account/types'
import { saveFile } from '@/lib/account/sheet'
import { message } from '@/lib/account/ui'
import { colourName, jobChoices, jobGrams, jobPieces } from '@/lib/print/job'
import type { PrintJob } from '@/lib/print/job'

const size = (s: readonly number[]) => `${s.map((n) => n.toFixed(1).replace(/\.0$/, '')).join(' × ')} mm`
const mb = (bytes: number) => (bytes < 1e5 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1e6).toFixed(1)} MB`)

/** One file of an order, with a button that fetches it. Only the admin may do that: every download uses up the free monthly amount. */
function FileRow({ order, job, i, admin }: { order: Order; job: PrintJob; i: number; admin: boolean }) {
  const [state, setState] = useState<string | null>(null)
  const f = job.files[i]
  const fetchIt = async () => {
    setState('Loading…')
    try {
      const { getFile } = await import('@/lib/print/files')
      const blob = await getFile(order.uid, order.orderNo, i)
      if (!blob) return setState('Deleted')
      saveFile(f.name.replace(/[\\/:*?"<>|]/g, '_'), blob)
      setState(null)
    } catch (e) {
      setState(message(e))
    }
  }
  return (
    <li className="flex min-h-7 items-center justify-between gap-3 text-[13px]">
      <span className="min-w-0 truncate">
        {f.name} <span className="text-chalk/45">{mb(f.bytes)}</span>
      </span>
      {!admin ? null : state ? (
        <span className="text-chalk/60 shrink-0">{state}</span>
      ) : (
        <button type="button" onClick={fetchIt} className="text-accent min-h-9 shrink-0 font-semibold">
          Download
        </button>
      )}
    </li>
  )
}

export function JobDetails({ order, job, admin = false }: { order: Order; job: PrintJob; admin?: boolean }) {
  const n = jobPieces(job)
  return (
    <details className="group mt-3">
      <summary className="text-accent cursor-pointer py-1 text-[13px] font-semibold">
        {job.files.length} {job.files.length === 1 ? 'file' : 'files'}, {n} {n === 1 ? 'piece' : 'pieces'}, {jobGrams(job).toFixed(1)} g
      </summary>
      <div className="mt-2 grid grid-cols-1 gap-3">
        <p className="text-chalk/70 text-[13px]">{jobChoices(job)}</p>
        <ul className="grid grid-cols-1 gap-2">
          {job.parts.map((p, i) => (
            <li key={i} className="flex justify-between gap-3 text-[13px]">
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {p.qty} × {p.name}
                </span>
                <span className="text-chalk/60">
                  {colourName(job, p.colour)}, {size(p.size)}, {p.grams.toFixed(1)} g each
                  {p.scale !== 100 && `, size ${p.scale}%`}
                </span>
              </span>
              <span className="shrink-0">{inr(p.qty * p.each)}</span>
            </li>
          ))}
        </ul>
        <ul className="border-chalk/10 border-t pt-2">
          {job.files.map((_, i) => (
            <FileRow key={i} order={order} job={job} i={i} admin={admin} />
          ))}
        </ul>
      </div>
    </details>
  )
}
