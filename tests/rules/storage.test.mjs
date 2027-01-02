// REUSE-CHECKED: storage rules test -> rules.test.mjs tests the database; the file storage is new.

// Tests for storage.rules: who can send, open and delete customers' 3D files.

import { after, before, beforeEach, describe, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc } from 'firebase/firestore'
import { deleteObject, getBytes, listAll, ref, uploadBytes } from 'firebase/storage'

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8')
const RULES = read('storage.rules')
const ADMIN = RULES.match(/token\.email == '([^']+)'/)[1]
let env

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nischay-robotics', firestore: { rules: read('firestore.rules') }, storage: { rules: RULES } })
})
after(() => env.cleanup())
beforeEach(async () => {
  PATH = `prints/asha/NR-270102-${n++}/0.stl`
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'customers', 'asha'), { name: 'Asha' })
    await setDoc(doc(c.firestore(), 'customers', 'ravi'), { name: 'Ravi' })
  })
})

const as = (uid, email = `${uid}@example.com`, ok = true) => env.authenticatedContext(uid, { email, email_verified: ok }).storage()
const stranger = () => env.unauthenticatedContext().storage()
const admin = () => as('boss', ADMIN)
const PLAIN = { contentType: 'application/octet-stream' }
// A new order number for every test: emptying the emulator leaves files in sub-folders behind.
let PATH
let n = 1000
const dirOf = (p) => p.slice(0, p.lastIndexOf('/'))
const send = (s, path = PATH, bytes = 100, meta = PLAIN) => uploadBytes(ref(s, path), new Uint8Array(bytes), meta)

describe('customer files', () => {
  test('the admin is the same person in both rule files', () => {
    if (read('firestore.rules').match(/token\.email == '([^']+)'/)[1] !== ADMIN) throw new Error('two admins')
  })

  test('a customer sends a file, and only they and the admin open it', async () => {
    await assertSucceeds(send(as('asha')))
    await assertSucceeds(getBytes(ref(as('asha'), PATH)))
    await assertSucceeds(getBytes(ref(admin(), PATH)))
    await assertFails(getBytes(ref(as('ravi'), PATH)))
    await assertFails(getBytes(ref(stranger(), PATH)))
    await assertFails(getBytes(ref(as('boss', ADMIN, false), PATH)))
  })

  test('nobody can look through the folders', async () => {
    await send(as('asha'))
    await assertFails(listAll(ref(as('ravi'), 'prints/asha')))
    await assertFails(listAll(ref(stranger(), 'prints')))
  })

  test('not into another folder, not without an account, not when blocked', async () => {
    await assertFails(send(as('ravi')))
    await assertFails(send(stranger()))
    await assertFails(send(as('newcomer'), PATH.replace('asha', 'newcomer')))
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'accounts', 'asha'), { blocked: true }))
    await assertFails(send(as('asha')))
  })

  test('an ordinary admin record does not stop the customer', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'accounts', 'asha'), { blocked: false }))
    await assertSucceeds(send(as('asha')))
  })

  test('only 3D files, only plain bytes, ten names, real order numbers', async () => {
    const dir = dirOf(PATH)
    for (const bad of ['0.exe', '0.html', '0.stl.exe', '10.stl', 'x.stl', '0']) await assertFails(send(as('asha'), `${dir}/${bad}`))
    await assertFails(send(as('asha'), PATH, 100, { contentType: 'text/html' }))
    await assertFails(send(as('asha'), 'prints/asha/anything/0.stl'))
    await assertFails(send(as('asha'), 'other/0.stl'))
    await assertFails(send(as('asha'), PATH, 0))
    await assertSucceeds(send(as('asha'), `${dir}/9.step`))
  })

  test('a file over 100 MB is refused', async () => {
    await assertFails(send(as('asha'), PATH, 100 * 1024 * 1024 + 1))
  })

  test('a sent file cannot be replaced; only the admin deletes', async () => {
    await send(as('asha'))
    await assertFails(send(as('asha')))
    await assertFails(deleteObject(ref(as('asha'), PATH)))
    await assertFails(deleteObject(ref(as('ravi'), PATH)))
    await assertSucceeds(deleteObject(ref(admin(), PATH)))
  })
})
