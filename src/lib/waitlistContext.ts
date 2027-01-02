import { createContext, useContext } from 'react'

/**
 * Opens the waitlist modal, optionally preselecting a product slug.
 * With `upcoming` (names from content/upcoming.ts) it becomes "Tell me when
 * it is here": the visitor picks one of those names instead of a product.
 */
export type OpenWaitlist = (productSlug?: string, upcoming?: readonly string[]) => void

export const WaitlistContext = createContext<OpenWaitlist>(() => {})

/**
 * Usage:
 *   const join = useWaitlist()
 *   join('kit')
 *
 * Split from the provider component so that WaitlistModal.tsx exports only
 * components — mixing hooks and components in one module breaks Fast Refresh.
 */
export const useWaitlist = () => useContext(WaitlistContext)
