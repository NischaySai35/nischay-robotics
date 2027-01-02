import { Part, UpdateNotice } from '@/components/ui/Part'
import { Fragment, lazy, Suspense, useEffect } from 'react'
import type { ReactNode } from 'react'
import { Aurora } from '@/components/background/Aurora'
import { PhotoMosaic } from '@/components/background/PhotoMosaic'
import { Filters } from '@/components/svg/Filters'
import { Link } from '@/components/ui/Link'
import { VideoProvider } from '@/components/VideoPlayer'
import { WaitlistProvider } from '@/components/WaitlistModal'
import { OrderProvider } from '@/components/account/OrderProvider'
import { seo } from '@/content/site'
import { useRenderTier } from '@/hooks/useEnvironment'
import { usePageMeta } from '@/lib/head'
import { useLocation } from '@/lib/router'
import { jumpToTop, useSmoothScroll } from '@/lib/scroll'
import { useTheme } from '@/lib/theme'
import { Nav } from '@/sections/Nav'
import { Hero } from '@/sections/Hero'
import { GetStarted } from '@/sections/GetStarted'
import { Kits } from '@/sections/Kits'
import { Pillars } from '@/sections/Pillars'
import { Explore } from '@/sections/Explore'
import { CommunityBand, CommunityPage } from '@/sections/Community'
import { ShapesPage } from '@/sections/Configurations'
import { ModulesPage } from '@/sections/Products'
import { TetrobotPage } from '@/sections/Tetrobot'
import { PrototypesPage } from '@/sections/Prototypes'
import { CompanyPage } from '@/sections/Founder'
import { Footer } from '@/sections/Footer'
import { BackToTop } from '@/components/shop/Recent'
import { ShopPage } from '@/pages/Shop'
import { ProductPage } from '@/pages/Product'
import { PolicyPage } from '@/pages/Policy'
import { PrintPage } from '@/pages/Print'
import { WiresPage } from '@/pages/Wires'
import { findProduct } from '@/content/catalog'
import { print, printOpen } from '@/content/print'
import { findPolicy } from '@/content/policies'
import { accountPath, accountsOpen } from '@/lib/account/types'
import { cartPath } from '@/lib/cart'
import { findDoc } from '@/content/docs'
import { ContentPage, CtaBand } from '@/components/ContentPage'

// Three.js is ~40% of the bundle. Nothing above the fold depends on it, so it
// loads after the page is already interactive — and never at all on devices
// that can't or shouldn't run it.
const DropletField = lazy(() =>
  import('@/components/background/DropletField').then((m) => ({ default: m.DropletField })),
)

// The admin view drags in Firebase Auth and Firestore. Only ever loaded when
// somebody actually opens /#/admin.
const Admin = lazy(() => import('@/pages/Admin'))

// My account drags in the same Firebase code, and only for people who open it.
const Account = lazy(() => import('@/pages/Account'))
const Cart = lazy(() => import('@/pages/Cart'))

/** The home page: the original hero and statements, then a card per page. */
function Home() {
  usePageMeta({ title: seo.title, description: seo.description, path: '/' })

  return (
    <main className="grain relative">
      <Hero />
      <Kits />
      <GetStarted />
      <Pillars />
      <Explore />
      <CommunityBand />
    </main>
  )
}

function NotFound() {
  const { path } = useLocation()
  usePageMeta({ title: 'Page not found — Nischay Robotics', description: seo.description, path, noindex: true })

  return (
    <main className="relative z-10 flex min-h-[80vh] items-center justify-center px-5 pt-28">
      <div className="glass-strong max-w-md p-9 text-center">
        <div className="relative z-10">
          <p className="text-gold-grad font-display text-5xl font-bold">404</p>
          <h1 className="mt-4 text-2xl">This page changed shape.</h1>
          <p className="text-chalk/55 mt-3 text-sm">It doesn't exist — or it moved when the site got its pages.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-2.5">
            <Link to="/shop" className="from-sun via-gold to-ember text-onbrand inline-block rounded-full bg-gradient-to-br px-6 py-3 text-sm font-semibold">
              Go to the shop
            </Link>
            <Link to="/" className="border-chalk/20 hover:border-gold inline-block rounded-full border px-6 py-3 text-sm font-semibold transition-colors">
              Back to home
            </Link>
          </div>
          <p className="text-chalk/60 mt-6 text-[13px] leading-relaxed">
            Or try{' '}
            {[
              ['/getting-started', 'Getting started'],
              ['/build', 'Build guides'],
              ['/faq', 'FAQ'],
              ['/contact', 'Contact'],
            ].map(([to, label], i) => (
              <Fragment key={to}>
                {i > 0 && ' · '}
                <Link to={to} className="text-accent font-semibold underline underline-offset-4">
                  {label}
                </Link>
              </Fragment>
            ))}
            . The search button at the top looks through every page.
          </p>
        </div>
      </div>
    </main>
  )
}

