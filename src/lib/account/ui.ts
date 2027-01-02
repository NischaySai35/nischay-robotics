// REUSE-CHECKED: field style|error words -> WaitlistModal keeps its own `field` string inside the component file; the account pages and the order window share these, so they live here.

/** The login and database code, loaded only when somebody needs it. */
export const accountStore = () => import('@/lib/account/store')

/** Same input look as the waitlist form. */
export const field = 'field block w-full rounded-2xl px-4 py-3 text-sm outline-none transition-colors'

export const quiet = 'text-chalk/55 hover:text-accent text-[13px] underline-offset-4 hover:underline'

/** Our own errors carry words for the customer; anything else gets a plain line. */
export const message = (e: unknown) =>
  e instanceof Error && e.name !== 'FirebaseError' ? e.message : 'Something went wrong. Please try again.'
