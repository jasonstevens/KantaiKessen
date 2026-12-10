import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Hosho as of 1939, from SnowCloudInSummer's drawing of her on Wikimedia Commons (CC BY-SA 3.0;
 * `art/plans/README.md`), a plan and side view in flat colours outlined in black, at four pixels to the metre.
 * Her island was taken off in 1924 and her flight deck is flush, steel at her ends and over the after lift, planked
 * between; her three funnels to starboard are turned down outboard, and her wireless poles and mast lowered, as she
 * worked aircraft. Every outline and station here is measured off the drawing's pixels, which `scripts/tracePlan.ts`
 * fits to the record's hundred units (her centre line midway between her sides forward); heights from its side view,
 * at four pixels to the metre above the waterline it draws. Her four 14 cm guns stand in the hull under the flight
 * deck's overhang and are not seen from above, so the plan does not draw them. What it draws that the record leaves
 * out is listed (`leftOut`).
 */

/** A twin 13.2 mm machine gun on its round tub at the flight deck's edge, trained out over the side. */
function machineGuns(x: number, y: number, r: number): Part[] {
  const out = Math.sign(y)
  const edge = y + out * 0.3
  return [
    { kind: 'block', circle: [x, y, r], z0: 28, z: 35, colour: 'steel', receives: true },
    { kind: 'mount', rect: [x - 0.3, x + 0.3, y - 0.3, y + 0.3], dir: out * 90, barrels: [[x - 0.1, edge], [x + 0.1, edge]], length: 0.55, z: 37 },
  ]
}

/** A wireless pole lowered flat outboard, from the deck's edge at x to y (port negative). */
function pole(x: number, from: number, to: number): Part {
  return { kind: 'jib', from: [x, from], to: [x, to], z: 36, width: 0.15 }
}

const STEEL_DECK: Point[] = [
  [0.2, 0], [0.45, -1.2], [1, -2.25], [2, -3.0], [3, -3.6], [5, -4.4], [8, -5.45], [11, -6.3], [14, -6.6], [18, -6.7], [51.5, -6.6], [51.5, -5.8], [66.5, -5.8],
  [66.5, -5.6], [72, -5.6], [72, -5.3], [77, -5.3], [80, -5.1], [82, -4.7], [86, -4.15], [90, -3.6], [94, -2.8], [97, -2.05], [98.1, -1.6], [98.3, -0.6], [99.9, -0.3],
  [99.9, 0.3], [98.3, 0.6], [98.1, 1.6], [97, 2.05], [94, 2.8], [90, 3.6], [86, 4.2], [82, 4.5], [80, 4.95], [71, 5.1], [70.5, 6.05], [51.5, 6.06], [51.5, 6.35],
  [43.5, 6.35], [43.5, 6.65], [18, 6.75], [14, 6.65], [11, 6.35], [8, 5.5], [5, 4.45], [3, 3.65], [2, 3.05], [1, 2.3], [0.45, 1.25],
]

