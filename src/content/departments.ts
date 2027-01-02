// REUSE-CHECKED: department|category button|coming soon -> `categories` in catalog.ts are the sections inside the shop; these are the big buttons above them.

/* ============================================================================
   THE CATEGORY BUTTONS IN THE SHOP, in the order they are shown.

   TO ADD ONE THAT IS NOT READY YET: copy the LED lights line, change `id` and
   `label`. It shows in grey with "Coming soon" and cannot be tapped.

   TO OPEN IT LATER: remove `soon`, and add either `categories` (sections from
   catalog.ts that have products) or `to` (its own page).

   Every category in catalog.ts must be in one button here.
   ========================================================================= */

import type { CategoryId } from './catalog.ts'
import { print, printOpen } from './print.ts'
import { wires } from './wires.ts'

export type Department = {
  /** Used in the address: /shop#<id>. Must not be the same as a category id. */
  id: string
  label: string
  /** A few words under the label, on wide screens. */
  hint?: string
  /** A product photo, or the name of a drawing. */
  picture: { src: string } | { icon: 'wires' | 'light' | 'soon' }
  categories?: readonly CategoryId[]
  to?: string
  soon?: true
}

export const departments: readonly Department[] = [
  {
    id: 'tetrobot',
    label: 'TETROBOT',
    hint: 'Kits, modules, tool tips',
    picture: { src: '/products/tetrobot-v1/hero-rover.jpg' },
    categories: ['kits', 'modules', 'accessories', 'rnd'],
  },
  {
    id: 'so101',
    // The long-looking dash keeps "SO-101" on one line on phones.
    label: 'LeRobot SO\u2011101',
    hint: 'Arms, DIY kits, printed parts',
    picture: { src: '/products/so101/SO101_Follower.webp' },
    categories: ['arms'],
  },
  {
    id: 'motors',
    label: 'Motors & actuators',
    hint: 'Servo motors',
    picture: { src: '/products/st3215/st3215-front.jpg' },
    categories: ['components'],
  },
  { id: 'wires', label: 'Wires & plugs', hint: 'Custom, any length', picture: { icon: 'wires' }, to: wires.path },
  ...(printOpen ? [{ id: 'printing', label: '3D printing', hint: 'Upload, see the price', picture: { src: '/products/printing/print.svg' }, to: print.path }] : []),
  { id: 'led', label: 'LED lights', picture: { icon: 'light' }, soon: true },
]

/** Short names for the picture tiles inside a button. Without one, the full category name is used. */
export const tileNames: Partial<Record<CategoryId, string>> = { kits: 'Kits', modules: 'Modules', accessories: 'Tool tips', rnd: 'R&D pre-orders' }

/** What /shop#… points at: a button, or one section inside a button. Anything else shows all products. */
export function findDepartment(hash: string): { department?: Department; category?: CategoryId } {
  const id = hash.replace(/^#/, '')
  const own = departments.find((d) => d.id === id && d.categories)
  if (own) return { department: own }
  const parent = departments.find((d) => d.categories?.some((c) => c === id))
  if (!parent) return {}
  return parent.categories!.length > 1 ? { department: parent, category: id as CategoryId } : { department: parent }
}
