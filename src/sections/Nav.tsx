import { useEffect, useRef, useState } from 'react'
import { AccountButton } from '@/components/account/AccountButton'
import { CartButton } from '@/components/shop/CartParts'
import { SearchIcon, SiteSearch } from '@/components/SiteSearch'
import { Wordmark } from '@/components/ui/Logo'
import { Link } from '@/components/ui/Link'
import { ChannelIconView, DiscordIcon } from '@/components/ui/SocialIcons'
import { findDoc } from '@/content/docs'
import { hasPriceRange, inr, listed, productPath } from '@/content/catalog'
import { announcement, channels, contact, links } from '@/content/site'
import { wires } from '@/content/wires'
import { accountPath, accountsOpen } from '@/lib/account/types'
import { useLocation } from '@/lib/router'
import { scrollToTop } from '@/lib/scroll'
import { useWaitlist } from '@/lib/waitlistContext'
import { useTheme } from '@/lib/theme'

/** Sun/moon toggle. Shows the theme you'd switch TO, which is the convention
 *  people expect from these controls. */
function ThemeToggle() {
  const { isDark, toggle } = useTheme()

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Light theme' : 'Dark theme'}
      className="glass-soft text-chalk/70 hover:text-accent relative flex h-9 w-9 items-center justify-center !rounded-full transition-colors"
    >
      <span className="relative z-10 block">
        {isDark ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.8" />
            <path
              d="M12 2.6v2.1M12 19.3v2.1M21.4 12h-2.1M4.7 12H2.6M18.6 5.4l-1.5 1.5M6.9 17.1l-1.5 1.5M18.6 18.6l-1.5-1.5M6.9 6.9L5.4 5.4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
    </button>
  )
}

/* -- Announcement strip ----------------------------------------------------- */

const CLOSED_KEY = 'nr-announce-closed'

function readClosed() {
  try {
    return localStorage.getItem(CLOSED_KEY) === announcement.id
  } catch {
    return false
  }
}

const SOCIALS = channels.filter((c) => ['linkedin', 'instagram', 'x', 'youtube', 'github'].includes(c.icon))
const WHATSAPP = channels.find((c) => c.icon === 'whatsapp')

/**
 * The thin bar above the nav, after robu.in's: contact on the left, the one
 * message that matters in the middle, socials on the right. It folds away on
 * the first scroll so it never eats reading space, and stays closed once
 * dismissed (until `announcement.id` changes).
 */
