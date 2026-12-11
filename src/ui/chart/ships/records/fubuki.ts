import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her destroyers' decks, as the colour drawings of her sisters show it: SnowCloudInSummer's Shigure of December 1944 (Wikimedia Commons, \"Fig of IJN DD Shigure(II) in 1944.gif\", CC BY-SA 3.0) and MacMoreno's Kagero class (Wikimedia Commons, \"Kager\u014d class destroyer outline and drawing.png\", CC BY-SA 4.0) both lay brown linoleum on the upper deck from a few feet forward of her stern to about the after deckhouse, and on the forecastle from the bridge to just forward of the first gun, and leave the rest bare steel. The manual's plan doesn't show her decks' finish; the stations here are her own guns' and deckhouses'"

/**
 * The Fubuki class, from the shaded plan in ONI 41-42 of December 1942 (`art/plans/README.md`), its "Amagiri
 * group": three twin 5-inch gun houses, one forward and two aft, two raked funnels and three triple torpedo
 * tube mounts on the centre line. Her hull is the plan's own
 * outline by `scripts/tracePlan.ts`; her guns, funnels, tubes and the outlines of her decks and bridge are read
 * off the plan over a grid of hundredths of her length, and her heights off the sheet's side view. A first
 * tracing: her light guns, depth charges and boats are left out.
 */
export const fubuki: ShipRecord = {
  name: 'Fubuki class',
  asOf: 'as in the manual of December 1942',
  planLengthFt: 388,
  hull: [[0, 0], [0.3, 0.9], [1.5, 1.6], [3.5, 2.4], [6, 2.8], [10, 3.2], [15, 3.6], [20, 3.9], [27, 4.2], [35, 4.45], [45, 4.6], [62, 4.6], [70, 4.5], [76, 4.2], [82, 3.6], [87, 2.9], [91, 2.2], [94, 1.6], [97, 0.9], [99, 0.35], [100, 0]],
  hullZ: 6,
  parts: [
    // The upper deck from end to end, and the forecastle.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 6, z: 9, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9, z: 16, hull: { from: 65, to: 100, inset: 0.1 } },
    // Brown linoleum on the upper deck aft, round the after guns, and on the forecastle from the bridge to
    // just forward of the first gun; the rest of her deck bare steel.
    { kind: 'deck', id: 'lino', surface: 'linoleum', z0: 6, z: 9.05, hull: { from: 6, to: 26, inset: 0.35 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastleLino', surface: 'linoleum', z0: 9, z: 16.05, hull: { from: 65, to: 87.6, inset: 0.4 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'chain', on: 'forecastle', points: [[91, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91, 0.5], [96.5, 0.7]] },
    // The main battery: one gun house forward and two aft, the inner of them on the after deckhouse.
    { kind: 'turret', dir: 0, half: [[82, 0], [82.1, 1.4], [82.7, 1.6], [86.0, 1.4], [86.6, 0.8]], barbette: [84.3, 1.2], barrels: [-0.7, 0.7], muzzle: 89.8, z0: 16, barbetteZ: 18, z: 25, barrelZ: 21, barrelWidth: 0.2 },
    { kind: 'block', rect: [19, 26, -1.9, 1.9], z0: 9, z: 17, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'turret', dir: 180, half: [[19.9, 0.8], [20.5, 1.4], [23.9, 1.6], [24.5, 1.4], [24.6, 0]], barbette: [22.2, 1.2], barrels: [-0.7, 0.7], muzzle: 16.9, z0: 17, barbetteZ: 19, z: 26, barrelZ: 22, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[11.9, 0.8], [12.5, 1.4], [15.9, 1.6], [16.5, 1.4], [16.6, 0]], barbette: [14.2, 1.2], barrels: [-0.7, 0.7], muzzle: 8.9, z0: 9, barbetteZ: 11, z: 18, barrelZ: 14, barrelWidth: 0.2 },
    // The three triple torpedo tube mounts, the rangefinder abaft the after funnel and the house between the funnels.
    { kind: 'block', rect: [26.8, 34.5, -1.1, 1.1], z0: 9, z: 13, colour: 'upper' },
    { kind: 'block', rect: [36, 43.2, -1.1, 1.1], z0: 9, z: 13, colour: 'upper' },
    { kind: 'block', rect: [54.3, 60.6, -1.1, 1.1], z0: 9, z: 13, colour: 'upper' },
    { kind: 'block', circle: [44.6, 0, 1.1], z0: 9, z: 22, colour: 'upperLight' },
    { kind: 'block', rect: [51.5, 54, -1.4, 1.4], z0: 9, z: 18, colour: 'upper' },
    // The two funnels, raked aft.
    { kind: 'funnel', capsule: [46.8, 50.6, -1.1, 1.1], z: 43, grating: true },
    { kind: 'funnel', capsule: [61.4, 64.9, -1.1, 1.1], z: 43, grating: true },
    // The bridge and the tripod foremast.
    { kind: 'block', id: 'bridge1', half: [[66.2, 0], [66.2, 1.4], [69.5, 1.4], [70, 2.2], [74, 2.2], [75.6, 1.2], [75.6, 0]], z0: 16, z: 38, colour: 'upper', receives: true },
    { kind: 'block', circle: [70.8, 0, 1.2], z0: 38, z: 47, colour: 'upperLight' },
    { kind: 'mast', x: 67.3, y: 0, legs: [[66.3, -1.1], [66.3, 1.1]], z: 77, platform: 0.4, platformZ: 55 },
  ],
}
