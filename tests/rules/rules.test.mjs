// REUSE-CHECKED: rules-unit-testing|assertFails|node:test|emulator -> nothing in src, scripts or seo-kit; the site had no tests for firestore.rules, so this is new.

// Tests for the customer and order rules in firestore.rules.
// Run: npm test (in this folder). It starts the local emulator by itself and
// never touches the live database.

import { after, before, beforeEach, describe, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore'

const RULES = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
// The admin is whoever the rules name, so the test follows the rules file.
const ADMIN = RULES.match(/token\.email == '([^']+)'/)[1]
let env

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nischay-robotics', firestore: { rules: RULES } })
})
after(() => env.cleanup())
beforeEach(() => env.clearFirestore())

/* -- People ---------------------------------------------------------------- */

const MAIL_A = 'asha@example.com'
const MAIL_R = 'ravi@example.com'
const as = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore()
const asha = () => as('asha', MAIL_A)
const ravi = () => as('ravi', MAIL_R)
const admin = () => as('boss', ADMIN)
const stranger = () => env.unauthenticatedContext().firestore()
const unverified = () => env.authenticatedContext('fake', { email: 'fake@example.com', email_verified: false }).firestore()
/** Writes past the rules, to set a scene. */
const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()))

/* -- Data ------------------------------------------------------------------ */

const PHONE_A = '+919876543210'
const PHONE_B = '+918765432109'

const address = (over = {}) => ({
  label: 'Home', name: 'Asha', phone: '', line1: '12 Test Road', line2: '', city: 'Bengaluru', state: 'Karnataka', pin: '560040', ...over,
})

const profile = (email, phone, over = {}) => ({
  name: 'Asha', email, phone, addresses: [address()], createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...over,
})

/** Profile and number in one write, the way the website does it. */
function register(db, uid, email, phone, over = {}) {
  const b = writeBatch(db)
  b.set(doc(db, 'customers', uid), profile(email, phone, over))
  b.set(doc(db, 'phones', phone), { uid, createdAt: serverTimestamp() })
  return b.commit()
}
const registerAsha = (over) => register(asha(), 'asha', MAIL_A, PHONE_A, over)

const item = (over = {}) => ({ sku: 'TB-KIT-L', slug: 'tetrobot-kit-v1', name: 'Test kit', variant: '', qty: 1, unitPrice: 1000, ...over })

function order(uid, email, over = {}) {
  const items = over.items ?? [item()]
  const subtotal = items.reduce((s, i) => s + i.qty * i.unitPrice, 0)
  const discountPercent = over.discountPercent ?? 0
  const discount = Math.floor((subtotal * discountPercent) / 100)
  const shipping = over.shipping ?? 0
  return {
    uid, email, name: 'Asha', phone: PHONE_A, address: address(), items, subtotal, discountPercent, discount, shipping,
    total: subtotal - discount + shipping, note: '', status: 'placed', createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...over,
  }
}
const ashaOrder = (over) => order('asha', MAIL_A, over)

const ORDER = 'NR-270102-K7Q4'
const account = (over = {}) => ({ discountPercent: 0, phoneVerified: false, blocked: false, updatedAt: serverTimestamp(), ...over })
const now = () => ({ updatedAt: serverTimestamp() })

/* -- Profiles and numbers --------------------------------------------------- */

