// REUSE-CHECKED: whatsappOrder|whatsappWire -> lib/order.ts holds the shop and wire messages; a print order lists the customer's own parts.

import { print } from '@/content/print'
import { links, seo } from '@/content/site'
import { rupees } from '@/content/prices'

export type OrderLine = { name: string; qty: number; colour: string; size: string; grams: number; price: number; notes: readonly string[] }
export type PrintOrder = { material: string; strength: string; layer: string; nozzle: string; supports: string; files: readonly string[]; lines: readonly OrderLine[]; printing: number; delivery: number }

const wa = (lines: readonly string[]) => `${links.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`

/** WhatsApp cuts very long messages, so a big order names its first parts only. */
const MAX_LINES = 20

export const whatsappPrint = (o: PrintOrder) =>
  wa([
    'Hi, I want to 3D print:',
    ...o.lines.slice(0, MAX_LINES).map((l, i) => `${i + 1}. ${l.name}: ${l.qty} × ${l.colour}, ${l.size}, ${l.grams.toFixed(1)} g each, ${rupees(l.price * l.qty)}${l.notes.length ? ` (${l.notes.join(', ')})` : ''}`),
    ...(o.lines.length > MAX_LINES ? [`and ${o.lines.length - MAX_LINES} more parts`] : []),
    '',
    `Material: ${o.material}`,
    `Strength: ${o.strength}`,
    `Layers: ${o.layer}`,
    `Nozzle: ${o.nozzle}`,
    `Supports: ${o.supports}`,
    `Printing: ${rupees(o.printing)}`,
    `Delivery: ${o.delivery ? rupees(o.delivery) : 'free'}`,
    `Total: ${rupees(o.printing + o.delivery)}`,
    `Page: ${seo.url}${print.path}`,
    '',
    `File to attach: ${o.files.join(', ')}`,
    'Name: ',
    'Pin code: ',
  ])

export const whatsappPrintHelp = (file?: string) => wa(['Hi, I want to 3D print a part and need the price.', ...(file ? [`File to attach: ${file}`] : ['I will send the file here.']), 'Pieces: ', 'Colour: ', 'Pin code: '])
