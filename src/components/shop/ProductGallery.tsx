// REUSE-CHECKED: gallery|lightbox|zoom|slideshow -> ConfigGallery has a lightbox, but it is typed to Configuration (title/note/family captions); product photos need zoom, swipe and a see-all grid, so this is its own component on the same patterns (motion, pauseScroll, useReducedMotion).

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useInView } from 'motion/react'
import { imageAltFor, imageNote } from '@/content/catalog'
import { RenderTag } from '@/components/shop/CardPhotos'
import { NoPhoto } from '@/components/shop/ShopParts'
import type { CatalogItem } from '@/content/catalog'
import { fitted, thumb } from '@/content/thumbs'
import { useReducedMotion } from '@/hooks/useEnvironment'
import { pauseScroll, resumeScroll } from '@/lib/scroll'

/** How long each photo holds before the stage moves on by itself. */
const ADVANCE_MS = 4000
/** After someone picks a photo, wait this long before moving on by itself again. */
const REST_MS = 12000
/** How wide the stage is shown: half the page beside the text on a computer, the whole width on a phone. */
const STAGE_SIZES = '(min-width: 1024px) 50vw, 100vw'
/** Horizontal drag, in px, that counts as a swipe. */
const SWIPE_PX = 40
const ZOOM = 2.2

