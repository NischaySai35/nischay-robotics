import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { HeroDownloadButton } from '@/components/DownloadPanel'
import { Link } from '@/components/ui/Link'
import { Button, ArrowIcon } from '@/components/ui/primitives'
import { WireIcon } from '@/components/ui/WireIcon'
import { findProduct, inr, productPath } from '@/content/catalog'
import { kitContents, kits } from '@/content/prices'
import { OrderNow } from '@/components/account/OrderNow'
import { company, hero, kitVideo, links } from '@/content/site'
import { thumb } from '@/content/thumbs'
import { wires } from '@/content/wires'
import { navigate } from '@/lib/router'
import { useVideoPlayer } from '@/lib/videoContext'

const largeKit = findProduct(kits.large.slug)

const EASE = [0.16, 1, 0.3, 1] as const

/** Decorative cluster — three rounded cubes that the gooey filter fuses into
 *  one body as they orbit and turn. Squares rather than circles so the ornament
 *  matches the cube droplets in the background. aria-hidden; pure ornament. */
function GooCluster() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 60"
      className="goo h-9 w-[72px] overflow-visible"
      fill="none"
    >
      <g fill="#FFC93C">
        <motion.rect
          width="21"
          height="21"
          rx="5"
          x="19.5"
          y="19.5"
          animate={{ x: [19.5, 33.5, 19.5], y: [19.5, 13.5, 19.5], rotate: [0, 45, 0] }}
          style={{ originX: '30px', originY: '30px' }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.rect
          width="27"
          height="27"
          rx="6.5"
          x="46.5"
          y="16.5"
          animate={{ y: [16.5, 20.5, 16.5], rotate: [0, -30, 0] }}
          style={{ originX: '60px', originY: '30px' }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.rect
          width="17"
          height="17"
          rx="4"
          x="81.5"
          y="21.5"
          animate={{ x: [81.5, 67.5, 81.5], y: [21.5, 28.5, 21.5], rotate: [0, 60, 0] }}
          style={{ originX: '90px', originY: '30px' }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
      </g>
    </svg>
  )
}

export function Hero() {
  const play = useVideoPlayer()

  return (
    <section
      id="top"
      className="relative z-10 flex min-h-[100svh] flex-col justify-center px-5 pt-32 pb-20 sm:px-8"
    >
      <div className="mx-auto grid w-full max-w-6xl items-start gap-x-[clamp(1.5rem,3vw,3rem)] gap-y-12 lg:grid-cols-[minmax(0,1fr)_clamp(300px,28vw,400px)]">
       <div className="@container min-w-0">
        {/* Eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="flex flex-wrap items-center gap-2.5"
        >
         <span className="glass-soft inline-flex items-center gap-2.5 !rounded-full px-4 py-2">
          <span className="relative flex h-2 w-2">
            <span className="bg-gold absolute inline-flex h-full w-full rounded-full opacity-75 [animation:pulse-ring_2.4s_ease-out_infinite]" />
            <span className="bg-gold relative inline-flex h-2 w-2 rounded-full" />
          </span>
          <span className="text-chalk/75 text-[11px] font-semibold tracking-[0.22em] uppercase">
            {hero.eyebrow}
          </span>
         </span>
          {/* The small door to the other thing we make. */}
          <Link
            to={wires.path}
            className="glass-soft text-chalk hover:text-accent inline-flex items-center gap-2 !rounded-full px-3.5 py-2 text-[12px] font-semibold transition-colors"
          >
            <WireIcon /> {wires.line} <ArrowIcon />
          </Link>
        </motion.div>

        {/* Title */}
        <h1 className="mt-8 text-[clamp(2.6rem,16.5cqw,7.2rem)] leading-[0.94]">
          {hero.titleLines.map((line, i) => (
            <motion.span
              key={line}
              className="block"
              initial={{ opacity: 0, y: 34, filter: 'blur(12px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 1, delay: 0.12 + i * 0.11, ease: EASE }}
            >
              {i === hero.titleLines.length - 1 ? (
                <span className="text-iridescent">{line}</span>
              ) : (
                line
              )}
              {/* Each line is its own block; the space keeps the words apart for search engines and screen readers. */}
              {i < hero.titleLines.length - 1 && ' '}
            </motion.span>
          ))}
        </h1>

        {/* Body + goo ornament */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
          className="mt-9 flex max-w-2xl items-start gap-4"
        >
          <div className="mt-1 hidden shrink-0 sm:block">
            <GooCluster />
          </div>
          <p className="text-chalk/70 text-base leading-relaxed text-pretty sm:text-lg">
            {hero.body}
          </p>
        </motion.div>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.62, ease: EASE }}
          className="mt-10 flex flex-wrap items-center gap-3"
        >
          {largeKit && (
            <OrderNow item={largeKit}>
              {' '}
              <ArrowIcon />
            </OrderNow>
          )}
          <Button variant="glass" onClick={() => navigate('/contact')}>
            Book a demo
          </Button>
          {/* Always the latest release, for the visitor's own OS. */}
          <HeroDownloadButton />
          <Button variant="glass" onClick={() => play(kitVideo.id, kitVideo.title)}>
            <PlayGlyph /> Watch the demo
          </Button>
          <Button variant="quiet" href={links.github} external>
            <GithubIcon /> GitHub
          </Button>
        </motion.div>

        {/* Stats */}
        <motion.dl
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.78, ease: EASE }}
          className="mt-16 grid max-w-2xl grid-cols-3 gap-3 sm:gap-5"
        >
          {hero.stats.map((s) => (
            <div key={s.label} className="glass px-4 py-4 sm:px-5 sm:py-5">
              {/* Sized down hard on mobile: one of these values is a price now,
                  and "₹29,999" overflows a third of a 390px screen at text-2xl. */}
              <dt className="text-gold-grad font-display relative z-10 text-[1.15rem] font-bold sm:text-3xl">
                {s.value}
              </dt>
              <dd className="text-chalk/55 relative z-10 mt-1.5 text-[11px] leading-snug sm:text-xs">
                {s.label}
              </dd>
            </div>
          ))}
        </motion.dl>
       </div>

        <HeroKit />
      </div>

      {/* Scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.3 }}
        // Hidden on short screens, where it landed on top of the stat cards.
        className="pointer-events-none absolute inset-x-0 bottom-7 flex flex-col items-center gap-2 [@media(max-height:940px)]:hidden"
      >
        <span className="text-chalk/35 text-[10px] font-medium tracking-[0.3em] uppercase">
          {company.location.split(',')[0]}
        </span>
        <div className="border-chalk/20 flex h-9 w-5 items-start justify-center rounded-full border pt-1.5">
          <motion.span
            className="bg-gold h-1.5 w-1 rounded-full"
            animate={{ y: [0, 10, 0], opacity: [1, 0.2, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      </motion.div>
    </section>
  )
}

/* -- The kit that ships today, beside the headline ----------------------------
   One photo frame that steps through what the same parts become — the
   headline's promise, shown with the real kit — with the buy button under it. */

const KIT_SHAPES = [
  { src: '/products/tetrobot-v1/hero-rover.jpg', label: 'Rover with a gripper and a camera', alt: 'TETROBOT rover on four mecanum wheels, with a gripper and the camera & light tip' },
  { src: '/products/tetrobot-v1/hero-rover-gripper.jpg', label: 'Rover with a gripper', alt: 'TETROBOT four-wheel rover with its gripper in front' },
  { src: '/products/tetrobot-v1/hero-four-wheel.jpg', label: 'Four-wheel rover', alt: 'TETROBOT Master Box with a mecanum wheel tip on each of its four sides' },
  { src: '/products/tetrobot-v1/hero-camera.jpg', label: 'Camera robot', alt: 'TETROBOT four-wheel rover from above, with the camera & light tip in front' },
] as const

const ADD_ONS = [
  { label: '+ Modules', to: '/shop/tetrobot-v1-module' },
  { label: '+ Wheels', to: '/shop/tetrobot-v1-wheel-tip' },
  { label: '+ Camera & light', to: '/shop/tetrobot-v1-camera-light-tip' },
] as const

function HeroKit() {
  const kit = largeKit
  const still = useReducedMotion()
  const [i, setI] = useState(0)

  useEffect(() => {
    if (still) return
    const t = window.setInterval(() => setI((n) => (n + 1) % KIT_SHAPES.length), 2600)
    return () => window.clearInterval(t)
  }, [still])

  if (!kit) return null
  const shape = KIT_SHAPES[i]

  return (
    <motion.aside
      initial={{ opacity: 0, y: 30, rotate: 1.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 1.1, delay: 0.45, ease: EASE }}
      className="glass-strong group relative mx-auto w-full max-w-sm overflow-hidden p-3 lg:sticky lg:top-28 lg:mx-0 lg:mt-[4.25rem] lg:max-w-none"
      aria-label="Tetrobot Kit V1.0 — in stock"
    >
      <div className="pointer-events-none absolute -top-20 -right-16 h-48 w-48 rounded-full bg-[rgba(69,227,255,0.35)] blur-[60px]" />

      {/* Shape-shifting photo */}
      <Link to={productPath(kit)} className="relative block aspect-[4/3] max-h-[34svh] w-full overflow-hidden rounded-[1.1rem] bg-black/5">
        <AnimatePresence initial={false}>
          <motion.img
            key={shape.src}
            src={thumb(shape.src)}
            alt={shape.alt}
            className="absolute inset-0 h-full w-full object-cover"
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: EASE }}
          />
        </AnimatePresence>
        {/* Preload the rest so each step is instant. */}
        <span className="hidden">
          {KIT_SHAPES.map((s) => (
            <img key={s.src} src={thumb(s.src)} alt={s.alt} />
          ))}
        </span>

        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] text-white uppercase backdrop-blur">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-[#7CFF8A] opacity-75 [animation:pulse-ring_2s_ease-out_infinite]" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#7CFF8A]" />
          </span>
          In stock
        </span>

        <AnimatePresence mode="wait">
          <motion.span
            key={shape.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="bg-gold text-onbrand absolute bottom-3 left-3 rounded-full px-3 py-1 text-[11px] font-bold"
          >
            {shape.label}
          </motion.span>
        </AnimatePresence>

        {/* Progress — one tick per shape */}
        <span className="absolute right-3 bottom-4 flex gap-1">
          {KIT_SHAPES.map((s, k) => (
            <span
              key={s.src}
              className={`h-1 rounded-full transition-all duration-500 ${k === i ? 'w-4 bg-white' : 'w-1 bg-white/50'}`}
            />
          ))}
        </span>
      </Link>

      <div className="relative z-10 px-2 pt-4 pb-2">
        <p className="text-accent text-[10px] font-semibold tracking-[0.22em] uppercase">{kits.large.badge}</p>
        <h2 className="font-display mt-1.5 text-xl leading-tight font-bold">{kits.large.name}</h2>
        <p className="text-chalk/60 mt-1 text-[13px] leading-snug [@media(max-height:700px)]:hidden">
          {kits.large.line} {kitContents(kits.large).join(', ')}.
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          {kit.price ? (
            <span className="text-gold-grad font-display text-2xl font-bold">{inr(kit.price)}</span>
          ) : (
            <span className="text-chalk/55 text-[12px] leading-tight">
              Price on request
              <br />
              <span className="text-chalk/40">order on WhatsApp</span>
            </span>
          )}
          <Link
            to={productPath(kit)}
            className="from-sun via-gold to-ember text-onbrand inline-flex items-center gap-2 rounded-full bg-gradient-to-br px-5 py-2.5 text-[13px] font-bold shadow-[0_10px_28px_-10px_rgba(255,201,60,0.9)] transition-transform hover:-translate-y-0.5"
          >
            See the kit <ArrowIcon />
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {ADD_ONS.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="glass-soft text-chalk/70 hover:text-accent !rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors"
            >
              {a.label}
            </Link>
          ))}
        </div>
      </div>
    </motion.aside>
  )
}

function PlayGlyph() {
  return (
    <svg width="11" height="12" viewBox="0 0 20 22" fill="currentColor" aria-hidden="true">
      <path d="M19 9.27a2 2 0 0 1 0 3.46L3 21.99a2 2 0 0 1-3-1.73V1.74A2 2 0 0 1 3 .01l16 9.26Z" />
    </svg>
  )
}

function GithubIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  )
}
