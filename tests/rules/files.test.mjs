// REUSE-CHECKED: assertFails|emulator -> rules.test.mjs tests customers and orders; the stored 3D files are new.

// Who can send, open and delete customers' 3D files, and that the free space can never run over.

import { after, before, beforeEach, describe, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { Bytes, collection, deleteDoc, doc, getDoc, getDocs, increment, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'

const RULES = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
const ADMIN = RULES.match(/token\.email == '([^']+)'/)[1]
let env
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nischay-robotics', firestore: { rules: RULES } })
})
after(() => env.cleanup())
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()))
beforeEach(async () => {
  await env.clearFirestore()
  await seed(async (d) => {
    for (const uid of ['asha', 'ravi']) await setDoc(doc(d, 'customers', uid), { name: uid })
  })
})

const as = (uid, email = `${uid}@example.com`, ok = true) => env.authenticatedContext(uid, { email, email_verified: ok }).firestore()
const admin = () => as('boss', ADMIN)
const stranger = () => env.unauthenticatedContext().firestore()
const NO = 'NR-270102-AAAA'
const ID = `${NO}_0`

/** The website's own write: the record and both counters together. */
function take(db, uid, { id = ID, pieces = 2, over = {}, all = {}, mine = {}, skip = '' } = {}) {
  const b = writeBatch(db)
  b.set(doc(db, 'prints', id), { uid, orderNo: id.split('_')[0], pieces, zipped: true, createdAt: serverTimestamp(), ...over })
  if (skip !== 'all') b.set(doc(db, 'fileSpace', 'all'), { pieces: increment(pieces), last: id, ...all }, { merge: true })
  if (skip !== 'mine') b.set(doc(db, 'fileSpace', uid), { pieces: increment(pieces), last: id, ...mine }, { merge: true })
  return b.commit()
}
const piece = (db, n, bytes = 100, id = ID) => setDoc(doc(db, 'prints', id, 'pieces', String(n)), { data: Bytes.fromUint8Array(new Uint8Array(bytes)) })