describe('profile', () => {
  test('a customer can make their own profile with their number', async () => {
    await assertSucceeds(registerAsha())
  })

  test('not signed in: nothing', async () => {
    await assertFails(register(stranger(), 'asha', MAIL_A, PHONE_A))
    await assertFails(getDoc(doc(stranger(), 'customers', 'asha')))
  })

  test('an email that is not verified is refused', async () => {
    await assertFails(register(unverified(), 'fake', 'fake@example.com', PHONE_A))
  })

  test('nobody can make a profile for another person', async () => {
    await assertFails(register(ravi(), 'asha', MAIL_R, PHONE_A))
  })

  test('the email must be the one signed in with', async () => {
    await assertFails(register(asha(), 'asha', 'other@example.com', PHONE_A))
  })

  test('a profile without holding the number is refused', async () => {
    await assertFails(setDoc(doc(asha(), 'customers', 'asha'), profile(MAIL_A, PHONE_A)))
  })

  test('wrong numbers, pin codes and extra fields are refused', async () => {
    await assertFails(register(asha(), 'asha', MAIL_A, '+911234567890'))
    await assertFails(register(asha(), 'asha', MAIL_A, '9876543210'))
    await assertFails(registerAsha({ addresses: [address({ pin: '5600' })] }))
    await assertFails(registerAsha({ discountPercent: 50 }))
    await assertFails(registerAsha({ addresses: Array(6).fill(address()) }))
    await assertFails(registerAsha({ addresses: [address(), address({ city: '' })] }))
  })

  test('customer A cannot read, change or delete customer B', async () => {
    await registerAsha()
    await assertSucceeds(getDoc(doc(asha(), 'customers', 'asha')))
    await assertFails(getDoc(doc(ravi(), 'customers', 'asha')))
    await assertFails(getDocs(collection(ravi(), 'customers')))
    await assertFails(getDocs(collection(asha(), 'customers')))
    await assertFails(updateDoc(doc(ravi(), 'customers', 'asha'), { name: 'Hacked', ...now() }))
    await assertFails(deleteDoc(doc(ravi(), 'customers', 'asha')))
  })

  test('a customer can change name and addresses', async () => {
    await registerAsha()
    await assertSucceeds(updateDoc(doc(asha(), 'customers', 'asha'), {
      name: 'Asha R', addresses: [address(), address({ label: 'Office', pin: '110001', phone: PHONE_B })], ...now(),
    }))
  })

  test('the fullest profile still fits: 5 addresses, every field filled', async () => {
    const full = address({ label: 'Office', phone: PHONE_B, line2: 'Near the big tree' })
    await assertSucceeds(registerAsha({ addresses: Array(5).fill(full) }))
    await assertSucceeds(updateDoc(doc(asha(), 'customers', 'asha'), { addresses: Array(5).fill(address()), ...now() }))
  })

  test('the admin can read every profile', async () => {
    await registerAsha()
    await assertSucceeds(getDocs(collection(admin(), 'customers')))
  })
})

describe('one mobile number, one account', () => {
  test('a second account with the same number is refused', async () => {
    await registerAsha()
    await assertFails(register(ravi(), 'ravi', MAIL_R, PHONE_A))
  })

  test('the same person with a second email is refused too', async () => {
    await registerAsha()
    await assertFails(register(as('asha2', 'asha.second@example.com'), 'asha2', 'asha.second@example.com', PHONE_A))
  })

  test('nobody can hold a number that is not in their profile', async () => {
    await registerAsha()
    await assertFails(setDoc(doc(asha(), 'phones', PHONE_B), { uid: 'asha', createdAt: serverTimestamp() }))
    await assertFails(setDoc(doc(ravi(), 'phones', PHONE_B), { uid: 'ravi', createdAt: serverTimestamp() }))
  })

  test('nobody can look up whose number is whose', async () => {
    await registerAsha()
    await assertFails(getDoc(doc(ravi(), 'phones', PHONE_A)))
    await assertFails(getDocs(collection(ravi(), 'phones')))
    await assertFails(getDoc(doc(stranger(), 'phones', PHONE_A)))
  })

  test('changing the number frees the old one in the same write', async () => {
    await registerAsha()
    const db = asha()
    // Keeping the old number while taking a new one is refused.
    const greedy = writeBatch(db)
    greedy.update(doc(db, 'customers', 'asha'), { phone: PHONE_B, ...now() })
    greedy.set(doc(db, 'phones', PHONE_B), { uid: 'asha', createdAt: serverTimestamp() })
    await assertFails(greedy.commit())

    const clean = writeBatch(db)
    clean.update(doc(db, 'customers', 'asha'), { phone: PHONE_B, ...now() })
    clean.set(doc(db, 'phones', PHONE_B), { uid: 'asha', createdAt: serverTimestamp() })
    clean.delete(doc(db, 'phones', PHONE_A))
    await assertSucceeds(clean.commit())
    // The old number is free for somebody else now.
    await assertSucceeds(register(ravi(), 'ravi', MAIL_R, PHONE_A))
  })

  test('a number cannot be dropped while the profile still uses it', async () => {
    await registerAsha()
    await assertFails(deleteDoc(doc(asha(), 'phones', PHONE_A)))
    await assertFails(deleteDoc(doc(ravi(), 'phones', PHONE_A)))
  })

  test('delete my account removes profile and number together', async () => {
    await registerAsha()
    const db = asha()
    await assertFails(deleteDoc(doc(db, 'customers', 'asha')))
    const b = writeBatch(db)
    b.delete(doc(db, 'customers', 'asha'))
    b.delete(doc(db, 'phones', PHONE_A))
    await assertSucceeds(b.commit())
  })
})

