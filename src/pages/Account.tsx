// REUSE-CHECKED: account|profile|my orders|address form -> pages/Admin.tsx is the owner's view of the waitlist; WaitlistModal has the only form (its `field` style is reused here). No customer page existed.

import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/primitives'
import { Link } from '@/components/ui/Link'
import { inr, store } from '@/content/catalog'
import { contact, links } from '@/content/site'
import { AddressForm, Problem, ProfileForm } from '@/components/account/forms'
import {
  LIMITS, ORDER_STEPS, PAYMENT_TEXT, accountPath, addressLines, canCancel, customerCode, discountOf, dueOf, emptyAddress,
  needsFiles, noAccountRecord, payLink, showPhone,
} from '@/lib/account/types'
import { accountStore, message, quiet } from '@/lib/account/ui'
import type { AccountRecord, Address, Customer, Order } from '@/lib/account/types'
import type { SignedIn } from '@/lib/account/store'
import { isFirebaseConfigured } from '@/lib/firebase.config'
import { usePageMeta } from '@/lib/head'
import { addToCart, cartPath, findSku } from '@/lib/cart'
import { navigate, useLocation } from '@/lib/router'
import { scrollToId } from '@/lib/scroll'
import { JobDetails } from '@/components/print/JobDetails'
import { readJob, statusText } from '@/lib/print/job'
import type { PrintJob } from '@/lib/print/job'

/* ============================================================================
   My account: sign in, profile, addresses, orders and tracking.

   The login and database code loads only when this page is opened. What a
   customer may read or change is decided by firestore.rules, not here.
   ========================================================================= */

function Card({ id, title, children, action }: { id?: string; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section id={id} className="glass p-6 sm:p-7">
      <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg">{title}</h2>
          {action}
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </section>
  )
}

/* -- Orders ------------------------------------------------------------------- */

const day = (ms: number) => (ms ? new Date(ms).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'just now')

