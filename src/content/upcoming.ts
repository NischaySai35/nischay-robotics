// REUSE-CHECKED: coming soon|upcoming|planned -> departments.ts and catalog.ts hold what can be bought today; these are names only, so they must never get near prices, Google's product data or the sitemap.

/* ============================================================================
   UPCOMING: what the shop shows in grey, after the things people can buy.

   Names only. No price, date, size or other fact: these are not for sale yet.

   WHEN ONE IS READY: delete its name here, then add the real thing to
   catalog.ts (a product) or departments.ts (a category).
   ========================================================================= */

import type { CategoryId } from './catalog.ts'

/** Grey category buttons, under the real ones. */
export const upcomingDepartments: readonly string[] = [
  'LED lights',
  'Batteries & chargers',
  'Power supplies',
  'Sensors',
  'Cameras',
  'Controller boards',
  'Wheels & tyres',
  'Screws & bearings',
  'Printing filament',
  'Tools',
  'Spare parts',
]

/** Grey product names at the end of each section. */
export const upcomingProducts: Partial<Record<CategoryId, readonly string[]>> = {
  kits: ['Classroom kit', 'Camera robot kit', 'Desk arm kit', 'Rover kit'],
  modules: ['Long cylinder module', 'Mini module', 'Battery module', 'Charging dock'],
  accessories: ['Suction cup tip', 'Magnet tip', 'Screwdriver tip', 'Pen holder tip', 'Rubber wheel tip', 'Speaker tip', 'Screen tip', 'Hook tip'],
  arms: ['Leader arm alone', 'Wrist camera mount', 'Table clamps', 'Soft gripper pads', 'Arm base plate', 'Carry case'],
  components: ['Mini bus servos', 'High-torque bus servos', 'Servo driver boards', 'Servo horns & brackets', 'DC gear motors', 'Stepper motors', 'Brushless motors', 'Linear actuators'],
}

/** Grey choices on the product pages, under the real ones. */
export const upcomingOptions: Partial<Record<CategoryId, { label: string; names: readonly string[] }>> = {
  kits: { label: 'More colours', names: ['Black', 'Orange', 'Red', 'Green', 'Yellow', 'Purple'] },
  modules: { label: 'More colours', names: ['Black', 'Orange', 'Red', 'Green', 'Yellow', 'Purple'] },
  accessories: { label: 'More colours', names: ['Black', 'Orange', 'Red', 'Green', 'Yellow', 'Purple'] },
  arms: { label: 'Add-ons', names: ['Wrist camera', 'Table clamps', 'Soft gripper pads', 'Carry case'] },
  components: { label: 'Add-ons', names: ['Extra metal horns', 'Mounting brackets', 'Driver board', 'Pack of 6'] },
}
