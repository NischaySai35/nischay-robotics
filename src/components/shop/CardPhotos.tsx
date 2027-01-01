// REUSE-CHECKED: card slideshow|render label -> moved here from ShopParts and KitParts, because the product cards and the kit cards both use them.

import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { cardPhotos, imageAlt } from '@/content/catalog'
import type { CatalogItem } from '@/content/catalog'
import { isRender } from '@/content/renders'
import { thumb } from '@/content/thumbs'
import { useReducedMotion } from '@/hooks/useEnvironment'

/** On every picture that is a 3D render, so nobody takes it for a photo. */
export function RenderTag({ src, className = 'bottom-3 left-3' }: { src: string; className?: string }) {
  if (!isRender(src)) return null
  return (
    <span className={`pointer-events-none absolute z-10 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white ${className}`}>Render</span>
  )
}

/** How long a card holds each photo. */
const CARD_MS = 3200

/** Small stable number from a slug, so neighbouring cards don't all change photo at the same moment. */
const stagger = (slug: string) => [...slug].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) % CARD_MS

/**
 * The card's photo, sliding through the product's first few images like a
 * store listing. Only while the card is on screen and not hovered; a photo
 * is fetched only just before it is shown. Server render = first photo only.
 */
export function CardPhotos({ item }: { item: CatalogItem }) {
  const photos = cardPhotos(item)
  const n = photos.length
  const [i, setI] = useState(0)
  const [reach, setReach] = useState(0)
  const [hover, setHover] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { margin: '-10% 0px -10% 0px' })
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced || !inView || hover || n < 2) return
    let id = 0
    const t = window.setTimeout(() => {
      const next = () => setI((x) => (x + 1) % n)
      next()
      id = window.setInterval(next, CARD_MS)
    }, CARD_MS / 2 + stagger(item.slug))
    return () => {
      window.clearTimeout(t)
      window.clearInterval(id)
    }
  }, [reduced, inView, hover, n, item.slug])

  // Mount the photo after the current one ahead of time so it is loaded when its turn comes.
  useEffect(() => {
    if (inView && !reduced) setReach((r) => Math.max(r, Math.min(i + 1, n - 1)))
  }, [i, inView, reduced, n])

  return (
    <span ref={ref} className="absolute inset-0" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      {photos.slice(0, reach + 1).map((src, k) => (
        <img
          key={src}
          src={thumb(src)}
          alt={k === 0 ? (imageAlt[src] ?? item.name) : ''}
          aria-hidden={k === 0 ? undefined : true}
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 group-hover:scale-105 ${
            k === i ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      <RenderTag src={photos[i]} className="bottom-2 left-3" />
      {n > 1 && (
        <span className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1">
          {photos.map((src, k) => (
            <span key={src} className={`h-1.5 rounded-full shadow-[0_0_4px_rgb(0_0_0/0.55)] transition-all duration-300 ${k === i ? 'w-4 bg-white' : 'w-1.5 bg-white/55'}`} />
          ))}
        </span>
      )}
    </span>
  )
}
