/* Small copies of product pictures, for cards and tiles.
   Made by scripts/thumbs.py, which also writes thumbs.json. The full picture is
   still used in the product gallery. No catalog import on purpose: see renders.ts. */

import made from './thumbs.json' with { type: 'json' }

const list: Readonly<Record<string, string>> = made

/** The small copy of a picture, or the picture itself when there is none. */
export const thumb = (src: string) => {
  const file = src.split('?')[0]
  return list[file] ? `/thumbs${file.replace(/\.\w+$/, '')}.${list[file]}.webp` : src
}