describe('customer files', () => {
  test('a customer sends a file, only the admin opens it', async () => {
    await assertSucceeds(getDoc(doc(as('asha'), 'prints', ID)))
    await assertSucceeds(take(as('asha'), 'asha'))
    await assertSucceeds(piece(as('asha'), 0, 450000))
    await assertSucceeds(piece(as('asha'), 1))
    await assertSucceeds(piece(as('asha'), 1))
    await assertSucceeds(getDoc(doc(admin(), 'prints', ID, 'pieces', '0')))
    await assertSucceeds(getDocs(collection(admin(), 'prints')))
    for (const db of [as('asha'), as('ravi'), stranger(), as('boss', ADMIN, false)]) {
      await assertFails(getDoc(doc(db, 'prints', ID, 'pieces', '0')))
      await assertFails(getDocs(collection(db, 'prints', ID, 'pieces')))
      await assertFails(getDocs(collection(db, 'prints')))
    }
    await assertSucceeds(getDoc(doc(as('asha'), 'prints', ID)))
    await assertFails(getDoc(doc(as('ravi'), 'prints', ID)))
    await assertSucceeds(getDoc(doc(as('asha'), 'fileSpace', 'asha')))
    await assertFails(getDoc(doc(as('asha'), 'fileSpace', 'all')))
  })

  test('a second file adds to the count', async () => {
    await assertSucceeds(take(as('asha'), 'asha'))
    await assertSucceeds(take(as('asha'), 'asha', { id: `${NO}_1`, pieces: 3 }))
    await assertSucceeds(take(as('ravi'), 'ravi', { id: 'NR-270102-BBBB_0', pieces: 4 }))
    const d = (await getDoc(doc(admin(), 'fileSpace', 'all'))).data()
    if (d.pieces !== 9) throw new Error(`counted ${d.pieces}`)
  })

  test('pieces: not too big, not too many, nothing else, not by others', async () => {
    await take(as('asha'), 'asha')
    await assertFails(piece(as('asha'), 0, 450001))
    await assertFails(piece(as('asha'), 2))
    await assertFails(piece(as('asha'), '01'))
    await assertFails(piece(as('asha'), 'x'))
    await assertFails(piece(as('ravi'), 0))
    await assertFails(piece(stranger(), 0))
    await assertFails(setDoc(doc(as('asha'), 'prints', ID, 'pieces', '0'), { data: 'text' }))
    await assertFails(setDoc(doc(as('asha'), 'prints', ID, 'pieces', '0'), { data: Bytes.fromUint8Array(new Uint8Array(5)), more: 1 }))
    await assertFails(piece(as('asha'), 0, 100, 'NR-270102-CCCC_0'))
  })

  test('the room must be counted rightly', async () => {
    await assertFails(take(as('asha'), 'asha', { skip: 'all' }))
    await assertFails(take(as('asha'), 'asha', { skip: 'mine' }))
    await assertFails(take(as('asha'), 'asha', { all: { pieces: 1 } }))
    await assertFails(take(as('asha'), 'asha', { mine: { pieces: 0 } }))
    await assertSucceeds(take(as('asha'), 'asha'))
    await assertFails(take(as('asha'), 'asha'))
    for (const space of ['all', 'asha']) {
      await assertFails(updateDoc(doc(as('asha'), 'fileSpace', space), { pieces: 0 }))
      await assertFails(updateDoc(doc(as('asha'), 'fileSpace', space), { pieces: increment(-2), last: ID }))
      await assertFails(deleteDoc(doc(as('asha'), 'fileSpace', space)))
    }
    await assertFails(setDoc(doc(as('asha'), 'fileSpace', 'ravi'), { pieces: 88, last: ID }))
  })

  test('full means full: for one file, one customer, and everybody', async () => {
    await assertFails(take(as('asha'), 'asha', { pieces: 45 }))
    await assertSucceeds(take(as('asha'), 'asha', { pieces: 44 }))
    await assertSucceeds(take(as('asha'), 'asha', { id: `${NO}_1`, pieces: 44 }))
    await assertFails(take(as('asha'), 'asha', { id: `${NO}_2`, pieces: 1 }))
    await seed((d) => setDoc(doc(d, 'fileSpace', 'all'), { pieces: 1199, last: ID }))
    await assertFails(take(as('ravi'), 'ravi', { id: 'NR-270102-BBBB_0', pieces: 2 }))
    await assertSucceeds(take(as('ravi'), 'ravi', { id: 'NR-270102-BBBB_0', pieces: 1 }))
  })

  test('not for another person, without an account, blocked, or with a strange name', async () => {
    await assertFails(take(as('ravi'), 'asha'))
    await assertFails(take(as('new'), 'new'))
    await assertFails(take(as('asha', 'asha@example.com', false), 'asha'))
    await assertFails(take(as('asha'), 'asha', { id: 'NR-270102-AAAA_10' }))
    await assertFails(take(as('asha'), 'asha', { over: { orderNo: 'NR-270102-BBBB' } }))
    await assertFails(take(as('asha'), 'asha', { over: { extra: 1 } }))
    await seed((d) => setDoc(doc(d, 'accounts', 'asha'), { blocked: true }))
    await assertFails(take(as('asha'), 'asha'))
  })

  test('after the order is placed the files are fixed', async () => {
    await take(as('asha'), 'asha')
    await piece(as('asha'), 0)
    await seed((d) => setDoc(doc(d, 'orders', NO), { uid: 'asha' }))
    await assertFails(piece(as('asha'), 0))
    await assertFails(take(as('asha'), 'asha', { id: `${NO}_1` }))
    await assertFails(take(as('ravi'), 'ravi', { id: `${NO}_1` }))
  })

  test('only the admin deletes, and the room is free again', async () => {
    await take(as('asha'), 'asha')
    await piece(as('asha'), 0)
    await assertFails(deleteDoc(doc(as('asha'), 'prints', ID, 'pieces', '0')))
    await assertFails(deleteDoc(doc(as('asha'), 'prints', ID)))
    const d = admin()
    const w = writeBatch(d)
    for (const n of ['0', '1']) w.delete(doc(d, 'prints', ID, 'pieces', n))
    w.delete(doc(d, 'prints', ID))
    for (const s of ['all', 'asha']) w.set(doc(d, 'fileSpace', s), { pieces: increment(-2) }, { merge: true })
    await assertSucceeds(w.commit())
    await assertSucceeds(take(as('asha'), 'asha', { pieces: 44 }))
  })
})
