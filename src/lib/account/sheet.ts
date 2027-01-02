// REUSE-CHECKED: toCsv|csv -> pages/Admin.tsx has toCsv for the waitlist only, with fixed columns; orders need their own columns and protection against formulas typed by customers.

/* The order list as a file for Excel or Google Sheets. */

import { PAYMENT_TEXT, STATUS_TEXT, addressLines, dueOf, showPhone } from '@/lib/account/types'
import type { Order } from '@/lib/account/types'
import { colourName, jobGrams, jobPieces, readJob } from '@/lib/print/job'

const day = (ms: number) => {
  if (!ms) return ''
  const d = new Date(ms)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`
}

/** A cell that starts with = + - @ would run as a formula, and customers type these cells. */
const cell = (v: string | number) => {
  const s = String(v)
  return `"${(typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`
}

const COLUMNS: readonly [string, (o: Order) => string | number][] = [
  ['Order', (o) => o.orderNo],
  ['Date', (o) => day(o.createdAt)],
  ['Status', (o) => STATUS_TEXT[o.status].label],
  ['Payment', (o) => (o.payment ? PAYMENT_TEXT[o.payment.status] : '')],
  ['Name', (o) => o.name],
  ['Mobile', (o) => showPhone(o.phone)],
  ['Email', (o) => o.email],
  ['Address', (o) => addressLines(o.address).join(', ')],
  ['Products', (o) => o.items.map((i) => `${i.qty} x ${i.name}${i.variant ? `, ${i.variant}` : ''}`).join('; ')],
  ['Goods', (o) => o.subtotal],
  ['Discount', (o) => o.discount],
  ['Delivery', (o) => o.shipping],
  ['Total', (o) => o.total],
  ['To pay', (o) => dueOf(o)],
  ['Paid by', (o) => o.payment?.method ?? ''],
  ['Payment reference', (o) => o.payment?.ref ?? ''],
  ['Courier', (o) => o.tracking?.courier ?? ''],
  ['Tracking number', (o) => o.tracking?.number ?? ''],
  ['Print: material', (o) => readJob(o.print)?.material.toUpperCase() ?? ''],
  ['Print: pieces', (o) => { const j = readJob(o.print); return j ? jobPieces(j) : '' }],
  ['Print: grams', (o) => { const j = readJob(o.print); return j ? Number(jobGrams(j).toFixed(1)) : '' }],
  ['Print: parts', (o) => { const j = readJob(o.print); return j ? j.parts.map((p) => `${p.qty} x ${p.name} (${colourName(j, p.colour)})`).join('; ') : '' }],
  ['Our answer', (o) => o.answer?.note ?? ''],
  ['Note', (o) => o.note],
]

/** Starts with a mark that tells Excel the text is UTF-8, so names and ₹ stay right. */
export const ordersSheet = (orders: readonly Order[]) =>
  '\uFEFF' + [COLUMNS.map(([name]) => cell(name)).join(','), ...orders.map((o) => COLUMNS.map(([, get]) => cell(get(o))).join(','))].join('\r\n')

/** Gives the browser a file to save. */
export function saveFile(name: string, data: Blob) {
  const url = URL.createObjectURL(data)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  // Some browsers start the download a moment later.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
