// REUSE-CHECKED: slicer settings|layer height|infill -> none on the site.

import type { Layer, MaterialId, Nozzle, Strength } from '../../content/print.ts'

/** automatic = where the part needs it. file = as set in the customer's 3MF. */
export type Supports = 'auto' | 'none' | 'file'

export type SliceChoice = { material: MaterialId; strength: Strength; layer: Layer; nozzle: Nozzle; supports: Supports }

/** Supports that came inside a 3MF: painted triangles, and whether automatic ones are added to them. */
export type FileSupports = { on: boolean; auto: boolean; paint: { facets: Int32Array; hex: string } | null }

/** The printer: 180 × 180 × 180 mm, with its standard profile. Nozzle and layer are added below. */
const BASE = {
  bed_width: 180, bed_depth: 180, bed_height: 180, printable_height: 180,
  filament_diameter: 1.75,
  wall_generator: 'classic', infill_density: 0.15, sparse_infill_pattern: 'grid', infill_angle: 45, infill_wall_overlap: 15,
  seam_position: 'aligned',
  skirt_loops: 0, brim_width: 5, brim_object_gap: 0.1,
  retract_length: 0.8, z_hop: 0.4, gcode_resolution: 0.012, gap_infill_speed: [250],
  support_style: 'tree', support_threshold_angle: 30, support_xy_distance: 0.35,
  support_interface_top_layers: 2, support_interface_bottom_layers: 2, support_interface_spacing: 0.5, support_base_pattern_spacing: 2.5,
  tree_support_branch_angle: 45, tree_support_branch_diameter: 2, tree_support_wall_count: -1,
}

/** From the printer maker's own profiles for each nozzle: line widths, first layer, walls, and closed layers at top and bottom. */
function forNozzle(nozzle: Nozzle, layer: Layer) {
  const [line, inner, first, firstLine, walls] = nozzle === 0.2 ? [0.22, 0.22, 0.1, 0.25, 4] : nozzle === 0.6 ? [0.62, 0.62, 0.3, 0.62, 2] : [0.42, 0.45, 0.2, 0.5, 2]
  const [top, bottom, thick] =
    nozzle === 0.2 ? [7, 5, 0.8] : nozzle === 0.6 ? [3, 3, 0.8] : { 0.2: [5, 3, 1], 0.16: [6, 4, 1], 0.12: [5, 5, 0.6], 0.1: [7, 6, 0.8], 0.08: [9, 7, 0.8] }[layer]
  return {
    nozzle_diameter: nozzle, layer_height: layer, first_layer_height: first,
    line_width: line, outer_wall_line_width: line, inner_wall_line_width: inner, top_surface_line_width: line, sparse_infill_line_width: inner,
    internal_solid_infill_line_width: line, initial_layer_line_width: firstLine, support_line_width: line,
    wall_loops: walls, top_shell_layers: Math.max(top, Math.ceil(thick / layer - 1e-6)), bottom_shell_layers: bottom,
    support_top_z_distance: layer, support_bottom_z_distance: layer,
  }
}

export function sliceParams(c: SliceChoice, file: FileSupports | null) {
  const own = c.supports === 'file' && file
  return {
    ...BASE,
    ...forNozzle(c.nozzle, c.layer),
    flow_ratio: c.material === 'tpu' ? 1 : 0.98,
    ...(c.strength === 'strong' && { wall_loops: 6, infill_density: 0.3 }),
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
 * Checked again with every nozzle and layer height on 8 parts (120 slices): half within 4%, 87% within 10%.
 * Parts with many small openings weighed up to double, because the browser supported every one: see overhangs.ts.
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
