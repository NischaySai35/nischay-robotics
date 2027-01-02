// REUSE-CHECKED: gzip|CompressionStream|chunk -> nothing on the site packed files; lib/print/files.ts stores what this makes.

/* Makes a 3D file small for sending, and back again. The browser does the work; no Firebase code here. */

import { PRINT_LIMITS } from '@/content/print'

/** The database takes at most 1 MB in one record, so a file is stored in pieces. Same number in firestore.rules. */
export const PIECE = 450_000
/** Same numbers in firestore.rules, except `order`, which only keeps one order reasonable. */
export const SPACE = {
  /** Pieces one order may fill: 20 MB. */
  order: 44,
  /** Pieces one customer may have waiting with us: 40 MB. */
  customer: 88,
  /** Pieces in all: 540 MB of the 1 GB the free database has. The rest stays free for orders and customers. */
  all: 1200,
} as const

export const ORDER_MB = Math.round((SPACE.order * PIECE) / 1e6)
export const megabytes = (pieces: number) => Math.round((pieces * PIECE) / 1e6)
export const piecesOf = (bytes: number) => Math.ceil(bytes / PIECE)

export type Packed = { bytes: Uint8Array; zipped: boolean }

export async function packFile(file: Blob): Promise<Packed> {
  // Older phones cannot compress. The file goes as it is.
  if (typeof CompressionStream === 'undefined') return { bytes: new Uint8Array(await file.arrayBuffer()), zipped: false }
  return { bytes: new Uint8Array(await new Response(file.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()), zipped: true }
}

/** Stops when the file grows past what the website accepts: a small packed file can hide an endless one. */
export async function unpackFile(parts: readonly Uint8Array[], zipped: boolean): Promise<Blob> {
  const packed = new Blob([...parts] as BlobPart[])
  if (!zipped) return packed
  const reader = packed.stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  const out: BlobPart[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return new Blob(out)
    size += value.byteLength
    if (size > PRINT_LIMITS.fileMb * 1e6) {
      void reader.cancel()
      throw new Error('This file is bigger than the website accepts.')
    }
    out.push(value as BlobPart)
  }
}
