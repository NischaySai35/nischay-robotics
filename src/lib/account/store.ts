// REUSE-CHECKED: writeBatch|customer|orders|onAuthStateChanged -> lib/waitlist.ts and lib/reviews.ts each write one public collection; pages/Admin.tsx holds the admin's own sign-in inside the page. Customer sign-in, profiles and orders did not exist.

/* ============================================================================
   Customer accounts and orders: everything that talks to Firebase.

   Import this file DYNAMICALLY only (await import('@/lib/account/store')), the
   same as lib/firebase.ts: it pulls in the login and database code, which no
   visitor should download before they press "Sign in" or "Order".

   The browser is never the guard. Every function here can be called by anyone
   with any values; firestore.rules decide what is allowed.
   ========================================================================= */

import {
  GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut,
} from 'firebase/auth'
import type { User } from 'firebase/auth'
import {
  collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore'
import type { DocumentData, Firestore } from 'firebase/firestore'
import { getDb, getFirebaseAuth } from '@/lib/firebase'
import { ADMIN_EMAIL } from '@/lib/firebase.config'
import { rememberAccount } from '@/lib/account/session'
import {
  LIMITS, cleanAddress, discountOf, newOrderNo, noAccountRecord, totals,
} from '@/lib/account/types'
import type {
  AccountRecord, Address, Answer, Customer, FilesState, Order, OrderItem, OrderStatus, Payment, Tracking,
} from '@/lib/account/types'

function db(): Firestore {
  const d = getDb()
  if (!d) throw new AccountError('offline', 'The shop is not connected right now. Please order on WhatsApp.')
  return d
}

/** An error with words that can be shown to the customer as they are. */
export class AccountError extends Error {
  kind: 'offline' | 'phone-taken' | 'refused' | 'signin'
  constructor(kind: AccountError['kind'], message: string) {
    super(message)
    this.kind = kind
  }
}

const refused = (e: unknown) => (e as { code?: string }).code === 'permission-denied'

/* -- Sign-in ------------------------------------------------------------------ */

export type SignedIn = { uid: string; email: string; name: string }

const toSignedIn = (u: User | null): SignedIn | null =>
  u && u.email ? { uid: u.uid, email: u.email, name: u.displayName ?? '' } : null

/** Calls back now and on every sign-in or sign-out. Returns the way to stop listening. */
export function watchUser(cb: (user: SignedIn | null) => void): () => void {
  const auth = getFirebaseAuth()
  if (!auth) {
    cb(null)
    return () => {}
  }
  return onAuthStateChanged(auth, (u) => cb(toSignedIn(u)))
}

/*
 * One listener for the whole site, from the moment this file is loaded: it keeps
 * the small "signed in" note for the header button true (lib/account/session.ts).
 * It runs in the browser only, and after Firebase has read its saved login, so
 * a page that is still loading never wipes the note.
 */
if (typeof window !== 'undefined') {
  const auth = getFirebaseAuth()
  if (auth) onAuthStateChanged(auth, (u) => rememberAccount(u && u.email ? { name: u.displayName ?? '', email: u.email } : null, ADMIN_EMAIL))
}

export async function signInWithGoogle(): Promise<void> {
  const auth = getFirebaseAuth()
  if (!auth) throw new AccountError('offline', 'Sign-in is not connected right now.')
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    await signInWithPopup(auth, provider)
  } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    // Phones and in-app browsers often block the small window. A full page trip always works.
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider)
      return
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return
    throw new AccountError('signin', 'Sign-in did not work. Please try again.')
  }
}

export async function signOutNow(): Promise<void> {
  const auth = getFirebaseAuth()
  if (auth) await signOut(auth)
}

/* -- Profile ------------------------------------------------------------------ */

const toCustomer = (d: DocumentData): Customer => ({
  name: String(d.name ?? ''),
  email: String(d.email ?? ''),
  phone: String(d.phone ?? ''),
  addresses: Array.isArray(d.addresses) ? (d.addresses as Address[]) : [],
})

/** Null when this person has signed in but not filled their profile yet. */
export async function loadCustomer(uid: string): Promise<Customer | null> {
  const snap = await getDoc(doc(db(), 'customers', uid))
  return snap.exists() ? toCustomer(snap.data()) : null
}

/** The admin's record for this customer. Everyone starts with "no discount, number not checked". */
export async function loadAccountRecord(uid: string): Promise<AccountRecord> {
  const snap = await getDoc(doc(db(), 'accounts', uid))
  if (!snap.exists()) return noAccountRecord
  const d = snap.data()
  return {
    discountPercent: Number(d.discountPercent ?? 0),
    phoneVerified: d.phoneVerified === true,
    blocked: d.blocked === true,
  }
}

