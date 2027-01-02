// REUSE-CHECKED: snippet|meta description|truncate|clip -> lib/head.ts and scripts/prerender.ts wrote the description as given, whatever its length; catalog.ts metaDescription only joins sentences. Nothing cut it to what a search result shows.

/** A search result shows about this many characters of a description. */
export const SNIPPET_MAX = 160

/**
 * The page description as a search result can show it: whole sentences while
 * they fit. Nothing is reworded, so it stays as true as the long text. One
 * sentence that is too long on its own is cut at a word, with "…".
 *
 * Used by both places that write the description: lib/head.ts in the browser
 * and scripts/prerender.ts in the built files. They must agree.
 */
export function snippet(text: string, max = SNIPPET_MAX): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  // A sentence ends at . ! or ? followed by a space and a capital, a digit or ₹. "V1.0 Kit" and "7.4V" stay whole.
  const sentences = clean.split(/(?<=[.!?])\s+(?=[A-Z0-9₹])/)
  let out = ''
  for (const s of sentences) {
    const next = out ? `${out} ${s}` : s
    if (next.length > max) break
    out = next
  }
  if (out) return out
  const cut = clean.slice(0, max - 1)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:—-]+$/, '')}…`
}
