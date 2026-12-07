import type { ShipRecord } from '../record.ts'

/**
 * The Gridley class, from the line plan in FM 30-50 of October 1941 (`art/plans/README.md`), which takes the Bagley class with it: four
 * single 5-inch guns, two in gun houses forward and two open aft, one large funnel and sixteen torpedo tubes in four
 * mounts. Her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length. The sheet's side view is a silhouette with no scale, so her heights are
 * judged from it against her length. A first tracing: her light guns and boats are left out.
 */
export const gridley: ShipRecord = {
  name: 'Gridley class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 341,
  hull: [[0, 0], [0.4, 2.49], [1, 2.62], [2, 2.78], [3.5, 3.0], [5, 3.22], [7, 3.45], [10, 3.76], [14, 4.09], [18, 4.31], [23, 4.53], [28, 4.69], [34, 4.8], [40, 4.93], [48, 5.04], [56, 4.9], [62, 4.86], [67, 5.04], [72, 4.95], [76, 4.83], [80, 4.6], [84, 4.22], [87, 3.84], [90, 3.36], [92.5, 3.11], [95, 2.52], [97, 1.98], [98.5, 1.38], [99.5, 0.84], [100, 0]],
  hullZ: 5,
  parts: [
    // The upper deck from end to end, and the forecastle.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 5, z: 8, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: 15, hull: { from: 65.5, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[91.5, -0.5], [96.5, -0.7]] },
    { kind: 'chain', on: 'forecastle', points: [[91.5, 0.5], [96.5, 0.7]] },
    // The four 5-inch guns.
    { kind: 'turret', dir: 0, half: [[81.9, 0], [82.0, 1.0], [82.6, 1.2], [84.1, 1.0], [84.7, 0.6]], barbette: [83.3, 0.8], barrels: [0], muzzle: 87.7, z0: 15, barbetteZ: 17, z: 22, barrelZ: 18, barrelWidth: 0.2 },
    { kind: 'block', rect: [72, 80, -1.9, 1.9], z0: 15, z: 22, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'turret', dir: 0, half: [[75.6, 0], [75.7, 1.0], [76.3, 1.2], [77.8, 1.0], [78.4, 0.6]], barbette: [77.0, 0.8], barrels: [0], muzzle: 81.4, z0: 22, barbetteZ: 24, z: 29, barrelZ: 25, barrelWidth: 0.2 },
    { kind: 'block', rect: [14, 25, -1.5, 1.5], z0: 8, z: 15, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'gun', x: 20, y: 0, r: 1.1, dir: 180, length: 3.2, z: 21 },
    { kind: 'gun', x: 12.6, y: 0, r: 1.1, dir: 180, length: 3.2, z: 14 },
    // The four torpedo tube mounts.
    { kind: 'block', rect: [31.5, 37, 1.5, 4.1], z0: 8, z: 12, colour: 'upper', mirror: true },
    { kind: 'block', rect: [41.5, 47.5, 1.5, 4.1], z0: 8, z: 12, colour: 'upper', mirror: true },
    // The funnel on its house, the bridge and the foremast.
    { kind: 'block', rect: [49.5, 59.6, -4.2, 4.2], z0: 8, z: 15, colour: 'upper', id: 'house', receives: true },
    { kind: 'funnel', capsule: [52.5, 63.4, -1.3, 1.3], z: 46, grating: true },
    { kind: 'block', half: [[65.5, 0], [65.5, 4.4], [67.5, 4.4], [69, 2.6], [72, 2.4], [72, 0]], z0: 15, z: 36, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [68, 0, 1.2], z0: 36, z: 46, colour: 'upperLight' },
    { kind: 'mast', x: 64.3, y: 0, legs: [], z: 84, platform: 0.4, platformZ: 56 },
  ],
}
