import type { ShipRecord } from '../record.ts'

const LINOLEUM =
  "the Imperial Navy's practice for her destroyers' decks, as the colour drawings of her sisters show it: SnowCloudInSummer's Shigure of December 1944 (Wikimedia Commons, \"Fig of IJN DD Shigure(II) in 1944.gif\", CC BY-SA 3.0) and MacMoreno's Kagero class (Wikimedia Commons, \"Kager\u014d class destroyer outline and drawing.png\", CC BY-SA 4.0) both lay brown linoleum on the upper deck from a few feet forward of her stern to about the after deckhouse, and on the forecastle from the bridge to just forward of the first gun, and leave the rest bare steel. The manual's plan doesn't show her decks' finish; the stations here are her own guns' and deckhouses'"

/**
 * The Mutsuki class, from the shaded plan in ONI 41-42 of June 1943 (`art/plans/README.md`): four single
 * 4.7-inch guns on the centre line, two funnels, and two triple torpedo tube mounts, one of them in the well
 * between the forecastle and the bridge. Her hull is the plan's own
 * outline by `scripts/tracePlan.ts`; her guns, funnels, tubes and the outlines of her decks and bridge are read
 * off the plan over a grid of hundredths of her length, and her heights off the sheet's side view. A first
 * tracing: her light guns, depth charges and boats are left out.
 */
export const mutsuki: ShipRecord = {
  name: 'Mutsuki class',
  asOf: 'as in the manual of June 1943',
  planLengthFt: 336.5,
  hull: [[0, 0], [0.2, 1.5], [0.8, 2.2], [5, 2.4], [9, 2.9], [13, 3.4], [18, 3.8], [25, 4.1], [35, 4.3], [45, 4.4], [66, 4.4], [72, 4.25], [81, 4.2], [85, 3.9], [89, 3.3], [92, 2.7], [95, 1.9], [97.5, 1.1], [99.3, 0.4], [100, 0]],
  hullZ: 6,
  parts: [
    // The upper deck from end to end, and the forecastle.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 6, z: 9, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 9, z: 16, hull: { from: 81, to: 100, inset: 0.1 } },
    // Brown linoleum on the upper deck aft, round the after guns, and on the forecastle from the bridge to
    // just forward of the first gun; the rest of her deck bare steel.
    { kind: 'deck', id: 'lino', surface: 'linoleum', z0: 6, z: 9.05, hull: { from: 6, to: 22, inset: 0.35 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastleLino', surface: 'linoleum', z0: 9, z: 16.05, hull: { from: 81, to: 85, inset: 0.4 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'chain', on: 'forecastle', points: [[90.5, -0.5], [97, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[90.5, 0.5], [97, 0.7]] },
    // The four 4.7-inch guns: one on the forecastle, one between the funnels, and two back to back aft.
    { kind: 'gun', x: 82.6, y: 0, r: 1, dir: 0, length: 3.6, z: 24 },
    { kind: 'tub', x: 56, y: 0, r: 2.5, z0: 9, z: 15 },
    { kind: 'gun', x: 56.5, y: 0, r: 1, dir: 0, length: 3.2, z: 23 },
    { kind: 'tub', x: 24, y: 0, r: 2.4, z0: 9, z: 15 },
    { kind: 'gun', x: 23.8, y: 0, r: 1, dir: 0, length: 3, z: 23 },
    { kind: 'block', rect: [18.5, 22, -1.3, 1.3], z0: 9, z: 17, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'tub', x: 15.6, y: 0, r: 2.4, z0: 9, z: 15 },
    { kind: 'gun', x: 16.3, y: 0, r: 1, dir: 180, length: 3.8, z: 23 },
    { kind: 'mast', x: 20.3, y: 0, legs: [], z: 56, platform: 0.3, platformZ: 40 },
    // The two triple torpedo tube mounts, and the house abaft the after funnel.
    { kind: 'block', rect: [28, 35, -1.2, 1.2], z0: 9, z: 13, colour: 'upper' },
    { kind: 'block', rect: [71.5, 80, -1.2, 1.2], z0: 9, z: 13, colour: 'upper' },
    { kind: 'block', rect: [41.5, 44.6, -1.2, 1.2], z0: 9, z: 18, colour: 'upper' },
    // The two funnels.
    { kind: 'funnel', capsule: [47, 50.6, -1, 1], z: 33, grating: true },
    { kind: 'funnel', capsule: [61, 64.6, -1, 1], z: 33, grating: true },
    // The bridge, round-fronted, and the foremast.
    { kind: 'block', rect: [66.4, 69.5, -1.3, 1.3], z0: 9, z: 28, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [69.4, 0, 1.5], z0: 9, z: 34, colour: 'upperLight' },
    { kind: 'mast', x: 67, y: 0, legs: [[68.2, -1], [68.2, 1]], z: 67, platform: 0.3, platformZ: 48 },
  ],
}
