import type { ShipRecord } from '../record.ts'

/**
 * Enterprise, Hornet and Yorktown, from the plan in FM 30-50 of October 1941; her lifts from ONI 54-R as printed in
 * FM 30-50 of 1943 (`art/plans/README.md`). The first tracing, by eye off a gridded picture of the plan: to be
 * redone from the plan's own pixels as Nagato was. `offPlan` marks what the plan doesn't show.
 */
export const enterprise: ShipRecord = {
  name: 'USS Enterprise (CV-6)',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 809.5,
  // Her waterline. The plan shows the hull only where it stands clear of the flight deck, at the stern and the
  // bow; between them it is hidden, and drawn here at her recorded beam of 83 feet.
  hull: [[0, 0], [0.3, 1.2], [1, 1.9], [1.7, 2.25], [8, 3.5], [18, 4.6], [30, 5.1], [60, 5.1], [72, 4.6], [82, 3.8], [90, 2.95], [95.8, 2.2], [98, 1.25], [99.4, 0.5], [100, 0]],
  hullZ: 55,
  parts: [
    // The four gun galleries, a deck below the flight deck.
    { kind: 'block', id: 'galleryAftPort', poly: [[9.3, -4.25], [9.3, -5.3], [9.8, -5.55], [16, -5.55], [16.9, -4.9], [16.6, -4.25]], z0: 40, z: 45, colour: 'deck', receives: true },
    { kind: 'block', id: 'galleryAftStarboard', poly: [[9.2, 4.45], [16.4, 4.45], [16.9, 5], [16.2, 5.65], [9.6, 5.65], [9.2, 5.4]], z0: 40, z: 45, colour: 'deck', receives: true },
    { kind: 'block', id: 'galleryForwardPort', poly: [[77.7, -4.05], [77.3, -4.8], [78.2, -5.35], [84.9, -5.35], [85.2, -5.1], [85.2, -4.05]], z0: 40, z: 45, colour: 'deck', receives: true },
    { kind: 'block', id: 'galleryForwardStarboard', poly: [[77.4, 4.25], [85.2, 4.25], [85.2, 5.25], [78, 5.25], [77.1, 4.7]], z0: 40, z: 45, colour: 'deck', receives: true },
    { kind: 'gun', x: 11, y: -4.85, dir: 180, length: 1.5, z: 51 },
    { kind: 'gun', x: 13.9, y: -4.85, dir: 180, length: 1.5, z: 51 },
    { kind: 'gun', x: 11, y: 5.05, dir: 180, length: 1.5, z: 51 },
    { kind: 'gun', x: 14.2, y: 5.05, dir: 180, length: 1.5, z: 51 },
    { kind: 'gun', x: 79.9, y: -4.65, dir: 0, length: 1.5, z: 51 },
    { kind: 'gun', x: 82.8, y: -4.65, dir: 0, length: 1.5, z: 51 },
    { kind: 'gun', x: 79.6, y: 4.75, dir: 0, length: 1.5, z: 51 },
    { kind: 'gun', x: 82.7, y: 4.75, dir: 0, length: 1.5, z: 51 },
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 52,
      z: 55,
      poly: [
        [1.7, -3.35], [2.2, -3.9], [3.7, -4.25], [16.6, -4.25], [17.5, -5.65], [76.5, -5.65], [77.7, -4.05], [95.8, -3.95],
        [95.8, 4.05], [77.4, 4.25], [76.4, 5.75], [65.8, 5.75], [65.3, 6.95], [41.5, 6.95], [40.8, 5.85], [17.4, 5.75], [16.4, 4.45], [3.8, 4.45], [2.2, 4], [1.7, 3.45],
      ],
    },
    // The lifts are from the sheet of August 1943, the plan of 1941 leaving them out.
    { kind: 'lift', on: 'flight', x: 11.8, y: 0, length: 5.5, width: 5.4 },
    { kind: 'lift', on: 'flight', x: 39.2, y: 0, length: 5.5, width: 5.4 },
    { kind: 'lift', on: 'flight', x: 80, y: 0, length: 5.5, width: 5.4 },
    // Not in either plan: arrester wires, the two flight deck catapults and the deck's painted lines.
    { kind: 'wires', on: 'flight', offPlan: { plan: 'added', source: 'arrester gear, which recognition plans never draw: its span and number of wires approximate' }, from: 14, to: 33, count: 9, halfWidth: 3.9 },
    { kind: 'track', on: 'flight', offPlan: { plan: 'added', source: 'her two flight deck catapults, in the written record; their places approximate' }, from: 83, to: 94.5, y: -1.9 },
    { kind: 'track', on: 'flight', offPlan: { plan: 'added', source: 'her two flight deck catapults, in the written record; their places approximate' }, from: 83, to: 94.5, y: 1.9 },
    { kind: 'stripes', on: 'flight', offPlan: { plan: 'added', source: 'the painted lines of US carriers of the time, which the plan leaves off' }, from: 3, to: 94.5, y: [-3.3, 0, 3.3] },
    // The island.
    { kind: 'block', id: 'island', capsule: [45.5, 63, 3.35, 5.65], z: 70, colour: 'upper', receives: true },
    { kind: 'block', rect: [43.2, 44.9, 4.25, 5.65], z: 62, colour: 'upper' },
    { kind: 'jib', from: [44.3, 5], to: [40, 3.85], z: 75 },
    { kind: 'block', capsule: [49.2, 51.5, 5.45, 6.05], z: 59, colour: 'boat' },
    { kind: 'block', circle: [46.2, 4.45, 0.5], z: 78, colour: 'upper' },
    { kind: 'block', id: 'bridge', rect: [55.8, 59.5, 3.25, 5.65], z: 86, colour: 'upper', receives: true },
    { kind: 'block', circle: [62, 4.45, 0.6], z: 78, colour: 'upper' },
    { kind: 'block', circle: [59.5, 4.45, 0.55], z: 92, colour: 'upper' },
    { kind: 'block', circle: [57, 4.45, 0.9], z: 96, colour: 'upperLight' },
    { kind: 'funnel', capsule: [47.2, 54, 3.75, 5.35], z: 105, uptakes: 3 },
    { kind: 'mast', x: 53.9, y: 4.45, legs: [[53.6, 3.3], [53.4, 5.6]], z: 143, platform: 0.55, platformZ: 118 },
    // Not in the plan: a deck park, to see aircraft against the deck.
    { kind: 'aircraft', offPlan: { plan: 'added', source: 'none: a deck park, to see aircraft against the deck' }, spanM: 12.6, at: [[20, -2.75], [24.4, -2.75], [28.8, -2.75], [33.2, -2.75], [22.2, 2.75], [26.6, 2.75], [31, 2.75], [35.4, 2.75]], z: 62 },
  ],
}
