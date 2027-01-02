// REUSE-CHECKED: whatsapp|mailto|order text -> whatsappOrder() lived inside pages/Product.tsx and email had only a subject; the home page, shop cards and kit pages now need the same message.

import { inr, productPath, store } from '@/content/catalog'
import type { CatalogItem, Variant } from '@/content/catalog'
import { contact, links, seo } from '@/content/site'
import { servoPack, wires } from '@/content/wires'

const wa = (lines: readonly string[]) => `${links.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`

/** The chosen version's price, which may not be decided yet (null). */
const priceOf = (p: CatalogItem, v?: Variant) => (v ? v.price : p.price)

/** Exact product name, SKU, price and page link; the same lines open every message. */
function productLines(p: CatalogItem, v?: Variant) {
  const price = priceOf(p, v)
  return [
    `Product: ${p.name}${v ? `, ${v.label} version` : ''}`,
    `SKU: ${v?.sku ?? p.sku}`,
    ...(price === null ? [] : [`Price: ${inr(price)} (${store.priceNote.toLowerCase()})`]),
    `Page: ${seo.url}${productPath(p)}`,
  ]
}

/** What we ask the buyer to fill in. */
function orderLines(p: CatalogItem, v?: Variant) {
  const ask = p.price === null ? ['What it should hold or do: ', 'Robot it fits: '] : []
  return [
    priceOf(p, v) === null ? 'Hi, I want a quote for:' : 'Hi, I want to order:',
    ...productLines(p, v),
    '',
    'Name: ',
    'Pin code: ',
    'Quantity: ',
    ...ask,
    ...(p.anyColour ? ['Colour: '] : []),
  ]
}

export const whatsappOrder = (p: CatalogItem, v?: Variant) => wa(orderLines(p, v))

export const emailOrder = (p: CatalogItem, v?: Variant) => {
  const subject = `${priceOf(p, v) === null ? 'Quote' : 'Order'}: ${p.name}${v ? `, ${v.label}` : ''} (${v?.sku ?? p.sku})`
  return `mailto:${contact.support}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(orderLines(p, v).join('\r\n'))}`
}

/** A question about a product that can't be ordered right now. */
export const whatsappAsk = (p: CatalogItem) => wa(['Hi, I have a question about:', ...productLines(p).filter((l) => !l.startsWith('Price')), ''])

/** "Buying for a college, lab or company?" */
export const whatsappQuotation = (p: CatalogItem, v?: Variant) =>
  wa(['Hi, I want a quotation for a college, lab or company.', ...productLines(p, v), '', 'Name: ', 'College / lab / company: ', 'Pin code: ', 'Quantity: '])

/* -- Tetro-Wires ------------------------------------------------------------ */

export type WireRequest = { a: string; b: string; pins: number; wire: string; join: string; cm: number; qty: number; note: string }

export const whatsappWire = (w: WireRequest) =>
  wa([
    'Hi, I want a custom wire:',
    `Left plug: ${w.a}`,
    `Right plug: ${w.b}`,
    `Wires in the cable: ${w.pins}`,
    `Wire: ${w.wire}`,
    `Connection: ${w.join}`,
    `Length: ${w.cm} cm`,
    `Pieces: ${w.qty}`,
    ...(w.note.trim() ? [`Note: ${w.note.trim()}`] : []),
    `Page: ${seo.url}${wires.path}`,
    '',
    'Name: ',
    'Pin code: ',
  ])

export const whatsappPlugPhoto = wa(['Hi, I need a custom wire but I am not sure of the plug. Here is a photo:', ''])

export const whatsappServoPack = wa(
  servoPack.ready
    ? ['Hi, I want to order:', `${servoPack.name}, ${servoPack.pack.toLowerCase()}${servoPack.priceText && ` (${servoPack.priceText})`}`, '', 'Length (15, 30 or 50 cm): ', 'Packs: ', 'Name: ', 'Pin code: ']
    : [`Hi, please notify me when the ${servoPack.name} are available.`, '', 'Length I need: ', 'How many cables: '],
)
