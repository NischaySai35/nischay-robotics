// REUSE-CHECKED: customer|address|orderNumber|signInWithPopup -> only pages/Admin.tsx signs in (the admin alone) and lib/order.ts builds WhatsApp text; nothing kept customers or orders, so this is new.

/* ============================================================================
   Customer accounts and orders: the shapes, the caps and the sums.

   No Firebase code in this file, so any page may import it for free.
   Everything here is mirrored in firestore.rules, which is what really
   protects the data. Change one, change both, then run tests/rules.
   ========================================================================= */

import { store } from '@/content/catalog'
import { ACCOUNTS_LIVE } from '@/content/switches'

/**
 * Open to visitors when ACCOUNTS_LIVE in content/switches.ts is true.
 * While it is false, VITE_ACCOUNTS_OPEN=1 shows them on this computer for testing.
 */
export const accountsOpen = ACCOUNTS_LIVE || import.meta.env.VITE_ACCOUNTS_OPEN === '1'

export const accountPath = '/account'

/* -- Shapes ----------------------------------------------------------------- */

export type Address = {
  /** "Home", "College lab" … may be empty. */
  label: string
  /** Who takes the parcel. */
  name: string
  /** Their number if it is not the account's own; empty otherwise. */
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  pin: string
}

/** customers/{uid}. The uid is the customer ID: it never changes and is never reused. */
export type Customer = {
  name: string
  email: string
  /** +91 and ten digits. One account per number (phones/{phone}). */
  phone: string
  addresses: Address[]
}

/** accounts/{uid}. Only the admin writes it. */
export type AccountRecord = {
  /** Whole percent off every order, 0 to 100. Counts only when phoneVerified. */
  discountPercent: number
  /** The admin has seen a WhatsApp message from this number. */
  phoneVerified: boolean
  blocked: boolean
}

export const noAccountRecord: AccountRecord = { discountPercent: 0, phoneVerified: false, blocked: false }

export type OrderItem = {
  sku: string
  slug: string
  name: string
  variant: string
  qty: number
  /** Whole rupees, taxes included. */
  unitPrice: number
}

