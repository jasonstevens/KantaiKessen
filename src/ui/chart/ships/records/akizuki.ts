import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her destroyers' decks, as the colour drawings of her sisters show it: SnowCloudInSummer's Shigure of December 1944 (Wikimedia Commons, \"Fig of IJN DD Shigure(II) in 1944.gif\", CC BY-SA 3.0) and MacMoreno's Kagero class (Wikimedia Commons, \"Kager\u014d class destroyer outline and drawing.png\", CC BY-SA 4.0) both lay brown linoleum on the upper deck from a few feet forward of her stern to about the after deckhouse, and on the forecastle from the bridge to just forward of the first gun, and leave the rest bare steel. The manual's plan doesn't show her decks' finish; the stations here are her own guns' and deckhouses'"

/**
 * The Akizuki class, from the shaded plan in ONI 41-42 of March 1943 (`art/plans/README.md`), which had not yet
 * learned her name and calls her "DD UN-1": four twin 3.9-inch gun houses, two forward and two aft, one broad
 * trunked funnel and one quadruple torpedo tube mount. The sheet guesses her length at 405 feet; she is drawn at
 * her true 440. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length, and her heights off the sheet's side view. A first tracing: her light guns
 * and boats are left out.
 */
export const akizuki: ShipRecord = {
  name: 'Akizuki class',
  asOf: 'as in the manual of March 1943',
  planLengthFt: 440,
  hull: [[0, 0], [0.4, 1.43], [1, 2.14], [2, 2.69], [3.5, 2.93], [5, 3.11], [7, 3.34], [10, 3.67], [14, 4.03], [18, 4.29], [23, 4.5], [28, 4.66], [34, 4.78], [40, 4.88], [48, 4.99], [56, 5.0], [62, 5.01], [67, 4.92], [72, 4.79], [76, 4.5], [80, 4.09], [84, 3.58], [87, 3.1], [90, 2.59], [92.5, 2.13], [95, 1.64], [97, 1.22], [98.5, 0.87], [99.5, 0.6], [100, 0]],
  hullZ: 6,
  parts: [
    // The upper deck from end to end, and the forecastle.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 6, z: 9, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9, z: 16, hull: { from: 65, to: 100, inset: 0.1 } },
    // Brown linoleum on the upper deck aft, round the after guns, and on the forecastle from the bridge to
    // just forward of the first gun; the rest of her deck bare steel.
    { kind: 'deck', id: 'lino', surface: 'linoleum', z0: 6, z: 9.05, hull: { from: 6, to: 37, inset: 0.35 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastleLino', surface: 'linoleum', z0: 9, z: 16.05, hull: { from: 65, to: 85, inset: 0.4 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'chain', on: 'forecastle', points: [[91, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91, 0.5], [96.5, 0.7]] },
    // The four gun houses, the inner of each pair a deck higher.
    { kind: 'turret', dir: 0, half: [[79, 0], [79.1, 1.8], [79.7, 2], [83.4, 1.8], [84, 1.0]], barbette: [81.5, 1.6], barrels: [-0.5, 0.5], muzzle: 87.2, z0: 16, barbetteZ: 18, z: 25, barrelZ: 21, barrelWidth: 0.2 },
    { kind: 'block', rect: [72.5, 78.5, -2.2, 2.2], z0: 16, z: 23, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'turret', dir: 0, half: [[73, 0], [73.1, 1.8], [73.7, 2], [77.6, 1.8], [78.2, 1.0]], barbette: [75.6, 1.6], barrels: [-0.5, 0.5], muzzle: 81, z0: 23, barbetteZ: 25, z: 32, barrelZ: 28, barrelWidth: 0.2 },
    { kind: 'block', rect: [23, 37, -2.3, 2.3], z0: 9, z: 17, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'turret', dir: 180, half: [[24, 1.0], [24.6, 1.8], [28.3, 2], [28.9, 1.8], [29, 0]], barbette: [26.5, 1.6], barrels: [-0.5, 0.5], muzzle: 21.6, z0: 17, barbetteZ: 19, z: 26, barrelZ: 22, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[18, 1.0], [18.6, 1.8], [22.1, 2], [22.7, 1.8], [22.8, 0]], barbette: [20.4, 1.6], barrels: [-0.5, 0.5], muzzle: 15.4, z0: 9, barbetteZ: 11, z: 18, barrelZ: 14, barrelWidth: 0.2 },
    // The after director, the mainmast and the torpedo tube mount.
    { kind: 'block', circle: [31.6, 0, 1.1], z0: 17, z: 28, colour: 'upperLight' },
    { kind: 'mast', x: 35.4, y: 0, legs: [], z: 50, platform: 0.3, platformZ: 36 },
    { kind: 'block', rect: [40, 46.5, -1.6, 1.6], z0: 9, z: 14, colour: 'upper' },
    // The funnel, the bridge and the tripod foremast.
    { kind: 'funnel', capsule: [52.6, 58.8, -1.4, 1.4], z: 40, grating: true },
    { kind: 'block', half: [[64.4, 0], [64.4, 1.6], [65.5, 2.3], [68.5, 2.3], [70, 1.3], [70, 0]], z0: 16, z: 40, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [66.4, 0, 1.1], z0: 40, z: 49, colour: 'upperLight' },
    { kind: 'mast', x: 61.6, y: 0, legs: [[62.8, -1.1], [62.8, 1.1]], z: 74, platform: 0.4, platformZ: 54 },
  ],
}
