import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`): brown linoleum from end to end, bare steel round the anchor gear. The manual's plan doesn't show her decks' finish, and no colour drawing of her class, or of any light cruiser, was found"

/**
 * Sendai, Jintsu and Naka, from the shaded plan in ONI 41-42 of November 1942 (`art/plans/README.md`): four
 * upright funnels, seven single 5.5-inch guns and the catapult aft. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels, tubes and the outlines of her decks and bridge are read off the
 * plan over a grid of hundredths of her length, and her heights off the sheet's side view. A first tracing:
 * her after torpedo tubes, light guns and boats are left out.
 */
export const sendai: ShipRecord = {
  name: 'Sendai class',
  asOf: 'as in the manual of November 1942',
  planLengthFt: 535,
  hull: [[0, 0], [0.3, 1.2], [2, 1.6], [5, 2], [9, 2.6], [13, 3.1], [18, 3.6], [24, 4], [30, 4.3], [38, 4.45], [62, 4.5], [68, 4.3], [73, 4], [78, 3.6], [83, 3], [88, 2.3], [92, 1.7], [95, 1.1], [98, 0.45], [100, 0]],
  hullZ: 10,
  parts: [
    // The upper deck from end to end, and the forecastle from abreast the last funnel to the bow.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 10, z: 13, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastle', surface: 'linoleum', z0: 13, z: 19, hull: { from: 63, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 13, z: 19.05, hull: { from: 91, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'chain', on: 'bow', points: [[92, -0.6], [96.5, -0.6]] },
    { kind: 'chain', on: 'bow', points: [[92, 0.6], [96.5, 0.6]] },
    // The seven 5.5-inch guns: two on the forecastle, one each side of the bridge, three on the centre line aft.
    { kind: 'gun', x: 87.8, y: 0, r: 0.9, dir: 0, length: 3, z: 27 },
    { kind: 'gun', x: 84.2, y: 0, r: 0.9, dir: 0, length: 3, z: 27 },
    { kind: 'gun', x: 76.3, y: 3.4, r: 0.8, dir: 0, length: 3, z: 27, mirror: true },
    { kind: 'gun', x: 34, y: 0, r: 0.9, dir: 180, length: 3, z: 26 },
    { kind: 'gun', x: 23.5, y: 0, r: 0.9, dir: 180, length: 3, z: 26 },
    { kind: 'gun', x: 13.8, y: 0, r: 0.9, dir: 180, length: 3, z: 21 },
    // The catapult on its platform over the after guns, and the mainmast on the after house.
    { kind: 'catapult', x0: 13, x1: 23.5, y: 0.3, width: 0.5, z: 37 },
    { kind: 'block', id: 'afterHouse', rect: [26, 31, -1.3, 1.3], z0: 13, z: 24, colour: 'upper', receives: true },
    { kind: 'mast', x: 29.2, y: 0, legs: [[30.4, -1], [30.4, 1]], z: 105, platform: 0.4, platformZ: 60 },
    // The forward torpedo tubes, a twin mount each side under the forecastle's after end.
    { kind: 'block', rect: [57.5, 62, 2.6, 4], z0: 13, z: 17, colour: 'upper', mirror: true },
    // The four upright funnels, the second the largest.
    { kind: 'funnel', capsule: [41.1, 43.1, -1, 1], z: 48, grating: true },
    { kind: 'funnel', capsule: [49, 51.5, -1.25, 1.25], z: 50, grating: true },
    { kind: 'funnel', capsule: [56.4, 58.6, -1.05, 1.05], z: 48, grating: true },
    { kind: 'funnel', capsule: [64.4, 66.6, -1.05, 1.05], z: 48, grating: true },
    // The foremast and the bridge.
    { kind: 'block', id: 'bridge1', half: [[70.5, 0], [70.5, 2.6], [75, 2.6], [78.5, 1.9], [79.2, 0.8], [79.2, 0]], z0: 19, z: 45, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[72, 0], [72, 1.7], [77.5, 1.7], [78.3, 0.8], [78.3, 0]], z0: 45, z: 60, colour: 'upperLight', receives: true },
    { kind: 'mast', x: 73.8, y: 0, legs: [[72, -1.5], [72, 1.5]], z: 103, platform: 0.4, platformZ: 75 },
  ],
}
