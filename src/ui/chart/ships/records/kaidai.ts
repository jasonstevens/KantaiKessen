import type { Point, ShipRecord } from '../record.ts'

/**
 * The Kaidai fleet submarines, from the line plan and side view of the "I-161 class" in ONI 222-J, "The Japanese
 * Navy" (Office of Naval Intelligence, June 1945, public domain; `art/plans/README.md`), cut from the Internet
 * Archive's 300 dpi scan of the page and enlarged twofold. The page lists I-161 to I-165 (the Kaidai types 4 and 5);
 * of the later types the manual draws none (its I-176 class, the type 7, has no drawing), and the class's data
 * stands for the types 3 to 7 on the type 6's figures (`classes/kaidai.json`), all of them with the deck gun
 * forward of the tower as this plan draws it.
 *
 * Her hull is the tracer's outline of the plan (`scripts/tracePlan.ts`), smoothed across the bow and stern planes'
 * guards, which the plan draws rigged out (painted out of the plan). The casing, the gun platform, the conning tower
 * and the deck gun are read off the plan over a grid of hundredths of her length, as simple shapes, with heights from
 * the side view at the plan's scale (7.2 pixels to the foot, her length over all her class's 104.7 metres; its
 * waterline the drawing's lower edge).
 *
 * The plan draws her 9.1 hundredths of her length across, against her recorded 8.2 metres in 104.7 (7.8): every
 * breadth read off it is narrowed to her recorded beam (`NARROW`), the plan's places along her kept.
 *
 * A first tracing: her hatches, ventilators, rails and the wireless aerial's posts are left out.
 */

/** Her recorded beam over the plan's: 8.2 metres in 104.7 against the plan's 9.12 hundredths. */
const NARROW = 0.859

/** A half outline read off the plan, narrowed to her recorded beam. */
function across(points: Point[]): Point[] {
  return points.map(([x, y]) => [x, Math.round(y * NARROW * 100) / 100])
}

/** The casing deck's height, above the water, in the side view. */
const DECK = 8.5

/** The gun platform's, a little above the casing. */
const PLATFORM = 9

export const kaidai: ShipRecord = {
  name: 'Kaidai type',
  asOf: "as on the Office of Naval Intelligence's sheet of June 1945 (the I-161 class)",
  planLengthFt: 343.5,
  hull: [[0, 0.1], [0.5, 0.68], [1, 0.83], [2, 0.96], [3, 1.05], [4, 1.19], [5, 1.34], [6, 1.48], [7.5, 1.7], [10, 2.04], [12.5, 2.27], [15, 2.5], [17.5, 2.73], [20, 2.9], [25, 3.24], [30, 3.5], [35, 3.68], [40, 3.82], [45, 3.9], [50, 3.91], [55, 3.88], [60, 3.8], [65, 3.65], [70, 3.45], [75, 3.16], [80, 2.71], [82.5, 2.45], [85, 2.18], [87.5, 1.82], [90, 1.53], [92.5, 1.23], [95, 0.94], [96.5, 0.74], [98, 0.58], [99, 0.45], [99.5, 0.4], [100, 0]],
  hullZ: 2,
  parts: [
    // The casing deck, the line the plan draws inside her outer hull (the row of limber holes outside it).
    { kind: 'deck', id: 'casing', surface: 'planking', z0: 2, z: DECK, half: across([[1, 0], [3, 0.8], [6, 1.3], [10, 1.8], [17, 2.2], [25, 2.45], [45, 2.55], [70.3, 2.55], [75, 2.5], [80, 2.3], [85, 1.9], [90, 1.5], [95, 0.95], [98, 0.5], [99.6, 0]]) },
    // The broad platform round the tower and the deck gun, pointed forward.
    { kind: 'deck', id: 'platform', surface: 'planking', z0: 2, z: PLATFORM, half: across([[50.5, 0], [50.5, 2.55], [52, 3], [56, 3.1], [64.5, 3.2], [70.3, 0]]) },
    // The conning tower, pointed aft and round forward; its fore end slopes down to 14 feet, the bridge stands at 20.
    { kind: 'block', id: 'tower', half: across([[49.6, 0], [50.2, 0.6], [51, 1.2], [52, 1.65], [53, 1.9], [54, 2], [56, 2.05], [58, 2], [59, 1.6], [59.5, 1], [59.7, 0]]), z0: PLATFORM, z: 14, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: across([[50.3, 0], [51, 1.2], [52, 1.65], [53, 1.9], [54, 2], [56, 2.05], [57.8, 2], [57.8, 0]]), z0: 14, z: 20, colour: 'upper', receives: true },
    // The periscope standard on the bridge.
    { kind: 'block', capsule: [54.6, 56.6, -0.3, 0.3], z0: 20, z: 25.5, colour: 'upperLight' },
    // The deck gun on the platform forward of the tower, laid ahead.
    { kind: 'gun', x: 63.1, y: 0, r: 0.45, dir: 0, length: 4.4, z: 13.5 },
  ],
}