export const hosho: ShipRecord = {
  name: 'Hosho',
  asOf: '1939',
  planLengthFt: 552,
  // Her hull: the stern and bow as the drawing draws them, and between, under the flight deck, her beam of 59 feet.
  hull: [[0, 0], [0.4, 1.2], [1, 2.2], [2, 3.0], [3, 3.6], [5, 4.4], [8, 5.0], [12, 5.3], [66, 5.3], [72, 5.1], [80, 4.6], [86, 4.1], [90, 3.5], [94, 2.75], [97, 2.0], [98.2, 1.5], [99.3, 0.8], [100, 0]],
  hullZ: 23,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 20, z: 23, hull: { from: 0, to: 100, inset: 0.1 } },
    // The hangars' sides, under the flight deck; forward of them the flight deck stands on pillars over the forecastle.
    { kind: 'block', half: [[3, 0], [3, 3.5], [8, 4.9], [12, 5.2], [66, 5.2], [66, 0]], z0: 23, z: 34.5, colour: 'upper' },
    // Galleries along her sides just under the flight deck: checkered gratings aft, abreast the island's old place
    // and along the funnels, and small houses between.
    { kind: 'block', rect: [13.0, 16.6, -7.4, -6.5], z0: 31, z: 34, colour: 'steel', receives: true },
    { kind: 'block', rect: [13.0, 16.6, 6.5, 7.4], z0: 31, z: 34, colour: 'steel', receives: true },
    { kind: 'block', rect: [22.2, 24.2, -7.5, -6.5], z0: 30, z: 34, colour: 'upper', receives: true },
    { kind: 'block', rect: [25.1, 26.4, -7.5, -6.5], z0: 30, z: 34, colour: 'upper', receives: true },
    { kind: 'block', rect: [20.9, 24.2, 6.5, 7.5], z0: 30, z: 34, colour: 'upper', receives: true },
    { kind: 'block', rect: [27.9, 31.2, 6.5, 7.4], z0: 30, z: 34, colour: 'upper', receives: true },
    { kind: 'block', rect: [34.5, 51.5, -8.3, -6.5], z0: 31, z: 34, colour: 'steel', receives: true },
    { kind: 'block', rect: [51.5, 60.5, -7.5, -5.7], z0: 31, z: 34, colour: 'steel', receives: true },
    { kind: 'block', rect: [34.3, 43.5, 6.5, 8.4], z0: 31, z: 34, colour: 'steel', receives: true },
    { kind: 'block', rect: [43.5, 60.0, 6.3, 8.5], z0: 31, z: 34, colour: 'steel', receives: true },
    // Her three funnels to starboard, turned down outboard on their hinges, so that from above it is their sides that
    // show, the after two upright and the forward one leaning aft; their mouths 33 feet up in the side view.
    { kind: 'block', poly: [[51.8, 6.0], [54.4, 6.0], [53.7, 7.8], [52.5, 7.8]], z0: 22, z: 33, colour: 'steel', receives: true },
    { kind: 'block', poly: [[56.4, 6.0], [58.9, 6.0], [58.2, 7.8], [57.1, 7.8]], z0: 22, z: 33, colour: 'steel', receives: true },
    { kind: 'block', poly: [[64.3, 6.0], [65.2, 6.3], [64.6, 7.8], [63.4, 7.7], [63.4, 6.9]], z0: 22, z: 33, colour: 'steel', receives: true },
    // The six twin 13.2 mm machine guns on round tubs at the flight deck's edge: a pair aft, a pair abreast the after
    // wires, and a pair forward, to port further aft than to starboard.
    ...machineGuns(7.4, -6.3, 0.92),
    ...machineGuns(7.4, 6.4, 0.92),
    ...machineGuns(17.5, -7.5, 0.95),
    ...machineGuns(17.5, 7.55, 0.95),
    ...machineGuns(69.6, -6.4, 0.85),
    ...machineGuns(71.35, 6.3, 0.8),
    // Searchlights a side forward of the forward guns, and small round fittings by them.
    { kind: 'searchlight', x: 73.8, y: -6.1, r: 0.4, z: 36 },
    { kind: 'searchlight', x: 73.8, y: 5.9, r: 0.42, z: 36 },
    { kind: 'tub', x: 69.4, y: 6.05, r: 0.35, z0: 30, z: 35 },
    { kind: 'tub', x: 78.5, y: 5.45, r: 0.3, z0: 30, z: 35 },
    // The flight deck, steel at her ends and over the after lift, its forward end narrowing to the bow; the two
    // planked stretches on it, the forward one off the centre line to port, with a steel strip beside the funnels.
    { kind: 'deck', id: 'steel', surface: 'steel', z0: 34.5, z: 36.9, poly: STEEL_DECK },
    { kind: 'deck', id: 'flightAft', surface: 'flight', z0: 34.5, z: 37, half: [[0.6, 0], [0.75, 1.0], [1, 1.85], [2, 2.6], [3, 3.15], [5, 4.05], [8, 5.1], [11, 5.85], [14, 6.15], [18, 6.25], [20.8, 6.25], [20.8, 0]] },
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 34.5, z: 37, poly: [[43.75, -5.32], [65.95, -5.32], [65.95, 4.29], [43.75, 4.29]] },
    // Her lifts: the after one in the steel stretch, the forward one on the forward flight deck, and the hatches the
    // drawing shows; forward of the forward lift, four panels across her, the folding windbreak lying flat.
    { kind: 'lift', on: 'steel', x: 29.8, y: 0.07, length: 8.2, width: 4.15 },
    { kind: 'lift', on: 'steel', x: 75.35, y: 0.1, length: 6.9, width: 5.4 },
    { kind: 'hatch', on: 'steel', rect: [30.8, 31.5, -5.2, -4.9] },
    { kind: 'hatch', on: 'steel', rect: [41.6, 42.4, -3.3, -3.0] },
    { kind: 'hatch', on: 'steel', rect: [42.2, 43.0, 4.97, 5.27] },
    { kind: 'hatch', on: 'steel', rect: [71.8, 72.6, -3.4, -2.6] },
    { kind: 'hatch', on: 'steel', rect: [71.8, 72.6, 3.0, 3.7] },
    { kind: 'hatch', on: 'steel', rect: [80.0, 81.3, 2.3, 3.7] },
    ...([[-3.76, -1.83], [-1.83, 0.09], [0.09, 2.0], [2.0, 3.98]] as const).map(([y0, y1]): Part => ({ kind: 'hatch', on: 'steel', rect: [82.7, 84.85, y0, y1] })),
    // Arrester wires where the drawing draws them, each with its sheaves at the deck's edges; a line across the
    // forward planking; and the two crash barriers near its forward end, with lines along it either side.
    { kind: 'wires', on: 'flightAft', from: 18.85, to: 18.85, count: 1, halfWidth: 6.25, at: [18.85] },
    { kind: 'wires', on: 'steel', from: 24.5, to: 43.35, count: 3, halfWidth: 6.4, at: [24.5, 34.2, 43.35] },
    { kind: 'wires', on: 'flight', from: 50.7, to: 50.7, count: 1, halfWidth: 4.8, at: [50.7] },
    { kind: 'line', on: 'flight', points: [[51.68, -5.32], [51.68, 4.29]] },
    { kind: 'wires', on: 'flight', from: 63.5, to: 63.95, count: 2, halfWidth: 4.8 },
    { kind: 'line', on: 'flight', points: [[61.8, -4.9], [65.4, -4.9]] },
    { kind: 'line', on: 'steel', points: [[61.8, 5.0], [65.4, 5.0]] },
    // The dots the drawing marks along her centre line.
    { kind: 'dots', on: 'flightAft', at: [[7.8, 0], [15.4, 0]], r: 0.07 },
    { kind: 'dots', on: 'steel', at: [[24.1, 0], [35.9, 0], [72.8, 0], [81.7, 0], [90.7, 0]], r: 0.07 },
    { kind: 'dots', on: 'flight', at: [[44.9, 0], [54.2, 0], [63.1, 0]], r: 0.07 },
    // The lattice wireless masts aft, lowered flat outboard a side, and the wireless poles lowered along both sides.
    { kind: 'jib', from: [11.55, -6.6], to: [11.55, -11.2], z: 35, width: 2.9 },
    { kind: 'jib', from: [11.55, 6.6], to: [11.55, 11.4], z: 35, width: 2.9 },
    pole(2.17, -3.0, -11.37),
    pole(20.8, -6.7, -11.5),
    pole(28.5, -6.6, -11.5),
    pole(33.6, -6.6, -10.9),
    pole(49.0, -8.3, -12.26),
    pole(59.7, -7.5, -10.78),
    pole(2.17, 3.1, 11.55),
    pole(14.6, 6.65, 10.2),
    pole(27.3, 7.4, 9.77),
    pole(41.5, 8.4, 12.58),
    pole(56.6, 8.5, 11.1),
    pole(59.7, 8.5, 11.25),
    // Her mast, forward to starboard, lowered outboard; the side view draws it upright, its head 97 feet up.
    { kind: 'jib', from: [79.35, 5.0], to: [79.35, 17.3], z: 37, width: 0.3 },
  ],
  leftOut: [
    { what: 'the wireless aerials strung between her poles and mast, along both sides', at: [0, 100, -12.3, 17.3], source: 'too fine to draw at any scale the chart shows her' },
    { what: "the ensign at the lowered mast's head", at: [78.8, 80.0, 16.0, 17.3], source: "the record's paints, which have no red" },
  ],
}
