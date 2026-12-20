import type { Point, ShipRecord } from '../record.ts'

/**
 * The Type B scouting submarines, from the line plan and side view of the "I-15 class" in ONI 222-J, "The Japanese
 * Navy" (Office of Naval Intelligence, June 1945, public domain; `art/plans/README.md`), cut from the Internet
 * Archive's 300 dpi scan of the page and enlarged twofold. The page lists the type B1 boats still afloat, and the
 * class's data stands for the B2 and B3 boats too (`classes/type-b.json`): all are drawn as the plan draws the B1.
 *
 * Her hull is the tracer's outline of the plan (`scripts/tracePlan.ts`), smoothed across the bow and stern planes'
 * guards, which the plan draws rigged out (painted out of the plan). The casing, the conning tower with its hangar
 * fairing, the structure forward of it, the catapult on the foredeck and the guns are read off the plan over a grid
 * of hundredths of her length, as simple shapes, with heights from the side view at the plan's scale (7 pixels to the
 * foot, her length over all her class's 108.7 metres; its waterline the drawing's lower edge).
 *
 * The plan draws her 10.1 hundredths of her length across, against her recorded 9.3 metres in 108.7 (8.6): every
 * breadth read off it is narrowed to her recorded beam (`NARROW`), the plan's places along her kept.
 *
 * A first tracing: her hatches, ventilators, rails, the wireless aerial's posts and the two recesses the plan draws in
 * the casing abaft the deck gun are left out.
 */

/** Her recorded beam over the plan's: 9.3 metres in 108.7 against the plan's 10.1 hundredths. */
const NARROW = 0.847

/** A half outline read off the plan, narrowed to her recorded beam. */
function across(points: Point[]): Point[] {
  return points.map(([x, y]) => [x, Math.round(y * NARROW * 100) / 100])
}

/** The casing deck's height, above the water, in the side view. */
const DECK = 9.5

/** The top of the tower and its fairing, on which the bridge stands. */
const TOWER = 20

export const typeB: ShipRecord = {
  name: 'Type B',
  asOf: "as on the Office of Naval Intelligence's sheet of June 1945 (the I-15 class)",
  planLengthFt: 356.6,
  hull: [[0, 0.19], [0.5, 0.84], [1, 1.02], [2, 1.19], [3, 1.39], [4, 1.57], [5, 1.75], [6, 1.93], [7.5, 2.17], [10, 2.55], [12.5, 2.83], [15, 3.09], [17.5, 3.29], [20, 3.48], [25, 3.83], [30, 4.02], [35, 4.15], [40, 4.23], [45, 4.27], [50, 4.28], [55, 4.19], [60, 4.05], [65, 3.88], [70, 3.6], [75, 3.29], [80, 2.84], [82.5, 2.54], [85, 2.15], [87.5, 1.73], [90, 1.5], [92.5, 1.27], [95, 1.04], [96.5, 0.88], [98, 0.69], [99, 0.56], [99.5, 0.47], [100, 0]],
  hullZ: 2,
  parts: [
    // The casing deck, the line the plan draws inside her outer hull.
    { kind: 'deck', id: 'casing', surface: 'planking', z0: 2, z: DECK, half: across([[1, 0], [3, 0.9], [6, 1.6], [10, 2.1], [15, 2.5], [20, 2.75], [25, 2.85], [30, 2.75], [60, 2.75], [65, 2.85], [70, 2.85], [75, 2.6], [80, 2.15], [85, 1.7], [88, 1.45], [92, 1.15], [96, 0.65], [99.5, 0]]) },
    // The conning tower and the fairing abaft it, one tall block in the side view, pointed aft, with the narrower
    // neck forward that joins it to the structure ahead.
    { kind: 'block', id: 'tower', half: across([[44.3, 0], [44.8, 0.55], [45.5, 0.95], [46.5, 1.15], [48, 1.22], [52, 1.22], [53.5, 1.15], [54.2, 0.9], [54.6, 0.75], [55.4, 0.75], [55.5, 0]]), z0: DECK, z: TOWER, colour: 'upper', receives: true },
    // The bridge on the tower's forward part, and the periscope standard.
    { kind: 'block', id: 'bridge', capsule: [49.8, 54.6, -0.85, 0.85], z0: TOWER, z: 24, colour: 'upper', receives: true },
    { kind: 'block', capsule: [51.2, 52.4, -0.3, 0.3], z0: 24, z: 28, colour: 'upperLight' },
    // The twin 25 mm on the tower abaft the bridge, laid aft.
    { kind: 'mount', rect: [48, 48.8, -0.3, 0.3], dir: 180, barrels: [[48, -0.1], [48, 0.1]], length: 1.5, z: 21.5 },
    // The low latticed structure forward of the tower (10 to 13.5 feet in the side view), round at its fore end.
    { kind: 'block', id: 'hangar', half: across([[55.5, 0], [55.5, 1.6], [63.1, 1.6], [63.6, 1.2], [64.1, 0]]), z0: DECK, z: 13.5, colour: 'upper', receives: true },
    // The catapult on the foredeck.
    { kind: 'catapult', x0: 69.8, x1: 89.6, y: 0, width: Math.round(1.2 * NARROW * 100) / 100, z: 11 },
    // The 14 cm deck gun abaft the tower, laid aft.
    { kind: 'gun', x: 33.6, y: 0, r: 0.6, dir: 180, length: 3.4, z: 13.5 },
  ],
}
