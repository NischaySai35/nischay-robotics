// REUSE-CHECKED: Code.gs|mail test -> new: nothing tested the script that mails customers' files.

// print-mail/Code.gs: who can make it send a mail, to whom, and how often.

import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc } from 'firebase/firestore'
import { host } from './script-host.mjs'

const NO = 'NR-270102-AAAA'
let env
let h
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nischay-robotics', firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8') } })
})
after(() => env.cleanup())
const order = (no, over = {}) =>
  env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'orders', no), { uid: 'asha', email: 'asha@example.com', name: 'Asha', print: '{}', status: 'placed', ...over }))
beforeEach(async () => {
  await env.clearFirestore()
  await order(NO)
  h = host()
})

/** The emulator takes unsigned sign-ins; Google's real database does not. */
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const token = (uid, ok = true) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, user_id: uid, aud: 'demo-nischay-robotics', iss: 'https://securetoken.google.com/demo-nischay-robotics', iat: 1, exp: 4e9, email: `${uid}@example.com`, email_verified: ok, firebase: { sign_in_provider: 'google.com' } })}.`
const zip = (bytes = 100) => {
  const b = Buffer.alloc(bytes)
  b.write('PK')
  return b.toString('base64')
}
const send = (over = {}) => h.post({ orderNo: NO, token: token('asha'), zip: zip(), ...over })

test('the customer sends the files of an own order: one mail, to Nischay only', () => {
  assert.deepEqual(send({ to: 'someone@example.com' }), { ok: true })
  assert.equal(h.mails.length, 1)
  const m = h.mails[0]
  assert.equal(m.to, 'nischay@nischayrobotics.in')
  assert.equal(m.cc ?? m.bcc, undefined)
  assert.ok(m.subject.includes(NO))
  assert.equal(m.replyTo, 'asha@example.com')
  assert.equal(m.attachments[0].name, `${NO}.zip`)
  assert.equal(m.attachments[0].bytes.length, 100)
})

test('refused: another customer, nobody, a made-up order, a broken call', () => {
  for (const over of [{ token: token('ravi') }, { token: 'nonsense' }, { token: '' }, { orderNo: 'NR-270102-ZZZZ' }, { orderNo: '../customers/asha' }, { zip: 5 }, { zip: Buffer.from('not a zip, only words here').toString('base64') }, { zip: '' }]) {
    assert.equal(send(over).ok, false, JSON.stringify(over).slice(0, 80))
  }
  assert.equal(h.post('broken').ok, false)
  assert.equal(h.mails.length, 0)
})

test('refused: shop orders, orders that moved on, files that arrived', async () => {
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'orders', 'NR-270102-SHOQ'), { uid: 'asha', email: 'a', name: 'A', status: 'placed' }))
  await order('NR-270102-CONF', { status: 'confirmed' })
  await order('NR-270102-ARRI', { files: 'arrived' })
  for (const orderNo of ['NR-270102-SHOQ', 'NR-270102-CONF', 'NR-270102-ARRI']) assert.equal(send({ orderNo }).why, 'order')
  assert.equal(h.mails.length, 0)
})

test('the biggest zip passes, a bigger one not', () => {
  assert.equal(send({ zip: zip(14_000_000) }).ok, true)
  assert.equal(send({ zip: zip(14_000_010) }).ok, false)
})

test('only a few mails for one order, one customer, and one day', async () => {
  for (let i = 0; i < 5; i++) assert.equal(send().ok, true)
  assert.equal(send().why, 'many')
  await order('NR-270102-BBBB')
  for (let i = 0; i < 5; i++) assert.equal(send({ orderNo: 'NR-270102-BBBB' }).ok, true)
  await order('NR-270102-CCCC')
  assert.equal(send({ orderNo: 'NR-270102-CCCC' }).why, 'many')
  assert.equal(h.mails.length, 10)
  h.saved.clear()
  h.world.quota = 10
  assert.equal(send().why, 'many')
})
