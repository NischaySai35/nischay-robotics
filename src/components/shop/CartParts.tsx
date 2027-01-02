// REUSE-CHECKED: add to cart|heart|wishlist|cart icon|badge -> components/account/OrderNow.tsx is the "Order now" button for one product; nothing put a product aside (cart) or saved it for later (heart), and the header had no cart. These three are shared: product pages, shop cards and the header use the same ones.

import { useEffect, useRef, useState } from 'react'
import { Link } from '@/components/ui/Link'
import type { CatalogItem, Variant } from '@/content/catalog'
import { LIMITS } from '@/lib/account/types'
import { addToCart, canCart, cartPath, toggleSaved, useCart, useSaved } from '@/lib/cart'

const CartIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 4h2.4l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.500-1.1L20.400 8H6.400" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9.6" cy="19.4" r="1.4" fill="currentColor" />
    <circle cx="17" cy="19.4" r="1.4" fill="currentColor" />
  </svg>
)

/**
 * "Add to cart" for one product (and one version of it). Renders nothing for a
 * product that cannot go into a cart: a quote, a pre-order, or a product whose
 * version is not chosen yet.
 *
 * After a press it says "Added" for three seconds and offers the cart; the page
 * stays where it is. `look="icon"` is the small round one for tight places.
 */
export function AddToCart({
  item, variant, qty = 1, look = 'button', className = '',
}: { item: CatalogItem; variant?: Variant; qty?: number; look?: 'button' | 'icon' | 'card'; className?: string }) {
  const [said, setSaid] = useState<'added' | 'full' | null>(null)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  if (!canCart(item, variant)) return null

  const add = () => {
    const result = addToCart(variant?.sku ?? item.sku, qty)
    setSaid(result === 'gone' ? null : result)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaid(null), result === 'full' ? 6000 : 3000)
  }

  const shape =
    look === 'icon'
      ? 'glass-soft text-chalk hover:text-accent relative flex h-11 w-11 shrink-0 items-center justify-center !rounded-full transition-colors'
      : look === 'card'
        ? 'border-chalk/15 text-chalk/80 hover:border-gold hover:text-chalk inline-flex w-full items-center justify-center gap-2 rounded-full border px-2 py-2.5 text-center text-[12px] font-semibold transition-colors sm:text-[13px]'
        : 'glass-soft text-chalk hover:bg-chalk/[0.06] relative inline-flex items-center justify-center gap-2 !rounded-full px-6 py-3 text-sm font-semibold tracking-tight transition-all duration-300 hover:-translate-y-0.5'

  return (
    <span className={`relative inline-flex ${look === 'icon' ? 'shrink-0' : 'w-full sm:w-auto'} ${className}`}>
      {said === 'added' && look !== 'icon' ? (
        <Link to={cartPath} className={`${shape} text-accent w-full`}>
          <span className="relative z-10">Added ✓ · View cart</span>
        </Link>
      ) : (
        <button type="button" onClick={add} aria-label={look === 'icon' ? `Add to cart: ${item.name}` : undefined} className={`${shape} ${look === 'icon' ? '' : 'w-full'}`}>
          <span className="relative z-10 flex items-center gap-2">
            {said === 'added' ? <span aria-hidden="true" className="text-accent text-base font-bold">✓</span> : <CartIcon />}
            {look !== 'icon' && 'Add to cart'}
            {look === 'card' && <span className="sr-only">: {item.name}</span>}
          </span>
        </button>
      )}
      <span role="status" className={said === 'full' ? 'glass-strong bg-void text-chalk absolute bottom-[calc(100%+0.5rem)] left-0 z-20 w-64 p-3 text-left text-[12.5px] leading-snug font-normal' : 'sr-only'}>
        <span className="relative z-10">
          {said === 'added' && 'Added to cart.'}
          {said === 'full' && (
            <>
              One order holds {LIMITS.items} different products. <Link to={cartPath} className="text-accent underline underline-offset-4">Open the cart</Link> to order these first, or ask us for a quotation.
            </>
          )}
        </span>
      </span>
    </span>
  )
}

/** Save a product for later, or take it off the list. Kept in this browser; no sign-in. */
export function Heart({ item, className = '' }: { item: Pick<CatalogItem, 'slug' | 'name'>; className?: string }) {
  const on = useSaved().includes(item.slug)
  return (
    <button
      type="button"
      onClick={() => toggleSaved(item.slug)}
      aria-pressed={on}
      aria-label={on ? `Remove from saved: ${item.name}` : `Save for later: ${item.name}`}
      title={on ? 'Saved. Press to remove' : 'Save for later'}
      className={`glass-soft relative flex h-9 w-9 shrink-0 items-center justify-center !rounded-full transition-colors ${on ? 'text-ember' : 'text-chalk/60 hover:text-ember'} ${className}`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} aria-hidden="true" className="relative z-10">
        <path d="M12 20.300s-7.500-4.500-7.500-10.100A4.300 4.300 0 0 1 12 7.600a4.300 4.300 0 0 1 7.500 2.600c0 5.600-7.500 10.100-7.500 10.100Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

/** The cart in the header, with the number of things in it. */
export function CartButton() {
  const { count } = useCart()
  return (
    <Link
      to={cartPath}
      aria-label={count ? `Cart, ${count} ${count === 1 ? 'item' : 'items'}` : 'Cart'}
      className="glass-soft text-chalk/70 hover:text-accent relative flex h-9 w-9 shrink-0 items-center justify-center !rounded-full transition-colors"
    >
      <span className="relative z-10 block">
        <CartIcon />
      </span>
      {count > 0 && (
        <span className="bg-ember absolute -top-1 -right-1 z-20 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] leading-none font-bold text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}
