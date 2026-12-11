import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Myoko, Nachi, Haguro and Ashigara, from the shaded plan in ONI 41-42 of October 1942, which calls them the Nachi
 * class (`art/plans/README.md`), page 113 of the 600 dpi scans: five twin turrets, three forward with the second
 * firing over the others, the forward funnel's two uptakes trunked together and raked aft, the twin 5-inch mounts
 * in round tubs over her sides, the two catapults with the aircraft deck between them and the mainmast, and the
 * bridge tower with its lattice foremast. No Wikimedia Commons drawing of the class was found, so this is a full
 * tracing of the manual's sheet, made as Takao's and Maya's were (`takao.ts`, `maya.ts`): her hull is the plan's own
 * outline by `scripts/tracePlan.ts`, with the 5-inch tubs and the catapults that overhang her side taken off it;
 * every other outline and station is read off the plan at its full size over a grid of hundredths of her length
 * (49.8 pixels to the hundredth), from its starboard side, which the sheet's shadows leave clean, and mirrored: the
 * turrets from their houses' outlines and where the barrels leave them, the funnels from the tracer's gratings, the
 * 5-inch barrels from the booms the tracer took off her port side, the bridge level by level from the steps in its
 * outline. Heights are from the sheet's side view, cut to the plan's columns, at 7.66 pixels to the foot, read
 * against its rules every 15 feet. The page lies level as scanned (her centre line on the same row at both ends).
 * Her torpedo tubes are inside the shelter deck's plated sides, and the sheet does not draw them from above.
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
    barrels: [-0.44, 0.44],
    muzzle,
    z0,
    barbetteZ,
    z,
    barrelZ,
    barrelWidth: 0.2,
  }
}

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`): brown linoleum from end to end, bare steel round the anchor gear and over her last few feet aft. The manual's plan doesn't show her decks' finish, and no colour drawing of her class was found"

export const myoko: ShipRecord = {
  name: 'Myoko class',
  asOf: 'as in the manual of October 1942',
  planLengthFt: 656,
  hull: [[0, 0], [0.25, 0.74], [0.5, 0.98], [1.25, 1.28], [6, 2.07], [11, 2.84], [16.25, 3.41], [23.75, 4], [26.5, 4.29], [32.25, 4.64], [36, 4.95], [43.5, 5.2], [49.75, 5.2], [55.5, 5.05], [59, 4.89], [62.25, 4.74], [70, 4.26], [75.5, 3.9], [81, 3.46], [83.5, 3.3], [88.5, 2.84], [91.25, 2.5], [94.5, 1.95], [97.5, 1.33], [98.5, 1.04], [99.5, 0.71], [99.75, 0.53], [100, 0]],
  hullZ: 15,
  parts: [
    // The upper deck from end to end (the side view's deck line, 12 feet at the stern, 16 amidships, rising to 26
    // at the stem), and the shelter deck over the middle of her at 24.6 feet, plated flush with her side from
    // abaft the fourth turret, where its after end is cut back in a vee to the turret's barbette, to the bridge.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 15, z: 16.5, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'stern', surface: 'steel', z0: 15, z: 16.55, hull: { from: 0, to: 4.2, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 15, z: 16.55, hull: { from: 88.25, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'linoleum',
      offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM },
      z0: 16.5,
      z: 24.6,
      half: [[25, 0], [25, 1.6], [26.5, 1.85], [29.25, 4.15], [32.25, 4.55], [36, 4.85], [43.5, 5.1], [49.75, 5.1], [55.5, 4.95], [59, 4.8], [62.25, 4.62], [63.8, 4.4], [64.65, 3.3], [65.23, 2.45], [65.8, 1.75], [66.3, 1.45], [66.68, 0.95], [66.7, 0]],
    },
    // The aircraft trolley's rail along the centre line forward of the after control station.
    { kind: 'track', on: 'shelter', from: 32.9, to: 38, y: 0.1 },
    // The quarterdeck's fittings: bollards, the two hatches and the ventilator heads forward of the fifth turret.
    { kind: 'dots', on: 'upper', at: [[8.9, -2.33], [9.3, -2.33], [8.9, 2.24], [9.3, 2.24]], r: 0.13 },
    { kind: 'dots', on: 'stern', at: [[2.7, -1.3], [3.1, -1.3], [2.85, 1.33], [3.15, 1.33]], r: 0.13 },
    { kind: 'hatch', on: 'upper', rect: [10.3, 11.2, -0.45, 0.5] },
    { kind: 'hatch', on: 'upper', rect: [13.1, 14, -0.45, 0.55] },
    { kind: 'dots', on: 'upper', at: [[14.4, 0.1], [16.1, -2.53], [16.1, 2.64], [69.4, -3.4], [69.5, 3.3]], r: 0.25, light: true },
    // The forecastle's fittings: the breakwater, the two hatches abaft it, the windlass on its plate with its two
    // cable lifters and the cables to the hawse pipes, the capstan, and the bollards.
    { kind: 'line', on: 'upper', points: [[87.2, -2.85], [88.25, 0]] },
    { kind: 'line', on: 'upper', points: [[88.25, 0], [87.5, 2.9]] },
    { kind: 'hatch', on: 'upper', rect: [87, 87.7, -1.5, -0.95] },
    { kind: 'hatch', on: 'upper', rect: [87, 87.8, 0.9, 1.4] },
    { kind: 'block', rect: [88.6, 90.4, -1.4, 1.4], z0: 16.5, z: 17.8, colour: 'steel', receives: true },
    { kind: 'block', circle: [89.2, 0.72, 0.33], z0: 17.8, z: 18.8, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'bow', points: [[89.5, -0.75], [94.9, -1.05]] },
    { kind: 'chain', on: 'bow', points: [[89.5, 0.75], [94.95, 1.05]] },
    { kind: 'dots', on: 'bow', at: [[91.45, 0.1]], r: 0.25, light: true },
    { kind: 'dots', on: 'upper', at: [[84.6, -2.95], [84.95, -2.95], [84.55, 2.95], [84.9, 2.95]], r: 0.13 },
    { kind: 'dots', on: 'bow', at: [[91.35, -2.1], [91.75, -2.1], [91.25, 2.2], [91.65, 2.2]], r: 0.13 },
    // The main battery: two turrets aft and three forward, the second from each end firing over its neighbour,
    // the third from the bow trained aft. Each house from its outline on the plan, the rangefinder's arms across
    // the backs of the first, second and fourth; heights from the side view.
    turret(20.5, 24.3, 1.45, 180, 17.4, 15, 16, 26.9, 23.6),
    turret(25.35, 28.9, 1.42, 180, 21.4, 16.5, 27.75, 35.2, 31.9),
    { kind: 'block', rect: [27.5, 28.6, -1.73, 1.84], z0: 31, z: 36.9, colour: 'upperLight' },
    turret(69.8, 72.6, 1.45, 180, 66.7, 15, 19.9, 27.7, 23.8),
    turret(76.47, 72.6, 1.44, 0, 79.6, 15, 29.4, 36.3, 32.4),
    { kind: 'block', rect: [72.85, 73.35, -1.73, 1.79], z0: 32, z: 38, colour: 'upperLight' },
    turret(80.53, 76.64, 1.44, 0, 83.75, 15, 19.9, 27.7, 23.8),
    { kind: 'block', rect: [77, 77.5, -1.7, 1.85], z0: 24, z: 29, colour: 'upperLight' },
    // The pyramids of rods on the roofs of the second and fourth turrets, to their apexes at 56 and 64 feet.
    { kind: 'mast', x: 26.35, y: 0, legs: [[25.6, -0.9], [25.6, 0.9], [27.2, 0]], z: 64, platform: 0.1, platformZ: 63.3 },
    { kind: 'mast', x: 75, y: 0, legs: [[75.8, -0.9], [75.8, 0.9], [74.2, 0]], z: 56.2, platform: 0.1, platformZ: 55.5 },
    // The two catapults along her sides on their round pedestals.
    { kind: 'catapult', x0: 32.4, x1: 41.7, y: -4.57, width: 0.5, z: 30 },
    { kind: 'catapult', x0: 32.4, x1: 41.7, y: 4.6, width: 0.5, z: 30 },
    { kind: 'block', circle: [35.52, 4.55, 0.6], z0: 16.5, z: 28, colour: 'steel', mirror: true },
    // The after control station on the shelter deck, its outline octagonal at the after end, with its director;
    // the mainmast's lattice tripod against its forward end with its yard, the long derrick lying aft over her port
    // quarter, and the aircraft crane's lattice jib lowered to port beside it.
    { kind: 'block', id: 'afterHouse', half: [[38, 0], [38, 0.6], [38.7, 1.45], [43.3, 1.5], [43.3, 0]], z0: 24.6, z: 38, colour: 'upper', receives: true },
    { kind: 'block', circle: [40.64, 0, 0.6], z0: 38, z: 47.5, colour: 'upperLight' },
    { kind: 'mast', x: 42.8, y: 0, legs: [[43.7, -0.9], [43.7, 0.9]], z: 124.7, platform: 0.5, platformZ: 88 },
    { kind: 'jib', from: [42.85, -2], to: [42.85, 1.9], z: 86, light: true },
    { kind: 'jib', from: [42.8, -0.4], to: [30.15, -2.8], z: 69 },
    { kind: 'jib', from: [42.2, -1.8], to: [38.2, -4], z: 32, width: 0.5 },
    // The four twin 5-inch mounts in their round tubs over her sides, the barrels trained abeam as long as the
    // plan draws them on her port side.
    { kind: 'tub', x: 45.34, y: 4.5, r: 1.55, z0: 24.6, z: 29.5, mirror: true },
    { kind: 'mount', rect: [44.65, 46.05, 4, 5], dir: 90, barrels: [[45.1, 5], [45.5, 5]], length: 2.2, z: 35, mirror: true },
    { kind: 'tub', x: 57.15, y: 4.4, r: 1.45, z0: 24.6, z: 29.5, mirror: true },
    { kind: 'mount', rect: [56.5, 57.9, 4, 5], dir: 90, barrels: [[57.06, 5], [57.42, 5]], length: 1.7, z: 35, mirror: true },
    // The houses under the funnels and the searchlight tower's house between them; the ventilator heads beside the
    // after funnel; the two funnels as the tracer found their gratings, the after one upright and the forward one
    // its two uptakes trunked together and raked aft, its lower casing showing forward of its mouth.
    { kind: 'block', id: 'funnelBase', rect: [43.5, 56.8, -1.6, 1.6], z0: 24.6, z: 32, colour: 'steel', receives: true },
    { kind: 'block', rect: [47.6, 50, -1.45, 1.4], z0: 32, z: 34, colour: 'upper', receives: true },
    { kind: 'block', circle: [46.9, 1.25, 0.45], z0: 24.6, z: 44, colour: 'upper', mirror: true },
    { kind: 'jib', from: [47.5, 0.1], to: [52.2, 0.1], z: 36, light: true },
    { kind: 'funnel', oval: [44.11, 47.38, -1.08, 1.04], z: 56.3, grating: { mouth: [44.35, 47.13, -0.84, 0.8], columns: [[44.81, 45.25], [45.25, 45.65], [45.69, 46.13], [46.19, 46.64]], rows: [[-0.64, -0.42], [-0.34, -0.02], [0, 0.69], [0.43, 0.65]] } },
    { kind: 'block', capsule: [54.5, 58.2, -1, 1], z0: 32, z: 45, colour: 'upper' },
    { kind: 'funnel', oval: [51.58, 55.01, -1.06, 1.09], z: 61.5, uptakes: 2, grating: { mouth: [51.74, 54.85, -0.9, 0.93], columns: [[52, 52.54], [52.56, 52.9], [52.9, 53.24], [53.4, 53.67], [53.67, 54.09], [54.09, 54.51], [54.51, 54.67]], rows: [[-0.72, -0.44], [-0.38, 0.02], [0.1, 0.41], [0.47, 0.79], [0.85, 1.03]] } },
    // The searchlights: on their towers abreast the after funnel, and at the ends of the platform across her
    // abaft the bridge.
    { kind: 'searchlight', x: 48.84, y: 2.5, r: 0.53, z: 45, mirror: true },
    { kind: 'block', rect: [56.95, 57.45, -2.9, 2.9], z0: 44, z: 46, colour: 'upperLight' },
    { kind: 'searchlight', x: 57.2, y: 2.9, r: 0.5, z: 52, mirror: true },
    // The foremast's lattice tower with its pole and two crossed yards, and the bridge level by level: its base on
    // the shelter deck to 40 feet, with the round platforms on it either side; the level to 55 feet; the
    // platform at 59 with its pointed front; the compass bridge to 65, the levels above it to 71 and 75, and the
    // director on top.
    { kind: 'mast', x: 58.85, y: 0, legs: [[59.9, -0.75], [59.9, 0.75]], z: 102.5, platform: 0.45, platformZ: 86 },
    { kind: 'jib', from: [58, -1.3], to: [60.8, 2.9], z: 88, light: true },
    { kind: 'jib', from: [58.2, 1.4], to: [61, -2.8], z: 88, light: true },
    { kind: 'block', id: 'bridge0', half: [[59.9, 0], [59.9, 2.9], [63.8, 3.4], [64.65, 3.2], [65.23, 2.45], [65.8, 1.75], [66.3, 1.45], [66.68, 0.95], [66.7, 0]], z0: 24.6, z: 40, colour: 'upper', receives: true },
    { kind: 'tub', x: 61.36, y: 3.14, r: 0.54, z0: 40, z: 42, mirror: true },
    { kind: 'block', circle: [60.6, 1.6, 0.4], z0: 40, z: 43, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [62.5, 2.5, 0.35], z0: 40, z: 43, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [59.68, 1.85, 0.29], z0: 40, z: 42, colour: 'upper', mirror: true },
    { kind: 'block', circle: [60.48, 3.41, 0.32], z0: 40, z: 42, colour: 'upper', mirror: true },
    { kind: 'block', id: 'bridge1', half: [[60, 0], [60, 2.2], [61.5, 2.1], [64.2, 2.05], [66, 0.8], [66, 0]], z0: 40, z: 55, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[60, 0], [60, 1.5], [64.7, 1.45], [66.1, 0.55], [66.64, 0.55], [66.64, 0]], z0: 55, z: 59, colour: 'upperLight', receives: true },
    { kind: 'block', id: 'bridge3', half: [[60, 0], [60, 1], [60.4, 1.2], [63.4, 1.2], [63.8, 0.6], [63.8, 0]], z0: 59, z: 65.1, colour: 'upperLight', receives: true },
    { kind: 'block', id: 'bridge4', half: [[60, 0], [60, 1], [63.5, 1], [63.7, 0.5], [63.7, 0]], z0: 65.1, z: 71, colour: 'upperLight', receives: true },
    { kind: 'block', id: 'bridge5', half: [[60, 0], [60, 0.9], [62.5, 0.9], [62.5, 0]], z0: 71, z: 75.4, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [62.1, 0, 0.6], z0: 75.4, z: 80.3, colour: 'upperLight' },
  ],
}