function TopBar({ hidden }: { hidden: boolean }) {
  const join = useWaitlist()
  const [closed, setClosed] = useState(readClosed)
  if (!announcement.text || closed) return null

  const close = () => {
    setClosed(true)
    try {
      localStorage.setItem(CLOSED_KEY, announcement.id)
    } catch {
      /* storage blocked — closed for this visit only */
    }
  }
  const tab = hidden ? -1 : undefined
  const ctaCls = 'bg-gold text-onbrand shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold hover:brightness-105'

  return (
    <div
      className={`bg-chalk text-void w-full overflow-hidden transition-[max-height,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        hidden ? 'max-h-0 opacity-0' : 'max-h-12 opacity-100'
      }`}
      aria-hidden={hidden || undefined}
    >
      <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 text-[12px] sm:px-6">
        {/* Contact */}
        <div className="hidden min-w-0 items-center gap-4 lg:flex">
          {WHATSAPP && (
            <a
              href={WHATSAPP.href}
              target="_blank"
              rel="noreferrer noopener"
              tabIndex={tab}
              className="text-void/75 hover:text-void inline-flex items-center gap-1.5"
            >
              <ChannelIconView name="whatsapp" size={13} /> {contact.phone}
            </a>
          )}
          <a
            href={`mailto:${contact.email}`}
            tabIndex={tab}
            className="text-void/75 hover:text-void inline-flex items-center gap-1.5"
          >
            <ChannelIconView name="mail" size={13} /> {contact.email}
          </a>
        </div>

        {/* Message */}
        <p className="flex min-w-0 flex-1 items-center justify-center gap-3 lg:flex-none">
          <span className="truncate">{announcement.text}</span>
          {announcement.to ? (
            <Link to={announcement.to} className={ctaCls}>
              {announcement.cta}
            </Link>
          ) : (
            <button type="button" onClick={() => join()} tabIndex={tab} className={ctaCls}>
              {announcement.cta}
            </button>
          )}
        </p>

        {/* Socials + close */}
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 lg:flex">
            {links.discord && (
              <a
                href={links.discord}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Discord"
                tabIndex={tab}
                className="text-void/70 hover:text-void"
              >
                <DiscordIcon size={14} />
              </a>
            )}
            {SOCIALS.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={s.label}
                tabIndex={tab}
                className="text-void/70 hover:text-void"
              >
                <ChannelIconView name={s.icon} size={14} />
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={close}
            tabIndex={tab}
            aria-label="Dismiss announcement"
            className="text-void/60 hover:text-void -my-3 -mr-3 p-3.5"
          >
            <svg width="11" height="11" viewBox="0 0 15 15" fill="none" aria-hidden="true">
              <path d="M3 3l9 9M12 3l-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}

/* -- Products dropdown ------------------------------------------------------ */

const isShopPath = (path: string) => ['/shop', '/modules', '/software', wires.path].includes(path) || path.startsWith('/shop/')
/** Products marked `featured` in catalog.ts lead the menu; everything else is one click away in the shop. */
const OWN = listed.filter((p) => p.featured)

/** Everything you can get, in one panel: hardware with prices, then software. */
function ProductsMenu({ onPick }: { onPick: () => void }) {
  const join = useWaitlist()
  return (
    <div className="glass-strong bg-void w-[min(720px,calc(100vw-2rem))] p-3">
      {/* minmax(0,…) so long descriptions truncate instead of stretching the columns past the panel. */}
      <div className="relative z-10 grid gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="text-chalk/35 px-3 pt-2 pb-1 text-[10px] font-semibold tracking-[0.2em] uppercase">Popular</p>
          <ul>
            {OWN.map((p) => (
              <li key={p.slug}>
                <Link
                  to={productPath(p)}
                  onClick={onPick}
                  className="hover:bg-chalk/[0.05] flex items-center justify-between gap-3 rounded-xl px-3 py-2.5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{p.name}</span>
                    <span className="text-chalk/50 mt-0.5 block truncate text-[12px]">{p.short}</span>
                  </span>
                  <span className={`shrink-0 text-[13px] ${p.price ? 'text-accent font-bold' : 'text-chalk/40 font-medium'}`}>
                    {p.price ? `${hasPriceRange(p) ? 'From ' : ''}${inr(p.price)}` : p.availability === 'preorder' ? 'Pre-order' : 'On request'}
                  </span>
                </Link>
              </li>
            ))}
            {/* Custom wires are not a product with a price, so they get their own row. */}
            <li>
              <Link to={wires.path} onClick={onPick} className="hover:bg-chalk/[0.05] flex items-center justify-between gap-3 rounded-xl px-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{wires.line}</span>
                  <span className="text-chalk/50 mt-0.5 block truncate text-[12px]">{wires.promise}</span>
                </span>
                <span className="text-chalk/40 shrink-0 text-[13px] font-medium">On request</span>
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:border-chalk/10 min-w-0 md:border-l md:pl-3">
          <p className="text-chalk/35 px-3 pt-2 pb-1 text-[10px] font-semibold tracking-[0.2em] uppercase">Software</p>
          <ul>
            <li>
              <Link to="/software" onClick={onPick} className="hover:bg-chalk/[0.05] block rounded-xl px-3 py-2.5">
                <span className="block text-[14px] font-semibold">Tetrobot runtime</span>
                <span className="text-chalk/50 mt-0.5 block text-[12px]">The graph-native software</span>
              </Link>
            </li>
            <li>
              <Link to="/software#download" onClick={onPick} className="hover:bg-chalk/[0.05] block rounded-xl px-3 py-2.5">
                <span className="text-accent block text-[14px] font-semibold">Download — free</span>
                <span className="text-chalk/50 mt-0.5 block text-[12px]">The app for Windows · Android</span>
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-chalk/10 relative z-10 mt-2 flex flex-wrap items-center justify-between gap-2 border-t px-3 pt-3 pb-1 text-[12px]">
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          <Link to="/shop" onClick={onPick} className="text-accent font-semibold hover:underline">
            Browse all products →
          </Link>
          <Link to="/modules" onClick={onPick} className="text-chalk/60 hover:text-accent font-semibold">
            R&D pre-orders
          </Link>
        </span>
        <button
          type="button"
          onClick={() => {
            onPick()
            join()
          }}
          className="text-chalk/60 hover:text-accent font-semibold"
        >
          Join the waitlist
        </button>
      </div>
    </div>
  )
}

/**
 * "Shop" itself is a link to /shop. Hover or keyboard focus opens the panel
 * (with a short grace period so crossing the gap doesn't close it); Escape or
 * a click elsewhere closes it. Touch goes straight to the shop, which lists
 * everything the panel does.
 */
function ProductsDropdown({ active }: { active: boolean }) {
  const [open, setOpen] = useState(false)
  const timer = useRef(0)
  const wrap = useRef<HTMLLIElement>(null)
  const { path } = useLocation()

  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const enter = () => {
    window.clearTimeout(timer.current)
    setOpen(true)
  }
  const leave = () => {
    timer.current = window.setTimeout(() => setOpen(false), 160)
  }

  return (
    <li ref={wrap} className="relative" onMouseEnter={enter} onMouseLeave={leave} onFocus={enter}>
      <Link
        to="/shop"
        aria-current={active ? 'page' : undefined}
        className={`relative flex items-center gap-1 rounded-full px-2 py-2 text-[13px] font-medium whitespace-nowrap transition-colors duration-300 xl:px-3 ${
          active ? 'text-onbrand' : 'text-chalk/65 hover:text-chalk'
        }`}
      >
        {active && <span className="from-sun to-gold absolute inset-0 -z-10 rounded-full bg-gradient-to-br" />}
        Shop
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          aria-hidden="true"
          className={`transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </svg>
      </Link>
      {open && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 pt-3">
          <ProductsMenu onPick={() => setOpen(false)} />
        </div>
      )}
    </li>
  )
}

/* -- Nav --------------------------------------------------------------------- */

/** Top-level links after "Shop". Modules and the software live in its panel. */
const AFTER_SHOP = [
  { path: '/build', label: 'Build' },
  { path: '/use-cases', label: 'Use cases' },
  { path: '/faq', label: 'FAQ' },
  { path: '/about', label: 'About' },
  { path: '/blog', label: 'Blog' },
]

/** Phone menu, grouped the way the desktop bar is. */
const MOBILE_GROUPS = [
  {
    title: 'TETROBOT',
    items: [
      { path: '/tetrobot', label: 'TETROBOT' },
      { path: '/how-it-works', label: 'How it works' },
      // A draft page until the guides are switched on (content/drafts.ts).
      ...(findDoc('/getting-started') ? [{ path: '/getting-started', label: 'Getting started' }] : []),
      { path: '/build', label: 'Build guides' },
      { path: '/use-cases', label: 'Use cases' },
      { path: '/faq', label: 'FAQ' },
    ],
  },
  {
    title: 'Shop',
    items: [
      { path: '/shop', label: 'All products' },
      { path: wires.path, label: wires.line },
      { path: '/modules', label: 'Pre-order (R&D line)' },
      { path: '/software', label: 'Tetrobot software' },
      { path: '/software#download', label: 'Download — free' },
    ],
  },
  {
    title: 'Explore',
    items: [
      { path: '/', label: 'Home' },
      { path: '/shapes', label: 'Shapes' },
      { path: '/prototypes', label: 'Prototypes' },
      { path: '/blog', label: 'Blog' },
    ],
  },
  {
    title: 'About & contact',
    items: [
      { path: '/about', label: 'About' },
      { path: '/company', label: 'Company & partnerships' },
      { path: '/contact', label: 'Book a demo / Rent kits' },
      { path: '/community', label: 'Community' },
      ...(accountsOpen ? [{ path: accountPath, label: 'My account and orders' }] : []),
    ],
  },
]

function NavLink({ path, label, on }: { path: string; label: string; on: boolean }) {
  return (
    <li>
      <Link
        to={path}
        aria-current={on ? 'page' : undefined}
        className={`relative block rounded-full px-2 py-2 text-[13px] font-medium whitespace-nowrap transition-colors duration-300 xl:px-3 ${
          on ? 'text-onbrand' : 'text-chalk/65 hover:text-chalk'
        }`}
      >
        {on && <span className="from-sun to-gold absolute inset-0 -z-10 rounded-full bg-gradient-to-br" />}
        {label}
      </Link>
    </li>
  )
}

/**
 * Floating glass nav, with the announcement strip above it.
 *
 *  - It condenses after the first scroll (tighter padding, stronger glass, the
 *    strip folds away), so it stops competing with the page.
 *  - "Shop" opens one panel with our products and prices, so the bar itself
 *    stays short: Home · Shop · four pages.
 *  - Search (button, Ctrl/⌘+K or "/") finds any page, section, product,
 *    shape, video or contact channel.
 */
export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const { path } = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Ctrl/⌘+K anywhere, or "/" when not already typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]')
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Close the phone menu whenever the page changes.
  useEffect(() => setMenuOpen(false), [path])

  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex flex-col items-center">
      <TopBar hidden={scrolled} />

      <div className="relative flex w-full justify-center px-4 pt-3 sm:pt-4">
        <nav
          className={`glass-strong flex w-full max-w-6xl items-center xl:max-w-7xl justify-between gap-2 !rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            scrolled ? 'nav-scrolled px-3 py-2 sm:px-4' : 'refract-soft px-4 py-2.5 sm:px-5 sm:py-3'
          }`}
        >
          <Link
            to="/"
            onClick={() => path === '/' && scrollToTop()}
            aria-label="Nischay Robotics — home"
            className="relative z-10 shrink-0"
          >
            <Wordmark />
          </Link>

          {/* Desktop links */}
          <ul className="relative z-10 hidden items-center lg:flex xl:gap-0.5">
            <NavLink path="/" label="Home" on={path === '/'} />
            <NavLink path="/tetrobot" label="TETROBOT" on={path === '/tetrobot' || path === '/how-it-works'} />
            <ProductsDropdown active={isShopPath(path)} />
            {AFTER_SHOP.map((item) => (
              <NavLink key={item.path} {...item} on={path === item.path || path.startsWith(`${item.path}/`)} />
            ))}
          </ul>

          <div className="relative z-10 flex items-center gap-2">
            {/* Search: a box on wide screens, an icon below, and inside the
                menu sheet on phones (no room for one more button at 390px) */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search the site"
              className="glass-soft text-chalk/55 hover:text-chalk hidden h-9 min-w-9 items-center sm:flex justify-center !rounded-full px-2.5 transition-colors xl:w-44 xl:justify-start xl:px-3.5"
            >
              <span className="relative z-10 flex w-full items-center gap-2">
                <SearchIcon size={15} />
                <span className="hidden flex-1 text-left text-[13px] xl:block">Search…</span>
                <kbd className="border-chalk/15 hidden rounded border px-1 text-[10px] xl:block">
                  {isMac ? '⌘K' : 'Ctrl K'}
                </kbd>
              </span>
            </button>

            {/* On phones the theme button moves into the menu sheet: the bar holds the account button instead. */}
            <span className={accountsOpen ? 'hidden sm:block' : undefined}>
              <ThemeToggle />
            </span>

            {accountsOpen && <AccountButton />}
            {accountsOpen && <CartButton />}

            {/* The call to action on every page: demos and workshop rentals.
                The waitlist stays in the Shop panel. */}
            <Link
              to="/contact"
              className={`from-sun via-gold to-ember text-onbrand rounded-full bg-gradient-to-br px-4 py-2 text-[13px] font-semibold whitespace-nowrap shadow-[0_10px_36px_-10px_rgba(255,201,60,0.75)] transition-transform hover:-translate-y-0.5 ${accountsOpen ? 'hidden sm:block' : ''}`}
            >
              {/* With the account and cart buttons, a phone bar has no room for it: it is in the menu sheet there. */}
              <span className="sm:hidden">Demo</span>
              <span className="hidden sm:inline">Book a demo</span>
            </Link>

            {/* Mobile menu toggle */}
            <button
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="glass-soft text-chalk flex h-9 w-9 items-center justify-center !rounded-full lg:hidden"
            >
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
                <path
                  d={menuOpen ? 'M3 3l9 9M12 3l-9 9' : 'M2 4.5h11M2 10.5h11'}
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </nav>

        {/* Mobile sheet */}
        {menuOpen && (
          <div
            data-lenis-prevent
            className="glass-strong absolute inset-x-4 top-[calc(100%+0.5rem)] max-h-[75vh] overflow-y-auto p-2 lg:hidden"
          >
            <div className="relative z-10">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  setSearchOpen(true)
                }}
                className="border-chalk/10 text-chalk/50 m-2 flex w-[calc(100%-1rem)] items-center gap-2.5 rounded-2xl border px-4 py-3 text-left text-sm sm:hidden"
              >
                <SearchIcon size={15} /> Search modules, prices, shapes…
              </button>
              {accountsOpen && (
                <div className="text-chalk/80 flex items-center justify-between px-4 py-1.5 text-sm font-medium sm:hidden">
                  Light or dark theme
                  <ThemeToggle />
                </div>
              )}
              {MOBILE_GROUPS.map((g) => (
                <div key={g.title} className="py-1">
                  <p className="text-chalk/35 px-4 pt-2 pb-1 text-[10px] font-semibold tracking-[0.2em] uppercase">
                    {g.title}
                  </p>
                  <ul className="flex flex-col">
                    {g.items.map((item) => {
                      const on = path === item.path
                      return (
                        <li key={item.path}>
                          <Link
                            to={item.path}
                            onClick={() => setMenuOpen(false)}
                            aria-current={on ? 'page' : undefined}
                            className={`flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-left text-sm font-medium transition-colors hover:bg-white/5 ${
                              on ? 'text-accent' : 'text-chalk/80 hover:text-accent'
                            }`}
                          >
                            {item.label}
                            {on && <span className="bg-gold h-1.5 w-1.5 rounded-full" />}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <SiteSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  )
}
