// REUSE-CHECKED: order window|checkout|dialog -> WaitlistModal is the only pop-up window (its frame is copied here); an order needs sign-in, an address and a saved record, which nothing did.

import { Fragment, useEffect, useRef, useState } from 'react'
import { AddressForm, Labelled, Problem, ProfileForm } from '@/components/account/forms'
import { Button } from '@/components/ui/primitives'
import { Link } from '@/components/ui/Link'
import { inr, store } from '@/content/catalog'
import type { CatalogItem, Variant } from '@/content/catalog'
import { ORDER_MAIL_LIVE } from '@/content/switches'
import { mailNewOrder } from '@/lib/account/mail'
import { whatsappPlaced } from '@/lib/account/orderContext'
import type { SignedIn } from '@/lib/account/store'
import {
  LIMITS, accountPath, addressLines, discountOf, emptyAddress, noAccountRecord, showPhone, totals,
} from '@/lib/account/types'
import type { AccountRecord, Address, Customer, Order, OrderItem } from '@/lib/account/types'
import { accountStore, field, message, quiet } from '@/lib/account/ui'
import { whatsappAsk } from '@/lib/order'
import { jobItem, packJob } from '@/lib/print/job'
import type { PrintJob } from '@/lib/print/job'
import { whatsappPrintHelp } from '@/lib/print/order'
import { pauseScroll, resumeScroll } from '@/lib/scroll'

/* ============================================================================
   The order window: sign in → name and mobile → address → place the order.

   A returning customer sees only the last step. The order is saved first, with
   its number; then WhatsApp opens with that number so the order is confirmed
   the way it always was.

   A 3D print uses the same window. The order is saved first, then its files go
   off by mail. When that fails the order stays and says that the files are
   missing: they can be sent again here or in My orders. No WhatsApp step.
   ========================================================================= */

type State =
  | { at: 'loading' }
  | { at: 'signed-out' }
  | { at: 'ready'; user: SignedIn; customer: Customer | null; record: AccountRecord }

/** A job and its files in one zip. */
export type PrintRequest = { job: PrintJob; zipped: Uint8Array }

/** An order of this visit whose files did not go yet: closing the window and ordering the same again must not make a second order. */
let unsent: { job: string; order: Order } | null = null

type Props = { onClose: () => void } & (
  | { item: CatalogItem; variant?: Variant; print?: undefined; cart?: undefined }
  | { print: PrintRequest; item?: undefined; variant?: undefined; cart?: undefined }
  /** A whole cart: several products in one order. `onPlaced` runs once the order is saved. */
  | { cart: { lines: readonly OrderItem[]; onPlaced: () => void }; item?: undefined; variant?: undefined; print?: undefined }
)

