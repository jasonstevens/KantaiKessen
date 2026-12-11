import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her destroyers' decks, as the colour drawings of her sisters show it: SnowCloudInSummer's Shigure of December 1944 (Wikimedia Commons, \"Fig of IJN DD Shigure(II) in 1944.gif\", CC BY-SA 3.0) and MacMoreno's Kagero class (Wikimedia Commons, \"Kager\u014d class destroyer outline and drawing.png\", CC BY-SA 4.0) both lay brown linoleum on the upper deck from a few feet forward of her stern to about the after deckhouse, and on the forecastle from the bridge to just forward of the first gun, and leave the rest bare steel. The manual's plan doesn't show her decks' finish; the stations here are her own guns' and deckhouses'"

/**
 * The Hatsuharu class, from the shaded plan in ONI 41-42 of April 1943 (`art/plans/README.md`), as rebuilt: a
 * twin 5-inch gun house forward, a twin and a single back to back aft, two funnels and two triple torpedo tube
 * mounts. Her hull is the plan's own
 * outline by `scripts/tracePlan.ts`; her guns, funnels, tubes and the outlines of her decks and bridge are read
 * off the plan over a grid of hundredths of her length, and her heights off the sheet's side view. A first
 * tracing: her light guns, depth charges and boats are left out.
 */
export const hatsuharu: ShipRecord = {
  name: 'Hatsuharu class',
  asOf: 'as in the manual of April 1943',
  planLengthFt: 344,
  hull: [[0, 0], [0.4, 1], [1.5, 1.8], [3.5, 2.6], [8, 3.4], [14, 3.8], [20, 4.1], [28, 4.35], [36, 4.5], [46, 4.7], [62, 4.75], [70, 4.6], [75, 4.3], [80, 3.8], [85, 3.1], [90, 2.3], [94, 1.5], [97, 0.85], [99, 0.35], [100, 0]],
  hullZ: 6,
  parts: [
    // The upper deck from end to end, and the forecastle.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 6, z: 9, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9, z: 16, hull: { from: 65, to: 100, inset: 0.1 } },
    // Brown linoleum on the upper deck aft, round the after guns, and on the forecastle from the bridge to
    // just forward of the first gun; the rest of her deck bare steel.
    { kind: 'deck', id: 'lino', surface: 'linoleum', z0: 6, z: 9.05, hull: { from: 6, to: 34.5, inset: 0.35 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastleLino', surface: 'linoleum', z0: 9, z: 16.05, hull: { from: 65, to: 88.6, inset: 0.4 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'chain', on: 'forecastle', points: [[91.5, -0.5], [97, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91.5, 0.5], [97, 0.7]] },
    // The main battery: a twin gun house forward, and aft a twin trained aft and a single trained forward.
    { kind: 'turret', dir: 0, half: [[83, 0], [83.1, 1.7], [83.7, 1.9], [87.0, 1.7], [87.6, 0.8]], barbette: [85.3, 1.5], barrels: [-0.6, 0.6], muzzle: 91, z0: 16, barbetteZ: 18, z: 25, barrelZ: 21, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[14.4, 0.8], [15.0, 1.5], [18.3, 1.7], [18.9, 1.5], [19, 0]], barbette: [16.7, 1.3], barrels: [-0.6, 0.6], muzzle: 11, z0: 9, barbetteZ: 11, z: 18, barrelZ: 14, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[19.7, 0], [19.8, 1.5], [20.4, 1.7], [23.6, 1.5], [24.2, 0.8]], barbette: [21.9, 1.3], barrels: [0.2], muzzle: 27.3, z0: 9, barbetteZ: 11, z: 18, barrelZ: 14, barrelWidth: 0.2 },
    // The after deckhouse with the mainmast, and the two triple torpedo tube mounts.
    { kind: 'block', id: 'afterHouse', half: [[27.5, 0], [27.5, 1.6], [29, 2.1], [34.5, 2.1], [34.5, 0]], z0: 9, z: 18, colour: 'upper', receives: true },
    { kind: 'mast', x: 30.8, y: 0, legs: [], z: 46, platform: 0.3, platformZ: 34 },
    { kind: 'searchlight', x: 33.5, y: 0.3, r: 0.8, z: 24 },
    { kind: 'block', rect: [35.5, 42, -1.2, 1.2], z0: 9, z: 13, colour: 'upper' },
    { kind: 'block', rect: [49.5, 55.5, -1.2, 1.2], z0: 9, z: 13, colour: 'upper' },
    { kind: 'block', circle: [43.6, 0, 1.2], z0: 9, z: 22, colour: 'upperLight' },
    { kind: 'tub', x: 49.6, y: 3.2, r: 1.4, z0: 9, z: 18, mirror: true },
    // The two funnels.
    { kind: 'funnel', capsule: [45.3, 47.9, -1.2, 1.2], z: 33, grating: true },
    { kind: 'funnel', capsule: [58.6, 62.6, -1.3, 1.3], z: 36, grating: true },
    // The bridge and the tripod foremast.
    { kind: 'block', id: 'bridge1', half: [[67.5, 0], [67.5, 1.4], [70, 2.9], [74.5, 2.9], [76.6, 1.6], [76.6, 0]], z0: 16, z: 34, colour: 'upper', receives: true },
    { kind: 'block', circle: [71.5, 0, 1.2], z0: 34, z: 43, colour: 'upperLight' },
    { kind: 'mast', x: 66, y: 0, legs: [[67.2, -1.1], [67.2, 1.1]], z: 70, platform: 0.4, platformZ: 48 },
  ],
}
