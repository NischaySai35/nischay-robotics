// REUSE-CHECKED: releases|api.github|download -> only Admin's CSV export and a video comment; nothing fetched GitHub releases.

import { useEffect, useState } from 'react'
import { software } from '@/content/site'

/**
 * The Tetrobot app's downloads (Windows + Android), resolved from GitHub at view time.
 *
 * Installer filenames carry the version (…-Setup-0.1.6.exe), so a hard-coded
 * link would go stale on every release. Instead we ask GitHub's public API for
 * the *latest* release and pick each platform's file by pattern. Publish a new
 * release on GitHub and the site serves it on the next page view — no deploy.
 *
 * Unauthenticated API calls are limited to 60 an hour per visitor IP, so the
 * answer is cached for the session. If the call fails for any reason, every
 * button falls back to the release page on GitHub, which always works.
 */

export type PlatformId = 'windows' | 'android'

export type Platform = {
  id: PlatformId
  os: 'windows' | 'android'
  label: string
  detail: string
  /** Matches the asset filename, independent of version. */
  match: RegExp
}

/**
 * Order = display order. The names are anchored so the separate "Tetrobot2"
 * edition can never be picked up by mistake. Releases may also hold macOS or
 * Linux builds; those are untested on a real robot, so the site doesn't list them.
 */
export const PLATFORMS: readonly Platform[] = [
  { id: 'windows', os: 'windows', label: 'Windows', detail: 'Installer · .exe · 64-bit', match: /^tetrobot-setup-.*\.exe$/i },
  { id: 'android', os: 'android', label: 'Android', detail: 'Phone or tablet · .apk · Android 7+', match: /^tetrobot-\d.*\.apk$/i },
]

export type ResolvedAsset = { url: string; sizeMB: number | null; name: string | null }

export type ReleaseState =
  | { status: 'loading' }
  | {
      status: 'ready'
      version: string
      publishedAt: string
      pageUrl: string
      assets: Partial<Record<PlatformId, ResolvedAsset>>
    }
  | { status: 'fallback' }

const CACHE_KEY = `nr-release:${software.repo}`
const CACHE_MS = 10 * 60 * 1000

type GhAsset = { name: string; size: number; browser_download_url: string }
type GhRelease = { tag_name: string; published_at: string; html_url: string; assets: GhAsset[] }

function resolve(r: GhRelease): Extract<ReleaseState, { status: 'ready' }> {
  const assets: Partial<Record<PlatformId, ResolvedAsset>> = {}
  for (const p of PLATFORMS) {
    const a = r.assets.find((x) => p.match.test(x.name))
    if (a) assets[p.id] = { url: a.browser_download_url, sizeMB: Math.round(a.size / 1e6), name: a.name }
  }
  return { status: 'ready', version: r.tag_name, publishedAt: r.published_at, pageUrl: r.html_url, assets }
}

export function useLatestRelease(): ReleaseState {
  const [state, setState] = useState<ReleaseState>(() => {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY)
      if (raw) {
        const { at, release } = JSON.parse(raw) as { at: number; release: GhRelease }
        if (Date.now() - at < CACHE_MS) return resolve(release)
      }
    } catch {
      /* private mode / blocked storage — just fetch */
    }
    return { status: 'loading' }
  })

  useEffect(() => {
    if (state.status !== 'loading') return
    const ctrl = new AbortController()
    fetch(`https://api.github.com/repos/${software.repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: ctrl.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<GhRelease>) : Promise.reject(new Error(String(res.status)))))
      .then((release) => {
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), release }))
        } catch {
          /* ignore */
        }
        setState(resolve(release))
      })
      .catch((err: unknown) => {
        if ((err as Error).name === 'AbortError') return
        console.warn('[releases] GitHub lookup failed, linking to the release page instead', err)
        setState({ status: 'fallback' })
      })
    return () => ctrl.abort()
  }, [state.status])

  return state
}

/** The visitor's platform for the "recommended" button; null = no app for it (iPhone, Mac, Linux). */
export function detectPlatform(): PlatformId | null {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
  const ua = navigator.userAgent
  const platform = nav.userAgentData?.platform ?? ''

  if (/iphone|ipad|ipod/i.test(ua)) return null // no iOS app
  if (/android/i.test(ua)) return 'android'
  if (/win/i.test(platform) || /windows/i.test(ua)) return 'windows'
  return null
}
