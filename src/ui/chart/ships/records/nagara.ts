import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`): brown linoleum from end to end, bare steel round the anchor gear. The manual's plan doesn't show her decks' finish, and no colour drawing of her class, or of any light cruiser, was found"

/**
 * The Nagara class and Abukuma, from the shaded plan of the "Natori class" in ONI 41-42 of November 1942
 * (`art/plans/README.md`), which takes the six as one class. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels, torpedo tubes, catapult and the outlines of her decks and bridge
 * are read off the plan over a grid of hundredths of her length, and her heights off the sheet's side view.
 * A first tracing: the catapult is drawn fore and aft where the plan trains it across her, and her boats,
 * crane, mine rails and light guns are left out.
 */
export const nagara: ShipRecord = {
  name: 'Nagara class',
  asOf: 'as in the manual of November 1942',
  planLengthFt: 535,
  hull: [[0, 0.3], [0.3, 1], [1.5, 1.5], [5, 2.2], [10, 2.9], [15, 3.5], [20, 3.9], [25, 4.2], [30, 4.35], [35, 4.45], [68, 4.45], [72, 4.4], [78, 4.1], [82, 3.7], [86, 3.1], [90, 2.5], [93, 1.9], [96, 1.2], [98, 0.6], [100, 0]],
  hullZ: 10,
  parts: [
    // The upper deck from end to end; the shelter deck from the after gun to the torpedo tubes' well; and the
    // forecastle from the well to the bow.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 10, z: 12, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'shelter', surface: 'linoleum', z0: 12, z: 20, half: [[13, 0], [13, 3], [16, 3.45], [20, 3.8], [30, 4.25], [65, 4.35], [65, 0]], offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastle', surface: 'linoleum', z0: 12, z: 22, hull: { from: 69.7, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 12, z: 22.05, hull: { from: 89, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'chain', on: 'bow', points: [[90, -1], [95.6, -1]] },
    { kind: 'chain', on: 'bow', points: [[90, 1], [95.6, 1]] },
    // The forward pair of torpedo tubes in their well, one mount a side.
    { kind: 'block', rect: [65.6, 69.3, 2.9, 4.1], z0: 12, z: 17, colour: 'steel', mirror: true },
    // Her seven 5.5-inch guns: three on the centre line aft, two forward, and one a side abreast the bridge.
    { kind: 'tub', x: 16.5, y: 0, r: 2.3, z0: 20, z: 22 },
    { kind: 'gun', x: 16.2, y: 0, r: 0.75, dir: 180, length: 3.6, z: 28 },
    { kind: 'gun', x: 25.3, y: 0, r: 0.75, dir: 180, length: 3.6, z: 28 },
    { kind: 'gun', x: 34.8, y: 0, r: 0.75, dir: 0, length: 3.6, z: 28 },
    { kind: 'gun', x: 72, y: 3.6, r: 0.7, dir: 0, length: 3.6, z: 28, mirror: true },
    { kind: 'gun', x: 83, y: 0, r: 0.75, dir: 0, length: 3.6, z: 30 },
    { kind: 'gun', x: 86.3, y: 0, r: 0.75, dir: 0, length: 3.6, z: 30 },
    // The mainmast, the catapult abaft the funnels, and the three funnels with the searchlights between.
    { kind: 'mast', x: 22.8, y: 0, legs: [[20.6, -1.9], [20.6, 1.9]], z: 100, platform: 0.6, platformZ: 70 },
    { kind: 'catapult', x0: 27.5, x1: 37.5, y: 0, width: 0.6, z: 33 },
    { kind: 'block', rect: [39.4, 42.4, -0.8, 0.8], z0: 20, z: 28, colour: 'upper' },
    { kind: 'funnel', circle: [46.9, 0, 1.2], z: 50, grating: true },
    { kind: 'block', id: 'lights', rect: [49.8, 52.6, -1.2, 1.2], z0: 20, z: 28, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 51.2, y: 0, r: 0.6, z: 36 },
    { kind: 'funnel', circle: [55.2, 0, 1.3], z: 50, grating: true },
    { kind: 'block', id: 'midHouse', rect: [56.8, 60.2, -1.1, 1.1], z0: 20, z: 28, colour: 'upper', receives: true },
    { kind: 'funnel', circle: [63.1, 0, 1.3], z: 50, grating: true },
    // The foremast and the bridge, with the gun platform before it.
    { kind: 'block', id: 'bridge1', rect: [70.3, 78.2, -2.7, 2.7], z0: 22, z: 42, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', rect: [73.7, 78.2, -2.5, 2.5], z0: 42, z: 60, colour: 'upperLight', receives: true },
    { kind: 'mast', x: 72.3, y: 0, legs: [[70.8, -1.8], [70.8, 1.8]], z: 100, platform: 0.9, platformZ: 78 },
    { kind: 'tub', x: 79.8, y: 0, r: 1.1, z0: 22, z: 30 },
  ],
}
