import type { ReactNode } from 'react'
import { Link } from '@/components/ui/Link'
import { LogoMark } from '@/components/ui/Logo'
import { ChannelIconView, DiscordIcon } from '@/components/ui/SocialIcons'
import { listed, priceText, productPath } from '@/content/catalog'
import { publishedDocs } from '@/content/docs'
import { policies } from '@/content/policies'
import { channels, company, contact, links } from '@/content/site'
import { print, printOpen } from '@/content/print'
import { wires } from '@/content/wires'
import { useWaitlist } from '@/lib/waitlistContext'

const SOCIALS = channels.filter((c) => !['mail', 'whatsapp'].includes(c.icon))
const WHATSAPP = channels.find((c) => c.icon === 'whatsapp')

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="text-chalk/35 text-[10px] font-semibold tracking-[0.2em] uppercase">{title}</h4>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  )
}

/** Deep pages (guides, articles, the rest of the shop), so every sitemap URL is linked from every page. */
const DEEP_LINKS: readonly (readonly [string, string])[] = [
  ...publishedDocs.filter((d) => /^\/(build|blog)\/./.test(d.path)).map((d) => [d.path, d.label] as const),
  ...listed.filter((p) => !p.featured).map((p) => [productPath(p), p.name] as const),
]

const linkCls = 'text-chalk/60 hover:text-accent text-sm transition-colors'

/**
 * Store-style footer: a column per job (buy, explore, get help), so anything
 * on the site is two clicks away from the bottom of any page.
 */
export function Footer() {
  const join = useWaitlist()

  return (
    <footer className="relative z-10 px-5 pb-10 sm:px-8">
      <div className="glass mx-auto max-w-6xl overflow-hidden p-8 sm:p-10">
        <div className="relative z-10">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
            {/* Identity */}
            <div className="max-w-sm">
              <div className="flex items-center gap-3">
                <LogoMark size={40} />
                <div>
                  <p className="font-display text-lg leading-none font-bold">{company.name}</p>
                  <p className="text-chalk/40 mt-1.5 text-[11px] tracking-[0.16em] uppercase">{company.descriptor}</p>
                </div>
              </div>
              <p className="text-chalk/45 mt-5 text-sm leading-relaxed">{company.tagline}</p>
              <p className="text-chalk/30 mt-4 text-[13px]">{company.location}</p>

              <div className="mt-6 flex flex-wrap gap-2">
                {links.discord && (
                  <a
                    href={links.discord}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label="Discord"
                    className="glass-soft text-chalk/65 hover:text-accent flex h-9 w-9 items-center justify-center !rounded-full transition-colors"
                  >
                    <span className="relative z-10">
                      <DiscordIcon size={16} />
                    </span>
                  </a>
                )}
                {SOCIALS.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={s.label}
                    className="glass-soft text-chalk/65 hover:text-accent flex h-9 w-9 items-center justify-center !rounded-full transition-colors"
                  >
                    <span className="relative z-10">
                      <ChannelIconView name={s.icon} size={16} />
                    </span>
                  </a>
                ))}
              </div>
            </div>

            <Column title="Shop">
              <li>
                <Link to="/shop" className={`${linkCls} font-semibold`}>
                  All products
                </Link>
              </li>
              {listed.filter((p) => p.featured).map((p) => (
                <li key={p.slug}>
                  <Link to={productPath(p)} className={linkCls}>
                    {p.name}
                    <span className="text-chalk/35"> · {priceText(p) ?? (p.availability === 'preorder' ? 'pre-order' : 'on request')}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link to={wires.path} className={linkCls}>
                  {wires.name}: custom wires
                </Link>
              </li>
              {printOpen && (
                <li>
                  <Link to={print.path} className={linkCls}>
                    {print.name} service
                  </Link>
                </li>
              )}
              <li>
                <Link to="/software" className={linkCls}>
                  Tetrobot software
                </Link>
              </li>
              <li>
                <Link to="/software#download" className="text-accent hover:text-sun text-sm font-semibold transition-colors">
                  Download — free
                </Link>
              </li>
            </Column>

            <Column title="TETROBOT">
              {[
                ['/tetrobot', 'What is TETROBOT'],
                ['/how-it-works', 'How it works'],
                ...(publishedDocs.some((d) => d.path === '/getting-started') ? [['/getting-started', 'Getting started']] : []),
                ['/build', 'Build guides'],
                ['/use-cases', 'Use cases'],
                ['/faq', 'FAQ'],
                ['/about', 'About & founder'],
                ['/blog', 'Blog'],
              ].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className={linkCls}>
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/shapes" className={linkCls}>
                  Shapes gallery
                </Link>
              </li>
              <li>
                <Link to="/prototypes" className={linkCls}>
                  Build videos
                </Link>
              </li>
              <li>
                <Link to="/company#partnerships" className={linkCls}>
                  Partnerships
                </Link>
              </li>
            </Column>

            <Column title="Help & contact">
              <li>
                <Link to="/contact" className="text-accent hover:text-sun text-sm font-semibold transition-colors">
                  Book a demo / Rent a kit
                </Link>
              </li>
              <li>
                <button type="button" onClick={() => join()} className={linkCls}>
                  Join the waitlist
                </button>
              </li>
              <li>
                <Link to="/modules#waitlist" className={linkCls}>
                  How the waitlist works
                </Link>
              </li>
              {policies.map((p) => (
                <li key={p.id}>
                  <Link to={`/policies/${p.id}`} className={linkCls}>
                    {p.title}
                  </Link>
                </li>
              ))}
              <li>
                <a href={`mailto:${contact.support}`} className={`${linkCls} break-all`}>
                  {contact.support}
                </a>
              </li>
              {WHATSAPP && (
                <li>
                  <a href={WHATSAPP.href} target="_blank" rel="noreferrer noopener" className={linkCls}>
                    WhatsApp {contact.phone}
                  </a>
                </li>
              )}
              <li>
                <Link to="/community" className={linkCls}>
                  All contact options
                </Link>
              </li>
            </Column>
          </div>

          <nav aria-label="More pages" className="border-chalk/10 mt-10 border-t pt-6">
            <h4 className="text-chalk/35 text-[10px] font-semibold tracking-[0.2em] uppercase">More pages</h4>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
              {DEEP_LINKS.map(([to, label]) => (
                <li key={to} className="max-w-full truncate">
                  <Link to={to} className="text-chalk/45 hover:text-accent text-[13px] transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="border-chalk/10 mt-6 flex flex-col gap-3 border-t pt-6 text-[12px] sm:flex-row sm:items-center sm:justify-between">
            <p className="text-chalk/30">
              © {new Date().getFullYear()} {company.name}. Built at home in Bengaluru.
            </p>
            <p className="text-chalk/25">Tetrobot kits and SO-101 arms · Shipping across India.</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
