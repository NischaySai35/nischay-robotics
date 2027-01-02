/* Lighter copies of the pictures, in three sizes, so a phone never loads more than it can show.
   Made by scripts/thumbs.py, which also writes thumbs.json:
     s 240 px  the little squares under a gallery
     m 800 px  cards and tiles
     x 1200 px the big picture of a gallery on a phone
     l 1600 px the big picture of a gallery or a guide on a computer
   The original file is still what the full-screen view shows. No catalog import on purpose: see renders.ts. */

import made from './thumbs.json' with { type: 'json' }

type Size = 's' | 'm' | 'x' | 'l'
/** `t`: a piece of the original's hash. `s`, `m`, `x`, `l`: the width in px of each copy that exists. */
type Copies = { t: string } & Partial<Record<Size, number>>

const list: Readonly<Record<string, Copies>> = made

/** The next bigger size, when the asked one does not exist. */
const BIGGER: Record<Size, Size[]> = { s: ['s', 'm', 'x', 'l'], m: ['m', 'x', 'l'], x: ['x', 'l'], l: ['l'] }

const address = (file: string, c: Copies, size: Size) => `/thumbs${file.replace(/\.\w+$/, '')}.${c.t}${size === 'm' ? '' : `.${size}`}.webp`

/** The copy of a picture in this size, or the picture itself when there is none. */
export const thumb = (src: string, size: Size = 'm') => {
  const file = src.split('?')[0]
  const c = list[file]
  const fits = c && BIGGER[size].find((s) => c[s])
  return c && fits ? address(file, c, fits) : src
}

/**
 * For a big picture: `src`, `srcSet` and `sizes` that let the browser take the copy that fits the screen.
 * `sizes` says how wide the picture is shown, for example "(min-width: 1024px) 50vw, 100vw".
 */
export const fitted = (src: string, sizes: string): { src: string; srcSet?: string; sizes?: string } => {
  const file = src.split('?')[0]
  const c = list[file]
  const have = c ? (['m', 'x', 'l'] as const).filter((s) => c[s]) : []
  if (!c || !have.length) return { src }
  const biggest = address(file, c, have[have.length - 1])
  return have.length > 1 ? { src: biggest, srcSet: have.map((s) => `${address(file, c, s)} ${c[s]}w`).join(', '), sizes } : { src: biggest }
}
