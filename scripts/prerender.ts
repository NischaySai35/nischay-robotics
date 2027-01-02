// REUSE-CHECKED: prerender|sitemap|feed|build plugin -> vite.config.ts had only react + tailwind plugins and public/sitemap.xml was hand-written; nothing generated per-page HTML.

/* ============================================================================
   Build step: one real HTML file per page — head AND body — plus
   sitemap.xml, the Google Merchant Center feed, /llms.txt and /llms-full.txt.

   BODY: every route is rendered with React on the server (src/entry-server.tsx
   through a Vite SSR loader), so the full page text is in the raw HTML for
   crawlers that never run JavaScript (GPTBot, ClaudeBot, PerplexityBot …).
   In the browser main.tsx mounts over it and the app runs as before.

   The site is a single-page app, so without this every URL would serve the
   same index.html with the home page's title. After `vite build` this writes
   dist/shop.html, dist/shop/<slug>.html, dist/policies/<id>.html … each with
   its own <title>, description, canonical URL, social image and Google
   product data (price, stock, shipping, returns, star rating). The app still
   boots the same way; only the <head> differs.

   Netlify and Firebase both serve /shop/x from shop/x.html before falling
   back to the SPA rewrite (Firebase needs "cleanUrls": true — set).

   Approved reviews are read from Firestore's public REST API at build time,
   so ratings are baked in. If that fails (no network, no config) the build
   carries on without ratings — it never fails because of reviews.
   ========================================================================= */

import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'
import madeShare from '../src/content/share.json' with { type: 'json' }
import madeThumbs from '../src/content/thumbs.json' with { type: 'json' }
import { shareFacts } from '../src/content/prices.ts'
import { createServer, loadEnv } from 'vite'
import { SHOP_DESCRIPTION, availabilityLabel, backorderLine, categories, isShoppable, listed, metaDescription, priceText, productTitle, store } from '../src/content/catalog.ts'
import type { CatalogItem } from '../src/content/catalog.ts'
import { ROVER_PATH } from '../src/content/drafts.ts'
import { docToText, facts, faq, plain, posts, publishedDocs, social } from '../src/content/docs.ts'
import { policies, policyDescription } from '../src/content/policies.ts'
import { snippet } from '../src/lib/snippet.ts'
import { ACCOUNTS_LIVE } from '../src/content/switches.ts'
import { keepOldAssets } from './keep-assets.ts'
import { SHOP_TITLE_TEXT, contact, pageDescription, pageTitle, pages, seo } from '../src/content/site.ts'
import { print, printFaq } from '../src/content/print.ts'
import { wires } from '../src/content/wires.ts'
import {
  breadcrumbJsonLd,
  docJsonLd,
  faqJsonLd,
  organizationJsonLd,
  productJsonLd,
  shippingFeeFor,
  websiteJsonLd,
} from '../src/content/structuredData.ts'
import type { ReviewSummary } from '../src/content/structuredData.ts'

type Route = {
  path: string
  title: string
  description: string
  image?: string
  imageAlt?: string
  /** The image is a 1200×630 share card, like the site's own. */
  card?: boolean
  jsonLd?: Record<string, object>
  priority: number
  ogType?: 'website' | 'article' | 'product'
  noindex?: boolean
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/* -- Reviews from Firestore (public, approved only) ------------------------ */

type FsValue = { stringValue?: string; integerValue?: string; timestampValue?: string; booleanValue?: boolean }

async function fetchSummaries(projectId?: string, apiKey?: string): Promise<Map<string, ReviewSummary>> {
  const out = new Map<string, ReviewSummary>()
  if (!projectId || !apiKey) return out
  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'reviews' }],
            where: { fieldFilter: { field: { fieldPath: 'approved' }, op: 'EQUAL', value: { booleanValue: true } } },
          },
        }),
        signal: AbortSignal.timeout(8000),
      },
    )
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const rows = (await res.json()) as { document?: { fields: Record<string, FsValue> } }[]
    const groups = new Map<string, ReviewSummary['reviews'][number][]>()
    for (const row of rows) {
      const f = row.document?.fields
      if (!f) continue
      const slug = f.product?.stringValue ?? ''
      const review = {
        name: f.name?.stringValue ?? '',
        rating: Number(f.rating?.integerValue ?? 0),
        text: f.text?.stringValue ?? '',
        date: (f.createdAt?.timestampValue ?? '').slice(0, 10),
      }
      groups.set(slug, [...(groups.get(slug) ?? []), review])
    }
    for (const [slug, list] of groups) {
      list.sort((a, b) => b.date.localeCompare(a.date))
      out.set(slug, {
        count: list.length,
        average: list.reduce((s, r) => s + r.rating, 0) / list.length,
        reviews: list,
      })
    }
    console.log(`[prerender] ${rows.filter((r) => r.document).length} approved reviews baked in`)
  } catch (err) {
    console.warn(`[prerender] reviews skipped (${err instanceof Error ? err.message : err})`)
  }
  return out
}

