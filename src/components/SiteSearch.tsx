// REUSE-CHECKED: search|palette|command|filter -> ConfigGallery filters by family only; no site-wide search existed. Modal open/close mirrors WaitlistModal (pauseScroll/resumeScroll).

import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import {
  channels,
  configurations,
  families,
  links,
  pageSections,
  pages,
  products,
  videos,
} from '@/content/site'
import { availabilityLabel, categories, imageAlt, listed, priceText, productPath } from '@/content/catalog'
import { thumb } from '@/content/thumbs'
import { policies } from '@/content/policies'
import { faq, publishedDocs } from '@/content/docs'
import { print, printOpen } from '@/content/print'
import { wires } from '@/content/wires'
import { navigate } from '@/lib/router'
import { hay, matcher, plain } from '@/lib/search'
import type { Hay } from '@/lib/search'
import { pauseScroll, resumeScroll } from '@/lib/scroll'
import { useWaitlist } from '@/lib/waitlistContext'

type Entry = {
  title: string
  /** Where it lives — shown as a chip on the right. */
  group: string
  /** Extra words that should match but aren't shown. */
  keywords?: string
  to?: string
  href?: string
  waitlist?: string
  /** A product: its picture, and its price and availability under the name. */
  image?: string
  detail?: string
}

/** An entry with its words prepared for matching (see lib/search.ts). */
type Indexed = Entry & { inTitle: Hay; inAll: Hay }


/**
 * Everything worth finding, built from site content — so a new product,
 * shape, video or page section is searchable the moment it's added there.
 */
function buildIndex(): Indexed[] {
  const out: Entry[] = [{ title: 'Home', group: 'Page', to: '/' }]

  for (const d of publishedDocs) {
    out.push({ title: d.label, group: d.parent ? d.parent.label : 'Page', keywords: `${d.kicker} ${d.h1} ${d.description}`, to: d.path })
    for (const s of d.sections) {
      if (s.blocks.length) out.push({ title: s.label, group: d.label, to: `${d.path}#${s.id}` })
    }
  }
  for (const x of faq) out.push({ title: x.q, group: 'FAQ', keywords: x.a.replace(/\[|\]\([^)]*\)/g, ''), to: '/faq' })

  for (const p of pages) {
    out.push({ title: p.label, group: 'Page', keywords: `${p.kicker} ${p.blurb}`, to: p.path })
    for (const s of pageSections[p.path]) {
      out.push({ title: s.label, group: p.label, to: `${p.path}#${s.id}` })
    }
  }

  out.push({ title: `${wires.name}: custom wires and plugs`, group: 'Shop', keywords: 'cable connector jst xh ph gh xt30 xt60 servo st3215 so-101 length crimp harness extension lead battery drone', to: wires.path })
  if (printOpen) out.push({ title: '3D printing service', group: 'Shop', keywords: 'print printer fdm stl step 3mf obj pla tpu filament plastic flexible upload price gram prototype custom part bengaluru', to: print.path })

  for (const p of listed) {
    const cost = priceText(p)
    out.push({
      title: p.name,
      group: categories[p.category].label,
      keywords: `buy price cost order shop ${p.brand} ${p.short} ${p.sku} ${cost ?? ''}`,
      to: productPath(p),
      image: p.images[0],
      detail: [cost, availabilityLabel[p.availability]].filter(Boolean).join(' · '),
    })
  }
  for (const p of products) {
    out.push({
      title: `${p.inr ? 'Join waitlist' : 'Get notified'}: ${p.name}`,
      group: 'Action',
      keywords: 'buy order preorder notify',
      waitlist: p.slug,
    })
  }
  for (const p of policies) {
    out.push({ title: p.title, group: 'Policy', keywords: `${p.summary} delivery refund return`, to: `/policies/${p.id}` })
  }

  out.push(
    {
      title: 'Download the Tetrobot app — free',
      group: 'Software',
      keywords: 'windows android phone tablet install app control demo exe apk',
      to: '/software#download',
    },
    { title: 'Join the waitlist', group: 'Action', keywords: 'buy order preorder notify email', waitlist: '' },
  )
  if (links.discord) {
    out.push({ title: 'Join the Discord', group: 'Community', keywords: 'chat server help support', href: links.discord })
  }
  for (const c of channels) {
    out.push({ title: `${c.label} · ${c.handle}`, group: 'Contact', keywords: `${c.note} contact reach`, href: c.href })
  }

  for (const v of videos) {
    out.push({
      title: v.title,
      group: 'Video',
      keywords: `${v.caption} watch youtube`,
      to: v.featured ? '/prototypes#main-demo' : '/prototypes#builds',
    })
  }

  for (const c of configurations) {
    out.push({
      title: c.title,
      group: `Shape · ${families[c.family].label}`,
      keywords: c.note,
      to: '/shapes#gallery',
    })
  }

  return out.map((e) => ({ ...e, inTitle: hay(e.title), inAll: hay(`${e.title} ${e.group} ${e.keywords ?? ''}`) }))
}

