import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`): brown linoleum from end to end, bare steel round the anchor gear. The manual's plan doesn't show her decks' finish, and no colour drawing of her class, or of any light cruiser, was found"

/**
 * Yubari, from the shaded plan in ONI 41-42 of April 1943 (`art/plans/README.md`): one great trunked funnel,
 * and a single and a twin 5.5-inch mount at each end, the twin firing over the single. Her hull is the plan's
 * own outline by `scripts/tracePlan.ts`; her guns, funnel, tubes and the outlines of her decks and bridge are
 * read off the plan over a grid of hundredths of her length. A first tracing: her heights are the builder's
 * estimates (the side view was not measured), and her light guns and boats are left out.
 */
export const yubari: ShipRecord = {
  name: 'Yubari',
  asOf: 'as in the manual of April 1943',
  planLengthFt: 457,
  hull: [[0, 0], [0.5, 1.5], [2, 2.2], [4, 2.9], [8, 3.3], [14, 3.9], [20, 4.2], [30, 4.35], [62, 4.35], [68, 4.2], [75, 3.8], [80, 3.3], [85, 2.7], [90, 2], [94, 1.3], [97, 0.7], [100, 0]],
  hullZ: 9,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 9, z: 12, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastle', surface: 'linoleum', z0: 12, z: 18, hull: { from: 59, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 12, z: 18.05, hull: { from: 88.5, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'chain', on: 'bow', points: [[89.5, -0.6], [94.5, -0.6]] },
    { kind: 'chain', on: 'bow', points: [[89.5, 0.6], [94.5, 0.6]] },
    // The main battery: a single mount at each end and a twin mount firing over it.
    { kind: 'gun', x: 78.8, y: 0, r: 1, dir: 0, length: 4.5, z: 26 },
    { kind: 'turret', dir: 0, half: [[72.3, 0], [72.4, 1.1], [75.6, 1.1], [76.2, 0.6]], barbette: [74, 1], barrels: [-0.35, 0.35], muzzle: 80, z0: 18, barbetteZ: 26, z: 33, barrelZ: 30, barrelWidth: 0.2 },
    { kind: 'block', id: 'afterDeck', half: [[18, 0], [18, 2], [30, 2], [30, 0]], z0: 12, z: 19, colour: 'upper', receives: true },
    { kind: 'turret', dir: 180, half: [[24, 0.6], [24.6, 1.1], [27.6, 1.1], [27.7, 0]], barbette: [26, 1], barrels: [-0.35, 0.35], muzzle: 20.3, z0: 19, barbetteZ: 21, z: 28, barrelZ: 25, barrelWidth: 0.2 },
    { kind: 'gun', x: 16.5, y: 0, r: 1, dir: 180, length: 4, z: 20 },
    // The two twin torpedo tube mounts on the centre line, the searchlight platform between them, and the
    // anti-aircraft position abaft the funnel.
    { kind: 'block', rect: [32.3, 36.6, -0.9, 0.9], z0: 12, z: 16, colour: 'upper' },
    { kind: 'block', rect: [38, 40, -3.8, 3.8], z0: 12, z: 22, colour: 'upper', receives: true },
    { kind: 'block', rect: [41.4, 45.6, -0.9, 0.9], z0: 12, z: 16, colour: 'upper' },
    { kind: 'tub', x: 47.6, y: 0, r: 1.5, z0: 12, z: 24 },
    // The funnel, its uptakes trunked aft from under the bridge.
    { kind: 'block', id: 'trunk', rect: [54.5, 59, -0.9, 0.9], z0: 12, z: 36, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [50.8, 55, -1.2, 1.2], z: 52, grating: true, uptakes: 2 },
    // The bridge and the foremast.
    { kind: 'block', id: 'bridge1', half: [[60, 0], [60, 2.2], [63.5, 2.6], [66, 1.3], [68, 0.4], [68, 0]], z0: 18, z: 40, colour: 'upper', receives: true },
    { kind: 'block', circle: [62.3, 0, 1.2], z0: 40, z: 55, colour: 'upperLight' },
    { kind: 'mast', x: 60.6, y: 0, legs: [[61.8, -1], [61.8, 1]], z: 95, platform: 0.4, platformZ: 75 },
  ],
}