/* -- Routes ---------------------------------------------------------------- */

function routes(summaries: Map<string, ReviewSummary>): Route[] {
  const list: Route[] = []

  for (const p of pages) {
    if (p.path === '/shop') continue
    list.push({
      path: p.path,
      title: pageTitle(p),
      description: pageDescription(p),
      priority: 0.6,
      jsonLd: { 'ld-breadcrumb': breadcrumbJsonLd(seo.url, [{ name: 'Home', path: '/' }, { name: p.label, path: p.path }]) },
    })
  }

  // Content pages: TETROBOT, how it works, build guides, FAQ, about, blog …
  const PRIORITY: Record<string, number> = { '/tetrobot': 1, '/faq': 0.9, '/how-it-works': 0.9, '/build': 0.8, '/use-cases': 0.8, '/about': 0.8, '/contact': 0.8 }
  for (const d of publishedDocs) {
    list.push({
      path: d.path,
      title: d.title,
      description: d.description,
      image: d.image,
      imageAlt: d.imageAlt,
      priority: PRIORITY[d.path] ?? 0.7,
      ogType: d.kind === 'article' ? 'article' : d.kind === 'product' ? 'product' : 'website',
      jsonLd: docJsonLd(d, seo.url),
    })
  }

  list.push({
    path: '/shop',
    title: SHOP_TITLE_TEXT,
    description: SHOP_DESCRIPTION,
    priority: 0.9,
    jsonLd: { 'ld-breadcrumb': breadcrumbJsonLd(seo.url, [{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }]) },
  })

  list.push({
    path: wires.path,
    title: wires.title,
    description: wires.description,
    priority: 0.8,
    jsonLd: { 'ld-breadcrumb': breadcrumbJsonLd(seo.url, [{ name: 'Home', path: '/' }, { name: wires.name, path: wires.path }]) },
  })

  if (print.live)
    list.push({
      path: print.path,
      title: print.title,
      description: print.description,
      priority: 0.8,
      jsonLd: {
        'ld-breadcrumb': breadcrumbJsonLd(seo.url, [{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }, { name: print.name, path: print.path }]),
        'ld-faq': faqJsonLd(printFaq),
      },
    })

  for (const p of listed) {
    const product = productJsonLd(p, seo.url, summaries.get(p.slug))
    list.push({
      path: `/shop/${p.slug}`,
      title: productTitle(p),
      description: metaDescription(p),
      image: p.shareImage ?? p.images[0],
      imageAlt: p.name,
      card: Boolean(p.shareImage),
      priority: 0.8,
      ogType: 'product',
      jsonLd: {
        ...(product && { 'ld-product': product }),
        'ld-breadcrumb': breadcrumbJsonLd(seo.url, [
          { name: 'Home', path: '/' },
          { name: 'Shop', path: '/shop' },
          { name: p.name, path: `/shop/${p.slug}` },
        ]),
      },
    })
  }

  for (const p of policies) {
    list.push({
      path: `/policies/${p.id}`,
      title: `${p.title} — Nischay Robotics`,
      description: policyDescription(p),
      priority: 0.3,
    })
  }

  return list
}

/* -- HTML ------------------------------------------------------------------ */

