import type { Point, ShipRecord } from '../record.ts'

/**
 * The Kaichu medium submarines, from the line plan and side view of the "RO-35 class" in ONI 222-J, "The Japanese
 * Navy" (Office of Naval Intelligence, June 1945, public domain; `art/plans/README.md`), cut from the Internet
 * Archive's 300 dpi scan of the page and enlarged twofold. The page lists RO-35 to RO-56 (the Kaichu type 7) and
 * shows a photograph of RO-33 (type 5), "design similar".
 *
 * Her hull is the tracer's outline of the plan (`scripts/tracePlan.ts`), smoothed across the stern planes' guards,
 * which the plan draws rigged out and which were under water on the surface (painted out of the plan). The casing,
 * conning tower and deck gun are read off the plan over a grid of hundredths of her length, as simple shapes, with
 * heights from the side view at the plan's scale (9.4 pixels to the foot, her length over all her class's 80.5
 * metres; its waterline the drawing's lower edge).
 *
 * The plan draws her 9.3 hundredths of her length across, against her recorded 7 metres in 80.5 (8.7): every
 * breadth read off it is narrowed to her recorded beam (`NARROW`), the plan's places along her kept.
 *
 * A first tracing: her hatches, ventilators, rails and the wireless aerial's posts are left out. The class's data
 * stands for every Kaichu type on the last one's figures (`classes/kaichu.json`), so the older boats (RO-11 to RO-32,
 * types 1 to 4) are drawn as the type 7 too.
 */

/** Her recorded beam over the plan's: 7 metres in 80.5 against the plan's 9.34 hundredths. */
const NARROW = 0.931

/** A half outline read off the plan, narrowed to her recorded beam. */
function across(points: Point[]): Point[] {
  return points.map(([x, y]) => [x, Math.round(y * NARROW * 100) / 100])
}

/** The casing deck's height, above the water, in the side view. */
const DECK = 5

export const kaichu: ShipRecord = {
  name: 'Kaichu type',
  asOf: "as on the Office of Naval Intelligence's sheet of June 1945 (the RO-35 class)",
  planLengthFt: 264.1,
  hull: [[0, 0.11], [0.5, 0.78], [1, 0.92], [2, 1.13], [3, 1.27], [4, 1.42], [5, 1.57], [6, 1.71], [7.5, 1.93], [10, 2.25], [12.5, 2.52], [15, 2.77], [17.5, 2.98], [20, 3.22], [25, 3.57], [30, 3.83], [35, 4.07], [40, 4.22], [45, 4.3], [50, 4.34], [55, 4.23], [60, 4.05], [65, 3.84], [70, 3.54], [75, 3.22], [80, 2.83], [82.5, 2.6], [85, 2.37], [87.5, 2.1], [90, 1.81], [92.5, 1.49], [95, 1.14], [96.5, 0.91], [98, 0.68], [99, 0.53], [99.5, 0.46], [100, 0]],
  hullZ: 2,
  parts: [
    // The casing deck, the line the plan draws inside her outer hull, flared round the deck gun forward of the tower.
    { kind: 'deck', id: 'casing', surface: 'planking', z0: 2, z: DECK, half: across([[1, 0], [2, 0.8], [5, 1.4], [10, 1.9], [15, 2.1], [47, 2.2], [48, 2.25], [56, 2.25], [57.5, 2.75], [61.5, 2.8], [63.5, 2.25], [80, 2], [84, 1.75], [90, 1.4], [95, 0.95], [98, 0.45], [99.5, 0]]) },
    // The conning tower, pointed aft and round forward, its after end a step lower (10.3 feet) than the bridge.
    { kind: 'block', id: 'tower', half: across([[46.4, 0], [47, 0.55], [48, 0.95], [49, 1.2], [50, 1.35], [51, 1.42], [52.5, 1.42], [53.5, 1.35], [54.5, 1.1], [55, 0.75], [55.3, 0]]), z0: DECK, z: 10.3, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: across([[48, 0], [48, 0.95], [49, 1.2], [50, 1.35], [51, 1.42], [52.5, 1.42], [53.5, 1.35], [54.5, 1.1], [55, 0.75], [55.3, 0]]), z0: 10.3, z: 15.5, colour: 'upper', receives: true },
    // The periscope standard, as the plan draws its housing on the bridge.
    { kind: 'block', capsule: [51.1, 53.2, -0.38, 0.38], z0: 15.5, z: 23, colour: 'upperLight' },
    // The deck gun forward of the tower, laid ahead.
    { kind: 'gun', x: 59.6, y: 0, r: 0.45, dir: 0, length: 3.3, z: 8.5 },
  ],
}
