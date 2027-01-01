// REUSE-CHECKED: ContentPage|blocks|rich text|contact form|cta band -> PageShell frames a page but takes hand-written children; WaitlistModal is a product signup modal. This renders docs.ts data inside PageShell and reuses submitWaitlist for leads.

import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { AsideCard, Block as ShellBlock, PageShell } from '@/components/PageShell'
import { Link } from '@/components/ui/Link'
import { ArrowIcon, Button, Reveal } from '@/components/ui/primitives'
import { YouTubeThumb } from '@/components/YouTubeThumb'
import { PlayBadge } from '@/components/VideoPlayer'
import { cta, posts, publishedDocs } from '@/content/docs'
import type { Block, Doc } from '@/content/docs'
import { kitContentsText, kitList, rupees, saving, separatePrice } from '@/content/prices'
import { contact } from '@/content/site'
import { seo } from '@/content/site'
import { docJsonLd } from '@/content/structuredData'
import { useJsonLd } from '@/lib/head'
import { navigate, useLocation } from '@/lib/router'
import { useVideoPlayer } from '@/lib/videoContext'
import { LIMITS, submitWaitlist } from '@/lib/waitlist'

/* -- Inline text: [text](/path) and **bold** -------------------------------- */

export function Rich({ text }: { text: string }) {
  const parts: ReactNode[] = []
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    if (m[1]) {
      const href = m[2]
      parts.push(
        href.startsWith('/') ? (
          <Link key={m.index} to={href} className="text-accent font-medium underline-offset-4 hover:underline">
            {m[1]}
          </Link>
        ) : (
          <a key={m.index} href={href} target="_blank" rel="noreferrer noopener" className="text-accent font-medium underline-offset-4 hover:underline">
            {m[1]}
          </a>
        ),
      )
    } else {
      parts.push(
        <strong key={m.index} className="text-chalk font-semibold">
          {m[3]}
        </strong>,
      )
    }
    last = re.lastIndex
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

/* -- Blocks ----------------------------------------------------------------- */

const prose = 'text-chalk/70 max-w-3xl text-[15px] leading-relaxed sm:text-base'

function VideoTile({ id, title, caption }: { id: string; title: string; caption: string }) {
  const play = useVideoPlayer()
  return (
    <figure className="max-w-3xl">
      <button
        type="button"
        onClick={() => play(id, title)}
        aria-label={`Play: ${title}`}
        className="glass group relative block aspect-video w-full overflow-hidden"
      >
        <YouTubeThumb id={id} title={title} className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-80 transition-opacity group-hover:opacity-100" />
        <span className="absolute inset-0 flex items-center justify-center">
          <PlayBadge />
        </span>
      </button>
      <figcaption className="text-chalk/55 mt-3 text-sm">
        <span className="text-chalk font-semibold">{title}.</span> {caption}
      </figcaption>
    </figure>
  )
}

function BlockView({ block }: { block: Block }) {
  if ('p' in block)
    return (
      <p className={prose}>
        <Rich text={block.p} />
      </p>
    )
  if ('ul' in block)
    return (
      <ul className={`${prose} space-y-2.5`}>
        {block.ul.map((item) => (
          <li key={item} className="flex gap-3">
            <span className="bg-gold mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden="true" />
            <span>
              <Rich text={item} />
            </span>
          </li>
        ))}
      </ul>
    )
  if ('steps' in block)
    return (
      <ol className="max-w-3xl space-y-3">
        {block.steps.map((s, i) => (
          <li key={s.title + i} className="glass flex gap-4 p-5">
            <span className="from-sun to-gold text-onbrand relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold">
              {i + 1}
            </span>
            <span className="relative z-10">
              <span className="block font-semibold">{s.title}</span>
              <span className="text-chalk/65 mt-1 block text-[15px] leading-relaxed">
                <Rich text={s.body} />
              </span>
            </span>
          </li>
        ))}
      </ol>
    )
  if ('cards' in block)
    return (
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {block.cards.map((c) => {
          const inner = (
            <>
              {c.src && (
                <span className="relative block aspect-[4/3] overflow-hidden">
                  <img src={c.src} alt={c.alt ?? c.title} loading="lazy" width={1600} height={1200} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </span>
              )}
              <span className="relative z-10 flex flex-1 flex-col p-5">
                <span className="font-display text-lg font-bold">{c.title}</span>
                <span className="text-chalk/60 mt-1.5 text-sm leading-relaxed">{c.body}</span>
                {c.to && (
                  <span className="text-chalk/70 group-hover:text-accent mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold">
                    Open <ArrowIcon />
                  </span>
                )}
              </span>
            </>
          )
          return c.to ? (
            <Link key={c.title} to={c.to} className="glass group flex flex-col overflow-hidden">
              {inner}
            </Link>
          ) : (
            <div key={c.title} className="glass flex flex-col overflow-hidden">
              {inner}
            </div>
          )
        })}
      </div>
    )
  if ('image' in block)
    return (
      <figure className="max-w-3xl">
        <img src={block.image.src} alt={block.image.alt} loading="lazy" width={1600} height={1200} className="glass w-full rounded-2xl object-cover" />
        {block.image.caption && <figcaption className="text-chalk/50 mt-2.5 text-sm">{block.image.caption}</figcaption>}
      </figure>
    )
  if ('video' in block) return <VideoTile {...block.video} />
  if ('qa' in block)
    return (
      <div className="max-w-3xl space-y-3">
        {block.qa.map((x, i) => (
          <details key={x.q} className="glass group p-5" open={i < 3}>
            <summary className="relative z-10 cursor-pointer list-none font-semibold">
              <h3 className="inline text-base sm:text-lg">{x.q}</h3>
            </summary>
            <p className="text-chalk/68 relative z-10 mt-3 text-[15px] leading-relaxed">
              <Rich text={x.a} />
            </p>
          </details>
        ))}
      </div>
    )
  if ('facts' in block)
    return (
      <dl className="glass max-w-3xl divide-y divide-[color:var(--color-chalk)]/10 overflow-hidden">
        {block.facts.map(([k, v]) => (
          <div key={k} className="relative z-10 grid gap-1 px-5 py-3 sm:grid-cols-[180px_1fr]">
            <dt className="text-chalk/45 text-sm">{k}</dt>
            <dd className="text-chalk/80 text-sm font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    )
  if ('kits' in block)
    return (
      <div className="grid gap-5 md:grid-cols-3">
        {kitList.map((k) => (
          <Link key={k.id} to={`/shop/${k.slug}`} className="glass group flex flex-col p-6">
            <span className="relative z-10 flex flex-1 flex-col">
              {k.badge && <span className="bg-gold text-onbrand mb-3 w-fit rounded-full px-2.5 py-1 text-[11px] font-bold">{k.badge}</span>}
              <span className="font-display text-lg font-bold">{k.name}</span>
              <span className="text-gold-grad font-display mt-2 text-3xl font-bold">{rupees(k.price)}</span>
              <span className="text-chalk/60 mt-1 text-[13px]">{rupees(separatePrice(k))} if bought separately</span>
              <span className="text-zest text-[13px] font-bold">You save {rupees(saving(k))}</span>
              <span className="text-chalk/65 mt-4 text-sm leading-relaxed">{kitContentsText(k)}.</span>
              {(k.notIncluded ?? k.madeToOrder) && <span className="mt-3 text-[13px] font-semibold">{k.notIncluded ?? k.madeToOrder}</span>}
              <span className="text-chalk/70 group-hover:text-accent mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold">
                See the {k.size} kit <ArrowIcon />
              </span>
            </span>
          </Link>
        ))}
      </div>
    )
  if ('form' in block) return <ContactForm />
  return null
}

/* -- Contact form ------------------------------------------------------------
   Leads go through the same pipeline as the waitlist (lib/waitlist.ts):
   Firestore `waitlist` collection with product = "demo-request" (read at
   /#/admin), plus the admin email via EmailJS. No confirmation email — that
   template is worded for the waitlist. If both fail, a prefilled email opens. */

const field = 'field block w-full rounded-2xl px-4 py-3 text-sm outline-none transition-colors'
const WHO = ['Robotics workshop company', 'School', 'College / university', 'Maker / student', 'R&D team', 'Event / exhibition', 'Other'] as const
const WANT = ['Book a demo', 'Rent kits for a workshop', 'Buy kits', 'Something else'] as const

function ContactForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [fallback, setFallback] = useState<string | null>(null)

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const get = (k: string) => String(f.get(k) ?? '')
    setState('sending')
    const want = get('want')
    const res = await submitWaitlist(
      {
        name: get('name'),
        email: get('email'),
        product: 'demo-request',
        productName: `Demo / rental request — ${want}`.slice(0, 120),
        organisation: [get('organisation'), get('who')].filter(Boolean).join(' · '),
        country: get('city'),
        quantity: get('quantity'),
        message: [`Wants: ${want}`, `Type: ${get('who')}`, ...(get('phone') ? [`Phone: ${get('phone')}`] : []), '', get('message')].join('\n'),
      },
      { confirm: false },
    )
    if (res.status === 'stored') setState('done')
    else {
      setFallback(res.mailto)
      setState('error')
    }
  }

  if (state === 'done')
    return (
      <div className="glass-strong max-w-3xl p-7" role="status">
        <p className="relative z-10 text-lg font-semibold">Thanks — your request is in.</p>
        <p className="text-chalk/60 relative z-10 mt-2 text-sm">
          It went straight to the founder. Expect a reply at the email you gave, usually within a working day. Anything urgent: {contact.email}.
        </p>
      </div>
    )

  return (
    <form onSubmit={onSubmit} className="glass-strong max-w-3xl p-6 sm:p-8">
      <div className="relative z-10 grid gap-4 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-chalk/60 mb-1.5 block">Your name *</span>
          <input name="name" required maxLength={LIMITS.name} autoComplete="name" className={field} />
        </label>
        <label className="text-sm">
          <span className="text-chalk/60 mb-1.5 block">Email *</span>
          <input name="email" type="email" required maxLength={LIMITS.email} autoComplete="email" className={field} />
        </label>
        <label className="text-sm">
          <span className="text-chalk/60 mb-1.5 block">Organisation</span>
          <input name="organisation" maxLength={100} autoComplete="organization" className={field} />
        </label>
        <label className="text-sm">
          <span className="text-chalk/60 mb-1.5 block">Phone (optional)</span>
          <input name="phone" type="tel" maxLength={20} autoComplete="tel" className={field} />
        </label>
        <label className="text-sm">
          <span className="text-chalk/60 mb-1.5 block">You are</span>
          <select name="who" className={field} defaultValue={WHO[0]}>
            {WHO.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="text-chalk/60 mb-1.5 block">You want to</span>
          <select name="want" className={field} defaultValue={WANT[0]}>
            {WANT.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="text-chalk/60 mb-1.5 block">City</span>
          <input name="city" maxLength={LIMITS.country} autoComplete="address-level2" className={field} />
        </label>
        <label className="text-sm">
          <span className="text-chalk/60 mb-1.5 block">Kits / students (approx.)</span>
          <input name="quantity" maxLength={LIMITS.quantity} inputMode="numeric" className={field} />
        </label>
        <label className="text-sm sm:col-span-2">
          <span className="text-chalk/60 mb-1.5 block">Tell us about the workshop, lab or event</span>
          <textarea name="message" rows={4} maxLength={1800} className={field} />
        </label>
      </div>
      <div className="relative z-10 mt-6 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={state === 'sending'}
          className="from-sun via-gold to-ember text-onbrand rounded-full bg-gradient-to-br px-6 py-3 text-sm font-semibold disabled:opacity-60"
        >
          {state === 'sending' ? 'Sending…' : 'Send request'}
        </button>
        <span className="text-chalk/45 text-xs">Or email {contact.email}</span>
      </div>
      {state === 'error' && fallback && (
        <p className="text-chalk/70 relative z-10 mt-4 text-sm" role="alert">
          That didn’t go through. <a className="text-accent underline" href={fallback}>Send it by email instead</a>.
        </p>
      )}
    </form>
  )
}

/* -- CTA on every page ------------------------------------------------------ */

export function CtaBand() {
  const { path } = useLocation()
  if (path === '/contact') return null
  return (
    <section aria-label={cta.title} className="relative z-10 px-5 pb-10 sm:px-8">
      <div className="glass-strong mx-auto flex max-w-6xl flex-col items-start gap-6 p-8 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative z-10 max-w-2xl">
          <p className="font-display text-2xl font-bold sm:text-3xl">{cta.title}</p>
          <p className="text-chalk/60 mt-3 text-sm leading-relaxed sm:text-base">{cta.body}</p>
        </div>
        <div className="relative z-10 flex flex-wrap gap-3">
          <Link to={cta.to} className="from-sun via-gold to-ember text-onbrand rounded-full bg-gradient-to-br px-6 py-3 text-sm font-semibold">
            {cta.button}
          </Link>
          <Link to={`${cta.to}#form`} className="glass-soft text-chalk !rounded-full px-6 py-3 text-sm font-semibold">
            {cta.secondary}
          </Link>
        </div>
      </div>
    </section>
  )
}

/* -- The page ---------------------------------------------------------------- */

const ORDER = ['/tetrobot', '/how-it-works', '/build', '/use-cases', '/faq', '/about', '/blog', '/contact']

function pagerFor(d: Doc) {
  // Guides and posts page within their parent's children; top pages in ORDER.
  const siblings = d.parent
    ? publishedDocs.filter((x) => x.parent?.path === d.parent?.path)
    : ORDER.map((p) => publishedDocs.find((x) => x.path === p)!).filter(Boolean)
  const i = siblings.findIndex((x) => x.path === d.path)
  const link = (x?: Doc) => (x ? { path: x.path, label: x.label } : null)
  return {
    prev: link(siblings[i - 1]) ?? (d.parent ? { path: d.parent.path, label: d.parent.label } : null),
    next: link(siblings[i + 1]),
  }
}

export function ContentPage({ doc }: { doc: Doc }) {
  const { hash } = useLocation()

  // Old links to the software download (/tetrobot#download) now live on /software.
  useEffect(() => {
    if (doc.path === '/tetrobot' && hash === '#download') navigate('/software#download', { replace: true })
  }, [doc.path, hash])

  const ld = docJsonLd(doc, seo.url)
  // One hook per possible block id: stable order, absent ones removed.
  useJsonLd('ld-breadcrumb', ld['ld-breadcrumb'] ?? null)
  useJsonLd('ld-product', ld['ld-product'] ?? null)
  useJsonLd('ld-faq', ld['ld-faq'] ?? null)
  useJsonLd('ld-person', ld['ld-person'] ?? null)
  useJsonLd('ld-howto', ld['ld-howto'] ?? null)
  useJsonLd('ld-article', ld['ld-article'] ?? null)

  const sections = doc.path === '/blog' ? [{ id: 'posts', label: 'Posts' }] : doc.sections.map(({ id, label }) => ({ id, label }))

  return (
    <PageShell
      page={{ path: doc.path, label: doc.label, kicker: doc.kicker, blurb: doc.description }}
      meta={{ title: doc.title, description: doc.description, image: doc.image }}
      crumbs={doc.parent ? [doc.parent] : undefined}
      pager={pagerFor(doc)}
      title={doc.h1}
      lead={doc.lead}
      sections={sections}
      hero={
        doc.date ? (
          <p className="text-chalk/45 mt-4 text-sm">
            By <Link to="/about" className="hover:text-accent">Nischay Sai D R</Link> ·{' '}
            <time dateTime={doc.date}>
              {new Date(doc.date + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
            </time>
          </p>
        ) : null
      }
      aside={
        doc.kind === 'contact' ? undefined : (
          <AsideCard title={cta.title} body="Rent per workshop or buy. Tell us what you need.">
            <Button href={cta.to} variant="primary" className="!py-2.5 !text-[13px]">
              {cta.button}
            </Button>
          </AsideCard>
        )
      }
    >
      {doc.path === '/blog' ? (
        <ShellBlock id="posts">
          <div className="grid gap-5 sm:grid-cols-2">
            {posts.map((p) => (
              <Link key={p.path} to={p.path} className="glass group flex flex-col overflow-hidden">
                <span className="relative block aspect-[16/9] overflow-hidden">
                  <img src={p.image} alt={p.imageAlt} loading="lazy" width={1600} height={1200} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </span>
                <span className="relative z-10 flex flex-1 flex-col p-6">
                  <time dateTime={p.date} className="text-chalk/40 text-xs">{p.date}</time>
                  <span className="font-display mt-2 text-xl font-bold">{p.h1}</span>
                  <span className="text-chalk/60 mt-2 text-sm leading-relaxed">{p.description}</span>
                  <span className="text-chalk/70 group-hover:text-accent mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold">
                    Read <ArrowIcon />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </ShellBlock>
      ) : (
        doc.sections.map((s) => (
          <ShellBlock key={s.id} id={s.id} title={s.label}>
            <Reveal>
              <div className="space-y-6">
                {s.blocks.map((b, i) => (
                  <BlockView key={i} block={b} />
                ))}
              </div>
            </Reveal>
          </ShellBlock>
        ))
      )}
    </PageShell>
  )
}