function setMeta(html: string, attr: 'name' | 'property', key: string, value: string) {
  const re = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`)
  const tag = `<meta ${attr}="${key}" content="${esc(value)}" />`
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `    ${tag}\n  </head>`)
}

/** Organization + WebSite on every page; Google ties the rest to them by @id. */
const GLOBAL_LD = { 'ld-org': organizationJsonLd(seo.url), 'ld-website': websiteJsonLd(seo.url) }

function render(base: string, r: Route, body = '') {
  const url = seo.url + (r.path === '/' ? '/' : r.path)
  let html = base.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(r.title)}</title>`)
  const short = snippet(r.description)
  html = setMeta(html, 'name', 'description', short)
  html = setMeta(html, 'property', 'og:title', r.title)
  html = setMeta(html, 'property', 'og:description', short)
  html = setMeta(html, 'property', 'og:url', url)
  html = setMeta(html, 'property', 'og:type', r.ogType ?? 'website')
  html = setMeta(html, 'name', 'twitter:title', r.title)
  html = setMeta(html, 'name', 'twitter:description', short)
  if (r.noindex) html = setMeta(html, 'name', 'robots', 'noindex, follow')
  if (r.image) {
    html = setMeta(html, 'property', 'og:image', seo.url + r.image)
    html = setMeta(html, 'name', 'twitter:image', seo.url + r.image)
    if (r.imageAlt) html = setMeta(html, 'property', 'og:image:alt', r.imageAlt)
    // The share cards are 1200×630; product photos aren't, so drop the fixed size.
    if (!r.card) html = html.replace(/\s*<meta property="og:image:(width|height)" content="\d+" \/>/g, '')
  }
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, r.noindex ? '' : `<link rel="canonical" href="${url}" />`)
  html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`)
  for (const [id, data] of Object.entries({ ...GLOBAL_LD, ...(r.jsonLd ?? {}) })) {
    // "<" escaped so a product description can never close the script tag.
    const json = JSON.stringify(data).replace(/</g, '\\u003c')
    html = html.replace('</head>', `    <script type="application/ld+json" id="${id}">${json}</script>\n  </head>`)
  }
  return html
}

/* -- Sitemap & Merchant feed ---------------------------------------------- */

/* <lastmod> is the date a page's content last changed, not the build date.
   Each build hashes what a page says (its <main>, title, description and
   JSON-LD) and keeps { hash, date } per path in scripts/lastmod.json, which is
   committed. The date moves only when the hash does. A local build updates the
   file; commit it with the content change so Netlify builds agree. */
type LastmodEntry = { hash: string; date: string }
const LASTMOD_FILE = new URL('./lastmod.json', import.meta.url)

async function readLastmod(): Promise<Record<string, LastmodEntry>> {
  try {
    return JSON.parse(await readFile(LASTMOD_FILE, 'utf8')) as Record<string, LastmodEntry>
  } catch {
    return {}
  }
}

function contentHash(r: Route, body: string) {
  const main = body.match(/<main[\s\S]*<\/main>/)?.[0] ?? body
  return createHash('sha256')
    .update(JSON.stringify([r.title, r.description, r.jsonLd ?? null, main]))
    .digest('hex')
    .slice(0, 16)
}

function sitemap(list: Route[], lastmod: Record<string, LastmodEntry>) {
  const urls = [{ path: '/', priority: 1 }, ...list.filter((r) => !r.noindex)]
    .map(
      (r) =>
        `  <url><loc>${seo.url}${r.path === '/' ? '/' : r.path}</loc><lastmod>${lastmod[r.path].date}</lastmod><priority>${r.priority.toFixed(1)}</priority></url>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Generated by scripts/prerender.ts on every build. Don't edit by hand. -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

/** Stops the build when a link preview shows an old price, or a small picture is a copy of a replaced one. */
async function checkPictures(root: string) {
  if (JSON.stringify(madeShare) !== JSON.stringify(shareFacts)) {
    throw new Error('Link-preview pictures do not match prices.ts. Run: python scripts/share_images.py')
  }
  for (const [src, { t: hash }] of Object.entries(madeThumbs as Record<string, { t: string }>)) {
    const now = createHash('sha256').update(await readFile(join(root, 'public', src))).digest('hex').slice(0, 8)
    if (now !== hash) throw new Error(`The small copy of ${src} is out of date. Run: python scripts/thumbs.py`)
  }
}

