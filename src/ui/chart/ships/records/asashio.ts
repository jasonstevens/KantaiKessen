import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her destroyers' decks, as the colour drawings of her sisters show it: SnowCloudInSummer's Shigure of December 1944 (Wikimedia Commons, \"Fig of IJN DD Shigure(II) in 1944.gif\", CC BY-SA 3.0) and MacMoreno's Kagero class (Wikimedia Commons, \"Kager\u014d class destroyer outline and drawing.png\", CC BY-SA 4.0) both lay brown linoleum on the upper deck from a few feet forward of her stern to about the after deckhouse, and on the forecastle from the bridge to just forward of the first gun, and leave the rest bare steel. The manual's plan doesn't show her decks' finish; the stations here are her own guns' and deckhouses'"

/**
 * The Asashio class, from the shaded plan in ONI 41-42 of April 1943 (`art/plans/README.md`), and the Kagero
 * class with her: the sheet says the Kagero class is "believed similar", and the manual has no plan of its
 * own for them. Her hull is the plan's own outline by `scripts/tracePlan.ts`; her three twin 5-inch turrets,
 * two funnels, two torpedo mounts and the outlines of her deckhouse and bridge are read off the plan over a
 * grid of hundredths of her length, and her heights off the sheet's side view. A first tracing: her boats,
 * depth charges, torpedo reloads and light guns' own shapes are left out.
 */
export const asashio: ShipRecord = {
  name: 'Asashio class',
  asOf: 'as in the manual of April 1943',
  planLengthFt: 361.5,
  hull: [[0, 0], [0.5, 1.2], [2, 2.2], [4, 2.9], [7, 3.3], [10, 3.55], [15, 3.85], [20, 4.1], [30, 4.45], [40, 4.6], [62, 4.6], [70, 4.45], [76, 4.1], [82, 3.5], [87, 2.8], [91, 2.1], [94, 1.5], [97, 0.8], [99, 0.3], [100, 0]],
  hullZ: 6,
  parts: [
    // The upper deck from end to end, the forecastle from the bridge to the bow, and the after deckhouse.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 6, z: 8, hull: { from: 0, to: 100, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: 16, hull: { from: 70.5, to: 100, inset: 0.12 } },
    // Brown linoleum on the upper deck aft, round the after guns, and on the forecastle from the bridge to
    // just forward of the first gun; the rest of her deck bare steel.
    { kind: 'deck', id: 'lino', surface: 'linoleum', z0: 6, z: 8.05, hull: { from: 6, to: 25, inset: 0.35 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastleLino', surface: 'linoleum', z0: 8, z: 16.05, hull: { from: 70.5, to: 88.5, inset: 0.4 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'chain', on: 'forecastle', points: [[91.2, -0.1], [94.8, -0.95]] },
    { kind: 'chain', on: 'forecastle', points: [[91.2, 0.1], [94.8, 1.15]] },
    { kind: 'block', id: 'afterHouse', rect: [25, 39, -2, 2], z0: 8, z: 14, colour: 'upper', receives: true },
    // The three twin 5-inch turrets: two aft, the forward of them on the deckhouse; one on the forecastle.
    { kind: 'turret', dir: 180, half: [[19.3, 1.3], [19.9, 2], [23.5, 2], [24, 1.4], [24, 0]], barbette: [21.8, 1.4], barrels: [-0.45, 0.45], muzzle: 16.5, z0: 8, barbetteZ: 9, z: 16, barrelZ: 13, barrelWidth: 0.22 },
    { kind: 'turret', dir: 180, half: [[25.3, 1.3], [25.9, 2], [30.5, 2], [31, 1.4], [31, 0]], barbette: [28.3, 1.4], barrels: [-0.45, 0.45], muzzle: 22.6, z0: 14, barbetteZ: 15, z: 22, barrelZ: 19, barrelWidth: 0.22 },
    { kind: 'turret', dir: 0, half: [[83, 0], [83, 1.4], [83.5, 2], [87.5, 2], [88, 1.3]], barbette: [85.4, 1.4], barrels: [-0.45, 0.45], muzzle: 90.6, z0: 16, barbetteZ: 17, z: 24, barrelZ: 21, barrelWidth: 0.22 },
    // The mainmast, the searchlight, and the after torpedo mount under its shield.
    { kind: 'mast', x: 34, y: 0, legs: [[33.2, -1.1], [33.2, 1.1]], z: 50, platform: 0.3, platformZ: 40 },
    { kind: 'searchlight', x: 37.4, y: 0.1, r: 0.8, z: 20 },
    { kind: 'block', rect: [40, 44.2, -1.9, 1.9], z0: 8, z: 16, colour: 'upperLight' },
    { kind: 'block', rect: [44.2, 46.5, -1.5, 1.5], z0: 8, z: 12, colour: 'steel' },
    // The after funnel with the platforms round it, and the forward torpedo mount.
    { kind: 'tub', x: 47.5, y: 0, r: 1.3, z0: 8, z: 22 },
    { kind: 'funnel', circle: [50.6, 0.1, 1.35], z: 33, grating: true },
    { kind: 'tub', x: 52.6, y: 2.8, r: 1, z0: 8, z: 20, mirror: true },
    { kind: 'block', rect: [54.8, 58, -1.9, 1.9], z0: 8, z: 16, colour: 'upperLight' },
    { kind: 'block', rect: [58, 60.3, -1.5, 1.5], z0: 8, z: 12, colour: 'steel' },
    // The forward funnel, the foremast and the bridge with its director.
    { kind: 'funnel', circle: [63.5, 0.2, 1.45], z: 38, grating: true },
    { kind: 'block', id: 'trunk', rect: [65, 71, -0.9, 0.9], z0: 8, z: 20, colour: 'upper', receives: true },
    { kind: 'mast', x: 69.3, y: 0, legs: [[67.8, -1.6], [67.8, 1.6]], z: 75, platform: 0.3, platformZ: 60 },
    { kind: 'block', id: 'bridge1', half: [[71, 0], [71, 1], [72.8, 2.1], [76, 2.1], [76.6, 1.5], [76.6, 0]], z0: 16, z: 30, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[72.6, 0], [72.6, 1.7], [75.6, 1.7], [76, 1.2], [76, 0]], z0: 30, z: 37, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [73.4, 0, 0.6], z0: 37, z: 43, colour: 'upperLight' },
  ],
}