/* -- Discount, checked number, block ---------------------------------------- */

describe('account record (admin only)', () => {
  test('a customer can read their own record but never write it', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'accounts', 'asha'), account({ discountPercent: 10, phoneVerified: true })))
    await assertSucceeds(getDoc(doc(asha(), 'accounts', 'asha')))
    await assertFails(getDoc(doc(ravi(), 'accounts', 'asha')))
    await assertFails(setDoc(doc(asha(), 'accounts', 'asha'), account({ discountPercent: 90, phoneVerified: true })))
    await assertFails(updateDoc(doc(asha(), 'accounts', 'asha'), { discountPercent: 90 }))
    await assertFails(setDoc(doc(ravi(), 'accounts', 'ravi'), account({ discountPercent: 90, phoneVerified: true })))
  })

  test('the discount must be a whole number from 0 to 100', async () => {
    await assertFails(setDoc(doc(admin(), 'accounts', 'asha'), account({ discountPercent: 101 })))
    await assertFails(setDoc(doc(admin(), 'accounts', 'asha'), account({ discountPercent: -1 })))
  })

  test('admin notes are for the admin only', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'adminNotes', 'asha'), { note: 'Paid late once', ...now() }))
    await assertFails(getDoc(doc(asha(), 'adminNotes', 'asha')))
    await assertFails(setDoc(doc(asha(), 'adminNotes', 'asha'), { note: 'x', ...now() }))
  })

  test('a blocked account cannot order or change its profile', async () => {
    await registerAsha()
    await setDoc(doc(admin(), 'accounts', 'asha'), account({ blocked: true }))
    await assertFails(setDoc(doc(asha(), 'orders', ORDER), ashaOrder()))
    await assertFails(updateDoc(doc(asha(), 'customers', 'asha'), { name: 'New', ...now() }))
  })
})

/* -- Orders ----------------------------------------------------------------- */