const ROUTES: Record<string, () => ReactNode> = {
  '/': () => <Home />,
  '/shop': () => <ShopPage />,
  '/tetro-wires': () => <WiresPage />,
  ...(printOpen && { [print.path]: () => <PrintPage /> }),
  ...(accountsOpen && {
    [accountPath]: () => (
      <Part fallback={<main className="min-h-[70vh]" />}>
        <Suspense fallback={<main className="text-chalk/40 relative z-10 min-h-[70vh] px-5 pt-36 text-sm">Loading…</main>}>
          <Account />
        </Suspense>
      </Part>
    ),
    [cartPath]: () => (
      <Part fallback={<main className="min-h-[70vh]" />}>
        <Suspense fallback={<main className="text-chalk/40 relative z-10 min-h-[70vh] px-5 pt-36 text-sm">Loading…</main>}>
          <Cart />
        </Suspense>
      </Part>
    ),
  }),
  '/modules': () => <ModulesPage />,
  '/shapes': () => <ShapesPage />,
  '/software': () => <TetrobotPage />,
  '/prototypes': () => <PrototypesPage />,
  '/company': () => <CompanyPage />,
  '/community': () => <CommunityPage />,
  // /download is an alias, resolved in lib/router.ts before render.
}

/** /shop/<slug> and /policies/<id>. Unknown slugs fall through to the 404. */
function dynamicRoute(path: string): (() => ReactNode) | null {
  // Content pages: /tetrobot, /faq, /build/…, /blog/… (src/content/docs.ts).
  const doc = findDoc(path)
  if (doc) return () => <ContentPage doc={doc} />
  const [, section, id] = path.split('/')
  if (section === 'shop' && id) {
    const item = findProduct(id)
    return item ? () => <ProductPage item={item} /> : null
  }
  if (section === 'policies' && id) {
    const policy = findPolicy(id)
    return policy ? () => <PolicyPage policy={policy} /> : null
  }
  return null
}

export default function App() {
  const tier = useRenderTier()
  const { path, hash } = useLocation()
  const { isDark } = useTheme()
  useSmoothScroll()

  // /#/admin keeps working (it's in every notification email); /admin too.
  const isAdmin = hash.startsWith('#/admin') || path === '/admin'

  // A new page starts at the top. Deep links (/tetrobot#status) are handled by
  // the page itself once it has laid out.
  useEffect(() => {
    jumpToTop()
  }, [path])

  const page = ROUTES[path] ?? dynamicRoute(path) ?? (() => <NotFound />)

  return (
    <>
      <Filters />
      <Aurora />
      {/* Sits above the aurora, below the droplets. Skipped on the admin view,
          which has no need of decoration. */}
      {!isAdmin && <PhotoMosaic />}

      {tier !== 'none' && !isAdmin && (
        <Part quiet>
          <Suspense fallback={null}>
            <DropletField tier={tier} isDark={isDark} />
          </Suspense>
        </Part>
      )}

      {isAdmin ? (
        <Part>
          <Suspense fallback={<div className="relative z-10 p-10 text-sm text-chalk/40">Loading…</div>}>
            <Admin />
          </Suspense>
        </Part>
      ) : (
        <WaitlistProvider>
          <VideoProvider>
            <OrderProvider>
            <Nav />
            {/* Keyed by path so each page mounts fresh: entrance animations
                replay and per-page state never leaks between pages. */}
            <div key={path}>{page()}</div>
            <CtaBand />
            <Footer />
            <BackToTop />
            </OrderProvider>
          </VideoProvider>
        </WaitlistProvider>
      )}
      <UpdateNotice />
    </>
  )
}