/** Shown before anything is typed — the things most people come for. */
const QUICK = [
  'Shop',
  'Tetrobot Kit V1.0 Large',
  'SO-101 Robot Arm Kit — Leader + Follower',
  'R&D pre-orders',
  'Download the Tetrobot app — free',
  'Join the waitlist',
  'Pricing',
  'All configurations',
  'Join the Discord',
]

function search(index: Indexed[], query: string): Entry[] {
  const match = matcher(query)
  if (!match) return QUICK.map((t) => index.find((e) => e.title === t)).filter((e): e is Indexed => !!e)

  const q = plain(query)
  const scored: { e: Entry; score: number }[] = []
  for (const e of index) {
    const fits = match(e.inAll)
    if (!fits) continue
    // First what has the typed words in its own name, then other names and near spellings.
    const title = e.inTitle.text.trim()
    const named = title.startsWith(q) ? 300 : title.includes(q) ? 200 : match(e.inTitle) ? 100 : 0
    // Same fit: a product first, then the thing itself before a question about it.
    const kind = e.group === 'FAQ' || e.group === 'Blog' ? 0 : 'detail' in e && e.detail ? 12 : 5
    scored.push({ e, score: named + fits + kind })
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((s) => s.e)
}

export function SiteSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const index = useMemo(buildIndex, [])
  const join = useWaitlist()
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const results = useMemo(() => search(index, query), [index, query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setCursor(0)
    pauseScroll()
    // After paint, or the focus is lost to the button that opened it.
    const t = window.setTimeout(() => input.current?.focus(), 0)
    return () => {
      window.clearTimeout(t)
      resumeScroll()
    }
  }, [open])

  useEffect(() => setCursor(0), [query])

  if (!open) return null

  const choose = (e: Entry) => {
    onClose()
    if (e.waitlist !== undefined) join(e.waitlist || undefined)
    else if (e.to) navigate(e.to)
    else if (e.href?.startsWith('mailto:')) window.location.href = e.href
    else if (e.href) window.open(e.href, '_blank', 'noopener,noreferrer')
  }

  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') onClose()
    else if (ev.key === 'ArrowDown') {
      ev.preventDefault()
      setCursor((c) => Math.min(c + 1, results.length - 1))
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault()
      setCursor((c) => Math.max(c - 1, 0))
    } else if (ev.key === 'Enter' && results[cursor]) {
      ev.preventDefault()
      choose(results[cursor])
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Search the site"
    >
      <div className="glass-strong bg-void w-full max-w-xl overflow-hidden" onKeyDown={onKey}>
        <div className="relative z-10">
          <div className="border-chalk/10 flex items-center gap-3 border-b px-5 py-4">
            <SearchIcon />
            <input
              ref={input}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search modules, prices, shapes, downloads…"
              className="text-chalk placeholder:text-chalk/40 min-w-0 flex-1 bg-transparent text-[15px] outline-none"
              aria-label="Search"
              aria-controls="site-search-results"
              aria-activedescendant={results[cursor] ? `sr-${cursor}` : undefined}
            />
            <kbd className="text-chalk/40 border-chalk/15 hidden rounded-md border px-1.5 py-0.5 text-[10px] sm:block">
              Esc
            </kbd>
          </div>

          <p className="text-chalk/35 px-5 pt-3 text-[10px] font-semibold tracking-[0.2em] uppercase">
            {query.trim() ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'Popular'}
          </p>
          <ul id="site-search-results" role="listbox" data-lenis-prevent className="max-h-[50vh] overflow-y-auto p-2">
            {results.map((e, i) => (
              <li key={`${e.group}-${e.title}`} id={`sr-${i}`} role="option" aria-selected={i === cursor}>
                <button
                  type="button"
                  onMouseMove={() => setCursor(i)}
                  onClick={() => choose(e)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] transition-colors ${
                    i === cursor ? 'bg-chalk/[0.07] text-chalk' : 'text-chalk/75'
                  }`}
                >
                  {e.detail ? (
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="bg-ink block h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                        {e.image && <img src={thumb(e.image, 's')} alt={imageAlt[e.image] ?? ''} width={44} height={44} loading="lazy" className="h-full w-full object-cover" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{e.title}</span>
                        <span className="text-chalk/60 block truncate text-[12px]">{e.detail}</span>
                      </span>
                    </span>
                  ) : (
                    <span className="min-w-0 truncate">{e.title}</span>
                  )}
                  <span className="text-chalk/40 shrink-0 text-[11px]">
                    {e.group}
                    {e.href && !e.href.startsWith('mailto:') ? ' ↗' : ''}
                  </span>
                </button>
              </li>
            ))}
            {results.length === 0 && (
              <li className="text-chalk/60 px-3 py-6 text-center text-sm leading-relaxed">
                Nothing matches “{query}”. Try “kit”, “servo”, “3D printing” or “download”.
                <br />
                Looking for a part we do not list?{' '}
                <a href={links.whatsapp} target="_blank" rel="noreferrer noopener" className="text-accent font-semibold underline underline-offset-4">
                  Ask us on WhatsApp
                </a>
                .
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}

export function SearchIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-chalk/50 shrink-0">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
      <path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