/**
 * Saves the profile. `before` is the profile as it was loaded (null for a new
 * customer). Profile and number go in ONE write: the number document is what
 * makes "one mobile number, one account" true, and the rules refuse a profile
 * whose number is held by somebody else.
 */
export async function saveCustomer(user: SignedIn, next: Customer, before: Customer | null): Promise<void> {
  const d = db()
  const batch = writeBatch(d)
  const profile = {
    name: next.name.trim().slice(0, LIMITS.name),
    email: user.email,
    phone: next.phone,
    addresses: next.addresses.slice(0, LIMITS.addresses).map(cleanAddress),
    updatedAt: serverTimestamp(),
  }
  const ref = doc(d, 'customers', user.uid)
  if (before) batch.update(ref, profile)
  else batch.set(ref, { ...profile, createdAt: serverTimestamp() })

  if (!before || before.phone !== next.phone) {
    batch.set(doc(d, 'phones', next.phone), { uid: user.uid, createdAt: serverTimestamp() })
    if (before) batch.delete(doc(d, 'phones', before.phone))
  }
  try {
    await batch.commit()
  } catch (e) {
    if (!refused(e)) throw e
    // The rules do not say which line refused. A changed number is by far the
    // likeliest reason, and the only one a careful customer can run into.
    if (!before || before.phone !== next.phone) {
      throw new AccountError(
        'phone-taken',
        'This mobile number already has an account. Sign in with the Google account you used before, or message us on WhatsApp.',
      )
    }
    throw new AccountError('refused', 'The profile could not be saved. Please check each field and try again.')
  }
}

/** "Delete my account": profile and number go, orders stay as records of sale. */
export async function deleteCustomer(user: SignedIn, current: Customer): Promise<void> {
  const d = db()
  const batch = writeBatch(d)
  batch.delete(doc(d, 'customers', user.uid))
  batch.delete(doc(d, 'phones', current.phone))
  await batch.commit()
}

/* -- Orders ------------------------------------------------------------------- */

const millis = (t: unknown) => (t && typeof (t as { toMillis?: unknown }).toMillis === 'function' ? (t as { toMillis(): number }).toMillis() : 0)

function toOrder(orderNo: string, d: DocumentData): Order {
  return {
    orderNo,
    uid: String(d.uid ?? ''),
    email: String(d.email ?? ''),
    name: String(d.name ?? ''),
    phone: String(d.phone ?? ''),
    address: d.address as Address,
    items: Array.isArray(d.items) ? (d.items as OrderItem[]) : [],
    subtotal: Number(d.subtotal ?? 0),
    discountPercent: Number(d.discountPercent ?? 0),
    discount: Number(d.discount ?? 0),
    shipping: Number(d.shipping ?? 0),
    total: Number(d.total ?? 0),
    note: String(d.note ?? ''),
    status: (d.status ?? 'placed') as OrderStatus,
    payment: d.payment as Payment | undefined,
    tracking: d.tracking as Tracking | undefined,
    ...(typeof d.print === 'string' && { print: d.print }),
    ...(typeof d.files === 'string' && { files: d.files as FilesState }),
    ...(d.answer && { answer: { total: Number(d.answer.total ?? 0), note: String(d.answer.note ?? '') } }),
    createdAt: millis(d.createdAt),
    updatedAt: millis(d.updatedAt),
  }
}

const newestFirst = (a: Order, b: Order) => b.createdAt - a.createdAt

/**
 * Saves an order and returns it with its number. The discount is read fresh
 * from the admin's record; the rules refuse an order whose discount or sums
 * differ from what the server works out.
 */
