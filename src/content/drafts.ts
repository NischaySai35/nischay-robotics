// REUSE-CHECKED: draft switch|guidesOn|SHOW_DRAFTS -> docs.ts and catalog.ts have a per-page `draft` flag, but no way to look at drafts locally and no switch for a whole set of pages.

/* ============================================================================
   THE DRAFT SWITCH for the guides (src/content/guides.ts): the real build
   steps, Getting started, the ROS 2 page, the SO-101 setup guide and the new
   blog posts.

   They are DRAFTS until Nischay says yes. With the switch off, the site is
   exactly as before: the build pages say "Steps coming soon" and the new
   pages do not exist (not routed, not in the sitemap, not in llms.txt).

   To look at the drafts on your own computer:   npm run drafts
   To put them live: set GUIDES_LIVE to true, add the redirect named in
   firebase.json's comment, then build and deploy.

   No imports on purpose: every content file may import this one.
   ========================================================================= */

const GUIDES_LIVE = false

const env = (name: string): string | undefined =>
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[name] ??
  (import.meta as { env?: Record<string, string | undefined> }).env?.[name]

export const guidesOn = GUIDES_LIVE || env('VITE_SHOW_DRAFTS') === '1'

/** The rover guide was "2-wheel rover". Two mecanum wheels cannot stand or drive well, so the real guide uses four and gets a new address. */
export const ROVER_PATH_OLD = '/build/two-wheel-rover'
export const ROVER_PATH = guidesOn ? '/build/rover' : ROVER_PATH_OLD
