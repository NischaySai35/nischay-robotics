// REUSE-CHECKED: zip|attachment|script.google -> lib/email.ts sends words only (EmailJS free has no attachments); nothing packed or mailed files.

/* ============================================================================
   Customers' 3D files go to Nischay by mail, in one zip per order.

   The zip goes to a small script in Nischay's own Google account
   (print-mail/Code.gs), which checks the order and mails it. "Accepted" is not
   "arrived": an order says "by mail, not checked" until Nischay marks it.

   Loaded only when files are sent or opened: it carries the zip code.
   ========================================================================= */

import { unzip, zip } from 'fflate'
import { MAIL_MB } from '@/content/print'
import type { PrintJob } from '@/lib/print/job'
import { mailUrl } from '@/lib/print/job'

const STOPPED = 'The files did not go. Check your internet and press the button again.'
/** A big file on a slow line, and the script's own work. */
const PATIENCE = 8 * 60_000

const clean = (name: string) => name.replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(-100)

/** All files in one zip. The number in front tells them apart when two have the same name. */
export async function packFiles(files: readonly File[]): Promise<Uint8Array> {
  const inside: Record<string, Uint8Array> = {}
  for (const [i, f] of files.entries()) inside[`${i + 1} ${clean(f.name)}`] = new Uint8Array(await f.arrayBuffer())
  return new Promise((resolve, reject) => zip(inside, { level: 6 }, (e, out) => (e ? reject(e) : resolve(out))))
}

export const tooBig = (zipped: Uint8Array) => zipped.length > MAIL_MB * 1e6
export const tooBigText = (zipped: Uint8Array, files: number) =>
  `These files are too big to send: ${(Math.ceil(zipped.length / 1e5) / 10).toFixed(1)} MB in a zip, and the limit for one order is ${MAIL_MB} MB. ${files > 1 ? 'Place them in two orders, or ask' : 'Ask'} us on WhatsApp.`

const base64 = (bytes: Uint8Array): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
    r.onerror = () => reject(r.error)
    r.readAsDataURL(new Blob([bytes as BlobPart]))
  })

const WHY: Record<string, string> = {
  big: `The files are bigger than ${MAIL_MB} MB. Please send them on WhatsApp.`,
  many: 'Too many files were sent today. Please send them on WhatsApp, or try again tomorrow.',
  order: 'We could not find this order. Please send the files on WhatsApp.',
}

/** Returns when the mail was handed over. The order must be saved before. */
export async function mailFiles(orderNo: string, zipped: Uint8Array, token: string, signal?: AbortSignal): Promise<void> {
  let result: { ok?: boolean; why?: string }
  const end = new AbortController()
  const stop = () => end.abort()
  const timer = setTimeout(stop, PATIENCE)
  signal?.addEventListener('abort', stop)
  try {
    // Plain text on purpose: the script cannot answer the question a browser asks before sending anything else.
    const res = await fetch(mailUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ orderNo, token, zip: await base64(zipped) }),
      signal: end.signal,
    })
    result = (await res.json()) as typeof result
  } catch (e) {
    if (signal?.aborted) throw e
    throw new Error(STOPPED)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
  }
  if (result.ok !== true) throw new Error(WHY[result.why ?? ''] ?? 'The files did not go. Try again, or send them on WhatsApp.')
}

/** The zip from the mail, as the files of this job. Throws words for Nischay when it belongs to another order. */
export function openZip(zipped: Uint8Array, job: PrintJob): Promise<File[]> {
  const wrong = new Error('This zip does not belong to this order.')
  return new Promise((resolve, reject) => {
    unzip(
      zipped,
      {
        // The size is checked before anything is opened: a small zip can hide an endless file.
        filter: (f) => job.files[Number(f.name.split(' ')[0]) - 1]?.bytes === f.originalSize,
      },
      (e, out) => {
        if (e) return reject(new Error('This file cannot be opened. Choose the zip from the mail.'))
        const files = job.files.map((f, i) => {
          const found = Object.entries(out).find(([name, data]) => name.startsWith(`${i + 1} `) && data.length === f.bytes)
          return found && new File([found[1] as BlobPart], f.name)
        })
        if (files.every((f) => f !== undefined)) resolve(files)
        else reject(wrong)
      },
    )
  })
}