/**
 * Google Merchant Center product feed (RSS 2.0 + g: fields). Add
 * https://<domain>/merchant-feed.xml as a scheduled feed in Merchant Center.
 * Only products that can be bought right now on a real checkout page are
 * included — Google rejects listings whose landing page can't take payment.
 */
export function merchantFeed(items: readonly CatalogItem[]) {
  const money = (n: number) => `${n.toFixed(2)} ${store.currency}`
  const x = esc
  const entries = items.filter(isShoppable).map((p) => {
    const price = p.price as number
    const lines = [
      `<g:id>${x(p.sku)}</g:id>`,
      `<g:title>${x(p.name)}</g:title>`,
      `<g:description>${x([p.short, ...p.description].join(' '))}</g:description>`,
      `<g:link>${seo.url}/shop/${p.slug}</g:link>`,
      `<g:image_link>${seo.url}${p.images[0]}</g:image_link>`,
      ...p.images.slice(1, 10).map((i) => `<g:additional_image_link>${seo.url}${i}</g:additional_image_link>`),
      `<g:availability>${p.availability}</g:availability>`,
      `<g:price>${money(price)}</g:price>`,
      `<g:brand>${x(p.brand)}</g:brand>`,
      `<g:condition>new</g:condition>`,
      ...(p.gtin ? [`<g:gtin>${x(p.gtin)}</g:gtin>`] : []),
      ...(p.mpn ? [`<g:mpn>${x(p.mpn)}</g:mpn>`] : []),
      ...(!p.gtin && !p.mpn ? ['<g:identifier_exists>no</g:identifier_exists>'] : []),
      `<g:product_type>${x(categories[p.category].label)}</g:product_type>`,
      `<g:shipping><g:country>${store.shipping.country}</g:country><g:price>${money(shippingFeeFor(price))}</g:price></g:shipping>`,
    ]
    return `    <item>\n      ${lines.join('\n      ')}\n    </item>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generated by scripts/prerender.ts on every build. ${entries.length} shoppable product(s). -->
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Nischay Robotics</title>
    <link>${seo.url}</link>
    <description>${x(SHOP_DESCRIPTION)}</description>
${entries.join('\n')}
  </channel>
</rss>
`
}

/* -- /llms.txt and /llms-full.txt -------------------------------------------
   Plain-text summaries for AI assistants (https://llmstxt.org). Built from
   the same facts and pages as the site, so the wording matches word for word. */

const u = (path: string) => seo.url + path

function llmsTxt() {
  const docLine = (path: string) => {
    const d = publishedDocs.find((x) => x.path === path)
    return d ? `- [${d.h1}](${u(d.path)}): ${d.description}` : ''
  }
  const v1 = listed.filter((p) => p.kit || p.part)
  return `# Nischay Robotics

> ${facts.oneLiner} ${facts.maker}

${facts.what}

Key facts:
- ${facts.module}
- ${facts.master}
- ${facts.connector}
- ${facts.tips}
- ${facts.app}
- ${facts.manual}
- ${facts.audience}
- ${facts.builds}
- ${facts.offer}
- ${facts.kit}
- ${facts.founder}
${facts.milestones.map((m) => `- ${m}`).join('\n')}
- ${facts.vision}
- ${facts.rd}

## TETROBOT

${['/tetrobot', '/how-it-works', '/use-cases', '/faq'].map(docLine).join('\n')}

## Build guides

${['/getting-started', '/build', ROVER_PATH, '/build/desk-lamp', '/build/pick-and-place-arm'].filter((p) => publishedDocs.some((d) => d.path === p)).map(docLine).join('\n')}

## Shop (TETROBOT V1, prices in INR including taxes)

${v1.map((p) => `- [${p.name}](${u(`/shop/${p.slug}`)}): ${priceText(p) ?? 'price on request'}, ${availabilityLabel[p.availability].toLowerCase()}. ${p.short}`).join('\n')}
- [All products](${u('/shop')})

## Also in the shop

${listed.filter((p) => !p.kit && !p.part && p.availability !== 'preorder' && p.price !== null).map((p) => `- [${p.name}](${u(`/shop/${p.slug}`)}): ${priceText(p)}, ${availabilityLabel[p.availability].toLowerCase()}. ${p.short}`).join('\n')}
- [${wires.name}](${u(wires.path)}): ${wires.description}
${print.live ? `- [3D printing service](${u(print.path)}): ${print.description}\n` : ''}
## Company

${['/about', '/contact', '/blog'].map(docLine).join('\n')}
${posts.map((p) => `- [${p.h1}](${u(p.path)}): ${p.description}`).join('\n')}

## Links

- Website: ${seo.url}
- Email: ${contact.email}
- LinkedIn: ${social.linkedinCompany}
- YouTube: ${social.youtube}
- GitHub: ${social.github}
${social.discord ? `- Discord: ${social.discord}\n` : ''}- Linktree: ${social.linktree}

## Optional

- [Full text of every page, the FAQ and the catalog](${u('/llms-full.txt')})
`
}

function llmsFullTxt() {
  const order = ['/tetrobot', '/how-it-works', '/getting-started', '/build', '/build/pick-and-place-arm', ROVER_PATH, '/build/desk-lamp', '/use-cases', '/faq', '/about', '/contact']
  const docs = [
    ...order.map((p) => publishedDocs.find((d) => d.path === p)).filter((d) => d !== undefined),
    ...posts,
  ]
  const shop = listed.map((p) =>
    [
      `### ${p.name}`,
      `URL: ${u(`/shop/${p.slug}`)}`,
      `Price: ${p.variants ? p.variants.map((v) => `${v.label} ${v.price === null ? 'on request' : `₹${v.price.toLocaleString('en-IN')}`}`).join(', ') + ' (inclusive of all taxes)' : p.price ? `₹${p.price.toLocaleString('en-IN')} (inclusive of all taxes)` : 'on request'} · ${availabilityLabel[p.availability]}${p.stockNote ? ` (${p.stockNote})` : p.availability === 'backorder' ? ` (${backorderLine})` : ''}`,
      ...(p.inBox.length ? [`In the box: ${p.inBox.join('; ')}`] : []),
      '',
      p.short,
      '',
      ...p.description,
      ...(p.specs.length ? ['', ...p.specs.map(([k, v]) => `- ${k}: ${v}`)] : []),
      ...(p.variants ?? []).map((v) => `- ${v.label}${v.price === null ? '' : ` (${availabilityLabel[v.availability ?? p.availability].toLowerCase()})`}: ${v.note} ${(v.specs ?? []).map(([k, x]) => `${k} ${x}`).join('; ')}`),
    ].join('\n'),
  )
  return `# Nischay Robotics — full text

> ${facts.oneLiner} ${facts.maker}

Generated from ${seo.url} on every build; the website says the same thing word for word.

${publishedDocs.length} pages · ${faq.length} FAQ answers · ${listed.length} products.

${docs.map((d) => docToText(d, seo.url)).join('\n\n---\n\n')}

---

## Shop catalog

Prices in Indian rupees, inclusive of all taxes. Ships from Bengaluru to anywhere in India. Products marked "Pre-order" belong to the self-reconfiguring R&D line and are not shipping; TETROBOT V1 products are joined by hand.

${shop.join('\n\n')}

---

## Contact

${plain(facts.offer, seo.url)}
Email: ${contact.email} · Orders and support: ${contact.support}
`
}

/* -- Plugin ---------------------------------------------------------------- */

export function prerender(): Plugin {
  let outDir = 'dist'
  let root = process.cwd()
  let mode = 'production'
  let env: Record<string, string> = {}
  return {
    name: 'nr-prerender',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir)
      root = config.root
      mode = config.mode
      env = loadEnv(config.mode, config.root, 'VITE_')
    },
    async closeBundle() {
      await checkPictures(root)
      const base = await readFile(join(outDir, 'index.html'), 'utf8')
      const summaries = await fetchSummaries(env.VITE_FIREBASE_PROJECT_ID, env.VITE_FIREBASE_API_KEY)
      const list = routes(summaries)

      // React SSR of the real app, loaded through Vite so '@/…' aliases,
      // TSX and import.meta.env all work exactly as in the browser build.
      const server = await createServer({
        root,
        mode,
        logLevel: 'error',
        appType: 'custom',
        server: { middlewareMode: true, hmr: false, watch: null },
      })
      let ssr: (path: string) => string
      try {
        const mod = (await server.ssrLoadModule('/src/entry-server.tsx')) as { render: (path: string) => string }
        ssr = mod.render
      } catch (err) {
        await server.close()
        throw err
      }

      const previous = await readLastmod()
      const lastmod: Record<string, LastmodEntry> = {}
      const today = new Date().toISOString().slice(0, 10)
      const stamp = (r: Route, body: string) => {
        const hash = contentHash(r, body)
        const prev = previous[r.path]
        lastmod[r.path] = prev?.hash === hash ? prev : { hash, date: today }
        return body
      }

      try {
        const home: Route = { path: '/', title: seo.title, description: seo.description, priority: 1 }
        await writeFile(join(outDir, 'index.html'), render(base, home, stamp(home, ssr('/'))))

        for (const r of list) {
          const file = join(outDir, `${r.path.slice(1)}.html`)
          await mkdir(dirname(file), { recursive: true })
          await writeFile(file, render(base, r, stamp(r, ssr(r.path))))
        }

        // Real 404 page (Netlify and Firebase serve it with status 404).
        const notFound: Route = { path: '/404', title: 'Page not found — Nischay Robotics', description: seo.description, priority: 0, noindex: true }
        await writeFile(join(outDir, '404.html'), render(base, notFound, ssr('/__not-found__')))
      } finally {
        await server.close()
      }

      // The admin view is client-only and private: an empty, noindex shell.
      await writeFile(
        join(outDir, 'admin.html'),
        render(base, { path: '/admin', title: 'Admin — Nischay Robotics', description: 'Admin', priority: 0, noindex: true }),
      )

      // "My account" is private and client-only too: each customer sees only their own data after sign-in.
      if (ACCOUNTS_LIVE) {
        await writeFile(
          join(outDir, 'account.html'),
          render(base, { path: '/account', title: 'My account — Nischay Robotics', description: 'My account', priority: 0, noindex: true }),
        )
        // The cart lives in the visitor's own browser, so its page is client-only as well.
        await writeFile(
          join(outDir, 'cart.html'),
          render(base, { path: '/cart', title: 'Cart — Nischay Robotics', description: 'Cart', priority: 0, noindex: true }),
        )
      }

      // KEEP_FROM: another address to take them from, for a test on this computer.
      await keepOldAssets(outDir, process.env.KEEP_FROM ?? seo.url)

      const sorted = Object.fromEntries(Object.entries(lastmod).sort(([a], [b]) => a.localeCompare(b)))
      await writeFile(LASTMOD_FILE, JSON.stringify(sorted, null, 2) + '\n')
      await writeFile(join(outDir, 'sitemap.xml'), sitemap(list, lastmod))
      // Netlify serves /x and /x.html alike; send the .html copy to the clean URL.
      const htmlRedirects = ['/index.html / 301!', ...list.map((r) => `${r.path}.html ${r.path} 301!`)]
      await writeFile(join(outDir, '_redirects'), htmlRedirects.join('\n') + '\n')
      await writeFile(join(outDir, 'merchant-feed.xml'), merchantFeed(listed))
      await writeFile(join(outDir, 'llms.txt'), llmsTxt())
      await writeFile(join(outDir, 'llms-full.txt'), llmsFullTxt())
      console.log(`[prerender] ${list.length + 1} pages server-rendered, plus 404.html, sitemap.xml, merchant-feed.xml, llms.txt, llms-full.txt`)
    },
  }
}
