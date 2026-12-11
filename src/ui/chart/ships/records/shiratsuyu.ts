import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "SnowCloudInSummer's drawing of Shigure in December 1944 (Wikimedia Commons, \"Fig of IJN DD Shigure(II) in 1944.gif\", CC BY-SA 3.0), a plan in flat colours, which lays brown linoleum on her upper deck from 6.9 to 31 hundredths of her length and on her forecastle from 68 to 87.4, and leaves the rest bare steel. The manual's plan doesn't show her decks' finish"

/**
 * The Shiratsuyu class, from the shaded plan in ONI 41-42 of April 1943, which calls it the Shigure class
 * (`art/plans/README.md`): a twin 5-inch gun house forward, a twin and a single aft, two funnels and two
 * quadruple torpedo tube mounts. The sheet prints the plan small and cuts her stern square; it is rounded here.
 * Her hull is otherwise the plan's own
 * outline by `scripts/tracePlan.ts`; her guns, funnels, tubes and the outlines of her decks and bridge are read
 * off the plan over a grid of hundredths of her length, and her heights off the sheet's side view. A first
 * tracing: her light guns, depth charges and boats are left out.
 */
export const shiratsuyu: ShipRecord = {
  name: 'Shiratsuyu class',
  asOf: 'as in the manual of April 1943',
  planLengthFt: 341,
  hull: [[0, 0], [0.3, 1.6], [2, 2.1], [5, 2.5], [8, 2.9], [12, 3.4], [18, 3.8], [25, 4.1], [33, 4.35], [42, 4.5], [66, 4.6], [72, 4.5], [77, 4.2], [82, 3.7], [86, 3.1], [90, 2.4], [93, 1.8], [96, 1.2], [98.5, 0.6], [100, 0]],
  hullZ: 6,
  parts: [
    // The upper deck from end to end, and the forecastle.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 6, z: 9, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9, z: 16, hull: { from: 66, to: 100, inset: 0.1 } },
    // Brown linoleum on the upper deck aft, round the after guns, and on the forecastle from the bridge to
    // just forward of the first gun; the rest of her deck bare steel.
    { kind: 'deck', id: 'lino', surface: 'linoleum', z0: 6, z: 9.05, hull: { from: 6.9, to: 31, inset: 0.35 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastleLino', surface: 'linoleum', z0: 9, z: 16.05, hull: { from: 68, to: 87.4, inset: 0.4 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'chain', on: 'forecastle', points: [[91.5, -0.5], [97, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91.5, 0.5], [97, 0.7]] },
    // The main battery: a twin gun house forward, and aft a twin trained aft and a single trained forward.
    { kind: 'turret', dir: 0, half: [[81.5, 0], [81.6, 1.7], [82.2, 1.9], [85.9, 1.7], [86.5, 0.8]], barbette: [84.0, 1.5], barrels: [-0.6, 0.6], muzzle: 90.5, z0: 16, barbetteZ: 18, z: 25, barrelZ: 21, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[16.5, 0.8], [17.1, 1.5], [20.3, 1.7], [20.9, 1.5], [21, 0]], barbette: [18.8, 1.3], barrels: [-0.6, 0.6], muzzle: 13, z0: 9, barbetteZ: 11, z: 18, barrelZ: 14, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[22.5, 0], [22.6, 1.5], [23.2, 1.7], [26.4, 1.5], [27, 0.8]], barbette: [24.8, 1.3], barrels: [0.2], muzzle: 29.5, z0: 9, barbetteZ: 11, z: 18, barrelZ: 14, barrelWidth: 0.2 },
    // The after deckhouse with the mainmast, and the two quadruple torpedo tube mounts.
    { kind: 'block', rect: [29, 37, -1.9, 1.9], z0: 9, z: 18, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'mast', x: 33.2, y: 0, legs: [], z: 44, platform: 0.3, platformZ: 34 },
    { kind: 'searchlight', x: 36, y: 1.3, r: 0.8, z: 24 },
    { kind: 'block', rect: [37.6, 44.6, -1.4, 1.4], z0: 9, z: 13, colour: 'upper' },
    { kind: 'block', rect: [53.5, 60, -1.4, 1.4], z0: 9, z: 13, colour: 'upper' },
    { kind: 'block', circle: [46.6, 0.5, 1.4], z0: 9, z: 22, colour: 'upperLight' },
    { kind: 'tub', x: 52, y: 2.9, r: 1.3, z0: 9, z: 18, mirror: true },
    // The two funnels.
    { kind: 'funnel', capsule: [49.2, 52, -1.1, 1.1], z: 33, grating: true },
    { kind: 'funnel', capsule: [61.3, 64.7, -1.3, 1.3], z: 36, grating: true },
    // The bridge and the tripod foremast.
    { kind: 'block', id: 'bridge1', half: [[68.3, 0], [68.3, 1.5], [72, 2.8], [75, 2.6], [76.3, 1.2], [76.3, 0]], z0: 16, z: 34, colour: 'upper', receives: true },
    { kind: 'block', circle: [71.5, 0, 1.2], z0: 34, z: 43, colour: 'upperLight' },
    { kind: 'mast', x: 67, y: 0, legs: [[68, -1.1], [68, 1.1]], z: 70, platform: 0.4, platformZ: 48 },
  ],
}
