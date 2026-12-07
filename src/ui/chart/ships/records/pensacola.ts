import type { ShipRecord } from '../record.ts'

/**
 * The Pensacola class, from the line plan in FM 30-50 of October 1941 (`art/plans/README.md`): ten 8-inch guns in four turrets, the
 * triples above the twins, two funnels with the catapults between them, and a flush deck. Her hull is the plan's
 * own outline by
 * `scripts/tracePlan.ts`; her guns, funnels and the outlines of her decks and bridge are read off the plan over a
 * grid of hundredths of her length. The sheet's side view is a silhouette with no scale, so her heights are
 * judged from it against her length. A first tracing: her light guns and boats are left out.
 */
export const pensacola: ShipRecord = {
  name: 'Pensacola class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 585,
  hull: [[0, 0], [0.4, 1.02], [1, 1.48], [2, 1.87], [3.5, 2.19], [5, 2.5], [7, 2.8], [10, 3.51], [14, 3.93], [18, 4.22], [23, 4.54], [28, 4.73], [34, 5.0], [40, 5.15], [48, 5.3], [56, 5.24], [62, 5.12], [67, 4.95], [72, 4.67], [76, 4.43], [80, 4.13], [84, 3.77], [87, 3.46], [90, 3.02], [92.5, 2.29], [95, 1.73], [97, 1.25], [98.5, 0.74], [99.5, 0.33], [100, 0]],
  hullZ: 17,
  parts: [
    // The flush upper deck.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 17, z: 20, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'upper', points: [[92, -0.5], [97, -0.7]] },
    { kind: 'chain', on: 'upper', points: [[92, 0.5], [97, 0.7]] },
    // The main battery: the twins at the ends and the triples above them.
    { kind: 'turret', dir: 0, half: [[80, 0], [80.1, 1.3], [80.7, 1.5], [83.0, 1.3], [83.6, 0.8]], barbette: [81.8, 1.1], barrels: [-0.6, 0.6], muzzle: 88, z0: 20, barbetteZ: 22, z: 29, barrelZ: 25, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[72, 0], [72.1, 1.6], [72.7, 1.8], [75.8, 1.6], [76.4, 0.9]], barbette: [74.2, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 80.2, z0: 28, barbetteZ: 30, z: 37, barrelZ: 33, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[21, 0.9], [21.6, 1.6], [24.7, 1.8], [25.3, 1.6], [25.4, 0]], barbette: [23.2, 1.4], barrels: [-0.8, 0, 0.8], muzzle: 17.4, z0: 28, barbetteZ: 30, z: 37, barrelZ: 33, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[13.4, 0.8], [14.0, 1.3], [16.3, 1.5], [16.9, 1.3], [17, 0]], barbette: [15.2, 1.1], barrels: [-0.6, 0.6], muzzle: 9.8, z0: 20, barbetteZ: 22, z: 29, barrelZ: 25, barrelWidth: 0.2 },
    // The after control tower with its tripod, the after funnel on its house, and the two catapults.
    { kind: 'block', rect: [26, 30.2, -1.8, 1.8], z0: 20, z: 44, colour: 'upper', id: 'aftControl', receives: true },
    { kind: 'mast', x: 27.6, y: 0, legs: [[26.4, -1.1], [26.4, 1.1]], z: 96, platform: 0.4, platformZ: 64 },
    { kind: 'block', rect: [30.2, 48, -1.4, 1.4], z0: 20, z: 34, colour: 'upper', id: 'aftHouse', receives: true },
    { kind: 'funnel', capsule: [43, 46.6, -1.1, 1.1], z: 72, grating: true },
    { kind: 'catapult', x0: 49.5, x1: 60, y: -4.4, width: 0.5, z: 30 },
    { kind: 'catapult', x0: 49.5, x1: 60, y: 4.4, width: 0.5, z: 30 },
    { kind: 'gun', x: 36.8, y: 3.8, r: 0.6, dir: 0, length: 1.6, z: 26, mirror: true },
    { kind: 'gun', x: 42, y: 3.9, r: 0.6, dir: 0, length: 1.6, z: 26, mirror: true },
    // The forward funnel, the bridge and the tripod foremast.
    { kind: 'block', rect: [58, 64, -2, 2], z0: 20, z: 34, colour: 'upper', id: 'foreHouse', receives: true },
    { kind: 'funnel', capsule: [59.4, 63, -1.1, 1.1], z: 72, grating: true },
    { kind: 'block', half: [[64, 0], [64, 3], [66.5, 3], [70, 1.2], [70.4, 0]], z0: 20, z: 56, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', circle: [66.4, 0, 1.1], z0: 56, z: 66, colour: 'upperLight' },
    { kind: 'mast', x: 65.4, y: 0, legs: [[64.2, -1.1], [64.2, 1.1]], z: 149, platform: 0.4, platformZ: 110 },
  ],
}