export async function placeOrder(
  user: SignedIn,
  customer: Customer,
  /** `print` is the job of a 3D print, as text. Its files follow by mail: sendOrderFiles. */
  input: { items: readonly OrderItem[]; address: Address; note: string; print?: string },
): Promise<Order> {
  const d = db()
  const record = await loadAccountRecord(user.uid)
  if (record.blocked) throw new AccountError('refused', 'This account cannot place orders. Please message us on WhatsApp.')
  const items = input.items.slice(0, LIMITS.items)
  const money = totals(items, discountOf(record))
  const body = {
    uid: user.uid,
    email: user.email,
    name: customer.name,
    phone: customer.phone,
    address: cleanAddress(input.address),
    items,
    ...money,
    note: input.note.trim().slice(0, LIMITS.note),
    status: 'placed' as const,
    ...(input.print && { print: input.print }),
  }
  // A number that is already taken is refused by the rules; a new one is drawn.
  for (let attempt = 0; attempt < 3; attempt++) {
    const orderNo = newOrderNo()
    try {
      await setDoc(doc(d, 'orders', orderNo), { ...body, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
      return { ...body, items: [...items], orderNo, createdAt: Date.now(), updatedAt: Date.now() }
    } catch (e) {
      if (!refused(e) || attempt === 2) {
        if (refused(e)) throw new AccountError('refused', 'The order could not be saved. Please order on WhatsApp and tell us what happened.')
        throw e
      }
    }
  }
  throw new AccountError('refused', 'The order could not be saved.')
}

/** The customer's own orders, newest first. Sorted here, so the database needs no extra index. */
export async function loadMyOrders(uid: string): Promise<Order[]> {
  const snap = await getDocs(query(collection(db(), 'orders'), where('uid', '==', uid)))
  return snap.docs.map((o) => toOrder(o.id, o.data())).sort(newestFirst)
}

/** Mails the files of a saved print order, then notes on the order that they are on the way. */
export async function sendOrderFiles(orderNo: string, zipped: Uint8Array, signal?: AbortSignal): Promise<void> {
  const user = getFirebaseAuth()?.currentUser
  if (!user) throw new AccountError('signin', 'Please sign in again.')
  const { mailFiles } = await import('@/lib/print/mail')
  await mailFiles(orderNo, zipped, await user.getIdToken(), signal)
  await updateDoc(doc(db(), 'orders', orderNo), { files: 'sent', updatedAt: serverTimestamp() })
}

/** When this is allowed: canCancel in types.ts. */
export async function cancelMyOrder(orderNo: string): Promise<void> {
  await updateDoc(doc(db(), 'orders', orderNo), { status: 'cancelled', updatedAt: serverTimestamp() })
}

/* -- Admin only (the rules refuse everyone else) ------------------------------- */

export async function adminLoadOrders(): Promise<Order[]> {
  const snap = await getDocs(collection(db(), 'orders'))
  return snap.docs.map((o) => toOrder(o.id, o.data())).sort(newestFirst)
}

export async function adminLoadCustomers(): Promise<(Customer & { uid: string })[]> {
  const snap = await getDocs(collection(db(), 'customers'))
  return snap.docs.map((c) => ({ uid: c.id, ...toCustomer(c.data()) }))
}

export async function adminLoadAccountRecords(): Promise<Map<string, AccountRecord>> {
  const snap = await getDocs(collection(db(), 'accounts'))
  return new Map(
    snap.docs.map((a) => {
      const d = a.data()
      return [a.id, { discountPercent: Number(d.discountPercent ?? 0), phoneVerified: d.phoneVerified === true, blocked: d.blocked === true }]
    }),
  )
}

export async function adminSetAccountRecord(uid: string, record: AccountRecord): Promise<void> {
  await setDoc(doc(db(), 'accounts', uid), {
    discountPercent: Math.min(100, Math.max(0, Math.round(record.discountPercent))),
    phoneVerified: record.phoneVerified,
    blocked: record.blocked,
    updatedAt: serverTimestamp(),
  })
}

/** Moves an order on. Only status, payment, tracking and our answer can change; what was ordered never does. */
export async function adminUpdateOrder(
  orderNo: string,
  change: { status?: OrderStatus; payment?: Payment; tracking?: Tracking; answer?: Answer; files?: FilesState },
): Promise<void> {
  await updateDoc(doc(db(), 'orders', orderNo), { ...change, updatedAt: serverTimestamp() })
}

/**
 * Everything about customers and orders as one object, for the backup button.
 * Times become plain numbers so the file opens anywhere.
 */
export async function adminExportAll(): Promise<Record<string, unknown>> {
  const d = db()
  const plain = (v: unknown): unknown => {
    if (v && typeof (v as { toMillis?: unknown }).toMillis === 'function') return new Date(millis(v)).toISOString()
    if (Array.isArray(v)) return v.map(plain)
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]))
    return v
  }
  const out: Record<string, unknown> = { exportedAt: new Date().toISOString() }
  for (const name of ['customers', 'phones', 'accounts', 'orders', 'adminNotes', 'waitlist', 'reviews']) {
    const snap = await getDocs(collection(d, name))
    out[name] = Object.fromEntries(snap.docs.map((x) => [x.id, plain(x.data())]))
  }
  return out
}
