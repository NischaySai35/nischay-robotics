// REUSE-CHECKED: writeBatch|runTransaction|Bytes -> lib/account/store.ts saves customers and orders; nothing stored files.

/* ============================================================================
   Where customers' 3D files are kept: in our own database, packed and cut into
   pieces, because real file storage needs a paid plan. This is the ONLY file
   that knows it: to move to another store, write these functions again.

     prints/{orderNo}_{i}             which customer, how many pieces
     prints/{orderNo}_{i}/pieces/{n}  the pieces
     fileSpace/all, fileSpace/{uid}   pieces in use, counted by the rules

   Import it DYNAMICALLY only, like lib/firebase.ts. Who may read or write, and
   how much fits, is decided by firestore.rules, never here.
   ========================================================================= */

import { Bytes, collection, doc, getDoc, getDocs, increment, runTransaction, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { getDb } from '@/lib/firebase'
import type { OrderStatus } from '@/lib/account/types'
import { FILE_DAYS, LOST_DAYS } from '@/lib/print/job'
import { PIECE, SPACE, piecesOf, unpackFile } from '@/lib/print/pack'
import type { Packed } from '@/lib/print/pack'

const DAY = 86_400_000
/** One piece may take this long before we say that the internet stopped. */
const PATIENCE = 120_000
const STOPPED = 'The upload stopped. Check your internet and press the button again.'

function db(): Firestore {
  const d = getDb()
  if (!d) throw new Error('The shop is not connected right now. Please message us on WhatsApp.')
  return d
}

const idOf = (orderNo: string, i: number) => `${orderNo}_${i}`
const code = (e: unknown) => (e as { code?: string }).code
const stopped = () => new DOMException('Stopped', 'AbortError')

/** The database waits for the internet without end. This gives up, so the customer is told. */
function patient<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const began = Date.now()
    const end = (then: () => void) => {
      clearInterval(timer)
      signal.removeEventListener('abort', stop)
      then()
    }
    const stop = () => end(() => reject(stopped()))
    const timer = setInterval(() => {
      if (Date.now() - began > (navigator.onLine ? PATIENCE : 4000)) end(() => reject(new Error(STOPPED)))
    }, 1000)
    if (signal.aborted) return stop()
    signal.addEventListener('abort', stop)
    work.then((v) => end(() => resolve(v)), (e) => end(() => reject(code(e) === 'unavailable' ? new Error(STOPPED) : e)))
  })
}

/** Takes the room for one file. Already taken by an earlier try is fine. */
async function reserve(uid: string, orderNo: string, i: number, file: Packed, signal: AbortSignal) {
  const d = db()
  const id = idOf(orderNo, i)
  const pieces = piecesOf(file.bytes.length)
  const mine = doc(d, 'fileSpace', uid)
  const before = await patient(getDoc(doc(d, 'prints', id)), signal)
  if (before.exists()) return
  const b = writeBatch(d)
  b.set(doc(d, 'prints', id), { uid, orderNo, pieces, zipped: file.zipped, createdAt: serverTimestamp() })
  for (const space of [doc(d, 'fileSpace', 'all'), mine]) b.set(space, { pieces: increment(pieces), last: id }, { merge: true })
  try {
    await patient(b.commit(), signal)
  } catch (e) {
    if (code(e) !== 'permission-denied') throw e
    const used = Number((await patient(getDoc(mine), signal)).data()?.pieces ?? 0)
    throw new Error(
      used + pieces > SPACE.customer
        ? 'You already have many files waiting with us. Please send these files on WhatsApp.'
        : 'We have no room for these files right now. Please send them on WhatsApp.',
    )
  }
}

/** Sends one file. Trying again after a stop is safe. */
export async function putFile(uid: string, orderNo: string, i: number, file: Packed, onBytes: (sent: number) => void, signal: AbortSignal): Promise<void> {
  await reserve(uid, orderNo, i, file, signal)
  const at = collection(db(), 'prints', idOf(orderNo, i), 'pieces')
  for (let n = 0; n < piecesOf(file.bytes.length); n++) {
    const end = Math.min(file.bytes.length, (n + 1) * PIECE)
    try {
      await patient(setDoc(doc(at, String(n)), { data: Bytes.fromUint8Array(file.bytes.subarray(n * PIECE, end)) }), signal)
    } catch (e) {
      if (code(e) === 'permission-denied') throw new Error('The file was refused. Please send it on WhatsApp.')
      throw e
    }
    onBytes(end)
  }
}

/* -- Admin only (the rules refuse everyone else) ------------------------------- */

/** Files opened on this visit, so 3D view and download do not load the same file twice. */
const opened = new Map<string, Blob>()

/** The file, or null when it has been deleted or never arrived whole. */
export async function getFile(uid: string, orderNo: string, i: number): Promise<Blob | null> {
  const id = idOf(orderNo, i)
  const kept = opened.get(id)
  if (kept) return kept
  const head = (await getDoc(doc(db(), 'prints', id))).data()
  if (!head || head.uid !== uid) return null
  const parts = await Promise.all(
    Array.from({ length: Number(head.pieces) }, async (_, n) => {
      const data = (await getDoc(doc(db(), 'prints', id, 'pieces', String(n)))).data()?.data as Bytes | undefined
      return data?.toUint8Array()
    }),
  )
  if (parts.some((p) => !p)) return null
  const blob = await unpackFile(parts as Uint8Array[], head.zipped === true)
  opened.set(id, blob)
  for (const old of [...opened.keys()].slice(0, -10)) opened.delete(old)
  return blob
}

const FINISHED: readonly OrderStatus[] = ['delivered', 'cancelled', 'returned']
const millis = (t: unknown) => (t as { toMillis?: () => number } | null)?.toMillis?.() ?? Date.now()

/**
 * Deletes files nobody needs any more: of orders finished FILE_DAYS ago, and
 * files whose order was never placed. The free database cannot do this by
 * itself, so it runs each time the admin page opens. Returns the pieces in use.
 */
export async function tidyFiles(): Promise<number> {
  const d = db()
  let used = 0
  for (const f of (await getDocs(collection(d, 'prints'))).docs) {
    const head = f.data()
    const pieces = Number(head.pieces)
    used += pieces
    // Both records are read again inside: another tab may have done it, or the order may have moved on.
    const gone = await runTransaction(d, async (t) => {
      const [now, order] = [await t.get(f.ref), await t.get(doc(d, 'orders', String(head.orderNo)))]
      if (!now.exists()) return true
      const o = order.data()
      const old = o
        ? FINISHED.includes(o.status as OrderStatus) && Date.now() - millis(o.updatedAt) > FILE_DAYS * DAY
        : Date.now() - millis(head.createdAt) > LOST_DAYS * DAY
      if (!old) return false
      for (let n = 0; n < pieces; n++) t.delete(doc(f.ref, 'pieces', String(n)))
      t.delete(f.ref)
      for (const space of ['all', String(head.uid)]) t.set(doc(d, 'fileSpace', space), { pieces: increment(-pieces) }, { merge: true })
      return true
    })
    if (gone) used -= pieces
  }
  return used
}
