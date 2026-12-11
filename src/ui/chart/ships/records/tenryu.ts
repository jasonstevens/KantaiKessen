import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`): brown linoleum from end to end, bare steel round the anchor gear. The manual's plan doesn't show her decks' finish, and no colour drawing of her class, or of any light cruiser, was found"

/**
 * Tenryu and Tatsuta, from the shaded plan in ONI 41-42 of December 1942 (`art/plans/README.md`): three
 * funnels, four single 5.5-inch guns on the centre line, the second of them abaft the bridge, and two triple
 * torpedo tube mounts on the centre line. Her hull is the plan's own outline by `scripts/tracePlan.ts`; her
 * guns, funnels, tubes and the outlines of her decks and bridge are read off the plan over a grid of
 * hundredths of her length. A first tracing: her heights are the builder's estimates (the side view was not
 * measured), and her light guns and boats are left out.
 */
export const tenryu: ShipRecord = {
  name: 'Tenryu class',
  asOf: 'as in the manual of December 1942',
  planLengthFt: 468,
  hull: [[0, 0], [0.3, 0.9], [3, 1.6], [6, 2.4], [9, 3.1], [12, 3.6], [16, 3.9], [22, 4.1], [30, 4.2], [70, 4.15], [75, 3.7], [80, 3.2], [85, 2.6], [90, 1.9], [94, 1.2], [97, 0.6], [100, 0]],
  hullZ: 9,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 9, z: 12, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastle', surface: 'linoleum', z0: 12, z: 18, hull: { from: 70.5, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 12, z: 18.05, hull: { from: 90.5, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'chain', on: 'bow', points: [[91.5, -0.6], [96, -0.6]] },
    { kind: 'chain', on: 'bow', points: [[91.5, 0.6], [96, 0.6]] },
    // The four 5.5-inch guns: one on the forecastle, one abaft the bridge trained aft, two aft.
    { kind: 'gun', x: 85.5, y: 0, r: 1, dir: 0, length: 4, z: 26 },
    { kind: 'gun', x: 72.5, y: 0.3, r: 1, dir: 180, length: 4, z: 26 },
    { kind: 'gun', x: 27, y: 0, r: 1, dir: 180, length: 4, z: 22 },
    { kind: 'gun', x: 18.2, y: 0, r: 1, dir: 180, length: 4, z: 20 },
    // The after house with the mainmast, and the two triple torpedo tube mounts on the centre line.
    { kind: 'block', id: 'afterHouse', rect: [20.5, 24, -1, 1], z0: 12, z: 20, colour: 'upper', receives: true },
    { kind: 'mast', x: 24.3, y: 0, legs: [], z: 80, platform: 0.3, platformZ: 50 },
    { kind: 'block', rect: [33.8, 38.8, -1.1, 1.1], z0: 12, z: 16, colour: 'upper' },
    { kind: 'block', rect: [65, 69.6, -1.1, 1.1], z0: 12, z: 16, colour: 'upper' },
    // The three funnels.
    { kind: 'funnel', capsule: [42.3, 44.4, -1.05, 1.05], z: 44, grating: true },
    { kind: 'funnel', capsule: [50.3, 53.5, -1.3, 1.3], z: 46, grating: true },
    { kind: 'funnel', capsule: [59.4, 62, -1.1, 1.1], z: 44, grating: true },
    // The bridge and the tripod foremast.
    { kind: 'block', id: 'bridge1', half: [[76, 0], [76, 1.6], [79.5, 1.6], [82.6, 0.4], [82.6, 0]], z0: 18, z: 40, colour: 'upper', receives: true },
    { kind: 'block', circle: [78.9, 0, 0.8], z0: 40, z: 52, colour: 'upperLight' },
    { kind: 'mast', x: 78.2, y: 0, legs: [[76.6, -1.2], [76.6, 1.2]], z: 110, platform: 0.4, platformZ: 85 },
  ],
}