/** What happens to the parcel. */
export const ORDER_STATUSES = ['placed', 'confirmed', 'building', 'shipped', 'delivered', 'cancelled', 'returned'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

/** What happens to the money. Separate on purpose: an order can be confirmed and still unpaid. */
export const PAYMENT_STATUSES = ['waiting', 'paid', 'failed', 'refunded'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export type Payment = {
  /** 'upi', 'bank', 'cashfree' … free text today. */
  method: string
  status: PaymentStatus
  /** UPI reference, bank reference or the payment company's id. */
  ref: string
  amount: number
  /** The page where the customer pays, e.g. a Cashfree payment link. Empty = we tell them on WhatsApp. */
  link?: string
}

/** A 3D print. Its price comes from the customer's browser, and no price list can prove it. */
export const isPrintOrder = (o: Pick<Order, 'items' | 'print'>): boolean => o.print !== undefined || o.items.some((i) => i.slug === '3d-printing')

/**
 * The link to pay this order now, or null. Only https, and only while the money is still awaited.
 * A print also needs our checked total (`answer`) and our confirmation. Same in firestore.rules.
 */
export const payLink = (o: Pick<Order, 'status' | 'payment' | 'items' | 'print' | 'answer'>): string | null =>
  (!isPrintOrder(o) || (o.answer !== undefined && o.status !== 'placed')) && o.payment?.status === 'waiting' && o.status !== 'cancelled' && o.status !== 'returned' && /^https:\/\/\S+$/.test(o.payment.link ?? '')
    ? (o.payment.link as string)
    : null

/** Our checked price of a print. `total` is what the customer pays, delivery included; it may equal the order's own. */
export type Answer = { total: number; note: string }

/** What the customer owes: our corrected total if there is one. */
export const dueOf = (o: Pick<Order, 'total' | 'answer'>): number => o.answer?.total ?? o.total

/** Until we confirm; after that only when we changed the price and nothing is paid yet. Same in firestore.rules. */
export const canCancel = (o: Pick<Order, 'status' | 'total' | 'answer' | 'payment'>): boolean =>
  o.status === 'placed' || (o.status === 'confirmed' && o.answer !== undefined && o.answer.total !== o.total && o.payment?.status === 'waiting')

/**
 * Where the files of a print are. They come by mail, and a mail can get lost:
 * only Nischay can say that they arrived. Missing = nothing was sent yet.
 */
export const FILES_TEXT = {
  sent: 'By mail, not checked yet',
  arrived: 'Arrived in my mail',
  again: 'Ask the customer to send them again',
} as const
export type FilesState = keyof typeof FILES_TEXT

/** The customer can send the files now. Same in firestore.rules. */
export const needsFiles = (o: Pick<Order, 'status' | 'print' | 'files'>): boolean =>
  o.print !== undefined && o.status === 'placed' && (o.files === undefined || o.files === 'again')

export type Tracking = { courier: string; number: string; url: string }

/** orders/{orderNo}. */
export type Order = {
  orderNo: string
  uid: string
  email: string
  name: string
  phone: string
  address: Address
  items: OrderItem[]
  subtotal: number
  discountPercent: number
  discount: number
  shipping: number
  total: number
  note: string
  status: OrderStatus
  /** Written by the admin today, by a payment server later. */
  payment?: Payment
  tracking?: Tracking
  /** A 3D printing job as text: lib/print/job.ts reads it. Only on print orders. */
  print?: string
  files?: FilesState
  /** Our answer after checking a print: the right total, and why if it differs. Without it a print cannot be confirmed or paid. */
  answer?: Answer
  /** Milliseconds; 0 while the server has not answered yet. */
  createdAt: number
  updatedAt: number
}

/* -- Caps (same numbers as in firestore.rules) ------------------------------- */

export const LIMITS = {
  name: 120,
  label: 40,
  line: 200,
  city: 80,
  state: 80,
  note: 1000,
  answer: 500,
  addresses: 5,
  /** Different products in one order. The rules can check no more (see firestore.rules); bigger orders get a quotation. */
  items: 6,
  qty: 999,
} as const

/* -- Words for people -------------------------------------------------------- */

export const STATUS_TEXT: Record<OrderStatus, { label: string; help: string }> = {
  placed: { label: 'Order placed', help: 'We have your order and will confirm it on WhatsApp.' },
  confirmed: { label: 'Confirmed', help: 'We have confirmed your order.' },
  building: { label: 'Being built', help: 'Your order is being built, tested and packed.' },
  shipped: { label: 'Shipped', help: 'Your parcel is with the courier.' },
  delivered: { label: 'Delivered', help: 'Your parcel has reached you.' },
  cancelled: { label: 'Cancelled', help: 'This order was cancelled.' },
  returned: { label: 'Returned', help: 'This order came back to us.' },
}

export const PAYMENT_TEXT: Record<PaymentStatus, string> = {
  waiting: 'Payment waiting',
  paid: 'Paid',
  failed: 'Payment failed',
  refunded: 'Refunded',
}

/** The steps a normal order walks through, in order. */
export const ORDER_STEPS: readonly OrderStatus[] = ['placed', 'confirmed', 'building', 'shipped', 'delivered']

/* -- Small tools ------------------------------------------------------------- */

const PHONE = /^\+91[6-9]\d{9}$/
const PIN = /^[1-9]\d{5}$/

/** "98765 43210", "09876543210", "+91 98765-43210" → "+919876543210". Null when it is not an Indian mobile number. */
export function cleanPhone(raw: string): string | null {
  let digits = raw.replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)
  const phone = `+91${digits}`
  return PHONE.test(phone) ? phone : null
}

/** "+919876543210" → "+91 98765 43210". */
export const showPhone = (phone: string) => (PHONE.test(phone) ? `+91 ${phone.slice(3, 8)} ${phone.slice(8)}` : phone)

export const emptyAddress = (name = ''): Address => ({ label: '', name, phone: '', line1: '', line2: '', city: '', state: '', pin: '' })

/** Trims and cuts every field to its cap, so a write never breaks a rule by length. */
export function cleanAddress(a: Address): Address {
  const cut = (v: string, n: number) => v.trim().slice(0, n)
  return {
    label: cut(a.label, LIMITS.label),
    name: cut(a.name, LIMITS.name),
    phone: a.phone.trim() ? (cleanPhone(a.phone) ?? a.phone.trim()) : '',
    line1: cut(a.line1, LIMITS.line),
    line2: cut(a.line2, LIMITS.line),
    city: cut(a.city, LIMITS.city),
    state: cut(a.state, LIMITS.state),
    pin: a.pin.replace(/\D/g, '').slice(0, 6),
  }
}

/** What is wrong with an address, in words for the customer. Null when it is fine. */
export function addressProblem(a: Address): string | null {
  if (!a.name.trim()) return 'Write the name of the person who takes the parcel.'
  if (!a.line1.trim()) return 'Write the house or building and the street.'
  if (!a.city.trim()) return 'Write the city or town.'
  if (!a.state.trim()) return 'Choose the state.'
  if (!PIN.test(a.pin)) return 'The pin code needs 6 digits.'
  if (a.phone.trim() && !cleanPhone(a.phone)) return 'The extra phone number is not a 10-digit Indian mobile number.'
  return null
}

export const addressLines = (a: Address) => [a.name, a.line1, a.line2, `${a.city}, ${a.state} ${a.pin}`].filter(Boolean)

/** We ship in India only. */
export const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Lakshadweep', 'Puducherry',
] as const

/* -- Sums -------------------------------------------------------------------- */

export type Totals = { subtotal: number; discountPercent: number; discount: number; shipping: number; total: number }

/**
 * The money of an order. The rules do the same sum on the server and refuse an
 * order that differs, so keep the two in step: whole rupees, discount rounded down.
 */
export function totals(items: readonly OrderItem[], discountPercent: number): Totals {
  const subtotal = items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0)
  const discount = Math.floor((subtotal * discountPercent) / 100)
  const s = store.shipping
  const shipping = subtotal >= s.freeAbove ? 0 : s.fee
  return { subtotal, discountPercent, discount, shipping, total: subtotal - discount + shipping }
}

/** The discount that counts: only after the admin has checked the number. */
export const discountOf = (r: AccountRecord) => (r.phoneVerified ? r.discountPercent : 0)

/* Letters and digits that cannot be mixed up when read out on the phone: no 0/O, 1/I/L. */
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

/** NR-270102-K7Q4: the day, then four random characters. Not a count, so it gives nothing away. */
export function newOrderNo(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0')
  const day = `${two(now.getFullYear() % 100)}${two(now.getMonth() + 1)}${two(now.getDate())}`
  const pick = crypto.getRandomValues(new Uint32Array(4))
  return `NR-${day}-${[...pick].map((n) => CODE[n % CODE.length]).join('')}`
}

/** A short form of the customer ID, for reading out: the uid itself stays the real key. */
export const customerCode = (uid: string) => `C-${uid.slice(0, 6).toUpperCase()}`