function Steps({ order }: { order: Order }) {
  const at = ORDER_STEPS.indexOf(order.status)
  // Cancelled and returned orders have left the normal road: say so in words.
  if (at === -1) return <p className="text-ember mt-3 text-[13px] font-medium">{statusText(order, order.status).help}</p>
  return (
    <div className="mt-4">
      <ol className="flex items-start gap-1.5" aria-label="Order progress">
        {ORDER_STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <span className={`block h-1.5 rounded-full ${i <= at ? 'from-sun to-ember bg-gradient-to-r' : 'bg-chalk/10'}`} />
            <span className={`mt-1.5 block text-[10.5px] leading-tight ${i === at ? 'text-chalk font-semibold' : 'text-chalk/40'}`}>
              {statusText(order, s).label}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-chalk/60 mt-3 text-[13px]">{statusText(order, order.status).help}</p>
    </div>
  )
}

/** The files of a print did not reach us: the customer adds the same ones again. */
function SendFiles({ order, job, onSent }: { order: Order; job: PrintJob; onSent: (o: Order) => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const n = job.files.length
  const send = async (chosen: File[]) => {
    if (!chosen.length) return
    setProblem(null)
    // The price was worked out from these files, so only the same ones count.
    const files = job.files.map((f) => chosen.find((c) => c.size === f.bytes && c.name.endsWith(f.name)))
    const missing = job.files.filter((_, i) => !files[i]).map((f) => f.name)
    if (missing.length) return setProblem(`Choose the same ${n === 1 ? 'file' : 'files'} as in the order, all at once. Not found: ${missing.join(', ')}`)
    setBusy(true)
    try {
      const { packFiles, tooBig, tooBigText } = await import('@/lib/print/mail')
      const zipped = await packFiles(files as File[])
      if (tooBig(zipped)) throw new Error(tooBigText(zipped, n))
      await (await accountStore()).sendOrderFiles(order.orderNo, zipped)
      onSent(order)
    } catch (e) {
      setProblem(message(e))
    }
    setBusy(false)
  }
  return (
    <div className="mt-3 rounded-2xl border border-[#E5484D]/50 bg-[#E5484D]/10 px-4 py-3 text-[13.5px]">
      <p className="font-semibold">{n === 1 ? 'Your file has' : 'Your files have'} not reached us</p>
      <p className="text-chalk/75 mt-0.5 [overflow-wrap:anywhere]">
        Please add {n === 1 ? 'it' : 'them'} again: {job.files.map((f) => f.name).join(', ')}
      </p>
      <label className={`from-sun via-gold to-ember text-onbrand focus-within:ring-gold mt-3 inline-block rounded-full bg-gradient-to-br px-6 py-2.5 text-sm font-semibold focus-within:ring-2 ${busy ? 'opacity-50' : 'cursor-pointer'}`}>
        {busy ? 'Sending… keep this page open' : n === 1 ? 'Add the file' : `Add the ${n} files`}
        <input type="file" multiple disabled={busy} className="sr-only" onChange={(e) => void send([...(e.target.files ?? [])])} />
      </label>
      <Problem>{problem}</Problem>
    </div>
  )
}

function OrderCard({ order, onCancel, onSent }: { order: Order; onCancel: (o: Order) => Promise<void>; onSent: (o: Order) => void }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const t = order.tracking
  const pay = payLink(order)
  const job = readJob(order.print)
  /** What can go into the cart again: the products of this order that we still sell, at today's price. */
  const again = job ? [] : order.items.filter((i) => findSku(i.sku))
  const due = dueOf(order)
  const ask = `${links.whatsapp}?text=${encodeURIComponent(`Hi, I have a question about my order ${order.orderNo}.\n`)}`

  return (
    <li className="glass-soft p-5">
      <div className="relative z-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="font-display text-[15px] font-semibold tracking-tight">{order.orderNo}</p>
          <p className="text-chalk/45 text-[12px]">{day(order.createdAt)}</p>
        </div>
        <ul className="text-chalk/75 mt-2 text-[13.5px]">
          {order.items.map((i) => (
            <li key={i.sku}>
              {i.qty} × {i.name}
              {i.variant && `, ${i.variant}`}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[13.5px]">
          <span className="font-semibold">{inr(due)}</span>
          {due !== order.total && <span className="text-chalk/45"> instead of {inr(order.total)}</span>}
          <span className="text-chalk/45">
            {order.discount > 0 && ` · ${inr(order.discount)} off`}
            {due !== order.total ? ' with shipping' : order.shipping > 0 ? ` · ${inr(order.shipping)} shipping` : ' · free shipping'}
            {order.payment && !(order.payment.status === 'waiting' && (order.status === 'cancelled' || order.status === 'returned')) && ` · ${PAYMENT_TEXT[order.payment.status]}`}
          </span>
        </p>
        {job && <JobDetails job={job} />}
        {job && needsFiles(order) && <SendFiles order={order} job={job} onSent={onSent} />}
        {order.answer && (order.answer.note || due !== order.total) && (
          <div className="bg-gold/15 border-gold mt-3 rounded-2xl border px-4 py-3 text-[13.5px]">
            <p className="font-semibold">
              {order.status === 'cancelled' ? 'We could not do this order' : due !== order.total ? `After checking, the total is ${inr(due)}` : 'A note from us'}
            </p>
            {order.answer.note && <p className="text-chalk/75 mt-0.5">{order.answer.note}</p>}
            {due !== order.total && canCancel(order) && <p className="text-chalk/60 mt-0.5">Pay only if this is fine for you. If not, cancel the order.</p>}
          </div>
        )}
        {pay && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button href={pay} external className="!px-6">
              Pay {inr(order.payment?.amount || due)} now
            </Button>
            <span className="text-chalk/50 text-[12px]">Opens our secure payment page.</span>
          </div>
        )}
        <Steps order={order} />
        {t && (t.number || t.courier) && (
          <p className="mt-3 text-[13px]">
            <span className="text-chalk/55">Courier: </span>
            {t.courier} {t.number && <span className="font-semibold select-all">{t.number}</span>}{' '}
            {/^https:\/\//.test(t.url) && (
              <a href={t.url} target="_blank" rel="noreferrer noopener" className="text-accent underline underline-offset-4">
                Track the parcel
              </a>
            )}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <a href={ask} target="_blank" rel="noreferrer noopener" className={quiet}>
            Ask about this order
          </a>
          {canCancel(order) &&
            (asking ? (
              <span className="text-[13px]">
                Cancel this order?{' '}
                <button
                  type="button"
                  className="text-ember font-semibold"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true)
                    await onCancel(order)
                    setBusy(false)
                    setAsking(false)
                  }}
                >
                  {busy ? 'Cancelling…' : 'Yes, cancel'}
                </button>{' '}
                <button type="button" className={quiet} onClick={() => setAsking(false)}>
                  No
                </button>
              </span>
            ) : (
              <button type="button" className={quiet} onClick={() => setAsking(true)}>
                Cancel order
              </button>
            ))}
          {again.length > 0 && (
            <button
              type="button"
              className={quiet}
              onClick={() => {
                for (const i of again) addToCart(i.sku, i.qty)
                navigate(cartPath)
              }}
            >
              Order again
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

/* -- The page ----------------------------------------------------------------- */

type State =
  | { at: 'loading' }
  | { at: 'signed-out' }
  | { at: 'ready'; user: SignedIn; customer: Customer | null; record: AccountRecord; orders: Order[] }

export default function AccountPage() {
  usePageMeta({ title: 'My account — Nischay Robotics', description: 'Your profile, addresses and orders.', path: accountPath, noindex: true })

  const [state, setState] = useState<State>({ at: 'loading' })
  const [problem, setProblem] = useState<string | null>(null)
  const [editProfile, setEditProfile] = useState(false)
  /** Index of the address being edited; -1 = a new one; null = none. */
  const [editAddress, setEditAddress] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!isFirebaseConfigured) return setState({ at: 'signed-out' })
    let stop: (() => void) | undefined
    let live = true
    accountStore().then((s) => {
      if (!live) return
      stop = s.watchUser(async (user) => {
        if (!live) return
        if (!user) return setState({ at: 'signed-out' })
        try {
          const customer = await s.loadCustomer(user.uid)
          const [record, orders] = customer
            ? await Promise.all([s.loadAccountRecord(user.uid), s.loadMyOrders(user.uid)])
            : [noAccountRecord, []]
          if (live) setState({ at: 'ready', user, customer, record, orders })
        } catch (e) {
          if (live) {
            setProblem(message(e))
            setState({ at: 'ready', user, customer: null, record: noAccountRecord, orders: [] })
          }
        }
      })
    })
    return () => {
      live = false
      stop?.()
    }
  }, [])

  const signIn = useCallback(async () => {
    setProblem(null)
    try {
      await (await accountStore()).signInWithGoogle()
    } catch (e) {
      setProblem(message(e))
    }
  }, [])

  const ready = state.at === 'ready' ? state : null

  // The header menu links to one part of this page (#orders, #addresses…). The parts
  // exist only after the account has loaded, so the jump waits for that.
  const { hash } = useLocation()
  const loaded = ready !== null
  useEffect(() => {
    if (loaded && hash.length > 1) scrollToId(hash.slice(1), 110)
  }, [loaded, hash])
  const customer = ready?.customer ?? null

  const saveAddresses = async (addresses: Address[]) => {
    if (!ready || !customer) return
    const next = { ...customer, addresses }
    await (await accountStore()).saveCustomer(ready.user, next, customer)
    setState({ ...ready, customer: next })
    setEditAddress(null)
  }

  const cancelOrder = async (o: Order) => {
    if (!ready) return
    try {
      await (await accountStore()).cancelMyOrder(o.orderNo)
      setState({ ...ready, orders: ready.orders.map((x) => (x.orderNo === o.orderNo ? { ...x, status: 'cancelled' } : x)) })
    } catch {
      setProblem('This order is already confirmed, so it cannot be cancelled here. Please message us on WhatsApp.')
    }
  }

  const filesSent = (o: Order) => setState((s) => (s.at === 'ready' ? { ...s, orders: s.orders.map((x) => (x.orderNo === o.orderNo ? { ...x, files: 'sent' } : x)) } : s))

  const deleteAccount = async () => {
    if (!ready || !customer) return
    try {
      const s = await accountStore()
      await s.deleteCustomer(ready.user, customer)
      await s.signOutNow()
    } catch (e) {
      setProblem(message(e))
    }
    setDeleting(false)
  }

  const discount = ready ? discountOf(ready.record) : 0

  return (
    <main className="relative z-10 px-5 pt-28 pb-16 sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-[clamp(2rem,4.5vw,3rem)] leading-[1.05]">My account</h1>

        {state.at === 'loading' && <p className="text-chalk/45 mt-8 text-sm">Loading…</p>}

        {state.at === 'signed-out' && (
          <div className="mt-8">
            <Card title="Sign in to order and to follow your orders">
              <p className="text-chalk/60 text-sm">
                One tap with your Google account. No new password. We save your name, mobile number and address so you type them only once.
              </p>
              <div className="mt-5">
                <Button onClick={signIn}>Sign in with Google</Button>
              </div>
              <Problem>{problem}</Problem>
              <p className="text-chalk/45 mt-5 text-[12px]">
                By signing in you agree to our{' '}
                <Link to="/policies/privacy" className="underline underline-offset-4">
                  privacy policy
                </Link>
                . Questions? WhatsApp or {contact.support}.
              </p>
            </Card>
          </div>
        )}

        {ready && (
          <div className="mt-8 grid grid-cols-1 gap-5">
            <Problem>{problem}</Problem>

            {!customer || editProfile ? (
              <Card id="profile" title={customer ? 'Your details' : 'One step left: your name and mobile number'}>
                <p className="text-chalk/50 mb-4 text-[13px]">Signed in as {ready.user.email}</p>
                <ProfileForm
                  user={ready.user}
                  customer={customer}
                  onCancel={customer ? () => setEditProfile(false) : undefined}
                  onSaved={(c) => {
                    setState({ ...ready, customer: c })
                    setEditProfile(false)
                    setProblem(null)
                  }}
                />
              </Card>
            ) : (
              <Card
                id="profile"
                title={customer.name}
                action={
                  <button type="button" className={quiet} onClick={() => setEditProfile(true)}>
                    Change
                  </button>
                }
              >
                <dl className="grid gap-x-8 gap-y-2 text-[13.5px] sm:grid-cols-2">
                  <div>
                    <dt className="text-chalk/45 text-[11px]">Email</dt>
                    <dd className="break-all">{customer.email}</dd>
                  </div>
                  <div>
                    <dt className="text-chalk/45 text-[11px]">Mobile</dt>
                    <dd>
                      {showPhone(customer.phone)}{' '}
                      {ready.record.phoneVerified && <span className="text-accent text-[11px] font-semibold">checked</span>}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-chalk/45 text-[11px]">Customer ID</dt>
                    <dd className="select-all">{customerCode(ready.user.uid)}</dd>
                  </div>
                  {discount > 0 && (
                    <div>
                      <dt className="text-chalk/45 text-[11px]">Your discount</dt>
                      <dd className="text-gold-grad font-semibold">{discount}% off every order</dd>
                    </div>
                  )}
                </dl>
              </Card>
            )}

            {customer && (
              <Card
                id="addresses"
                title="Delivery addresses"
                action={
                  editAddress === null && customer.addresses.length < LIMITS.addresses ? (
                    <button type="button" className={quiet} onClick={() => setEditAddress(-1)}>
                      Add an address
                    </button>
                  ) : undefined
                }
              >
                {editAddress !== null ? (
                  <AddressForm
                    value={editAddress === -1 ? emptyAddress(customer.name) : customer.addresses[editAddress]}
                    onCancel={() => setEditAddress(null)}
                    onSave={(a) =>
                      saveAddresses(editAddress === -1 ? [...customer.addresses, a] : customer.addresses.map((x, i) => (i === editAddress ? a : x)))
                    }
                  />
                ) : customer.addresses.length === 0 ? (
                  <p className="text-chalk/55 text-sm">No address saved yet. Add one now, or when you place your first order.</p>
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {customer.addresses.map((a, i) => (
                      <li key={i} className="glass-soft p-4">
                        <div className="relative z-10 text-[13.5px]">
                          {a.label && <p className="text-chalk/45 text-[11px] font-semibold tracking-wide uppercase">{a.label}</p>}
                          {addressLines(a).map((l) => (
                            <p key={l}>{l}</p>
                          ))}
                          <p className="mt-2 flex gap-4">
                            <button type="button" className={quiet} onClick={() => setEditAddress(i)}>
                              Change
                            </button>
                            <button type="button" className={quiet} onClick={() => saveAddresses(customer.addresses.filter((_, j) => j !== i))}>
                              Remove
                            </button>
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}

            {customer && (
              <Card id="orders" title="My orders">
                {ready.orders.length === 0 ? (
                  <p className="text-chalk/55 text-sm">
                    No orders yet.{' '}
                    <Link to="/shop" className="text-accent underline underline-offset-4">
                      Go to the shop
                    </Link>
                    . Delivery in {store.shipping.deliveryDays.join('–')} days, all over India.
                  </p>
                ) : (
                  <ul className="grid grid-cols-1 gap-3">
                    {ready.orders.map((o) => (
                      <OrderCard key={o.orderNo} order={o} onCancel={cancelOrder} onSent={filesSent} />
                    ))}
                  </ul>
                )}
              </Card>
            )}

            <Card id="settings" title="Settings">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <button type="button" className={quiet} onClick={async () => (await accountStore()).signOutNow()}>
                Sign out
              </button>
              {customer &&
                (deleting ? (
                  <span className="text-[13px]">
                    Delete your profile, number and addresses? Orders you placed stay in our records.{' '}
                    <button type="button" className="text-ember font-semibold" onClick={deleteAccount}>
                      Yes, delete
                    </button>{' '}
                    <button type="button" className={quiet} onClick={() => setDeleting(false)}>
                      No
                    </button>
                  </span>
                ) : (
                  <button type="button" className={quiet} onClick={() => setDeleting(true)}>
                    Delete my account
                  </button>
                ))}
            </div>
            </Card>
          </div>
        )}
      </div>
    </main>
  )
}