describe('orders', () => {
  beforeEach(() => registerAsha())

  test('a customer with a profile can place an order', async () => {
    await assertSucceeds(setDoc(doc(asha(), 'orders', ORDER), ashaOrder({
      items: [item({ qty: 2 }), item({ sku: 'TB-GRIP', unitPrice: 500 })], shipping: 150,
    })))
  })

  test('the fullest order still fits: 6 different items and a discount', async () => {
    await setDoc(doc(admin(), 'accounts', 'asha'), account({ discountPercent: 12, phoneVerified: true }))
    const items = Array.from({ length: 6 }, (_, n) => item({ sku: `SKU-${n}`, name: 'A long product name, as long as the longest in the shop, with its version', variant: '12V, high speed', qty: n + 1, unitPrice: 999 + n }))
    await assertSucceeds(setDoc(doc(asha(), 'orders', ORDER), ashaOrder({
      items, discountPercent: 12, shipping: 79, address: address({ label: 'Office', phone: PHONE_B, line2: 'Near the big tree' }),
    })))
  })

  test('no profile, no order', async () => {
    await assertFails(setDoc(doc(ravi(), 'orders', ORDER), order('ravi', MAIL_R)))
    await assertFails(setDoc(doc(stranger(), 'orders', ORDER), ashaOrder()))
  })

  test("an order in another person's name is refused", async () => {
    await register(ravi(), 'ravi', MAIL_R, PHONE_B)
    await assertFails(setDoc(doc(ravi(), 'orders', ORDER), ashaOrder()))
    await assertFails(setDoc(doc(ravi(), 'orders', ORDER), order('ravi', MAIL_R, { phone: PHONE_A })))
  })

  test('wrong sums are refused', async () => {
    const db = asha()
    await assertFails(setDoc(doc(db, 'orders', ORDER), ashaOrder({ subtotal: 1 })))
    await assertFails(setDoc(doc(db, 'orders', ORDER), ashaOrder({ total: 1 })))
    await assertFails(setDoc(doc(db, 'orders', ORDER), ashaOrder({ items: [item({ qty: 0 })] })))
    await assertFails(setDoc(doc(db, 'orders', ORDER), ashaOrder({ items: [item({ unitPrice: -5 })] })))
    await assertFails(setDoc(doc(db, 'orders', ORDER), ashaOrder({ items: [] })))
    // A line that is not a proper line spoils the sum, wherever it stands.
    await assertFails(setDoc(doc(db, 'orders', ORDER), ashaOrder({ items: [item(), item({ name: 5 })] })))
    await assertFails(setDoc(doc(db, 'orders', ORDER), ashaOrder({ items: [item(), item(), { ...item(), extra: 1 }] })))
    await assertFails(setDoc(doc(db, 'orders', ORDER), ashaOrder({ items: [item({ qty: 1.5 })] })))
    await assertFails(setDoc(doc(db, 'orders', ORDER), ashaOrder({ items: Array(7).fill(item()) })))
  })

  test('a customer cannot start as delivered, or add payment, or pick a free order number', async () => {
    const db = asha()
    await assertFails(setDoc(doc(db, 'orders', ORDER), ashaOrder({ status: 'delivered' })))
    await assertFails(setDoc(doc(db, 'orders', ORDER), { ...ashaOrder(), payment: { method: 'upi', status: 'paid', ref: 'x', amount: 1000 } }))
    await assertFails(setDoc(doc(db, 'orders', 'my-own-number'), ashaOrder()))
  })

  test('a customer cannot give themselves a discount', async () => {
    await assertFails(setDoc(doc(asha(), 'orders', ORDER), ashaOrder({ discountPercent: 20 })))
  })

  test("the admin's discount is used, and only after the number is checked", async () => {
    await setDoc(doc(admin(), 'accounts', 'asha'), account({ discountPercent: 15, phoneVerified: false }))
    await assertFails(setDoc(doc(asha(), 'orders', ORDER), ashaOrder({ discountPercent: 15 })))
    await assertSucceeds(setDoc(doc(asha(), 'orders', ORDER), ashaOrder()))

    await setDoc(doc(admin(), 'accounts', 'asha'), account({ discountPercent: 15, phoneVerified: true }))
    await assertSucceeds(setDoc(doc(asha(), 'orders', 'NR-270102-AAAA'), ashaOrder({ discountPercent: 15, items: [item({ unitPrice: 999 })] })))
    // Leaving the discount out is refused as well: the order must match the record.
    await assertFails(setDoc(doc(asha(), 'orders', 'NR-270102-BBBB'), ashaOrder()))
  })

  test('an order number is never used twice', async () => {
    await setDoc(doc(asha(), 'orders', ORDER), ashaOrder())
    await assertFails(setDoc(doc(asha(), 'orders', ORDER), ashaOrder({ items: [item({ qty: 3 })] })))
  })

  test('customer A cannot see the orders of customer B', async () => {
    await register(ravi(), 'ravi', MAIL_R, PHONE_B)
    await setDoc(doc(asha(), 'orders', ORDER), ashaOrder())
    await assertSucceeds(getDoc(doc(asha(), 'orders', ORDER)))
    await assertSucceeds(getDocs(query(collection(asha(), 'orders'), where('uid', '==', 'asha'))))
    await assertFails(getDoc(doc(ravi(), 'orders', ORDER)))
    await assertFails(getDocs(query(collection(ravi(), 'orders'), where('uid', '==', 'asha'))))
    await assertFails(getDocs(collection(ravi(), 'orders')))
    await assertFails(getDocs(collection(asha(), 'orders')))
    await assertFails(getDoc(doc(stranger(), 'orders', ORDER)))
  })

  test('a customer can cancel only before it is confirmed, and change nothing else', async () => {
    const db = asha()
    await setDoc(doc(db, 'orders', ORDER), ashaOrder())
    await assertFails(updateDoc(doc(db, 'orders', ORDER), { total: 1, ...now() }))
    await assertFails(updateDoc(doc(db, 'orders', ORDER), { status: 'delivered', ...now() }))
    await assertFails(updateDoc(doc(ravi(), 'orders', ORDER), { status: 'cancelled', ...now() }))
    await assertFails(deleteDoc(doc(db, 'orders', ORDER)))
    await assertSucceeds(updateDoc(doc(db, 'orders', ORDER), { status: 'cancelled', ...now() }))

    await setDoc(doc(db, 'orders', 'NR-270102-CCCC'), ashaOrder())
    await updateDoc(doc(admin(), 'orders', 'NR-270102-CCCC'), { status: 'confirmed', ...now() })
    await assertFails(updateDoc(doc(db, 'orders', 'NR-270102-CCCC'), { status: 'cancelled', ...now() }))
  })

  test('the admin moves an order on and the customer sees it', async () => {
    await setDoc(doc(asha(), 'orders', ORDER), ashaOrder())
    const ref = doc(admin(), 'orders', ORDER)
    await assertSucceeds(getDocs(collection(admin(), 'orders')))
    await assertSucceeds(updateDoc(ref, { status: 'confirmed', payment: { method: 'upi', status: 'waiting', ref: '', amount: 1000 }, ...now() }))
    await assertSucceeds(updateDoc(ref, { payment: { method: 'upi', status: 'paid', ref: 'UTR123', amount: 1000 }, ...now() }))
    await assertSucceeds(updateDoc(ref, { status: 'shipped', tracking: { courier: 'Test Courier', number: 'AB123', url: '' }, ...now() }))
    const seen = await getDoc(doc(asha(), 'orders', ORDER))
    if (seen.data().tracking.number !== 'AB123' || seen.data().payment.status !== 'paid') throw new Error('customer does not see the update')
  })

  test('even the admin cannot change what was ordered, or delete an order', async () => {
    await setDoc(doc(asha(), 'orders', ORDER), ashaOrder())
    const ref = doc(admin(), 'orders', ORDER)
    await assertFails(updateDoc(ref, { total: 5, ...now() }))
    await assertFails(updateDoc(ref, { status: 'lost', ...now() }))
    await assertFails(updateDoc(ref, { payment: { method: 'upi', status: 'maybe', ref: '', amount: 0 }, ...now() }))
    // A pay link must be a real https address, so a customer is never sent to a script or a plain http page.
    await assertSucceeds(updateDoc(ref, { payment: { method: 'cashfree link', status: 'waiting', ref: '', amount: 1000, link: 'https://payments.example.com/links/abc' }, ...now() }))
    await assertFails(updateDoc(ref, { payment: { method: 'x', status: 'waiting', ref: '', amount: 1000, link: 'javascript:alert(1)' }, ...now() }))
    await assertFails(updateDoc(ref, { payment: { method: 'x', status: 'waiting', ref: '', amount: 1000, link: 'http://plain.example.com' }, ...now() }))
    await assertFails(deleteDoc(ref))
  })
})

