// REUSE-CHECKED: recently viewed|share|copy link|back to top -> none existed. "More: <category>" on the product page lists the same category, not what this visitor opened. The list lives only in this browser (localStorage), nothing is sent anywhere.

import { useEffect, useState } from 'react'
import { Link } from '@/components/ui/Link'
import { availabilityLabel, imageAlt, listed, priceText, productPath } from '@/content/catalog'
import type { CatalogItem } from '@/content/catalog'
import { thumb } from '@/content/thumbs'
import { seo } from '@/content/site'
import { scrollToTop } from '@/lib/scroll'

const KEY = 'nr-seen'
const KEEP = 8

const read = (): string[] => {
  try {
    const list: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return [] // private window, or storage switched off
  }
}

/** Remember that this product was opened, newest first. */
export function useSeen(slug: string) {
  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify([slug, ...read().filter((s) => s !== slug)].slice(0, KEEP)))
    } catch {
      /* nothing to keep it in */
    }
  }, [slug])
}

/**
 * The products this visitor opened before, as a short row of small links.
 * Empty on the server and on a first visit, so it shows only after the page is in the browser.
 */
export function RecentlyViewed({ not, className = '' }: { not?: string; className?: string }) {
  const [items, setItems] = useState<CatalogItem[]>([])
  useEffect(() => {
    setItems(
      read()
        .filter((s) => s !== not)
        .flatMap((s) => listed.find((p) => p.slug === s) ?? [])
        .slice(0, 4),
    )
  }, [not])
  if (items.length === 0) return null
  return (
    <section className={className} aria-labelledby="seen-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="seen-title" className="flex items-center gap-3 text-xl sm:text-2xl">
          <span className="bg-gold h-5 w-1 rounded-full" />
          You looked at
        </h2>
        <button
          type="button"
          onClick={() => {
            try {
              window.localStorage.removeItem(KEY)
            } catch {
              /* nothing was kept */
            }
            setItems([])
          }}
          className="text-chalk/60 hover:text-accent min-h-8 text-[13px] font-semibold underline underline-offset-4"
        >
          Clear this list
        </button>
      </div>
      <p className="text-chalk/55 mt-1 text-[12px]">Kept only in this browser.</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((p) => (
          <li key={p.slug}>
            <Link to={productPath(p)} className="glass-soft group flex h-full items-center gap-3 p-2.5">
              <span className="bg-ink relative z-10 block h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                {p.images[0] && <img src={thumb(p.images[0], 's')} alt={imageAlt[p.images[0]] ?? ''} loading="lazy" width={64} height={64} className="h-full w-full object-cover" />}
              </span>
              <span className="relative z-10 min-w-0">
                <span className="group-hover:text-accent line-clamp-2 text-[13px] leading-snug font-semibold transition-colors">{p.name}</span>
                <span className="text-chalk/60 mt-0.5 block text-[12px]">{priceText(p) ?? availabilityLabel[p.availability]}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Send this page to someone: the phone's own share sheet where there is one, otherwise the link is copied. */
export function ShareButton({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 2500)
    return () => window.clearTimeout(t)
  }, [copied])
  const share = async () => {
    const url = `${seo.url}${path}`
    try {
      // Phones and tablets have a share sheet. On a computer a copied link is what people want.
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) await navigator.share({ title, url })
      else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
      }
    } catch {
      /* closed the share sheet, or copying is not allowed here */
    }
  }
  return (
    <button type="button" onClick={share} className="text-chalk/60 hover:text-accent inline-flex min-h-8 items-center gap-1.5 text-[13px] font-semibold transition-colors">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="3.5" r="2" />
        <circle cx="4" cy="8" r="2" />
        <circle cx="12" cy="12.5" r="2" />
        <path d="M5.8 7l4.4-2.5M5.8 9l4.4 2.5" />
      </svg>
      <span aria-live="polite">{copied ? 'Link copied' : 'Share'}</span>
    </button>
  )
}

/** After two screens of scrolling, one tap goes back to the top. Sits above the phone's order bar. */
export function BackToTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const check = () => setShow(window.scrollY > window.innerHeight * 2)
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [])
  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to the top"
      tabIndex={show ? 0 : -1}
      className={`bg-ink border-chalk/15 text-chalk hover:border-gold fixed right-4 bottom-24 z-30 flex h-11 w-11 items-center justify-center rounded-full border shadow-lg transition-[opacity,transform] duration-300 lg:right-6 lg:bottom-6 ${
        show ? 'opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3.5 10L8 5.5 12.5 10" />
      </svg>
    </button>
  )
}
