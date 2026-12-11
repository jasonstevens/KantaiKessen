import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Maya and Chokai, the Takao class's two ships never modernised, from ONI 41-42's own sheet for them ("Atago class,
 * CA 11-12: Chokai (Tyokai), Maya", October 1942, page 125 of the 600 dpi scans; `art/plans/README.md`): no bulges,
 * the great bridge as built, single 4.7-inch guns, and the mainmast forward of the aircraft deck rather than against
 * the fourth turret as in their modernised sisters. A full tracing of the sheet, made as Takao's was (`takao.ts`):
 * her hull is the plan's own outline by `scripts/tracePlan.ts`; every other outline and station is read off the plan
 * at its full size over a grid of hundredths of her length (49.6 pixels to the hundredth), from its starboard side,
 * which the sheet's shadows leave clean, and mirrored; the after funnel from the tracer's grating. Heights are from
 * the sheet's side view, cut to the plan's columns, at 7.77 pixels to the foot, read against its rules every 15 feet.
 * The page was scanned about half a degree askew, and both views were cut from it after it was turned level. Her
 * torpedo tubes are inside the shelter deck's plated sides, and the sheet does not draw them from above.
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
    barbette: [Math.round(((front + back) / 2) * 100) / 100, 1.15],
    barrels: [-0.45, 0.45],
    muzzle,
    z0,
    barbetteZ,
    z,
    barrelZ,
    barrelWidth: 0.2,
  }
}

/** A boat lying askew: from one end to the other along her keel, and half her beam. */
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

