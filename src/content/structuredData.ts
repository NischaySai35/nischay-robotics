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
import { seo } from './site.ts'

export type ReviewSummary = {
  count: number
  average: number
  /** Most recent first. Only approved reviews ever reach here. */
  reviews: readonly { name: string; rating: number; text: string; date: string }[]
}

const AVAILABILITY: Record<Availability, string> = {
  in_stock: 'https://schema.org/InStock',
  backorder: 'https://schema.org/BackOrder',
  out_of_stock: 'https://schema.org/OutOfStock',
  preorder: 'https://schema.org/PreOrder',
  made_to_order: 'https://schema.org/MadeToOrder',
}

const orgId = (siteUrl: string) => `${siteUrl}/#organization`

export const shippingFeeFor = (price: number) => (price >= store.shipping.freeAbove ? 0 : store.shipping.fee)

const days = (range: readonly [number, number]) => ({
  '@type': 'QuantitativeValue',
  minValue: range[0],
  maxValue: range[1],
  unitCode: 'DAY',
})

/**
 * The return policy, as stated on /policies/returns. Sits on the Organization
 * (the site-wide default) and on every Offer.
 *
 * The buyer books and pays for their own return courier, which Google calls
 * ReturnFeesCustomerResponsibility. Don't change it to ReturnShippingFees:
 * that means WE charge a set fee, and Google then demands the amount.
 */
const returnPolicyJsonLd = () => ({
  '@type': 'MerchantReturnPolicy',
  applicableCountry: store.shipping.country,
  returnPolicyCountry: store.shipping.country,
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: store.returns.days,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: store.returns.customerPaysReturnShipping
    ? 'https://schema.org/ReturnFeesCustomerResponsibility'
    : 'https://schema.org/FreeReturn',
  // /policies/returns: refunds go back in full; a faulty or wrong item costs the buyer nothing to return.
  refundType: 'https://schema.org/FullRefund',
  itemCondition: 'https://schema.org/NewCondition',
  itemDefectReturnFees: 'https://schema.org/FreeReturn',
})

/**
 * The one Offer builder: every Product on the site gets its offer from here,
 * so price, shipping and returns can't go missing on one page. `null` when the
 * product has no price, or is a pre-order: those can't be bought or shipped
 * yet, so Google must not be given a price and dispatch time for them.
 *
 * Always a plain Offer: Google's merchant listings don't accept AggregateOffer.
 * A product with versions uses the first one, which is the price and SKU its
 * page opens on.
 */
function offerJsonLd(p: CatalogItem, siteUrl: string) {
  if (p.price === null || p.availability === 'preorder') return null
  const price = p.variants?.[0].price ?? p.price
  const time = p.availability === 'backorder' ? store.shipping.backorder : store.shipping
  return {
    '@type': 'Offer',
    url: `${siteUrl}/shop/${p.slug}`,
    sku: p.variants?.[0].sku ?? p.sku,
    price: price.toFixed(2),
    priceCurrency: store.currency,
    availability: AVAILABILITY[p.availability],
    itemCondition: 'https://schema.org/NewCondition',
    seller: { '@type': 'Organization', '@id': orgId(siteUrl), name: 'Nischay Robotics' },
    shippingDetails: {
      '@type': 'OfferShippingDetails',
      shippingRate: { '@type': 'MonetaryAmount', value: shippingFeeFor(price), currency: store.currency },
      shippingDestination: { '@type': 'DefinedRegion', addressCountry: store.shipping.country },
      // Made to order: the page promises no delivery time, so Google gets none either.
      ...(p.availability !== 'made_to_order' && {
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: days(time.handlingDays),
          transitTime: days(time.transitDays),
        },
      }),
    },
    hasMerchantReturnPolicy: returnPolicyJsonLd(),
  }
}

/**
 * Product data for a shop page. `null` when there is no offer (quote-only and
 * pre-order items): Google rejects a Product without one, so such a page
 * carries no Product markup until it is really on sale.
 */
export function productJsonLd(p: CatalogItem, siteUrl: string, summary?: ReviewSummary | null) {
  const url = `${siteUrl}/shop/${p.slug}`
  const offers = offerJsonLd(p, siteUrl)
  if (!offers) return null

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
    offers,
  }
  if (p.gtin) data.gtin = p.gtin
  // Our own products: we are the manufacturer, so our SKU is the part number.
  if (p.mpn) data.mpn = p.mpn
  else if (p.brand === 'Nischay Robotics') data.mpn = p.sku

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
const bare = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1')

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
    image: siteUrl + seo.shareImage,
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
    hasMerchantReturnPolicy: returnPolicyJsonLd(),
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
  const offers = kit && offerJsonLd(kit, siteUrl)
  if (!kit || !offers) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'TETROBOT',
    alternateName: kit.name,
    description: `${facts.oneLiner} ${facts.what}`,
    url: siteUrl + d.path,
    image: [siteUrl + d.image, ...kit.images.map((i) => siteUrl + i)],
    brand: { '@type': 'Brand', name: 'Nischay Robotics' },
    manufacturer: { '@id': orgId(siteUrl) },
    category: 'Modular robot building kit',
    countryOfOrigin: 'India',
    sku: kit.sku,
    mpn: kit.sku,
    offers,
  }
}

/** Every JSON-LD block for a content page, keyed by script id. */
export function docJsonLd(d: Doc, siteUrl: string): Record<string, object> {
  const out: Record<string, object> = {
    'ld-breadcrumb': breadcrumbJsonLd(siteUrl, trailFor(d)),
  }
  const url = siteUrl + d.path
  switch (d.kind) {
    case 'product': {
      const product = tetrobotProductJsonLd(siteUrl, d)
      if (product) out['ld-product'] = product
      break
    }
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
        // A page with a second build on it (the rover with an arm) lists the steps of its first build only.
        step: (d.sections.some((s) => s.id === 'steps') ? d.sections.filter((s) => s.id === 'steps' || s.id === 'use') : d.sections)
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
