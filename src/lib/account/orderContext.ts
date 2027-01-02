// REUSE-CHECKED: order button|whatsappOrder|context -> lib/order.ts builds the WhatsApp order link that every Order button used; lib/waitlistContext.ts is the same pattern for the waitlist window. This decides between the two ways to order.

import { createContext, useContext } from 'react'
import { inr } from '@/content/catalog'
import type { CatalogItem, Variant } from '@/content/catalog'
import { links } from '@/content/site'
import { accountsOpen, addressLines, showPhone } from '@/lib/account/types'
import type { Order } from '@/lib/account/types'
import { whatsappOrder } from '@/lib/order'

/** Opens the order window for one product (and one version of it). */
export type OpenOrder = (item: CatalogItem, variant?: Variant) => void

export const OrderContext = createContext<OpenOrder>(() => {})

type ButtonProps = { href: string; external: true } | { onClick: () => void }

/**
 * What an Order button does.
 *
 * While accounts are closed, or for a product without a price (a quote), it
 * opens WhatsApp with the ready message, exactly as before. With accounts open
 * it opens the order window: sign in, address, order saved with a number.
 *
 *   const order = useOrderButton(item, variant)
 *   <Button {...order.props}>{order.label}</Button>
 */
export function useOrderButton(item: CatalogItem, variant?: Variant): { saved: boolean; label: string; props: ButtonProps } {
  const open = useContext(OrderContext)
  const price = variant ? variant.price : item.price
  if (!accountsOpen || price === null || item.checkout.type !== 'whatsapp') {
    return { saved: false, label: price === null ? 'Get a quote on WhatsApp' : 'Order on WhatsApp', props: { href: whatsappOrder(item, variant), external: true } }
  }
  return { saved: true, label: 'Order now', props: { onClick: () => open(item, variant) } }
}

/**
 * The WhatsApp message after an order is saved. It carries the order number,
 * and it reaches us from the customer's own number: that is the free check
 * that the mobile number in the profile is real.
 */
export function whatsappPlaced(o: Order): string {
  const lines = [
    `Hi, I placed order ${o.orderNo} on the website.`,
    ...o.items.map((i) => `${i.qty} x ${i.name}${i.variant ? `, ${i.variant}` : ''} (${i.sku})`),
    `Total: ${inr(o.total)}`,
    '',
    'Deliver to:',
    ...addressLines(o.address),
    `Mobile: ${showPhone(o.phone)}`,
    ...(o.note ? ['', `Note: ${o.note}`] : []),
  ]
  return `${links.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`
}
