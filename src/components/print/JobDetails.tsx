// REUSE-CHECKED: order lines|parts list -> PrintStudio shows parts while they are being chosen; this shows a saved job, for My account and the admin page.

import { inr } from '@/content/catalog'
import { colourName, jobChoices, jobGrams, jobPieces } from '@/lib/print/job'
import type { PrintJob } from '@/lib/print/job'

const size = (s: readonly number[]) => `${s.map((n) => n.toFixed(1).replace(/\.0$/, '')).join(' × ')} mm`
const mb = (bytes: number) => (bytes < 1e5 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1e6).toFixed(1)} MB`)

export function JobDetails({ job }: { job: PrintJob }) {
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
          {job.files.map((f, i) => (
            <li key={i} className="truncate py-0.5 text-[13px]">
              {f.name} <span className="text-chalk/45">{mb(f.bytes)}</span>
            </li>
          ))}
        </ul>
      </div>
    </details>
  )
}
