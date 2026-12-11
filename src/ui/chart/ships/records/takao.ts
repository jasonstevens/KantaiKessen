import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Takao and Atago as modernised in 1938-39, from the shaded plan in ONI 41-42 of October 1942, which calls them the
 * Atago class (`art/plans/README.md`), page 119 of the 600 dpi scans: the great bridge, the forward funnel raked back
 * into the after one's line, the aircraft deck abaft the funnels and the mainmast against the fourth turret. No
 * Wikimedia Commons drawing of the class under a free licence was found (searched 11 December 2026: none of Alexpl's
 * or SnowCloudInSummer's series is of a Takao), so this is a full tracing of the manual's sheet. Her hull is the
 * plan's own outline by `scripts/tracePlan.ts`; every other outline and station is read off the plan at its full size
 * over a grid of hundredths of her length (49.7 pixels to the hundredth), from its starboard side, which the sheet's
 * shadows leave clean, and mirrored: the turrets from their houses' outlines and where the barrels leave them, the
 * funnels from the tracer's gratings, the bridge level by level from the steps in its outline. Heights are from the
 * sheet's side view, cut to the plan's columns, at 7.72 pixels to the foot above its waterline (row 998), read
 * against its rules every 15 feet. Her torpedo tubes are inside the shelter deck's plated sides, and no plan of her
 * draws them.
 */

/** A gun house as the plan draws them, square with its front corners cut: front, back, half its breadth. */
function house(front: number, back: number, half: number): Point[] {
  const d = front < back ? 1 : -1
  const pts: Point[] = [[front, 0.9], [front + d * 0.15, half], [back, half], [back, 0]]
  return d === 1 ? pts : pts.reverse()
}

function turret(front: number, back: number, half: number, dir: 0 | 180, muzzle: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  return {
    kind: 'turret',
    dir,
    half: house(front, back, half),
    barbette: [Math.round(((front + back) / 2) * 100) / 100, 1.2],
    barrels: [-0.45, 0.45],
    muzzle,
    z0,
    barbetteZ,
    z,
    barrelZ,
    barrelWidth: 0.2,
  }
}

/** A boat lying askew on the aircraft deck: from one end to the other along her keel, and half her beam. */
function boat(from: Point, to: Point, half: number, z0: number, z: number): Part {
  const [x0, y0] = from
  const [x1, y1] = to
  const len = Math.hypot(x1 - x0, y1 - y0)
  const nx = (-(y1 - y0) / len) * half
  const ny = ((x1 - x0) / len) * half
  const r = (n: number) => Math.round(n * 100) / 100
  return { kind: 'block', poly: [[r(x0 + nx), r(y0 + ny)], [r(x1 + nx), r(y1 + ny)], [r(x1 - nx), r(y1 - ny)], [r(x0 - nx), r(y0 - ny)]], z0, z, colour: 'boat' }
}

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`): brown linoleum from end to end, bare steel round the anchor gear and over her last few feet aft. The manual's plan doesn't show her decks' finish, and no colour drawing of her class was found"

export const takao: ShipRecord = {
  name: 'Takao class',
  asOf: 'as in the manual of October 1942',
  planLengthFt: 657,
  hull: [[0, 0], [0.3, 0.6], [1, 1], [3, 1.5], [6, 1.9], [9, 2.3], [13, 2.8], [17, 3.2], [21, 3.6], [25, 3.95], [29, 4.2], [33, 4.5], [36, 5.1], [62.5, 5.1], [64.5, 4.6], [67, 4.3], [72, 3.9], [77, 3.5], [82, 3.05], [87, 2.5], [91, 1.95], [94, 1.4], [97, 0.8], [99, 0.3], [100, 0]],
  hullZ: 16,
  parts: [
    // The upper deck from end to end (the side view's deck line, 16 feet at the stern and 18 amidships and
    // forward), and the shelter deck over the middle of her, plated flush with her side from abaft the funnels to
    // the bridge, its front cut back either side of the bridge.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 16, z: 18, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'stern', surface: 'steel', z0: 16, z: 18.05, hull: { from: 0, to: 4.2, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 16, z: 18.05, hull: { from: 89, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'linoleum',
      offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM },
      z0: 18,
      z: 24.6,
      half: [[41.2, 0], [41.2, 5], [63.3, 5], [66.9, 1.5], [67, 0]],
    },
    // The aircraft deck over the catapults' forward ends, with its arm reaching forward to port past the after
    // funnel, and the motor boat stowed on it askew.
    {
      kind: 'block',
      id: 'aircraftDeck',
      poly: [[38, -3], [41.8, -3], [48.1, 1], [47.6, 2.6], [46.4, 2.9], [45.5, 2.3], [41.4, 3], [38, 3]],
      z0: 24.6,
      z: 31.7,
      colour: 'upper',
      receives: true,
    },
    boat([42.6, -2.2], [45.9, 0.6], 0.45, 31.7, 35),
    // The mainmast's house abaft the fourth turret.
    { kind: 'block', rect: [28.8, 30.2, -2.05, 2.1], z0: 18, z: 24.6, colour: 'upper', receives: true },
    // The forecastle's fittings: the breakwater, the windlass with its two cable lifters and the cables to the
    // hawse pipes, the hatch forward and the bollards; at the stern the capstan and bollards.
    { kind: 'line', on: 'upper', points: [[88.3, -2.9], [89, 0]] },
    { kind: 'line', on: 'upper', points: [[89, 0], [88.3, 2.9]] },
    { kind: 'block', rect: [89.6, 90.9, -1.5, 1.5], z0: 18, z: 19.5, colour: 'steel', receives: true },
    { kind: 'block', circle: [90.1, 0.85, 0.3], z0: 19.5, z: 20.5, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'bow', points: [[91, -0.75], [95.5, -1]] },
    { kind: 'chain', on: 'bow', points: [[91, 0.8], [95.5, 1.15]] },
    { kind: 'hatch', on: 'bow', rect: [95.5, 96.6, -0.15, 0.3] },
    { kind: 'dots', on: 'bow', at: [[92.4, -2.2], [92.8, -2.2], [92.3, 2.2], [92.9, 2.2]], r: 0.13 },
    { kind: 'dots', on: 'stern', at: [[3.1, -1.3], [3.5, -1.3], [3.2, 1.4], [3.7, 1.45]], r: 0.13 },
    { kind: 'dots', on: 'stern', at: [[4.1, 0]], r: 0.3, light: true },
    // The main battery: two turrets aft and three forward, the second from each end firing over its neighbour,
    // the third from the bow trained aft. Each house from its outline on the plan, its rangefinder's arms across
    // its back; heights from the side view.
    turret(21.3, 25, 1.3, 180, 18.15, 18, 18, 27.2, 23.6),
    turret(25.1, 28.3, 1.45, 180, 21.9, 18, 29.8, 37.6, 33),
    { kind: 'block', rect: [27.6, 28.3, -1.65, 1.6], z0: 33, z: 37, colour: 'upperLight' },
    turret(70.4, 73.7, 1.4, 180, 67.3, 18, 18, 28.7, 25),
    turret(77.2, 74, 1.45, 0, 80.2, 18, 31, 38.8, 35),
    { kind: 'block', rect: [74, 74.6, -1.5, 1.75], z0: 34, z: 38.2, colour: 'upperLight' },
    turret(81, 77.7, 1.45, 0, 84, 18, 21.8, 29, 26),
    { kind: 'block', rect: [77.7, 78.4, -1.65, 1.8], z0: 24, z: 28.4, colour: 'upperLight' },
    // The pyramids of rods on the roofs of the second and fourth turrets, to their apex at 54 feet.
    { kind: 'mast', x: 26.2, y: 0, legs: [[25.5, -0.9], [25.5, 0.9], [27.2, 0]], z: 53.7, platform: 0.1, platformZ: 53 },
    { kind: 'mast', x: 75.5, y: 0, legs: [[76.3, -0.9], [76.3, 0.9], [74.7, 0]], z: 53.7, platform: 0.1, platformZ: 53 },
    // The two catapults along her sides on their pedestals, the mainmast's tripod with its legs splayed aft, and
    // the aircraft crane's jib lying forward along her.
    { kind: 'catapult', x0: 31.2, x1: 41.1, y: -4.35, width: 0.5, z: 27.8 },
    { kind: 'catapult', x0: 31.2, x1: 41.1, y: 4.3, width: 0.5, z: 27.8 },
    { kind: 'block', circle: [34.55, 4.45, 0.6], z0: 18, z: 26, colour: 'steel', mirror: true },
    { kind: 'mast', x: 30.37, y: 0, legs: [[28.9, -1.6], [28.9, 1.6]], z: 127, platform: 0.4, platformZ: 90.7 },
    { kind: 'jib', from: [30.37, 0], to: [39.7, 0], z: 54 },
    // The four single 4.7-inch guns, two a side, each in its round-ended tub with its barrel trained abeam.
    { kind: 'tub', x: 46.1, y: 3.4, r: 1.3, z0: 24.6, z: 28, mirror: true },
    { kind: 'mount', rect: [45.45, 46.65, 2.66, 3.77], dir: 90, barrels: [[46.05, 3.77]], length: 1.35, z: 31, mirror: true },
    { kind: 'tub', x: 55.4, y: 3.4, r: 1.3, z0: 24.6, z: 28, mirror: true },
    { kind: 'mount', rect: [54.9, 56, 2.87, 3.77], dir: 90, barrels: [[55.45, 3.77]], length: 1.5, z: 31, mirror: true },
    // The houses under the funnels; the ventilator trunk abaft them; the two funnels as the tracer found their
    // gratings, the after one upright and the forward one its two uptakes trunked together and raked aft.
    { kind: 'block', id: 'funnelBase', rect: [45.7, 58, -1.2, 1.2], z0: 24.6, z: 32, colour: 'steel', receives: true },
    { kind: 'block', circle: [44.63, 0.03, 0.75], z0: 31.7, z: 51, colour: 'upper' },
    { kind: 'block', circle: [53.11, -2.44, 0.35], z0: 24.6, z: 30, colour: 'upper' },
    { kind: 'funnel', oval: [45.76, 49.88, -1.36, 1.13], z: 60, grating: { mouth: [46, 49.63, -1.12, 0.89], columns: [[46.4, 46.58], [47.02, 47.36], [47.45, 47.81], [47.93, 48.33], [48.45, 48.83], [48.91, 49.24]], rows: [[-0.78, -0.56], [-0.54, -0.09], [-0.01, 0.55]] } },
    { kind: 'funnel', oval: [50.89, 54.77, -0.9, 0.99], z: 63.5, uptakes: 2, grating: { mouth: [51.05, 54.61, -0.74, 0.83], columns: [[51.39, 51.49], [51.55, 51.83], [51.87, 52.27], [52.31, 52.68], [52.72, 53], [53.26, 53.54], [53.56, 54.06], [54.09, 54.65]], rows: [[-0.82, -0.6], [-0.52, -0.26], [-0.2, 0.25], [0.27, 0.65], [0.65, 0.91]] } },
    // The searchlights on their platforms beside the funnels.
    { kind: 'searchlight', x: 45.9, y: 1.45, r: 0.6, z: 48, mirror: true },
    { kind: 'searchlight', x: 50.95, y: 3.15, r: 0.65, z: 41, mirror: true },
    // The foremast's lattice tripod with its two crossed yards, and the bridge level by level, the largest in any
    // cruiser: its base on the shelter deck, the platforms at 40, 52 and 60 feet, the compass bridge and the
    // director's house, the director, rangefinder and their tower on top.
    { kind: 'mast', x: 57.3, y: 0, legs: [[58.1, -0.7], [58.1, 0.7]], z: 111, platform: 0.45, platformZ: 94 },
    { kind: 'jib', from: [56.2, -1.35], to: [60.1, 3.2], z: 95, light: true },
    { kind: 'jib', from: [56.3, 1.35], to: [59.8, -3.3], z: 95, light: true },
    { kind: 'block', id: 'bridge0', half: [[58.2, 0], [58.2, 3.4], [64.3, 3.4], [66.9, 1.6], [67, 0]], z0: 24.6, z: 40, colour: 'upper', receives: true },
    { kind: 'tub', x: 63.03, y: 2.95, r: 0.36, z0: 40, z: 42, mirror: true },
    { kind: 'block', id: 'bridge1', half: [[58, 0], [58, 2.4], [63.4, 2.4], [66.4, 1.4], [66.6, 0]], z0: 40, z: 52, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[58.6, 0], [58.6, 2], [62.4, 2], [64.4, 1.3], [64.5, 0]], z0: 52, z: 60.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[59, 0], [59, 1.6], [63, 1.6], [63.8, 1], [63.9, 0]], z0: 60.5, z: 74.5, colour: 'upperLight', receives: true },
    { kind: 'block', id: 'bridge4', half: [[60.5, 0], [60.5, 1.1], [63.2, 1.1], [64, 0.6], [64.1, 0]], z0: 74.5, z: 79.7, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [61, 0, 0.6], z0: 79.7, z: 89.4, colour: 'upperLight' },
    { kind: 'block', circle: [59.85, 0, 0.55], z0: 79.7, z: 87, colour: 'upperLight' },
    { kind: 'block', circle: [61.95, 0.16, 0.27], z0: 79.7, z: 83, colour: 'upperLight' },
  ],
}
