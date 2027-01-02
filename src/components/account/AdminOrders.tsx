// REUSE-CHECKED: admin orders|order list|backup -> pages/Admin.tsx shows the waitlist and ReviewModeration the reviews; nothing listed orders or customers, and nothing made a backup file.

import { Part } from '@/components/ui/Part'
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { findProduct, inr } from '@/content/catalog'
import {
  FILES_TEXT, LIMITS, ORDER_STATUSES, PAYMENT_STATUSES, PAYMENT_TEXT, addressLines, customerCode, dueOf, isPrintOrder, noAccountRecord, payLink, showPhone,
} from '@/lib/account/types'
import type { AccountRecord, Answer, Customer, FilesState, Order, OrderItem, OrderStatus, Payment, PaymentStatus, Tracking } from '@/lib/account/types'
import { mailNews, newsMailto, newsOf } from '@/lib/account/mail'
import { ordersSheet, saveFile } from '@/lib/account/sheet'
import { accountStore, field, message } from '@/lib/account/ui'
import { JobDetails } from '@/components/print/JobDetails'
import { isPrintItem, readJob, statusText } from '@/lib/print/job'

// The 3D view and the slicer load only when a print order is opened.
const PrintReview = lazy(() => import('@/components/print/PrintReview'))

/* ============================================================================
   The orders part of the admin page: every order, every customer, a backup.
   Made for a phone first: one column, big fields, one Save per card.
   ========================================================================= */

type Person = Customer & { uid: string }

const label = 'text-chalk/45 mb-1 block text-[11px] font-semibold tracking-wide uppercase'
const small = `${field} !rounded-xl !px-3 !py-2.5`
const pill = 'glass-soft !rounded-full px-4 py-2 text-[13px] font-semibold transition-colors'
const today = () => new Date().toISOString().slice(0, 10)
const day = (ms: number) => (ms ? new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'just now')
const whatsapp = (phone: string, text: string) => `https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent(text)}`
const OPEN: readonly OrderStatus[] = ['placed', 'confirmed', 'building', 'shipped']

/** Today's price of a line in the shop, or null when the product is gone or has no price. */
function shopPrice(i: OrderItem): number | null {
  const product = findProduct(i.slug)
  if (!product) return null
  const variant = product.variants?.find((v) => v.sku === i.sku)
  return variant ? variant.price : product.sku === i.sku ? product.price : null
}

const blankPay = (o: Order): Payment => ({ method: '', status: 'waiting', ref: '', amount: dueOf(o), link: '' })