/** True on a mouse/trackpad, where hover-to-zoom makes sense. */
function useFinePointer() {
  const [fine, setFine] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    setFine(mq.matches)
    const on = () => setFine(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return fine
}

/** Swipe left/right on touch. Returns pointer handlers plus a flag that eats the click a swipe ends with. */
function useSwipe(onStep: (d: number) => void) {
  const start = useRef<number | null>(null)
  const swiped = useRef(false)
  return {
    swiped,
    handlers: {
      onPointerDown: (e: ReactPointerEvent) => {
        swiped.current = false
        start.current = e.pointerType === 'mouse' ? null : e.clientX
      },
      onPointerUp: (e: ReactPointerEvent) => {
        if (start.current === null) return
        const dx = e.clientX - start.current
        start.current = null
        if (Math.abs(dx) > SWIPE_PX) {
          swiped.current = true
          onStep(dx < 0 ? 1 : -1)
        }
      },
    },
  }
}

function Arrow({ dir, onClick, label, className = '' }: { dir: 'prev' | 'next'; onClick: () => void; label: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      aria-label={label}
      className={`absolute top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition hover:scale-110 hover:bg-black/65 ${
        dir === 'next' ? 'right-3' : 'left-3'
      } ${className}`}
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d={dir === 'next' ? 'M6 3l5 5-5 5' : 'M10 3L5 8l5 5'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

const GridIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <rect x="1" y="1" width="6" height="6" rx="1.2" />
    <rect x="9" y="1" width="6" height="6" rx="1.2" />
    <rect x="1" y="9" width="6" height="6" rx="1.2" />
    <rect x="9" y="9" width="6" height="6" rx="1.2" />
  </svg>
)

/* ============================================================================
   Lightbox — full screen, click to zoom, arrows / keys / swipe, see-all grid.
   ========================================================================= */

function Lightbox({
  item,
  index,
  startInGrid,
  onClose,
  onSelect,
}: {
  item: CatalogItem
  index: number
  startInGrid: boolean
  onClose: () => void
  onSelect: (i: number) => void
}) {
  const n = item.images.length
  const [grid, setGrid] = useState(startInGrid)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)

  const step = useCallback(
    (d: number) => {
      setZoom(null)
      onSelect((index + d + n) % n)
    },
    [index, n, onSelect],
  )
  const { swiped, handlers } = useSwipe(step)

  useEffect(() => {
    pauseScroll()
    closeRef.current?.focus()
    return () => resumeScroll()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoom) setZoom(null)
        else onClose()
      }
      if (grid) return
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [grid, zoom, step, onClose])

  // Keep the active thumbnail visible in the bottom strip (horizontal only — never scroll the page).
  useEffect(() => {
    const strip = stripRef.current
    const el = strip?.children[index] as HTMLElement | undefined
    if (strip && el) strip.scrollTo({ left: el.offsetLeft - strip.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' })
  }, [index, grid])

  const src = item.images[index]
  const at = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${item.name} photos`}
      className="fixed inset-0 z-[100] flex flex-col bg-black/92 text-white backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
        <span className="shrink-0 text-sm font-semibold whitespace-nowrap text-white/80 tabular-nums">
          {grid ? `${n} photos` : `${index + 1} / ${n}`}
        </span>
        <span className="hidden truncate text-sm text-white/45 sm:block">{item.name}</span>
        <button
          type="button"
          onClick={() => {
            setZoom(null)
            setGrid((g) => !g)
          }}
          className="ml-auto inline-flex shrink-0 items-center gap-2 rounded-full whitespace-nowrap bg-white/10 px-3.5 py-2 text-[13px] font-semibold transition-colors hover:bg-white/20"
        >
          <GridIcon /> {grid ? 'Back to photo' : 'See all'}
        </button>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {grid ? (
        /* See all */
        <div className="flex-1 overflow-y-auto px-4 pb-8 sm:px-6">
          <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {item.images.map((img, i) => (
              <li key={img}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(i)
                    setGrid(false)
                  }}
                  className={`relative block aspect-[4/3] w-full overflow-hidden rounded-xl transition ${
                    i === index ? 'ring-gold ring-2' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <img src={thumb(img)} alt={imageAltFor(item, img, i)} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" />
                  <RenderTag src={img} className="bottom-2 left-2" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          {/* Viewer */}
          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-2 sm:px-16" {...handlers}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={src}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="flex h-full w-full items-center justify-center"
              >
                <div
                  className={`relative max-h-full overflow-hidden ${zoom ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
                  onClick={(e) => {
                    if (swiped.current) return
                    setZoom((z) => (z ? null : at(e)))
                  }}
                  onMouseMove={(e) => zoom && setZoom(at(e))}
                >
                  <img
                    src={src}
                    alt={imageAltFor(item, src, index)}
                    draggable={false}
                    className="block max-h-[calc(100vh-11rem)] w-auto max-w-full object-contain transition-transform duration-200 ease-out select-none"
                    style={zoom ? { transform: `scale(${ZOOM})`, transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
                  />
                  <RenderTag src={src} />
                </div>
              </motion.div>
            </AnimatePresence>
            {n > 1 && (
              <>
                <Arrow dir="prev" onClick={() => step(-1)} label="Previous photo" />
                <Arrow dir="next" onClick={() => step(1)} label="Next photo" />
              </>
            )}
          </div>
          <p className="py-1 text-center text-xs text-white/40">{zoom ? 'Move to look around · click to zoom out' : 'Click the photo to zoom'}</p>

          {/* Strip */}
          <div ref={stripRef} className="flex gap-2 overflow-x-auto px-4 pt-1 pb-4 [scrollbar-width:none] sm:justify-center sm:px-6">
            {item.images.map((img, i) => (
              <button
                key={img}
                type="button"
                onClick={() => {
                  setZoom(null)
                  onSelect(i)
                }}
                aria-label={`Photo ${i + 1}`}
                aria-current={i === index ? 'true' : undefined}
                className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-16 sm:w-16 ${
                  i === index ? 'border-gold' : 'border-transparent opacity-55 hover:opacity-100'
                }`}
              >
                <img src={thumb(img, 's')} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </>
      )}
    </motion.div>
  )
}

/* ============================================================================
   Gallery — stage that slides by itself, hover zoom, thumbnails, see all.
   ========================================================================= */

export function ProductGallery({ item }: { item: CatalogItem }) {
  const n = item.images.length
  const [index, setIndex] = useState(0)
  const [hovering, setHovering] = useState(false)
  /** Someone just picked a photo: hold it, then start moving again. */
  const [touched, setTouched] = useState(false)
  const [lightbox, setLightbox] = useState<null | 'photo' | 'grid'>(null)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)

  const reduced = useReducedMotion()
  const fine = useFinePointer()
  const stageRef = useRef<HTMLDivElement>(null)
  const thumbsRef = useRef<HTMLDivElement>(null)
  const inView = useInView(stageRef, { margin: '-15% 0px -15% 0px' })

  const go = useCallback((i: number) => setIndex(((i % n) + n) % n), [n])
  const step = useCallback(
    (d: number) => {
      setTouched(true)
      setIndex((i) => (i + d + n) % n)
    },
    [n],
  )
  const { swiped, handlers } = useSwipe(step)

  // Slide on by itself, like a store listing — only while on screen, not hovered, and not just after someone picked a photo.
  useEffect(() => {
    if (reduced || !inView || hovering || touched || lightbox || n < 2) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % n), ADVANCE_MS)
    return () => window.clearInterval(id)
  }, [reduced, inView, hovering, touched, lightbox, n])

  useEffect(() => {
    if (!touched || hovering || lightbox) return
    const id = window.setTimeout(() => setTouched(false), REST_MS)
    return () => window.clearTimeout(id)
  }, [touched, hovering, lightbox, index])

  // Warm the next photo so the crossfade never lands on a blank frame.
  useEffect(() => {
    if (n < 2) return
    const img = new Image()
    const next = fitted(item.images[(index + 1) % n], STAGE_SIZES)
    if (next.srcSet) {
      img.sizes = next.sizes!
      img.srcset = next.srcSet
    }
    img.src = next.src
  }, [index, n, item.images])

  // Keep the active thumbnail in view inside its row (horizontal only).
  useEffect(() => {
    const row = thumbsRef.current
    const el = row?.children[index] as HTMLElement | undefined
    if (row && el && row.scrollWidth > row.clientWidth) {
      row.scrollTo({ left: el.offsetLeft - row.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' })
    }
  }, [index])

  const src = item.images[index] ?? item.images[0]
  if (!src)
    return (
      <div className="glass bg-ink relative aspect-[4/3] overflow-hidden">
        <NoPhoto item={item} large />
      </div>
    )

  return (
    <div>
      <div
        ref={stageRef}
        className="glass bg-ink group relative aspect-[4/3] overflow-hidden"
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => {
          setHovering(false)
          setZoom(null)
        }}
      >
        <button
          type="button"
          aria-label={`Open photo ${index + 1} of ${n} full screen`}
          className={`absolute inset-0 z-0 block h-full w-full overflow-hidden ${fine ? 'cursor-zoom-in' : ''}`}
          onClick={() => {
            if (swiped.current) return
            setTouched(true)
            setLightbox('photo')
          }}
          onMouseMove={(e) => {
            if (!fine) return
            const r = e.currentTarget.getBoundingClientRect()
            setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
          }}
          {...handlers}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img
              key={src}
              {...fitted(src, STAGE_SIZES)}
              alt={imageAltFor(item, src, index)}
              draggable={false}
              // The first picture is what the page is about: never wait for it.
              fetchPriority={index === 0 ? 'high' : 'auto'}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-150 ease-out select-none"
              style={zoom ? { transform: `scale(${ZOOM})`, transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
            />
          </AnimatePresence>
        </button>

        {n > 1 && (
          <>
            <Arrow dir="prev" onClick={() => step(-1)} label="Previous photo" className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100" />
            <Arrow dir="next" onClick={() => step(1)} label="Next photo" className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100" />

            {/* Dots, with the active one filling up while it waits to move on */}
            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5">
              {item.images.map((img, i) => (
                <span key={img} className={`relative h-1.5 overflow-hidden rounded-full shadow-[0_0_4px_rgb(0_0_0/0.55)] bg-white/45 transition-all duration-300 ${i === index ? 'w-6' : 'w-1.5'}`}>
                  {i === index && (
                    <span
                      key={`${index}-${touched || hovering || reduced}`}
                      className="absolute inset-y-0 left-0 rounded-full bg-white"
                      style={
                        touched || hovering || reduced || lightbox
                          ? { width: '100%' }
                          : { width: '0%', animation: `nr-fill ${ADVANCE_MS}ms linear forwards` }
                      }
                    />
                  )}
                </span>
              ))}
            </div>
          </>
        )}

        <RenderTag src={src} />
        <span className="pointer-events-none absolute top-3 right-3 z-10 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold text-white tabular-nums backdrop-blur-md">
          {index + 1} / {n}
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between gap-3 text-xs">
        <span className="text-chalk/45">{fine ? 'Hover to zoom · click for full screen' : 'Swipe for more · tap for full screen'}</span>
        {n > 1 && (
          <button
            type="button"
            onClick={() => {
              setTouched(true)
              setLightbox('grid')
            }}
            className="text-chalk/70 hover:text-accent -my-2 inline-flex items-center gap-1.5 py-2 font-semibold transition-colors"
          >
            <GridIcon /> See all {n} photos
          </button>
        )}
      </div>

      {imageNote(src, item.kit) && <p className="text-chalk/70 mt-2 text-[13px]">{imageNote(src, item.kit)}</p>}

      {n > 1 && (
        <div ref={thumbsRef} className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {item.images.map((img, i) => (
            <button
              key={img}
              type="button"
              onClick={() => {
                setTouched(true)
                go(i)
              }}
              onMouseEnter={() => {
                if (!fine) return
                setTouched(true)
                go(i)
              }}
              aria-label={`Photo ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-colors sm:h-20 sm:w-20 ${
                i === index ? 'border-gold' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img src={thumb(img, 's')} alt={imageAltFor(item, img, i)} loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Portalled to <body>: the page column is transformed (reveal animation), which would trap position:fixed inside it. */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {lightbox && (
              <Lightbox item={item} index={index} startInGrid={lightbox === 'grid'} onClose={() => setLightbox(null)} onSelect={go} />
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  )
}
