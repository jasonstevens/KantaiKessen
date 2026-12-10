import type { ShipRecord } from '../record.ts'

/**
 * Lexington and Saratoga as they began the war, with their 8-inch turrets, from the line drawing in FM 30-50 of
 * October 1941 (`art/plans/README.md`). The scan is black and white and its lines heavy: outlines are the plan's
 * lines, traced by `scripts/tracePlan.ts` and checked against it; heights are read off the same page's side view
 * at the plan's scale, above the waterline it draws. `offPlan` marks what the plan doesn't show.
 */
export const lexington: ShipRecord = {
  name: 'USS Lexington (CV-2)',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 888,
  // Her hull under the flight deck, which the plan draws dashed at the stern and the bow and as her side between.
  hull: [[0, 0], [0.2, 2], [1, 2.55], [2, 3.15], [3, 3.75], [4, 4.4], [5, 4.75], [7, 5.2], [9, 5.45], [12, 5.55], [60, 5.55], [80, 5.5], [84, 5.1], [86, 4.85], [88, 4.55], [90, 4.15], [92, 3.55], [94, 2.8], [96, 1.95], [98, 1], [99.2, 0.3], [99.6, 0]],
  hullZ: 30,
  parts: [
    // The four gun galleries, a deck below the flight deck, each with three 5-inch guns.
    { kind: 'block', id: 'galleryAftPort', poly: [[19.8, -5.5], [27.2, -5.5], [25.8, -4.2], [20.5, -4.2], [19.8, -4.75]], z0: 24, z: 28, colour: 'deck', receives: true },
    { kind: 'block', id: 'galleryAftStarboard', poly: [[19.8, 4.85], [20.3, 4.55], [25.8, 4.55], [27, 5.6], [19.8, 5.6]], z0: 24, z: 28, colour: 'deck', receives: true },
    { kind: 'block', id: 'galleryForwardPort', poly: [[73.6, -5.5], [74.3, -5.9], [82.8, -5.9], [83.4, -5.5], [82, -4.3], [75.4, -4.3]], z0: 24, z: 28, colour: 'deck', receives: true },
    { kind: 'block', id: 'galleryForwardStarboard', poly: [[73.8, 5.6], [75.5, 4.45], [82, 4.45], [83.6, 5.6], [82.6, 5.9], [74.6, 5.9]], z0: 24, z: 28, colour: 'deck', receives: true },
    { kind: 'gun', x: 20.9, y: -5.1, dir: 180, length: 1.3, z: 36 },
    { kind: 'gun', x: 23.0, y: -5.1, dir: 180, length: 1.3, z: 36 },
    { kind: 'gun', x: 25.1, y: -5.1, dir: 180, length: 1.3, z: 36 },
    { kind: 'gun', x: 20.9, y: 5.15, dir: 180, length: 1.3, z: 36 },
    { kind: 'gun', x: 23.0, y: 5.15, dir: 180, length: 1.3, z: 36 },
    { kind: 'gun', x: 25.1, y: 5.15, dir: 180, length: 1.3, z: 36 },
    { kind: 'gun', x: 76.3, y: -5.3, dir: 0, length: 1.3, z: 36 },
    { kind: 'gun', x: 78.4, y: -5.3, dir: 0, length: 1.3, z: 36 },
    { kind: 'gun', x: 80.7, y: -5.3, dir: 0, length: 1.3, z: 36 },
    { kind: 'gun', x: 76.4, y: 5.35, dir: 0, length: 1.3, z: 36 },
    { kind: 'gun', x: 78.6, y: 5.35, dir: 0, length: 1.3, z: 36 },
    { kind: 'gun', x: 80.7, y: 5.35, dir: 0, length: 1.3, z: 36 },
    // The flight deck: square at the stern and narrower than the hull as far as the after galleries, cut in at
    // each gallery, and drawn in to a blunt end over the bow.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 30,
      z: 37,
      poly: [
        [0, -4.2], [3.2, -4.2], [3.2, -4.75], [20, -4.75], [20.5, -4.2], [25.8, -4.2], [27.2, -5.5], [73.6, -5.5], [75.4, -4.3], [82, -4.3], [83.4, -5.5], [86, -5.4], [89, -5.15], [92, -4.75], [94, -4.3], [96, -3.6], [98, -2.75], [99.3, -2.1], [99.9, -1.6],
        [99.9, 2.6], [98, 3.55], [96, 4.3], [94, 4.75], [92, 5.1], [90, 5.35], [87, 5.5], [83.6, 5.6], [82, 4.45], [75.5, 4.45], [73.8, 5.65], [27, 5.65], [25.8, 4.55], [20.3, 4.55], [20, 4.85], [3.3, 4.85], [3.3, 4.45], [0, 4.45],
      ],
    },
    // The two lifts, which the plan draws dashed, and the catapult on the starboard bow.
    { kind: 'lift', on: 'flight', x: 45.05, y: -0.25, length: 3.7, width: 4.5 },
    { kind: 'lift', on: 'flight', x: 62.7, y: -0.3, length: 4, width: 4.4 },
    { kind: 'track', on: 'flight', from: 82, to: 99.5, y: 2.4 },
    // Not in the plan: arrester wires and the deck's painted lines.
    { kind: 'wires', on: 'flight', offPlan: { plan: 'added', source: 'arrester gear, which recognition plans never draw: its span and number of wires approximate' }, from: 8, to: 30, count: 8, halfWidth: 4.1 },
    { kind: 'stripes', on: 'flight', offPlan: { plan: 'added', source: 'the painted lines of US carriers of the time, which the plan leaves off' }, from: 3, to: 98, y: [-3.2, 0, 3.2] },
    // Along the starboard side: two 8-inch turrets, the funnel, the bridge and two more turrets, the inner turret
    // of each pair firing over the outer.
    { kind: 'mount', rect: [38.4, 40.6, 3.75, 5.25], dir: 180, barrels: [[38.4, 4.2], [38.4, 4.8]], length: 2.2, z: 47 },
    { kind: 'block', circle: [43, 4.5, 0.8], z0: 37, z: 50, colour: 'upper' },
    { kind: 'mount', rect: [41.9, 44.1, 3.75, 5.25], dir: 180, barrels: [[41.9, 4.2], [41.9, 4.8]], length: 2.2, z: 57 },
    { kind: 'block', id: 'funnelBase', poly: [[44.2, 3.2], [57.5, 3.2], [58.9, 3.7], [58.9, 5.45], [44.2, 5.45]], z0: 37, z: 50, colour: 'upper', receives: true },
    { kind: 'block', rect: [44.4, 46.1, 3.75, 5.2], z0: 50, z: 82, colour: 'upperLight' },
    { kind: 'funnel', capsule: [46.4, 55.7, 3.6, 5.15], z: 104, uptakes: 4 },
    { kind: 'block', rect: [57.1, 58.1, 3.8, 5.25], z0: 50, z: 60, colour: 'upperLight' },
    { kind: 'block', id: 'bridgeAft', poly: [[59.3, 4.4], [60, 2.65], [61.5, 2.65], [62.2, 4.4], [61.5, 6.1], [60, 6.1]], z0: 37, z: 62, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridgeForward', poly: [[63, 4.3], [63.5, 2.6], [65, 2.6], [65.6, 4.3], [65, 5.95], [63.5, 5.95]], z0: 37, z: 62, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridgeWings', poly: [[61, 4.5], [62.3, 1.75], [63.7, 4.5], [62.3, 7.3]], z0: 68, z: 72, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [62.3, 2.15, 0.22], z: 76, colour: 'upper' },
    { kind: 'block', circle: [62.3, 6.85, 0.22], z: 76, colour: 'upper' },
    { kind: 'block', rect: [61.7, 63.3, 3.75, 5.25], z0: 72, z: 80, colour: 'upper' },
    { kind: 'mast', x: 62.9, y: 4.5, legs: [[60.6, 4.5], [63.5, 3.7], [63.5, 5.3]], z: 150, platform: 0.55, platformZ: 100 },
    { kind: 'block', circle: [67.2, 4.5, 0.8], z0: 37, z: 50, colour: 'upper' },
    { kind: 'mount', rect: [66, 68.4, 3.75, 5.3], dir: 0, barrels: [[68.4, 4.2], [68.4, 4.8]], length: 2.2, z: 57 },
    { kind: 'mount', rect: [69.9, 72.1, 3.75, 5.3], dir: 0, barrels: [[72.1, 4.2], [72.1, 4.8]], length: 2.4, z: 47 },
  ],
}
