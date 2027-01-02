// REUSE-CHECKED: cart|basket|wishlist|saved list|localStorage -> components/shop/Recent.tsx keeps "You looked at" in this browser the same way (one key, a list of slugs); lib/account/session.ts is the same kind of small store with a hook. Nothing held several products for one order, or products saved for later.

/* ============================================================================
   The cart and the saved list. Both live in this browser only.

   Nothing is sent anywhere until "Place order", so a visitor needs no account
   to fill a cart, and no database read is spent on it. Only stock codes and
   quantities are kept: names and prices are looked up in the catalog each time,
   so a cart never shows an old price.

   No Firebase code here: any page may import it for free.
   ========================================================================= */

import { useSyncExternalStore } from 'react'
import { listed } from '@/content/catalog'
import type { CatalogItem, Variant } from '@/content/catalog'
import { LIMITS, accountsOpen } from '@/lib/account/types'
import type { OrderItem } from '@/lib/account/types'

const CART = 'nr-cart'
const SAVED = 'nr-saved'
const EVENT = 'nr-cart-change'
const SAVED_MAX = 40

type Kept = { sku: string; qty: number }

export type CartLine = {
  /** The stock code of the product, or of the chosen version. */
  sku: string
  item: CatalogItem
  variant?: Variant
  qty: number
  unitPrice: number
}

/** Used when the browser refuses storage (some private windows): right until the page is closed. */
const memory: Record<string, string | null> = {}

function raw(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return memory[key] ?? null
  }
}

function write(key: string, value: unknown[]) {
  const text = value.length ? JSON.stringify(value) : null
  try {
    if (text) localStorage.setItem(key, text)
    else localStorage.removeItem(key)
  } catch {
    memory[key] = text
  }
  window.dispatchEvent(new Event(EVENT))
}

function list(key: string): unknown[] {
  try {
    const v: unknown = JSON.parse(raw(key) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

/* -- What can go into a cart -------------------------------------------------- */

/**
 * A product with a price that we sell through the order window. A product with
 * versions needs one chosen. Quotes, pre-orders and pay-link products keep
 * their own buttons.
 */
export function canCart(item: CatalogItem, variant?: Variant): boolean {
  if (!accountsOpen || item.checkout.type !== 'whatsapp') return false
  if (item.availability === 'out_of_stock' || item.availability === 'preorder') return false
  if (item.variants && !variant) return false
  return (variant ? variant.price : item.price) !== null
}

const bySku = new Map<string, { item: CatalogItem; variant?: Variant }>()
for (const item of listed) {
  if (item.variants) for (const variant of item.variants) bySku.set(variant.sku, { item, variant })
  else bySku.set(item.sku, { item })
}

/** The product behind a stock code, if we still sell it this way. */
export function findSku(sku: string): { item: CatalogItem; variant?: Variant } | null {
  const hit = bySku.get(sku)
  return hit && canCart(hit.item, hit.variant) ? hit : null
}

/* -- Reading ------------------------------------------------------------------ */

const qtyOk = (n: unknown): number => Math.min(LIMITS.qty, Math.max(1, Math.round(Number(n)) || 1))

function kept(): Kept[] {
  return list(CART)
    .flatMap((x) => (x && typeof x === 'object' && typeof (x as Kept).sku === 'string' ? [{ sku: (x as Kept).sku, qty: qtyOk((x as Kept).qty) }] : []))
    .filter((k) => findSku(k.sku))
    .slice(0, LIMITS.items)
}

export type Cart = { lines: CartLine[]; count: number; subtotal: number; full: boolean }

const EMPTY: Cart = { lines: [], count: 0, subtotal: 0, full: false }
let seenCart: string | null = null
let cart: Cart = EMPTY

function readCart(): Cart {
  const now = raw(CART)
  if (now === seenCart) return cart
  seenCart = now
  const lines = kept().map((k): CartLine => {
    const { item, variant } = findSku(k.sku)!
    return { sku: k.sku, item, variant, qty: k.qty, unitPrice: (variant ? variant.price : item.price) ?? 0 }
  })
  cart = lines.length
    ? { lines, count: lines.reduce((n, l) => n + l.qty, 0), subtotal: lines.reduce((n, l) => n + l.qty * l.unitPrice, 0), full: lines.length >= LIMITS.items }
    : EMPTY
  return cart
}

let seenSaved: string | null = null
let saved: readonly string[] = []

function readSaved(): readonly string[] {
  const now = raw(SAVED)
  if (now === seenSaved) return saved
  seenSaved = now
  saved = list(SAVED).filter((x): x is string => typeof x === 'string' && listed.some((p) => p.slug === x))
  return saved
}

function subscribe(cb: () => void) {
  // `storage` fires in the other tabs, so every tab shows the same cart.
  const other = (e: StorageEvent) => (e.key === CART || e.key === SAVED || e.key === null) && cb()
  window.addEventListener('storage', other)
  window.addEventListener(EVENT, cb)
  return () => {
    window.removeEventListener('storage', other)
    window.removeEventListener(EVENT, cb)
  }
}

const NONE: readonly string[] = []

/** Empty in the prerendered page: the cart shows once the page is in the browser. */
export const useCart = (): Cart => useSyncExternalStore(subscribe, readCart, () => EMPTY)

/** Slugs of the saved products, newest first. */
export const useSaved = (): readonly string[] => useSyncExternalStore(subscribe, readSaved, () => NONE)

/* -- Changing ----------------------------------------------------------------- */

/** 'full' = the cart already holds as many different products as one order can. */
export function addToCart(sku: string, qty = 1): 'added' | 'full' | 'gone' {
  if (!findSku(sku)) return 'gone'
  const now = kept()
  const at = now.findIndex((k) => k.sku === sku)
  if (at === -1 && now.length >= LIMITS.items) return 'full'
  write(CART, at === -1 ? [...now, { sku, qty: qtyOk(qty) }] : now.map((k, i) => (i === at ? { sku, qty: qtyOk(k.qty + qty) } : k)))
  return 'added'
}

export const setCartQty = (sku: string, qty: number) => write(CART, kept().map((k) => (k.sku === sku ? { sku, qty: qtyOk(qty) } : k)))

export const removeFromCart = (sku: string) => write(CART, kept().filter((k) => k.sku !== sku))

export const clearCart = () => write(CART, [])

/** Saves the product, or takes it off the list. Returns true when it is saved now. */
export function toggleSaved(slug: string): boolean {
  const now = readSaved()
  const on = !now.includes(slug)
  write(SAVED, on ? [slug, ...now].slice(0, SAVED_MAX) : now.filter((s) => s !== slug))
  return on
}

/* -- For the order ------------------------------------------------------------ */

export const toOrderItems = (lines: readonly CartLine[]): OrderItem[] =>
  lines.map((l) => ({ sku: l.sku, slug: l.item.slug, name: l.item.name, variant: l.variant?.label ?? '', qty: l.qty, unitPrice: l.unitPrice }))

export const cartPath = '/cart'
