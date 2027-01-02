// REUSE-CHECKED: cart page|quantity stepper|order summary -> the order window (components/account/OrderDialog) lists one product; pages/Account.tsx lists past orders. No page showed several products before ordering. The order itself still goes through the order window.

import { lazy, Suspense, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AddToCart, Heart } from '@/components/shop/CartParts'
import { Part } from '@/components/ui/Part'
import { Button } from '@/components/ui/primitives'
import { Link } from '@/components/ui/Link'
import { imageAlt, inr, listed, priceText, productPath, store } from '@/content/catalog'
import { thumb } from '@/content/thumbs'
import { LIMITS, totals } from '@/lib/account/types'
import { quiet } from '@/lib/account/ui'
import { cartPath, clearCart, removeFromCart, setCartQty, toOrderItems, useCart, useSaved } from '@/lib/cart'
import type { CartLine } from '@/lib/cart'
import { usePageMeta } from '@/lib/head'
import { useLocation } from '@/lib/router'
import { scrollToId } from '@/lib/scroll'

const OrderDialog = lazy(() => import('@/components/account/OrderDialog'))

const step = 'glass-soft text-chalk hover:text-accent relative flex h-9 w-9 items-center justify-center !rounded-full text-lg leading-none transition-colors disabled:opacity-40'

function Photo({ line }: { line: Pick<CartLine, 'item' | 'variant'> }) {
  const src = line.variant?.images?.[0] ?? line.item.images[0]
  return (
    <span className="bg-ink relative z-10 block h-20 w-20 shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-24">
      {src && <img src={thumb(src, 's')} alt={imageAlt[src] ?? ''} loading="lazy" width={96} height={96} className="h-full w-full object-cover" />}
    </span>
  )
}

function Row({ line }: { line: CartLine }) {
  return (
    <li className="glass-soft flex gap-4 p-3.5 sm:p-4">
      <Link to={productPath(line.item)} aria-label={line.item.name}>
        <Photo line={line} />
      </Link>
      <div className="relative z-10 flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <Link to={productPath(line.item)} className="hover:text-accent min-w-0 text-[14px] leading-snug font-semibold sm:text-[15px]">
            {line.item.name}
            {line.variant && <span className="text-chalk/55 font-medium">, {line.variant.label}</span>}
          </Link>
          <span className="font-display shrink-0 text-[15px] font-bold sm:text-base">{inr(line.qty * line.unitPrice)}</span>
        </div>
        <p className="text-chalk/50 text-[12.5px]">{inr(line.unitPrice)} each</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button type="button" className={step} disabled={line.qty <= 1} onClick={() => setCartQty(line.sku, line.qty - 1)} aria-label={`One less: ${line.item.name}`}>
              <span className="relative z-10">−</span>
            </button>
            <input
              className="field w-14 rounded-xl px-1 py-1.5 text-center text-sm outline-none"
              type="number"
              inputMode="numeric"
              min={1}
              max={LIMITS.qty}
              value={line.qty}
              onChange={(e) => setCartQty(line.sku, Number(e.target.value))}
              aria-label={`Quantity: ${line.item.name}`}
            />
            <button type="button" className={step} disabled={line.qty >= LIMITS.qty} onClick={() => setCartQty(line.sku, line.qty + 1)} aria-label={`One more: ${line.item.name}`}>
              <span className="relative z-10">+</span>
            </button>
          </div>
          <button type="button" className={quiet} onClick={() => removeFromCart(line.sku)}>
            Remove<span className="sr-only">: {line.item.name}</span>
          </button>
        </div>
      </div>
    </li>
  )
}