export const maya: ShipRecord = {
  name: 'Takao class, unmodernised',
  asOf: 'as in the manual of October 1942',
  planLengthFt: 657,
  hull: [[0, 0], [0.25, 0.67], [1, 1.1], [2, 1.34], [5.5, 2.01], [9.5, 2.57], [16.5, 3.37], [25, 4.02], [31, 4.37], [34, 4.6], [37, 4.85], [47, 5], [57, 5.15], [61, 5.25], [62.25, 5.2], [64.25, 4.98], [66.5, 4.55], [70, 4.23], [73, 4.04], [81.25, 3.45], [87.5, 3.08], [90.25, 2.83], [94.25, 2.28], [97, 1.59], [98.75, 0.97], [99.5, 0.62], [100, 0]],
  hullZ: 14,
  parts: [
    // The upper deck from end to end, and the shelter deck over the middle of her, plated flush with her side from
    // the aircraft deck to the bridge, its front cut back either side of the bridge.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 14, z: 16, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'stern', surface: 'steel', z0: 14, z: 16.05, hull: { from: 0, to: 4.2, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 14, z: 16.05, hull: { from: 89.1, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'deck', id: 'shelter', surface: 'linoleum', z0: 16, z: 25, half: [[37.9, 0], [37.9, 4.8], [63.8, 4.8], [66.6, 1.7], [67.1, 0]], offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    // The aircraft deck over the catapults' forward ends, its arm reaching forward to port past the after funnel;
    // the house on it, and the boat stowed askew beside the after funnel.
    { kind: 'block', id: 'aircraftDeck', poly: [[38.4, -3], [41.6, -3], [48, 0.6], [47.9, 2], [46.9, 2.9], [44.4, 3], [41, 3.1], [38.4, 3.1]], z0: 25, z: 33, colour: 'upper', receives: true },
    { kind: 'block', rect: [39.5, 44.7, -1.45, 1.5], z0: 33, z: 40, colour: 'upperLight', receives: true },
    boat([44, -1.46], [46.8, 1.97], 0.55, 33, 36),
    // The house abaft the fourth turret.
    { kind: 'block', rect: [28.4, 30.1, -2.2, 2.1], z0: 16, z: 23, colour: 'upper', receives: true },
    // The forecastle's fittings: the breakwater, the windlass with its two cable lifters and the cables to the
    // hawse pipes, and the bollards.
    { kind: 'line', on: 'upper', points: [[88.2, -2.98], [89.1, 0]] },
    { kind: 'line', on: 'upper', points: [[89.1, 0], [88.2, 2.9]] },
    { kind: 'block', rect: [89.4, 91, -1.47, 1.55], z0: 16, z: 17.5, colour: 'steel', receives: true },
    { kind: 'block', circle: [90.4, 0.95, 0.32], z0: 17.5, z: 18.5, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'bow', points: [[91, -0.85], [95, -1.1]] },
    { kind: 'chain', on: 'bow', points: [[91, 0.85], [95, 1.15]] },
    { kind: 'dots', on: 'upper', at: [[83.3, -2.9], [83.8, -2.9], [83.3, 2.85], [83.8, 2.85]], r: 0.13 },
    { kind: 'dots', on: 'bow', at: [[92, -2.2], [92.5, -2.2], [92, 2.2], [92.5, 2.2], [95.6, 0], [96, 0]], r: 0.13 },
    // The main battery: two turrets aft and three forward, the second from each end firing over its neighbour, the
    // third from the bow trained aft; each house from its outline, its rangefinder's arms across its back, and the
    // pyramids of rods on the second and fourth.
    turret(21.2, 25, 1.24, 180, 18, 16, 16.6, 27, 22),
    turret(25.1, 27.6, 1.25, 180, 21.9, 16, 25.6, 34.7, 29.5),
    { kind: 'block', rect: [27.6, 28.4, -1.7, 1.6], z0: 30, z: 34.2, colour: 'upperLight' },
    { kind: 'mast', x: 26.2, y: 0, legs: [[25.5, -0.9], [25.5, 0.9], [27.2, 0]], z: 52, platform: 0.1, platformZ: 51.3 },
    turret(70.3, 73.6, 1.24, 180, 67.1, 16, 20.5, 30.8, 24.9),
    turret(76.7, 74.6, 1.3, 0, 80.3, 16, 30.8, 40, 34.7),
    { kind: 'block', rect: [73.9, 74.6, -1.57, 1.75], z0: 35, z: 39.5, colour: 'upperLight' },
    { kind: 'mast', x: 75.3, y: 0, legs: [[76.1, -0.9], [76.1, 0.9], [74.5, 0]], z: 55, platform: 0.1, platformZ: 54.3 },
    turret(80.8, 78.4, 1.3, 0, 83.8, 16, 20.5, 30, 25),
    { kind: 'block', rect: [77.7, 78.4, -1.6, 1.75], z0: 25, z: 29.5, colour: 'upperLight' },
    // The two catapults along her sides on their pedestals, the mainmast's tripod with its legs splayed forward,
    // and the aircraft crane's jib lying aft along her.
    { kind: 'catapult', x0: 31.3, x1: 41.1, y: -4.5, width: 0.5, z: 27 },
    { kind: 'catapult', x0: 31.3, x1: 41.1, y: 4.5, width: 0.5, z: 27 },
    { kind: 'block', circle: [34.6, 4.65, 0.55], z0: 16, z: 25, colour: 'steel', mirror: true },
    { kind: 'mast', x: 43.1, y: 0, legs: [[44.6, -1.55], [44.6, 1.55]], z: 144, platform: 0.4, platformZ: 93 },
    { kind: 'jib', from: [43.1, 0], to: [33.4, 0], z: 50 },
    // The four single 4.7-inch guns, two a side, each in its round-ended tub with its barrel trained abeam.
    { kind: 'tub', x: 45.96, y: 3.6, r: 1.4, z0: 25, z: 28, mirror: true },
    { kind: 'mount', rect: [45.2, 46.7, 2.8, 4], dir: 90, barrels: [[45.95, 4]], length: 1.4, z: 31, mirror: true },
    { kind: 'tub', x: 55, y: 3.8, r: 1.6, z0: 25, z: 28, mirror: true },
    { kind: 'mount', rect: [54.6, 56, 2.85, 4.05], dir: 90, barrels: [[55.3, 4.05]], length: 1.25, z: 31, mirror: true },
    // The houses under the funnels; the two funnels, the after one upright with the grating the tracer found, the
    // forward one its two uptakes trunked together and raked aft; the ventilator heads beside them.
    { kind: 'block', id: 'funnelBase', rect: [48.6, 58, -1.25, 1.25], z0: 25, z: 32, colour: 'steel', receives: true },
    { kind: 'block', rect: [49.4, 51.1, -0.95, 0.75], z0: 32, z: 38, colour: 'upper' },
    { kind: 'funnel', oval: [45.83, 49.93, -2.25, 1.22], z: 58.8, grating: { mouth: [46.3, 49.47, -1.78, 0.75], columns: [[46.78, 47.04], [47.13, 47.51], [47.63, 47.99], [48.07, 48.52], [48.6, 48.98]], rows: [[-1.3, -0.92], [-0.76, -0.4], [-0.52, -0.01], [0.05, 0.39], [0.45, 0.75]] } },
    { kind: 'funnel', oval: [51.15, 54.6, -1, 1], z: 60.5, uptakes: 2, grating: true },
    { kind: 'block', circle: [52.97, -2.56, 0.38], z0: 25, z: 30, colour: 'upper' },
    { kind: 'block', circle: [54.77, 0.74, 0.3], z0: 32, z: 36, colour: 'upper' },
    // The searchlights: on their towers beside the after funnel, on platforms abreast the forward one, and on the
    // aircraft deck's after corners.
    { kind: 'searchlight', x: 45.8, y: 1.5, r: 0.6, z: 49, mirror: true },
    { kind: 'searchlight', x: 50.75, y: 3.3, r: 0.64, z: 41, mirror: true },
    { kind: 'searchlight', x: 39.24, y: 2.96, r: 0.5, z: 36, mirror: true },
    // The foremast's lattice tripod, and the bridge as built level by level: its base on the shelter deck, the
    // platform at 46 feet with the 13 mm guns' tubs, the broad platform at 61, the compass bridge and the house above
    // it, and the director, rangefinder and their tower on top.
    { kind: 'mast', x: 57.95, y: 0, legs: [[56.4, -0.65], [56.4, 0.65]], z: 117.6, platform: 0.45, platformZ: 80 },
    { kind: 'block', id: 'bridge0', half: [[57.7, 0], [57.7, 2.6], [64, 2.6], [66.4, 1.6], [66.5, 0]], z0: 25, z: 46.4, colour: 'upper', receives: true },
    { kind: 'tub', x: 59.72, y: 3.19, r: 0.3, z0: 46.4, z: 48, mirror: true },
    { kind: 'tub', x: 62.88, y: 2.94, r: 0.36, z0: 46.4, z: 48, mirror: true },
    { kind: 'block', id: 'bridge1', half: [[59.3, 0], [59.3, 2.37], [64.3, 2.37], [66.5, 1.75], [66.5, 0]], z0: 46.4, z: 60.6, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[59.5, 0], [59.5, 1.25], [63.2, 1.25], [64.3, 0.6], [64.3, 0]], z0: 60.6, z: 71, colour: 'upperLight', receives: true },
    { kind: 'block', id: 'bridge3', half: [[59.6, 0], [59.6, 1], [62.6, 1], [63.2, 0.5], [63.2, 0]], z0: 71, z: 77.5, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [59.8, 0.12, 0.44], z0: 77.5, z: 86.5, colour: 'upperLight' },
    { kind: 'block', circle: [61.09, 0, 0.5], z0: 77.5, z: 84, colour: 'upperLight' },
    { kind: 'block', circle: [62.48, 0, 0.29], z0: 77.5, z: 80, colour: 'upperLight' },
  ],
}
