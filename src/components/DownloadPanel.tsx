// REUSE-CHECKED: download|installer|platform -> nothing existed; data comes from lib/releases.ts.

import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { software } from '@/content/site'
import { detectPlatform, PLATFORMS, useLatestRelease } from '@/lib/releases'
import type { Platform, PlatformId, ReleaseState } from '@/lib/releases'

/* -- OS marks -------------------------------------------------------------- */

function OsIcon({ os, size = 18 }: { os: Platform['os']; size?: number }) {
  if (os === 'windows')
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M2 4.5 10 3.4v8H2zM11 3.3 22 1.8v9.6H11zM2 12.5h8v8.1L2 19.5zM11 12.5h11v9.7l-11-1.5z" />
      </svg>
    )
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M7.1 4.2a.6.6 0 0 1 1-.6l1.5 2.5a8.6 8.6 0 0 1 4.8 0l1.5-2.5a.6.6 0 0 1 1 .6l-1.4 2.4A8.5 8.5 0 0 1 20.5 14h-17a8.5 8.5 0 0 1 5-7.4zM8.4 9.6a1 1 0 1 0 0 2 1 1 0 0 0 0-2m7.2 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2M3.5 15.4h17v3.1a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"
      />
    </svg>
  )
}

function DownloadGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
    </svg>
  )
}

/* -- Data helpers ---------------------------------------------------------- */

function usePlatform(): PlatformId | null {
  const [p, setP] = useState<PlatformId | null>(null)
  // After mount, not in useState: the server render can't know the platform.
  useEffect(() => setP(detectPlatform()), [])
  return p
}

/** URL for a platform: the exact installer if known, else the release page. */
function hrefFor(state: ReleaseState, id: PlatformId) {
  if (state.status === 'ready') return state.assets[id]?.url ?? state.pageUrl
  return software.releasesUrl
}

function sizeFor(state: ReleaseState, id: PlatformId) {
  return state.status === 'ready' ? state.assets[id]?.sizeMB ?? null : null
}

