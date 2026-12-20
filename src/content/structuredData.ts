// REUSE-CHECKED: ld+json|schema.org|structured -> only the static Organization block in index.html; nothing generated Product data.

/* ============================================================================
   Google product data (schema.org JSON-LD).

   One builder, used in two places so they can never disagree:
     - the build (scripts/prerender.ts) bakes it into each product's HTML;
     - the product page refreshes it in the browser once live reviews load.

   This is what lets Google show price, stock and star ratings under a
   search result, and what Merchant Center reads when it crawls the site.
   Relative imports only — the build imports this file too.
   ========================================================================= */

import { categories, findProduct, store } from './catalog.ts'
import type { Availability, CatalogItem } from './catalog.ts'
import { facts, faq, social, trailFor } from './docs.ts'
import type { Doc } from './docs.ts'

export type ReviewSummary = {
  count: number
  average: number
  /** Most recent first. Only approved reviews ever reach here. */
  reviews: readonly { name: string; rating: number; text: string; date: string }[]
}

const AVAILABILITY: Record<Availability, string> = {
  in_stock: 'https://schema.org/InStock',
  out_of_stock: 'https://schema.org/OutOfStock',
  preorder: 'https://schema.org/PreOrder',
  made_to_order: 'https://schema.org/MadeToOrder',
}

export const shippingFeeFor = (price: number) => (price >= store.shipping.freeAbove ? 0 : store.shipping.fee)

export function productJsonLd(p: CatalogItem, siteUrl: string, summary?: ReviewSummary | null) {
  const url = `${siteUrl}/shop/${p.slug}`
  const days = (range: readonly [number, number]) => ({
    '@type': 'QuantitativeValue',
    minValue: range[0],
    maxValue: range[1],
    unitCode: 'DAY',
  })

  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: [p.short, ...p.description].join(' '),
    image: p.images.map((src) => siteUrl + src),
    sku: p.sku,
    brand: { '@type': 'Brand', name: p.brand },
    category: categories[p.category].label,
    countryOfOrigin: p.countryOfOrigin,
    url,
  }
  if (p.gtin) data.gtin = p.gtin
  if (p.mpn) data.mpn = p.mpn

  if (p.price !== null) {
    data.offers = {
      // Versions at different prices: Google wants the range, not one price.
      ...(p.variants
        ? {
            '@type': 'AggregateOffer',
            lowPrice: Math.min(...p.variants.map((v) => v.price)).toFixed(2),
            highPrice: Math.max(...p.variants.map((v) => v.price)).toFixed(2),
            offerCount: p.variants.length,
          }
        : { '@type': 'Offer', price: p.price.toFixed(2) }),
      url,
      priceCurrency: store.currency,
      availability: AVAILABILITY[p.availability],
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: 'Nischay Robotics' },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: shippingFeeFor(p.price), currency: store.currency },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: store.shipping.country },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: days(store.shipping.handlingDays),
          transitTime: days(store.shipping.transitDays),
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: store.shipping.country,
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: store.returns.days,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: store.returns.customerPaysReturnShipping
          ? 'https://schema.org/ReturnShippingFees'
          : 'https://schema.org/FreeReturn',
      },
    }
  }

  // Ratings ONLY from real, approved, on-page reviews. Google penalises
  // markup that shows ratings the page itself doesn't show.
  if (summary && summary.count > 0) {
    data.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: summary.average.toFixed(1),
      reviewCount: summary.count,
      bestRating: 5,
      worstRating: 1,
    }
    data.review = summary.reviews.slice(0, 5).map((r) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: r.name },
      datePublished: r.date,
      reviewBody: r.text,
      reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5, worstRating: 1 },
    }))
  }

  return data
}

export function breadcrumbJsonLd(siteUrl: string, trail: readonly { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.name,
      item: siteUrl + t.path,
    })),
  }
}

/* ============================================================================
   Site-wide and content-page schema: Organization, WebSite, Person, and one
   builder per content page (FAQPage, HowTo, BlogPosting, the TETROBOT
   Product). Facts come from docs.ts, so the schema says exactly what the
   pages say.
   ========================================================================= */


/** Inline markup off: [text](/x) → text, **x** → x. */
const bare = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1')

const orgId = (siteUrl: string) => `${siteUrl}/#organization`
const founderId = (siteUrl: string) => `${siteUrl}/about#founder`

