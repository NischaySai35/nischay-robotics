// REUSE-CHECKED: email|emailjs|mailto -> lib/email.ts sends (EmailJS) and lib/waitlist.ts uses it for signups; no mail was sent about an order.

/* Emails about orders. Best effort: an order is saved first, and never fails because a mail did. */

import { sendToCustomer, sendToOwner } from '@/lib/email'
import { inr } from '@/content/catalog'
import { seo } from '@/content/site'
import { accountPath, addressLines, dueOf, payLink, showPhone } from '@/lib/account/types'
import type { Order } from '@/lib/account/types'
import { jobChoices, readJob } from '@/lib/print/job'

/** To Nischay, when an order is placed. Uses the same mail form as the waitlist. */
export function mailNewOrder(o: Order): Promise<boolean> {
  const job = readJob(o.print)
  return sendToOwner({
    name: o.name,
    email: o.email,
    product: `Order ${o.orderNo}: ${o.items.map((i) => i.name).join(', ')}`,
    quantity: inr(o.total),
    organisation: showPhone(o.phone),
    country: o.address.city,
    message: [
      ...o.items.map((i) => `${i.qty} x ${i.name}${i.variant ? `, ${i.variant}` : ''}: ${inr(i.qty * i.unitPrice)}`),
      ...(job ? [jobChoices(job), `Files, in a second mail: ${job.files.map((f) => f.name).join(', ')}`] : []),
      `Total: ${inr(o.total)}`,
      `Deliver to: ${addressLines(o.address).join(', ')}`,
      ...(o.note ? [`Note: ${o.note}`] : []),
    ].join('\n'),
    admin_url: `${seo.url}/admin`,
  })
}

export type News = 'confirmed' | 'changed' | 'rejected' | 'shipped' | 'files'

/** What a saved change means to the customer, or null when it is not worth a mail. */
export function newsOf(before: Order, after: Order): News | null {
  if (after.files === 'again' && before.files !== 'again') return 'files'
  if (before.status === after.status) return null
  if (after.status === 'confirmed') return dueOf(after) === after.total ? 'confirmed' : 'changed'
  if (after.status === 'cancelled') return 'rejected'
  return after.status === 'shipped' ? 'shipped' : null
}

/**
 * To the customer. Only the order number and which news it is leave this page:
 * the words are fixed in the mail form itself, so nobody can use our address to
 * send words of their own.
 */
export const mailNews = (o: Order, news: News): Promise<boolean> => sendToCustomer({ email: o.email, order_no: o.orderNo, [`order_${news}`]: 'yes' })

/** The same news as a ready email in Nischay's own mail program. */
export function newsMailto(o: Order, news: News): string {
  const link = payLink(o)
  const mine = `${seo.url}${accountPath}`
  const body = [
    `Hi ${o.name},`,
    '',
    ...{
      confirmed: [`Your order ${o.orderNo} is confirmed.`, `Please pay ${inr(dueOf(o))} here: ${link ?? mine}`],
      changed: [
        `We checked your order ${o.orderNo}. The right total is ${inr(dueOf(o))} instead of ${inr(o.total)}.`,
        ...(o.answer?.note ? [o.answer.note] : []),
        `If that is fine, please pay here: ${link ?? mine}`,
        `If not, you can cancel it in My account: ${mine}`,
      ],
      files: [`The 3D files of your order ${o.orderNo} did not reach us.`, `Please add them again in My account: ${mine}`],
      rejected: [`We cannot do your order ${o.orderNo}.`, ...(o.answer?.note ? [o.answer.note] : [])],
      shipped: [
        `Your order ${o.orderNo} is on the way.`,
        ...(o.tracking?.number ? [`${o.tracking.courier} ${o.tracking.number}`.trim()] : []),
        ...(o.tracking?.url ? [o.tracking.url] : []),
      ],
    }[news],
    '',
    'Nischay Robotics',
  ]
  return `mailto:${o.email}?subject=${encodeURIComponent(`Your order ${o.orderNo}`)}&body=${encodeURIComponent(body.join('\n'))}`
}