/* -- 3D printing orders ------------------------------------------------------ */

describe('print orders', () => {
  const job = (n = 200) => 'x'.repeat(n)
  const printItem = item({ sku: 'PRINT-PLA', slug: '3d-printing', name: '3D printing' })
  const printOrder = (over = {}) => ashaOrder({ items: [printItem], print: job(), ...over })
  const ref = (db) => doc(db, 'orders', ORDER)
  beforeEach(() => registerAsha())

  test('a print order with its job is saved, also the fullest one', async () => {
    await assertSucceeds(setDoc(ref(asha()), printOrder()))
    await setDoc(doc(admin(), 'accounts', 'asha'), account({ discountPercent: 12, phoneVerified: true }))
    await assertSucceeds(setDoc(doc(asha(), 'orders', 'NR-270102-FULL'), printOrder({
      print: job(30000), discountPercent: 12, shipping: 79, address: address({ label: 'Office', phone: PHONE_B, line2: 'Near the big tree' }),
    })))
  })

  test('the job has limits and belongs to print orders only', async () => {
    await assertFails(setDoc(ref(asha()), printOrder({ print: job(30001) })))
    await assertFails(setDoc(ref(asha()), printOrder({ print: '' })))
    await assertFails(setDoc(ref(asha()), printOrder({ print: { a: 1 } })))
    await assertFails(setDoc(ref(asha()), ashaOrder({ print: job() })))
    await assertFails(setDoc(ref(asha()), printOrder({ items: [printItem, item()] })))
    // A print line without a job, also hidden at the end of a full cart.
    for (const before of [0, 1, 2, 5]) {
      const items = [...Array.from({ length: before }, (_, n) => item({ sku: `SKU-${n}` })), printItem]
      await assertFails(setDoc(ref(asha()), ashaOrder({ items })))
    }
    await assertFails(setDoc(ref(asha()), ashaOrder({ extra: 1 })))
    await assertFails(setDoc(ref(asha()), printOrder({ answer: { total: 1, note: '' } })))
  })

  test('only the admin answers with a price, and the order itself stays', async () => {
    await setDoc(ref(asha()), printOrder())
    const answer = { total: 1200, note: 'Needs more support' }
    await assertFails(updateDoc(ref(asha()), { answer, ...now() }))
    await assertFails(updateDoc(ref(admin()), { status: 'confirmed', answer, ...now() }))
    await assertSucceeds(updateDoc(ref(admin()), { status: 'confirmed', files: 'arrived', answer, payment: { method: '', status: 'waiting', ref: '', amount: 1200, link: '' }, ...now() }))
    await assertFails(updateDoc(ref(admin()), { answer: { total: -1, note: '' }, ...now() }))
    await assertFails(updateDoc(ref(admin()), { answer: { total: 1.5, note: '' }, ...now() }))
    await assertFails(updateDoc(ref(admin()), { answer: { total: 1, note: 'x'.repeat(501) }, ...now() }))
    await assertFails(updateDoc(ref(admin()), { print: job(5), ...now() }))
  })

  test('a changed price can be refused by the customer until it is paid', async () => {
    await setDoc(ref(asha()), printOrder())
    const pay = (status) => ({ method: '', status, ref: '', amount: 1200, link: '' })
    const cancel = () => updateDoc(ref(asha()), { status: 'cancelled', ...now() })
    const { total } = (await getDoc(ref(asha()))).data()
    await updateDoc(ref(admin()), { status: 'confirmed', files: 'arrived', answer: { total, note: '' }, payment: pay('waiting'), ...now() })
    await assertFails(cancel())
    await updateDoc(ref(admin()), { answer: { total: 1200, note: 'Bigger' }, payment: pay('paid'), ...now() })
    await assertFails(cancel())
    await updateDoc(ref(admin()), { payment: pay('waiting'), ...now() })
    await assertSucceeds(cancel())
  })

  test('a print is confirmed and paid only with our checked price', async () => {
    await setDoc(ref(asha()), printOrder())
    const answer = { total: 1200, note: '' }
    const pay = (amount, link = 'https://payments.example.com/links/a') => ({ method: '', status: 'waiting', ref: '', amount, link })
    const save = (change) => updateDoc(ref(admin()), { ...change, ...now() })
    for (const status of ['confirmed', 'building', 'shipped', 'delivered']) await assertFails(save({ status }))
    await assertFails(save({ payment: pay(1200) }))
    await assertFails(save({ status: 'confirmed', payment: pay(1200) }))
    await assertFails(save({ answer, payment: pay(1200) }))
    await assertFails(save({ status: 'confirmed', answer, payment: pay(5) }))
    await assertFails(save({ status: 'confirmed', answer, payment: pay(1200) }))
    for (const files of ['sent', 'again']) await assertFails(save({ status: 'confirmed', files, answer, payment: pay(1200) }))
    await assertSucceeds(save({ status: 'confirmed', files: 'arrived', answer, payment: pay(1200) }))
    await assertFails(save({ answer: { total: 900, note: '' } }))
    await assertSucceeds(save({ payment: { ...pay(1200), status: 'paid' } }))
  })

  test('a print can be rejected without a checked price', async () => {
    await setDoc(ref(asha()), printOrder())
    await assertSucceeds(updateDoc(ref(admin()), { status: 'cancelled', ...now() }))
  })

  test('the customer says that files went off, only the admin says that they arrived', async () => {
    await setDoc(ref(asha()), printOrder())
    const say = (db, files, more = {}) => updateDoc(ref(db), { files, ...more, ...now() })
    await assertFails(say(asha(), 'arrived'))
    await assertFails(say(ravi(), 'sent'))
    await assertFails(say(asha(), 'sent', { note: 'x' }))
    await assertSucceeds(say(asha(), 'sent'))
    await assertFails(say(asha(), 'sent'))
    await assertFails(say(asha(), 'again'))
    await assertFails(say(admin(), 'lost'))
    await assertSucceeds(say(admin(), 'again'))
    await assertSucceeds(say(asha(), 'sent'))
    await assertSucceeds(say(admin(), 'arrived'))
    await assertFails(say(asha(), 'sent'))
    await assertFails(setDoc(doc(asha(), 'orders', 'NR-270102-FILE'), printOrder({ files: 'arrived' })))
    await setDoc(doc(asha(), 'orders', 'NR-270102-SHOP'), ashaOrder())
    await assertFails(updateDoc(doc(asha(), 'orders', 'NR-270102-SHOP'), { files: 'sent', ...now() }))
    await assertFails(updateDoc(doc(admin(), 'orders', 'NR-270102-SHOP'), { files: 'sent', ...now() }))
  })

  test('a print line without its job is refused, also beside other things', async () => {
    await assertFails(setDoc(ref(asha()), ashaOrder({ items: [printItem] })))
    await assertFails(setDoc(ref(asha()), ashaOrder({ items: [item(), printItem] })))
    await assertFails(setDoc(ref(asha()), ashaOrder({ items: [item(), item(), printItem] })))
  })
})

/* -- The old parts still work ------------------------------------------------ */

describe('waitlist and reviews are unchanged', () => {
  test('anyone can join the waitlist, nobody but the admin reads it', async () => {
    const entry = {
      name: 'A', email: 'a@example.com', product: 'kit', productName: 'Kit', country: '', organisation: '', quantity: '',
      message: '', source: 'test', userAgent: 'test', createdAt: serverTimestamp(),
    }
    await assertSucceeds(setDoc(doc(stranger(), 'waitlist', 'one'), entry))
    await assertFails(getDocs(collection(asha(), 'waitlist')))
    await assertSucceeds(getDocs(collection(admin(), 'waitlist')))
  })

  test('a signed-in customer is not an admin anywhere', async () => {
    await seed((db) => setDoc(doc(db, 'reviews', 'r1'), { product: 'kit', name: 'A', rating: 5, text: 'Very good kit', approved: false, createdAt: new Date() }))
    await assertFails(getDoc(doc(asha(), 'reviews', 'r1')))
    await assertFails(updateDoc(doc(asha(), 'reviews', 'r1'), { approved: true }))
    await assertFails(setDoc(doc(asha(), 'anything', 'x'), { a: 1 }))
  })
})