export function personJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': founderId(siteUrl),
    name: 'Nischay Sai D R',
    jobTitle: 'Robotics Engineer & Founder',
    description: `${facts.founder} ${facts.founderStudy}`,
    url: `${siteUrl}/about`,
    worksFor: { '@type': 'Organization', '@id': orgId(siteUrl), name: 'Nischay Robotics' },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'RNS Institute of Technology', address: 'Bengaluru, India' },
    homeLocation: { '@type': 'Place', name: 'Bengaluru, Karnataka, India' },
    sameAs: [social.linkedinFounder, social.github, social.linktree, social.instagram, social.x],
  }
}

export function organizationJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': orgId(siteUrl),
    name: 'Nischay Robotics',
    url: `${siteUrl}/`,
    logo: `${siteUrl}/icon-512.png`,
    image: `${siteUrl}/og-image.jpg`,
    description: `${facts.maker} ${facts.oneLiner}`,
    email: 'hello@nischayrobotics.in',
    foundingDate: '2026',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'No. 16/4, 2nd Main Road, Marenahalli, Vijayanagar',
      postalCode: '560040',
      addressLocality: 'Bengaluru',
      addressRegion: 'Karnataka',
      addressCountry: 'IN',
    },
    founder: { '@type': 'Person', '@id': founderId(siteUrl), name: 'Nischay Sai D R', jobTitle: 'Robotics Engineer & Founder' },
    award: facts.milestones[0],
    knowsAbout: ['Modular robotics', 'Robotics education', 'Robot building kits', 'Serial bus servos', 'ESP32'],
    sameAs: [social.linkedinCompany, social.youtube, social.github, social.linktree, ...(social.discord ? [social.discord] : [])],
  }
}

export function websiteJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Nischay Robotics',
    alternateName: 'TETROBOT',
    url: `${siteUrl}/`,
    publisher: { '@id': orgId(siteUrl) },
    inLanguage: 'en-IN',
  }
}

function tetrobotProductJsonLd(siteUrl: string, d: Doc) {
  const kit = findProduct('tetrobot-kit-v1')
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'TETROBOT',
    alternateName: 'Tetrobot Kit V1.0',
    description: `${facts.oneLiner} ${facts.what}`,
    url: siteUrl + d.path,
    image: [siteUrl + d.image, ...(kit?.images ?? []).map((i) => siteUrl + i)],
    brand: { '@type': 'Brand', name: 'Nischay Robotics' },
    manufacturer: { '@id': orgId(siteUrl) },
    category: 'Modular robot building kit',
    countryOfOrigin: 'India',
    audience: { '@type': 'Audience', audienceType: facts.audience },
    ...(kit?.price
      ? {
          sku: kit.sku,
          offers: {
            '@type': 'Offer',
            url: `${siteUrl}/shop/${kit.slug}`,
            priceCurrency: store.currency,
            price: kit.price.toFixed(2),
            availability: AVAILABILITY[kit.availability],
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@id': orgId(siteUrl) },
          },
        }
      : {}),
  }
}

/** Every JSON-LD block for a content page, keyed by script id. */
export function docJsonLd(d: Doc, siteUrl: string): Record<string, object> {
  const out: Record<string, object> = {
    'ld-breadcrumb': breadcrumbJsonLd(siteUrl, trailFor(d)),
  }
  const url = siteUrl + d.path
  switch (d.kind) {
    case 'product':
      out['ld-product'] = tetrobotProductJsonLd(siteUrl, d)
      break
    case 'faq':
      out['ld-faq'] = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faq.map((x) => ({
          '@type': 'Question',
          name: x.q,
          acceptedAnswer: { '@type': 'Answer', text: bare(x.a) },
        })),
      }
      break
    case 'about':
      out['ld-person'] = personJsonLd(siteUrl)
      break
    case 'howto':
      out['ld-howto'] = {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: d.h1,
        description: d.description,
        image: siteUrl + d.image,
        url,
        supply: d.sections
          .flatMap((s) => (s.id === 'parts' ? s.blocks : []))
          .flatMap((b) => ('ul' in b ? b.ul : []))
          .map((name) => ({ '@type': 'HowToSupply', name: bare(name) })),
        step: d.sections
          .flatMap((s) => s.blocks)
          .flatMap((b) => ('steps' in b ? b.steps : []))
          .map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.title, text: bare(s.body) })),
      }
      break
    case 'article':
      out['ld-article'] = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: d.h1,
        description: d.description,
        image: siteUrl + d.image,
        url,
        mainEntityOfPage: url,
        datePublished: d.date,
        dateModified: d.date,
        author: { '@type': 'Person', '@id': founderId(siteUrl), name: 'Nischay Sai D R', url: `${siteUrl}/about` },
        publisher: { '@id': orgId(siteUrl) },
      }
      break
  }
  return out
}