/** Products saved with the heart, with a way into the cart. */
function Saved() {
  const slugs = useSaved()
  const items = slugs.flatMap((s) => listed.find((p) => p.slug === s) ?? [])
  if (items.length === 0) return null
  return (
    <section id="saved" className="mt-12" aria-labelledby="saved-title">
      <h2 id="saved-title" className="flex items-center gap-3 text-xl sm:text-2xl">
        <span className="bg-gold h-5 w-1 rounded-full" />
        Saved for later
      </h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {items.map((p) => (
          <li key={p.slug} className="glass-soft flex items-center gap-3 p-3">
            <Link to={productPath(p)} aria-label={p.name}>
              <Photo line={{ item: p }} />
            </Link>
            <div className="relative z-10 flex min-w-0 flex-1 flex-col gap-2">
              <Link to={productPath(p)} className="hover:text-accent line-clamp-2 text-[13.5px] leading-snug font-semibold">
                {p.name}
              </Link>
              <span className="text-chalk/60 text-[13px]">{priceText(p)}</span>
              <div className="flex items-center gap-2">
                {p.variants ? (
                  <Link to={productPath(p)} className={quiet}>
                    Choose version
                  </Link>
                ) : (
                  <AddToCart item={p} look="card" className="!w-auto [&_a]:px-4 [&_button]:px-4" />
                )}
                <Heart item={p} className="ml-auto" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function CartPage() {
  usePageMeta({ title: 'Cart — Nischay Robotics', description: 'The products you put in your cart.', path: cartPath, noindex: true })
  const cart = useCart()
  const [ordering, setOrdering] = useState(false)
  /** The window stays open on "Order saved" after the cart is emptied, so it keeps its own copy. */
  const [lines, setLines] = useState(() => toOrderItems(cart.lines))
  const money = totals(toOrderItems(cart.lines), 0)

  const { hash } = useLocation()
  useEffect(() => {
    if (hash.length > 1) scrollToId(hash.slice(1), 110)
  }, [hash])

  return (
    <main className="relative z-10 px-5 pt-28 pb-16 sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-[clamp(2rem,4.5vw,3rem)] leading-[1.05]">Cart</h1>

        {cart.lines.length === 0 ? (
          <div className="glass mt-8 p-8 text-center sm:p-12">
            <div className="relative z-10">
              <p className="text-lg font-semibold">Your cart is empty.</p>
              <p className="text-chalk/60 mt-2 text-sm">Kits, robot arms, motors and parts are in the shop.</p>
              <div className="mt-6">
                <Button href="/shop">Go to the shop</Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div>
              <ul className="grid gap-3">
                {cart.lines.map((l) => (
                  <Row key={l.sku} line={l} />
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
                <Link to="/shop" className={quiet}>
                  ← Continue shopping
                </Link>
                <button type="button" className={quiet} onClick={clearCart}>
                  Empty the cart
                </button>
              </div>
              {cart.full && (
                <p className="text-chalk/55 mt-4 px-1 text-[13px]">
                  One order holds {LIMITS.items} different products. For more, place this order first, or{' '}
                  <Link to="/contact" className="text-accent underline underline-offset-4">
                    ask us for a quotation
                  </Link>
                  .
                </p>
              )}
            </div>

            <aside className="glass p-6 lg:sticky lg:top-28">
              <div className="relative z-10">
                <h2 className="text-lg">Order summary</h2>
                <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-2 text-sm">
                  <dt className="text-chalk/60">
                    {cart.count} {cart.count === 1 ? 'item' : 'items'}
                  </dt>
                  <dd className="text-right">{inr(money.subtotal)}</dd>
                  <dt className="text-chalk/60">Shipping</dt>
                  <dd className="text-right">{money.shipping ? inr(money.shipping) : 'Free'}</dd>
                  <dt className="border-chalk/10 border-t pt-3 font-semibold">Total</dt>
                  <dd className="font-display border-chalk/10 border-t pt-3 text-right text-xl font-bold">{inr(money.total)}</dd>
                </dl>
                <p className="text-chalk/45 mt-1 text-[12px]">{store.priceNote}</p>
                <Button
                  onClick={() => {
                    setLines(toOrderItems(cart.lines))
                    setOrdering(true)
                  }}
                  className="mt-5 w-full !py-3.5 !text-[15px]"
                >
                  Place order
                </Button>
                <p className="text-chalk/45 mt-3 text-[12px] leading-relaxed">
                  No payment now. You sign in with Google, choose the address, and we confirm the order on WhatsApp.
                </p>
              </div>
            </aside>
          </div>
        )}

        <Saved />
      </div>

      {/* On top of the whole page: inside <main> the menu bar and the footer would cover it. */}
      {ordering &&
        createPortal(
          <Part onFail={() => setOrdering(false)}>
            <Suspense fallback={null}>
              <OrderDialog cart={{ lines, onPlaced: clearCart }} onClose={() => setOrdering(false)} />
            </Suspense>
          </Part>,
          document.body,
        )}
    </main>
  )
}