function OrderCard({ order, person, onSaved, onUnsent }: { order: Order; person?: Person; onSaved: () => void; onUnsent: (mailto: string, orderNo: string) => void }) {
  const [status, setStatus] = useState<OrderStatus>(order.status)
  const [pay, setPay] = useState<Payment>({ ...blankPay(order), ...order.payment })
  const [track, setTrack] = useState<Tracking>(order.tracking ?? { courier: '', number: '', url: '' })
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [answer, setAnswer] = useState<Answer>(order.answer ?? { total: order.total, note: '' })
  const [files, setFiles] = useState<FilesState | undefined>(order.files)
  /** The files out of the zip that Nischay saved from the mail. */
  const [opened, setOpened] = useState<readonly File[] | null>(null)
  const openMail = async (zip: File | undefined) => {
    if (!zip || !job) return
    setNote(null)
    try {
      const { openZip } = await import('@/lib/print/mail')
      setOpened(await openZip(new Uint8Array(await zip.arrayBuffer()), job))
      setFiles('arrived')
    } catch (e) {
      setNote(message(e))
    }
  }

  const job = readJob(order.print)
  const isPrint = isPrintOrder(order)
  /** Nischay's own tick. Until it is saved, a print cannot be confirmed and its pay link cannot go out. */
  const wasChecked = order.answer !== undefined && order.status !== 'cancelled'
  const [checked, setChecked] = useState(wasChecked)
  // A print has no shop price. Its own check opens the files and weighs them.
  const wrong = order.items.filter((i) => !isPrintItem(i) && shopPrice(i) !== i.unitPrice)
  const answered = JSON.stringify(answer) !== JSON.stringify(order.answer ?? { total: order.total, note: '' })
  /** The amount to pay follows the corrected total. */
  const correct = (total: number) => {
    setChecked(false)
    setAnswer((a) => ({ ...a, total }))
    setPay((p) => ({ ...p, amount: total }))
  }
  const changed =
    answered ||
    checked !== wasChecked ||
    files !== order.files ||
    status !== order.status ||
    JSON.stringify(pay) !== JSON.stringify({ ...blankPay(order), ...order.payment }) ||
    JSON.stringify(track) !== JSON.stringify(order.tracking ?? { courier: '', number: '', url: '' })

  const link = (pay.link ?? '').trim()
  const save = async () => {
    if (link && !/^https:\/\/\S+$/.test(link)) return setNote('The payment link must start with https:// and have no spaces.')
    if (job && status === 'cancelled' && order.status !== 'cancelled' && !answer.note.trim()) return setNote('Write the reason for the customer first.')
    if (isPrint && !checked && status !== 'cancelled' && (order.answer || answered || link || status !== 'placed')) return setNote('Check the price of this print and tick the box first.')
    if (isPrint && !['placed', 'cancelled'].includes(status) && files !== 'arrived') return setNote('Find the files in your mail first, then choose "Arrived in my mail".')
    if (isPrint && link && status === 'placed') return setNote('Confirm the order first. Then the pay link can go out.')
    if (isPrint && link && pay.status === 'waiting' && Math.round(pay.amount) !== Math.round(answer.total)) return setNote(`The amount must be the checked total, ${inr(answer.total)}.`)
    setBusy(true)
    setNote(null)
    try {
      const change = {
        status,
        ...(files && { files }),
        ...((isPrint ? checked || answer.note.trim() !== '' : answered || order.answer) && { answer: { total: Math.max(0, Math.round(answer.total) || 0), note: answer.note.trim() } }),
        payment: { ...pay, method: pay.method.trim(), ref: pay.ref.trim(), amount: Math.max(0, Math.round(pay.amount) || 0), link: (pay.link ?? '').trim() },
        tracking: { courier: track.courier.trim(), number: track.number.trim(), url: track.url.trim() },
      }
      await (await accountStore()).adminUpdateOrder(order.orderNo, change)
      const after = { ...order, ...change }
      const news = newsOf(order, after)
      if (news && !(await mailNews(after, news))) onUnsent(newsMailto(after, news), order.orderNo)
      onSaved()
    } catch (e) {
      setNote(message(e))
    }
    setBusy(false)
  }

  return (
    <li className="glass p-5">
      <div className="relative z-10 grid grid-cols-1 gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="font-display text-lg font-bold select-all">{order.orderNo}</p>
          <p className="text-chalk/45 text-[12px]">{day(order.createdAt)}</p>
        </div>

        <div className="text-sm leading-relaxed">
          <p className="font-semibold">
            {order.name} <span className="text-chalk/45 font-normal">· {customerCode(order.uid)}</span>
          </p>
          <p className="text-chalk/60 break-all">{order.email}</p>
          <p className="text-chalk/60">{addressLines(order.address).join(', ')}</p>
          <a
            href={whatsapp(order.phone, `Hi ${order.name}, this is Nischay Robotics about your order ${order.orderNo}.`)}
            target="_blank"
            rel="noreferrer noopener"
            className="text-accent mt-1 inline-block font-semibold"
          >
            WhatsApp {showPhone(order.phone)} ↗
          </a>
          {person && order.phone !== person.phone && <p className="text-chalk/45 text-[12px]">The profile has a newer number: {showPhone(person.phone)}</p>}
        </div>

        <ul className="border-chalk/10 grid gap-1 border-t pt-3 text-sm">
          {order.items.map((i) => (
            <li key={i.sku} className="flex justify-between gap-3">
              <span>
                {i.qty} × {i.name}
                {i.variant && `, ${i.variant}`} <span className="text-chalk/40">({i.sku})</span>
              </span>
              <span className="shrink-0">{inr(i.qty * i.unitPrice)}</span>
            </li>
          ))}
          {order.discount > 0 && (
            <li className="text-chalk/60 flex justify-between">
              <span>Discount {order.discountPercent}%</span>
              <span>− {inr(order.discount)}</span>
            </li>
          )}
          <li className="text-chalk/60 flex justify-between">
            <span>Shipping</span>
            <span>{order.shipping ? inr(order.shipping) : 'Free'}</span>
          </li>
          <li className="flex justify-between font-semibold">
            <span>Total</span>
            <span>{inr(order.total)}</span>
          </li>
        </ul>

        {order.note && <p className="text-chalk/70 text-sm">Note: {order.note}</p>}

        {isPrint && !job && <p className="text-sm font-semibold text-[#E5484D]">The print details of this order cannot be read. Ask the customer before you confirm.</p>}
        {isPrint && (
          <div className="border-chalk/10 grid grid-cols-1 gap-3 border-t pt-3">
            {job && <JobDetails job={job} />}
            <label>
              <span className={label}>3D files</span>
              <select className={`${small} ${files === 'arrived' ? '' : '!border-[#E5484D]/60'}`} value={files ?? ''} onChange={(e) => setFiles((e.target.value || undefined) as FilesState | undefined)}>
                {files === undefined && <option value="">Nothing sent yet</option>}
                {(Object.keys(FILES_TEXT) as FilesState[]).map((f) => (
                  <option key={f} value={f} disabled={f === 'again' && status !== 'placed'}>
                    {FILES_TEXT[f]}
                  </option>
                ))}
              </select>
              {files !== 'arrived' && <span className="text-chalk/55 mt-1 block text-[12px]">Look in your mail for: {order.orderNo}</span>}
            </label>
            {!job ? null : opened ? (
              <Part>
                <Suspense fallback={<p className="text-chalk/60 text-[13px]">Loading the 3D view…</p>}>
                  <PrintReview order={order} job={job} files={opened} onPrice={correct} />
                </Suspense>
              </Part>
            ) : (
              <label className={`${pill} focus-within:ring-gold/60 cursor-pointer justify-self-start focus-within:ring-2`}>
                Choose the zip from the mail: see it in 3D, check the price
                <input type="file" accept=".zip" className="sr-only" onChange={(e) => void openMail(e.target.files?.[0])} />
              </label>
            )}
            <div className="grid gap-3 sm:grid-cols-[130px_1fr]">
              <label>
                <span className={label}>Right total</span>
                <input className={small} type="number" inputMode="numeric" min={0} value={answer.total} onChange={(e) => correct(Number(e.target.value))} />
              </label>
              <label>
                <span className={label}>Reason, for the customer</span>
                <input className={small} value={answer.note} maxLength={LIMITS.answer} onChange={(e) => setAnswer({ ...answer, note: e.target.value })} />
              </label>
            </div>
            <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm font-semibold">
              <input type="checkbox" className="accent-gold h-5 w-5 shrink-0" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
              I checked this price: {inr(answer.total)}
            </label>
            {!checked && <p className="text-chalk/55 text-[12px]">The price came from the customer's browser. You can confirm and send a pay link after this tick.</p>}
          </div>
        )}

        {wrong.length > 0 && (
          <p role="alert" className="rounded-xl border border-[#E5484D]/50 bg-[#E5484D]/10 px-3 py-2 text-[13px] leading-relaxed">
            Check the price before you confirm.{' '}
            {wrong.map((i) => `${i.sku}: the order says ${inr(i.unitPrice)}, the shop says ${shopPrice(i) === null ? 'no price' : inr(shopPrice(i) ?? 0)}.`).join(' ')}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            <span className={label}>Order</span>
            <select className={small} value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusText(order, s).label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={label}>Payment</span>
            <select className={small} value={pay.status} onChange={(e) => setPay({ ...pay, status: e.target.value as PaymentStatus })}>
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {PAYMENT_TEXT[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={label}>Paid by</span>
            <input className={small} placeholder="UPI, bank, Cashfree link" value={pay.method} maxLength={40} onChange={(e) => setPay({ ...pay, method: e.target.value })} />
          </label>
          <label>
            <span className={label}>Payment reference</span>
            <input className={small} value={pay.ref} maxLength={120} onChange={(e) => setPay({ ...pay, ref: e.target.value })} />
          </label>
          <label>
            <span className={label}>Amount, rupees</span>
            <input className={small} type="number" inputMode="numeric" min={0} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: Number(e.target.value) })} />
          </label>
          <label className="sm:col-span-2">
            <span className={label}>Payment link (the customer gets a Pay button)</span>
            <input className={small} inputMode="url" placeholder="https://" value={pay.link ?? ''} maxLength={290} onChange={(e) => setPay({ ...pay, link: e.target.value })} />
          </label>
          <label>
            <span className={label}>Courier</span>
            <input className={small} value={track.courier} maxLength={80} onChange={(e) => setTrack({ ...track, courier: e.target.value })} />
          </label>
          <label>
            <span className={label}>Tracking number</span>
            <input className={small} value={track.number} maxLength={80} onChange={(e) => setTrack({ ...track, number: e.target.value })} />
          </label>
          <label>
            <span className={label}>Tracking link</span>
            <input className={small} inputMode="url" placeholder="https://" value={track.url} maxLength={300} onChange={(e) => setTrack({ ...track, url: e.target.value })} />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={busy || !changed}
            className="from-sun via-gold to-ember text-onbrand rounded-full bg-gradient-to-br px-6 py-2.5 text-sm font-semibold disabled:opacity-40"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
          {note && <span className="text-chalk/60 text-[13px]">{note}</span>}
          {payLink(order) && (
            <a
              href={whatsapp(order.phone, `Hi ${order.name}, your order ${order.orderNo} is confirmed. Please pay ${inr(order.payment?.amount || dueOf(order))} here: ${payLink(order)}`)}
              target="_blank"
              rel="noreferrer noopener"
              className="text-accent text-[13px] font-semibold"
            >
              Send the pay link on WhatsApp ↗
            </a>
          )}
        </div>
      </div>
    </li>
  )
}

function PersonCard({ person, record, orders, onSaved }: { person: Person; record: AccountRecord; orders: Order[]; onSaved: () => void }) {
  const [r, setR] = useState(record)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const changed = JSON.stringify(r) !== JSON.stringify(record)
  const spent = orders.filter((o) => o.payment?.status === 'paid').reduce((s, o) => s + dueOf(o), 0)

  const save = async () => {
    setBusy(true)
    setNote(null)
    try {
      await (await accountStore()).adminSetAccountRecord(person.uid, r)
      setNote('Saved')
      onSaved()
    } catch (e) {
      setNote(message(e))
    }
    setBusy(false)
  }

  const tick = (key: 'phoneVerified' | 'blocked', text: string) => (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="accent-gold h-4 w-4" checked={r[key]} onChange={(e) => setR({ ...r, [key]: e.target.checked })} />
      {text}
    </label>
  )

  return (
    <li className="glass p-5">
      <div className="relative z-10 grid gap-3">
        <div className="text-sm leading-relaxed">
          <p className="font-semibold">
            {person.name} <span className="text-chalk/45 font-normal">· {customerCode(person.uid)}</span>
          </p>
          <p className="text-chalk/60 break-all">{person.email}</p>
          <a href={whatsapp(person.phone, `Hi ${person.name}, this is Nischay Robotics.`)} target="_blank" rel="noreferrer noopener" className="text-accent font-semibold">
            WhatsApp {showPhone(person.phone)} ↗
          </a>
          <p className="text-chalk/45 mt-1 text-[12px]">
            {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            {orders.length > 0 && `: ${orders.map((o) => o.orderNo).join(', ')}`} · paid so far {inr(spent)}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <label>
            <span className={label}>Discount %</span>
            <input
              className={`${small} !w-24`}
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              value={r.discountPercent}
              onChange={(e) => setR({ ...r, discountPercent: Math.min(100, Math.max(0, Math.round(Number(e.target.value)) || 0)) })}
            />
          </label>
          {tick('phoneVerified', 'Number checked on WhatsApp')}
          {tick('blocked', 'Blocked')}
        </div>
        {r.discountPercent > 0 && !r.phoneVerified && <p className="text-chalk/55 text-[12px]">The discount starts only after the number is checked.</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={busy || !changed}
            className="from-sun via-gold to-ember text-onbrand rounded-full bg-gradient-to-br px-6 py-2.5 text-sm font-semibold disabled:opacity-40"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
          {note && <span className="text-chalk/60 text-[13px]">{note}</span>}
        </div>
      </div>
    </li>
  )
}

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [people, setPeople] = useState<Person[]>([])
  const [records, setRecords] = useState<Map<string, AccountRecord>>(new Map())
  const [problem, setProblem] = useState<string | null>(null)
  const [view, setView] = useState<'open' | 'all' | 'customers'>('open')
  const [find, setFind] = useState('')
  const [saving, setSaving] = useState(false)
  /** News that did not go out by itself, as a ready email. */
  const [unsent, setUnsent] = useState<{ mailto: string; orderNo: string } | null>(null)

  const load = useCallback(async () => {
    try {
      const s = await accountStore()
      const [o, p, r] = await Promise.all([s.adminLoadOrders(), s.adminLoadCustomers(), s.adminLoadAccountRecords()])
      setOrders(o)
      setPeople(p)
      setRecords(r)
      setProblem(null)
    } catch (e) {
      setProblem((e as { code?: string }).code === 'permission-denied' ? 'The database refused. The new rules are not live yet.' : message(e))
      setOrders([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const byUid = useMemo(() => new Map(people.map((p) => [p.uid, p])), [people])
  const q = find.trim().toLowerCase()
  const hit = (...words: string[]) => !q || words.some((w) => w.toLowerCase().includes(q))
  const shownOrders = (orders ?? []).filter((o) => (view === 'all' || OPEN.includes(o.status)) && hit(o.orderNo, o.name, o.email, o.phone))
  const shownPeople = people.filter((p) => hit(p.name, p.email, p.phone, customerCode(p.uid)))

  const backup = async () => {
    setSaving(true)
    try {
      const data = await (await accountStore()).adminExportAll()
      saveFile(`nischay-robotics-backup-${today()}.json`, new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    } catch (e) {
      setProblem(message(e))
    }
    setSaving(false)
  }

  const tab = (id: typeof view, text: string) => (
    <button type="button" onClick={() => setView(id)} className={`${pill} ${view === id ? 'text-accent ring-gold/60 ring-1' : 'text-chalk/65'}`}>
      {text}
    </button>
  )
  const waiting = (orders ?? []).filter((o) => o.status === 'placed').length

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[clamp(1.8rem,4vw,2.6rem)]">Orders</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void load()} className={`${pill} text-chalk/65`}>
            Refresh
          </button>
          <button
            type="button"
            onClick={() => saveFile(`nischay-robotics-orders-${today()}.csv`, new Blob([ordersSheet(orders ?? [])], { type: 'text/csv' }))}
            disabled={!orders?.length}
            className={`${pill} text-chalk/65 disabled:opacity-40`}
          >
            Order list for Excel
          </button>
          <button type="button" onClick={backup} disabled={saving} className={`${pill} text-chalk/65`}>
            {saving ? 'Making the file…' : 'Download backup'}
          </button>
        </div>
      </div>
      <p className="text-chalk/50 mt-2 text-[13px] leading-relaxed">
        {waiting ? `${waiting} new ${waiting === 1 ? 'order waits' : 'orders wait'} for your confirmation.` : 'No new order is waiting.'} Both files hold
        customer details: keep them on your own computer, never in chat, email or GitHub.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {tab('open', 'To do')}
        {tab('all', 'All orders')}
        {tab('customers', `Customers (${people.length})`)}
        <input className={`${small} !w-full sm:!w-64`} placeholder="Find: order, name, number" value={find} onChange={(e) => setFind(e.target.value)} />
      </div>

      {problem && (
        <p role="alert" className="mt-4 text-sm text-[#FF9A9D]">
          {problem}
        </p>
      )}
      {unsent && (
        <p className="bg-gold/15 border-gold mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border px-4 py-3 text-sm">
          {unsent.orderNo} is saved. The customer has no email about it yet.
          <a href={unsent.mailto} onClick={() => setUnsent(null)} className="text-accent min-h-9 content-center font-semibold">
            Write the email ↗
          </a>
        </p>
      )}
      {orders === null && <p className="text-chalk/45 mt-6 text-sm">Loading…</p>}

      {orders !== null && view !== 'customers' && (
        <ul className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {shownOrders.map((o) => (
            <OrderCard key={`${o.orderNo}-${o.updatedAt}`} order={o} person={byUid.get(o.uid)} onSaved={() => void load()} onUnsent={(mailto, orderNo) => setUnsent({ mailto, orderNo })} />
          ))}
          {shownOrders.length === 0 && <li className="text-chalk/45 text-sm">Nothing here.</li>}
        </ul>
      )}

      {orders !== null && view === 'customers' && (
        <ul className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {shownPeople.map((p) => (
            <PersonCard
              key={`${p.uid}-${JSON.stringify(records.get(p.uid))}`}
              person={p}
              record={records.get(p.uid) ?? noAccountRecord}
              orders={(orders ?? []).filter((o) => o.uid === p.uid)}
              onSaved={() => void load()}
            />
          ))}
          {shownPeople.length === 0 && <li className="text-chalk/45 text-sm">Nobody here yet.</li>}
        </ul>
      )}
    </section>
  )
}