function versionLine(state: ReleaseState): ReactNode {
  if (state.status === 'loading') return 'Checking for the latest version…'
  if (state.status === 'fallback') return 'Latest version on GitHub'
  const date = new Date(state.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  return (
    <>
      Latest <span className="text-chalk font-semibold">{state.version}</span> · released {date}
    </>
  )
}

/* -- Terms tick ------------------------------------------------------------ */

/** Change the date when the app terms change, so everyone is asked again. */
const TERMS_KEY = 'nr-app-terms'
const TERMS_VERSION = '2027-01-01'
const TERMS_PATH = '/policies/app'
const TICK_PATH = '/software#download'

/** Remembered in this browser only. Ticked once, every download button works directly. */
function useTermsTick(): [boolean, (v: boolean) => void] {
  const [agreed, setAgreed] = useState(false)
  useEffect(() => {
    try {
      setAgreed(localStorage.getItem(TERMS_KEY) === TERMS_VERSION)
    } catch {
      /* blocked storage: ask each time */
    }
  }, [])
  const set = (v: boolean) => {
    setAgreed(v)
    try {
      if (v) localStorage.setItem(TERMS_KEY, TERMS_VERSION)
      else localStorage.removeItem(TERMS_KEY)
    } catch {
      /* ignore */
    }
  }
  return [agreed, set]
}

/** A download link once the terms are ticked; before that, a button that points at the tick box. */
function TermsLink({
  href,
  onBlocked,
  className,
  newTab,
  children,
}: {
  href: string
  /** Set = not ticked yet. */
  onBlocked?: () => void
  className: string
  newTab?: boolean
  children: ReactNode
}) {
  if (onBlocked)
    return (
      <button type="button" onClick={onBlocked} className={className}>
        {children}
      </button>
    )
  return (
    <a href={href} target={newTab ? '_blank' : undefined} rel="noreferrer noopener" className={className}>
      {children}
    </a>
  )
}

/* -- Primary button -------------------------------------------------------- */

function PrimaryDownload({
  state,
  platform,
  href,
  onBlocked,
}: {
  state: ReleaseState
  platform: Platform | null
  /** Overrides the file link, e.g. to send a first-time visitor to the tick box. */
  href?: string
  onBlocked?: () => void
}) {
  const base =
    'from-sun via-gold to-ember text-onbrand group inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-br px-6 py-3.5 text-sm font-bold shadow-[0_10px_36px_-10px_rgba(255,201,60,0.75)] transition-all duration-300 hover:-translate-y-0.5'

  if (!platform) {
    // iPhone, Mac, Linux or unknown: no app to suggest; send them to every file.
    return (
      <TermsLink href={href ?? software.releasesUrl} newTab={!href} onBlocked={onBlocked} className={base}>
        <DownloadGlyph /> See all downloads
      </TermsLink>
    )
  }
  const size = sizeFor(state, platform.id)
  return (
    <TermsLink href={href ?? hrefFor(state, platform.id)} onBlocked={onBlocked} className={base}>
      <OsIcon os={platform.os} size={17} />
      <span className="whitespace-nowrap">Download for {platform.label}</span>
      {/* Size hidden on phones — it wrapped the button onto three lines. */}
      {size && <span className="hidden font-medium whitespace-nowrap opacity-70 sm:inline">· {size} MB</span>}
    </TermsLink>
  )
}

/* -- Full panel: Tetrobot page --------------------------------------------- */

export function DownloadPanel() {
  const state = useLatestRelease()
  const detected = usePlatform()
  const mine = PLATFORMS.find((p) => p.id === detected) ?? null
  const [agreed, setAgreed] = useTermsTick()
  const [missed, setMissed] = useState(false)
  const box = useRef<HTMLInputElement>(null)
  const onBlocked = agreed
    ? undefined
    : () => {
        setMissed(true)
        box.current?.focus({ preventScroll: true })
        box.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }

  return (
    <div className="glass-strong p-6 sm:p-8">
      <div className="relative z-10">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
          <div className="max-w-xl">
            <p className="font-display text-xl font-bold">{software.name}</p>
            <p className="text-chalk/60 mt-2 text-sm leading-relaxed">{software.blurb}</p>
            <p className="text-chalk/45 mt-3 flex items-center gap-2 text-[13px]">
              <span className={`h-1.5 w-1.5 rounded-full ${state.status === 'loading' ? 'bg-chalk/30 animate-pulse' : 'bg-[#3BA55C]'}`} />
              {versionLine(state)}
            </p>
          </div>
          <div className="shrink-0">
            <PrimaryDownload state={state} platform={mine} onBlocked={onBlocked} />
            {mine && <p className="text-chalk/35 mt-2 text-center text-[12px] xl:text-right">Picked for this device</p>}
          </div>
        </div>

        <div
          className={`mt-6 rounded-2xl border px-4 py-3 transition-colors ${
            missed && !agreed ? 'border-ember bg-ember/[0.08]' : 'border-chalk/15 bg-chalk/[0.03]'
          }`}
        >
          <div className="flex items-start gap-3">
            <input
              ref={box}
              id="app-terms"
              type="checkbox"
              checked={agreed}
              onChange={(e) => {
                setAgreed(e.target.checked)
                setMissed(false)
              }}
              aria-describedby={missed && !agreed ? 'app-terms-missed' : undefined}
              className="accent-gold mt-0.5 h-5 w-5 shrink-0 cursor-pointer"
            />
            <div className="text-sm leading-relaxed">
              <label htmlFor="app-terms" className="text-chalk cursor-pointer">
                I have read and agree to the
              </label>{' '}
              <a href={TERMS_PATH} target="_blank" rel="noopener" className="text-accent hover:text-sun font-semibold underline">
                app terms
              </a>
              <p className="text-chalk/50 text-[13px]">Free for home, hobby, school and college. Ask us before you sell.</p>
            </div>
          </div>
          <p id="app-terms-missed" role="alert" className="text-chalk text-[13px] font-semibold">
            {missed && !agreed && <span className="mt-2 block pl-8">Please tick this box first. Then press download again.</span>}
          </p>
        </div>

        <ul className="mt-4 grid gap-2.5 md:grid-cols-2">
          {PLATFORMS.map((p) => {
            const size = sizeFor(state, p.id)
            const isMine = p.id === detected
            return (
              <li key={p.id}>
                <TermsLink
                  href={hrefFor(state, p.id)}
                  onBlocked={onBlocked}
                  className={`group flex w-full items-center gap-3.5 text-left rounded-2xl border px-4 py-3 transition-colors ${
                    isMine ? 'border-gold/50 bg-gold/[0.07]' : 'border-chalk/10 hover:bg-chalk/[0.04]'
                  }`}
                >
                  <span className="text-accent shrink-0">
                    <OsIcon os={p.os} size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-chalk block text-sm font-semibold">{p.label}</span>
                    <span className="text-chalk/45 block text-[12px]">
                      {p.detail}
                      {size ? ` · ${size} MB` : ''}
                    </span>
                  </span>
                  <span className="text-chalk/40 group-hover:text-accent shrink-0 transition-colors">
                    <DownloadGlyph />
                  </span>
                </TermsLink>
              </li>
            )
          })}
        </ul>

        <div className="mt-6 flex flex-col gap-3 border-t border-chalk/10 pt-5 text-[12px] leading-relaxed sm:flex-row sm:items-start sm:justify-between">
          <p className="text-chalk/45 max-w-2xl">{software.firstLaunch}</p>
          <TermsLink
            href={state.status === 'ready' ? state.pageUrl : software.releasesUrl}
            newTab
            onBlocked={onBlocked}
            className="text-accent hover:text-sun shrink-0 text-left font-semibold"
          >
            Release notes & all files ↗
          </TermsLink>
        </div>
      </div>
    </div>
  )
}

/* -- Hero button ----------------------------------------------------------- */

/**
 * One glass button for the hero. Windows and Android visitors get their file
 * directly (latest release) once the app terms are ticked; everyone else goes
 * to the full panel, where the tick box is.
 */
export function HeroDownloadButton() {
  const state = useLatestRelease()
  const [agreed] = useTermsTick()
  const detected = usePlatform()
  const mine = PLATFORMS.find((p) => p.id === detected) ?? null

  const cls =
    'glass-soft text-chalk group relative inline-flex items-center justify-center gap-2 !rounded-full px-6 py-3 text-sm font-semibold tracking-tight transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-chalk/[0.06]'

  const label = (
    <span className="relative z-10 inline-flex items-center gap-2">
      {mine ? <OsIcon os={mine.os} size={15} /> : <DownloadGlyph />}
      Download{mine ? ` for ${mine.label}` : ' the app'}
    </span>
  )

  if (!mine || !agreed) {
    return (
      <a href={TICK_PATH} className={cls}>
        {label}
      </a>
    )
  }
  return (
    <a href={hrefFor(state, mine.id)} rel="noreferrer noopener" className={cls} title={`${software.name} — latest release`}>
      {label}
    </a>
  )
}

/* -- Compact: home page ---------------------------------------------------- */

export function DownloadCompact() {
  const state = useLatestRelease()
  const [agreed] = useTermsTick()
  const detected = usePlatform()
  const mine = PLATFORMS.find((p) => p.id === detected) ?? null
  const others = PLATFORMS.filter((p) => p.id !== mine?.id)

  return (
    <div>
      <PrimaryDownload state={state} platform={mine} href={agreed ? undefined : TICK_PATH} />
      <p className="text-chalk/45 mt-3 text-[12px]">{versionLine(state)}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {others.map((p) => (
          <a
            key={p.id}
            href={agreed ? hrefFor(state, p.id) : TICK_PATH}
            rel="noreferrer noopener"
            className="glass-soft text-chalk/75 hover:text-accent inline-flex items-center gap-2 !rounded-full px-3.5 py-2 text-[12px] font-semibold transition-colors"
          >
            <span className="relative z-10 inline-flex items-center gap-2">
              <OsIcon os={p.os} size={14} />
              {p.label}
            </span>
          </a>
        ))}
      </div>
    </div>
  )
}
