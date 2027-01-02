// REUSE-CHECKED: slicer settings|layer height|infill -> none on the site.

import type { Finish, MaterialId, Strength } from '../../content/print.ts'

/** automatic = where the part needs it. file = as set in the customer's 3MF. */
export type Supports = 'auto' | 'none' | 'file'

export type SliceChoice = { material: MaterialId; strength: Strength; finish: Finish; supports: Supports }

/** Supports that came inside a 3MF: painted triangles, and whether automatic ones are added to them. */
export type FileSupports = { on: boolean; auto: boolean; paint: { facets: Int32Array; hex: string } | null }

/** The printer: 180 × 180 × 180 mm, 0.4 mm nozzle, with its standard 0.2 mm profile. */
const BASE = {
  bed_width: 180, bed_depth: 180, bed_height: 180, printable_height: 180,
  nozzle_diameter: 0.4, filament_diameter: 1.75,
  layer_height: 0.2, first_layer_height: 0.2, line_width: 0.42,
  outer_wall_line_width: 0.42, inner_wall_line_width: 0.45, top_surface_line_width: 0.42, sparse_infill_line_width: 0.45,
  internal_solid_infill_line_width: 0.42, initial_layer_line_width: 0.5, support_line_width: 0.42,
  wall_loops: 2, wall_generator: 'classic', infill_density: 0.15, sparse_infill_pattern: 'grid', infill_angle: 45, infill_wall_overlap: 15,
  top_shell_layers: 5, bottom_shell_layers: 3, seam_position: 'aligned',
  skirt_loops: 0, brim_width: 5, brim_object_gap: 0.1,
  retract_length: 0.8, z_hop: 0.4, gcode_resolution: 0.012, gap_infill_speed: [250],
  support_style: 'tree', support_threshold_angle: 30, support_top_z_distance: 0.2, support_bottom_z_distance: 0.2, support_xy_distance: 0.35,
  support_interface_top_layers: 2, support_interface_bottom_layers: 2, support_interface_spacing: 0.5, support_base_pattern_spacing: 2.5,
  tree_support_branch_angle: 45, tree_support_branch_diameter: 2, tree_support_wall_count: -1,
}

export function sliceParams(c: SliceChoice, file: FileSupports | null) {
  const own = c.supports === 'file' && file
  return {
    ...BASE,
    flow_ratio: c.material === 'tpu' ? 1 : 0.98,
    ...(c.strength === 'strong' && { wall_loops: 4, infill_density: 0.4 }),
    ...(c.finish === 'fine' && { layer_height: 0.12, top_shell_layers: 7, bottom_shell_layers: 5 }),
    enable_support: own ? file.on : c.supports === 'auto',
    support_auto: own ? file.auto : true,
  }
}

const DENSITY = 1.24
/** mm of 1.75 mm filament -> grams */
const perMm = ((Math.PI * 1.75 ** 2) / 4 / 1000) * DENSITY

/** Roles in the slicer's paths. */
const WALL = 1
const SUPPORT = 5
const RAFT = 6

/**
 * Grams for one part, from the lengths the slicer laid down.
 *
 * The slicer in the browser lays a little less solid fill behind thin walls than the slicer we print with, so its own
 * total is 5 to 20% low. These numbers come from slicing 16 real parts both ways (2027-01-02); on parts left out of
 * the fit the result was within 3.5% for half of them and within 10% for about 8 in 10.
 *
 * Thin parts are nearly solid, and a part never weighs much more than a solid one: `cm3` puts that limit. A volume far
 * below the slicer's own number means a file with open or flipped walls, and then the volume says nothing.
 */
export function grams(total: number, roles: Readonly<Record<number, number>>, c: SliceChoice, cm3 = 0): { part: number; support: number } {
  const sum = Object.values(roles).reduce((a, b) => a + b, 0) || 1
  const all = total * perMm
  const support = (((roles[SUPPORT] ?? 0) + (roles[RAFT] ?? 0)) / sum) * all
  const walls = ((roles[WALL] ?? 0) / sum) * all
  const part = (all - support) * 1.067 + (c.strength === 'normal' ? walls * 0.094 : 0) + 0.18
  const solid = cm3 * DENSITY * 1.05
  return { part: solid > part * 0.6 ? Math.min(part, solid) : part, support }
}

export const isSupport = (role: number) => role === SUPPORT || role === RAFT