export default function OrderDialog({ item, variant, print, cart, onClose: closeNow }: Props) {
  const [state, setState] = useState<State>({ at: 'loading' })
  const [problem, setProblem] = useState<string | null>(null)
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')
  /** Which saved address; -1 while a new one is being typed. */
  const [pick, setPick] = useState(0)
  const [busy, setBusy] = useState(false)
  const [placed, setPlaced] = useState<Order | null>(null)
  /** Saved, but its files did not go yet. */
  const [saved, setSaved] = useState<Order | null>(() => (print && unsent?.job === packJob(print.job) ? unsent.order : null))
  const stop = useRef<AbortController | null>(null)
  const [onClose] = useState(() => () => {
    stop.current?.abort()
    closeNow()
  })

  useEffect(() => {
    pauseScroll()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      resumeScroll()
    }
  }, [onClose])

  useEffect(() => {
    let stop: (() => void) | undefined
    let live = true
    accountStore().then((s) => {
      if (!live) return
      stop = s.watchUser(async (user) => {
        if (!live) return
        if (!user) return setState({ at: 'signed-out' })
        try {
          const customer = await s.loadCustomer(user.uid)
          const record = customer ? await s.loadAccountRecord(user.uid) : noAccountRecord
          if (live) setState({ at: 'ready', user, customer, record })
        } catch (e) {
          if (live) {
            setProblem(message(e))
            setState({ at: 'signed-out' })
          }
        }
      })
    })
    return () => {
      live = false
      stop?.()
    }
  }, [])

  const lines: readonly OrderItem[] = cart
    ? cart.lines
    : [print ? jobItem(print.job) : { sku: variant?.sku ?? item.sku, slug: item.slug, name: item.name, variant: variant?.label ?? '', qty, unitPrice: (variant ? variant.price : item.price) ?? 0 }]
  const line = lines[0]
  const unitPrice = line.unitPrice
  const title = cart ? `${lines.length} ${lines.length === 1 ? 'product' : 'products'} from your cart` : line.name
  const ready = state.at === 'ready' ? state : null
  const customer = ready?.customer ?? null
  const money = totals(lines, ready ? discountOf(ready.record) : 0)
  const address: Address | undefined = customer?.addresses[pick]
  const typing = !!customer && (pick === -1 || customer.addresses.length === 0)

  const signIn = async () => {
    setProblem(null)
    try {
      await (await accountStore()).signInWithGoogle()
    } catch (e) {
      setProblem(message(e))
    }
  }

  const addAddress = async (a: Address) => {
    if (!ready || !customer) return
    const next = { ...customer, addresses: [...customer.addresses, a].slice(-LIMITS.addresses) }
    await (await accountStore()).saveCustomer(ready.user, next, customer)
    setState({ ...ready, customer: next })
    setPick(next.addresses.length - 1)
  }

  const place = async () => {
    if (!ready || !customer || !address || busy) return
    setBusy(true)
    setProblem(null)
    try {
      const s = await accountStore()
      const mine = saved?.uid === ready.user.uid ? saved : null
      const order = mine ?? (await s.placeOrder(ready.user, customer, { items: lines, address, note, ...(print && { print: packJob(print.job) }) }))
      cart?.onPlaced()
      // After the order is saved, and never awaited: a mail that fails changes nothing for the customer.
      if (ORDER_MAIL_LIVE && !mine) void Promise.resolve().then(() => mailNewOrder(order)).catch(() => {})
      if (print) {
        setSaved(order)
        unsent = { job: packJob(print.job), order }
        stop.current = new AbortController()
        await s.sendOrderFiles(order.orderNo, print.zipped, stop.current.signal)
        unsent = null
      }
      setPlaced(order)
    } catch (e) {
      if (!stop.current?.signal.aborted) setProblem(message(e))
    }
    setBusy(false)
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-start justify-center overflow-y-auto p-4 py-10 sm:items-center" role="dialog" aria-modal="true" aria-label={`Order ${title}`}>
      <button type="button" aria-label="Close" onClick={busy ? undefined : onClose} className="fixed inset-0 cursor-default bg-black/85 backdrop-blur-xl" />
      <div className="glass-strong relative z-10 w-full max-w-lg p-6 sm:p-9">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="glass-soft text-chalk/70 hover:text-accent absolute top-5 right-5 z-10 flex h-8 w-8 items-center justify-center !rounded-full transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>

        <div className="relative z-10">
          {placed ? (
            <div className="py-2 text-center">
              <h3 className="text-2xl">{print ? 'Order placed' : 'Order saved'}</h3>
              <p className="text-chalk/55 mt-3 text-sm">Your order number</p>
              <p className="text-gold-grad font-display mt-1 text-3xl font-bold tracking-tight select-all">{placed.orderNo}</p>
              <p className="text-chalk/65 mx-auto mt-4 max-w-sm text-sm leading-relaxed">
                {print
                  ? 'Your files are on the way to us. We check them and the price, then you pay in My orders and we start printing. If a file does not arrive, we ask you in My orders.'
                  : `One step left: send it to us on WhatsApp. We confirm it there and tell you how to pay ${inr(placed.total)}.`}
              </p>
              <div className="mt-6 flex flex-col items-center gap-3">
                {print ? (
                  <Button href={accountPath} className="w-full sm:w-auto">
                    See my orders
                  </Button>
                ) : (
                  <>
                    <Button href={whatsappPlaced(placed)} external className="w-full sm:w-auto">
                      Send on WhatsApp
                    </Button>
                    <Link to={accountPath} className={quiet}>
                      See my orders
                    </Link>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              <p className="text-chalk/45 text-[11px] font-semibold tracking-[0.18em] uppercase">Your order</p>
              <h3 className="mt-1 pr-10 text-xl leading-snug">
                {title}
                {variant && <span className="text-chalk/55">, {variant.label}</span>}
              </h3>
              <p className="text-chalk/60 mt-1 text-sm">
                {cart ? inr(money.subtotal) : print ? line.variant : `${inr(unitPrice)} each`} · {store.priceNote.toLowerCase()}
              </p>

              {state.at === 'loading' && <p className="text-chalk/45 mt-8 text-sm">Loading…</p>}

              {state.at === 'signed-out' && (
                <div className="mt-6">
                  <p className="text-chalk/65 text-sm leading-relaxed">
                    Sign in with Google to order. One tap, no new password. Your address is saved for next time and you can follow the order.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    <Button onClick={signIn}>Sign in with Google</Button>
                    <a href={item ? whatsappAsk(item) : whatsappPrintHelp()} target="_blank" rel="noreferrer noopener" className={quiet}>
                      Ask a question on WhatsApp
                    </a>
                  </div>
                  <Problem>{problem}</Problem>
                </div>
              )}

              {ready && !customer && (
                <div className="mt-6">
                  <p className="text-chalk/50 mb-4 text-[13px]">Signed in as {ready.user.email}. One step, only this time:</p>
                  <ProfileForm user={ready.user} customer={null} onSaved={(c) => setState({ ...ready, customer: c })} />
                </div>
              )}

              {ready && customer && (
                <div className="mt-6 grid gap-5">
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-chalk/75 text-[13px] font-medium">Deliver to</p>
                      {!typing && customer.addresses.length < LIMITS.addresses && (
                        <button type="button" className={quiet} onClick={() => setPick(-1)}>
                          New address
                        </button>
                      )}
                    </div>
                    {typing ? (
                      <div className="mt-3">
                        <AddressForm
                          value={emptyAddress(customer.name)}
                          onSave={addAddress}
                          onCancel={customer.addresses.length ? () => setPick(0) : undefined}
                        />
                      </div>
                    ) : (
                      <ul className="mt-2 grid gap-2">
                        {customer.addresses.map((a, i) => (
                          <li key={i}>
                            <label className={`glass-soft flex cursor-pointer gap-3 p-3.5 ${i === pick ? 'ring-gold/70 ring-2' : ''}`}>
                              <input type="radio" name="address" className="accent-gold relative z-10 mt-1" checked={i === pick} onChange={() => setPick(i)} />
                              <span className="relative z-10 text-[13px] leading-relaxed">
                                {a.label && <span className="text-chalk/45 block text-[11px] font-semibold uppercase">{a.label}</span>}
                                {addressLines(a).join(', ')}
                              </span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {!typing && (
                    <>
                      <div className={print || cart ? '' : 'grid gap-3 sm:grid-cols-[110px_1fr]'}>
                        {!print && !cart && <Labelled label="Quantity">
                          <input
                            className={field}
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={LIMITS.qty}
                            value={qty}
                            onChange={(e) => setQty(Math.min(LIMITS.qty, Math.max(1, Math.round(Number(e.target.value)) || 1)))}
                          />
                        </Labelled>}
                        <Labelled label={item?.anyColour || cart ? 'Colour or note' : 'Note'} hint="optional">
                          <input className={field} value={note} onChange={(e) => setNote(e.target.value)} maxLength={LIMITS.note} />
                        </Labelled>
                      </div>

                      <dl className="border-chalk/10 grid grid-cols-[1fr_auto] gap-y-1.5 border-t pt-4 text-sm">
                        {cart ? (
                          lines.map((l) => (
                            <Fragment key={l.sku}>
                              <dt className="text-chalk/60 pr-3">
                                {l.qty} × {l.name}
                                {l.variant && `, ${l.variant}`}
                              </dt>
                              <dd className="text-right">{inr(l.qty * l.unitPrice)}</dd>
                            </Fragment>
                          ))
                        ) : (
                          <>
                            <dt className="text-chalk/60">
                              {print ? `Printing, ${print.job.files.length} ${print.job.files.length === 1 ? 'file' : 'files'}` : `${qty} × ${inr(unitPrice)}`}
                            </dt>
                            <dd className="text-right">{inr(money.subtotal)}</dd>
                          </>
                        )}
                        {money.discount > 0 && (
                          <>
                            <dt className="text-chalk/60">Your discount, {money.discountPercent}%</dt>
                            <dd className="text-right">− {inr(money.discount)}</dd>
                          </>
                        )}
                        <dt className="text-chalk/60">Shipping</dt>
                        <dd className="text-right">{money.shipping ? inr(money.shipping) : 'Free'}</dd>
                        <dt className="pt-1 font-semibold">Total</dt>
                        <dd className="font-display pt-1 text-right text-lg font-bold">{inr(money.total)}</dd>
                      </dl>

                      <div>
                        <Button onClick={busy ? undefined : place} disabled={busy} className="w-full !py-3.5 !text-[15px]">
                          {busy ? (saved ? 'Sending your files…' : 'Saving your order…') : saved ? 'Send the files again' : 'Place order'}
                        </Button>
                        {busy && saved && print && (
                          <div role="status" className="text-chalk/65 mt-3 text-[13px]">
                            <div className="bg-chalk/10 mb-2 h-2 overflow-hidden rounded-full">
                              <div className="bg-accent h-full w-1/3 animate-[slide_1.4s_ease-in-out_infinite_alternate] rounded-full motion-reduce:animate-none" />
                            </div>
                            {(print.zipped.length / 1e6).toFixed(1)} MB. Keep this page open until it is done.
                          </div>
                        )}
                        {!busy && saved && (
                          <p className="mt-3 text-[13px] leading-relaxed font-semibold">
                            Your order {saved.orderNo} is saved, but the files are still missing. You can also add them later in My orders.
                          </p>
                        )}
                        <Problem>{problem}</Problem>
                        {print && problem && (
                          <a href={whatsappPrintHelp(print.job.files.map((f) => f.name).join(', '))} target="_blank" rel="noreferrer noopener" className="text-accent mt-1 inline-block min-h-9 content-center text-[13px] font-semibold">
                            Send the files on WhatsApp ↗
                          </a>
                        )}
                        <p className="text-chalk/45 mt-3 text-[12px] leading-relaxed">
                          {print
                            ? 'No payment now. We check your files and the price, then you pay in My orders. You can cancel until we confirm.'
                            : `No payment now. We confirm on WhatsApp (${showPhone(customer.phone)}) and then tell you how to pay. You can cancel until we confirm.`}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
