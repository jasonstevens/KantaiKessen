import type { ShipRecord } from '../record.ts'

/**
 * Ise and Hyuga as rebuilt in 1943-44, with a flight deck and hangar in place of their two after turrets,
 * from the upper of the two plans on their sheet in ONI 222-J of June 1945 (`art/plans/README.md`). Her hull
 * is the plan's own outline by `scripts/tracePlan.ts`; the flight deck with its lift and two catapults, the
 * gun galleries round it, her four remaining twin turrets, the twin 5-inch mounts the plan marks, pagoda,
 * funnel and mainmast are read off it over a grid of hundredths of her length. Her casemate guns had been
 * landed. Light guns beyond the galleries, boats and rigging are left out. Heights are from the side view's
 * scale.
 */
export const iseHybrid: ShipRecord = {
  name: 'Ise class, with flight deck',
  asOf: "as on the Office of Naval Intelligence's sheet of June 1945",
  planLengthFt: 715,
  hull: [[0, 1], [1.8, 3.3], [8, 4], [12, 4.7], [20, 5.7], [26, 6.6], [30, 6.8], [40, 7], [50, 7.2], [55, 7.3], [60, 7.2], [66, 6.8], [72, 6], [78, 5], [83, 3.9], [86, 3.5], [90, 3.1], [94, 2.5], [97, 1.5], [99, 0.6], [100, 0]],
  hullZ: 16,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 16, z: 19, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 19, z: 26, hull: { from: 34, to: 100, inset: 0.15 } },
    // The gun galleries round the flight deck.
    { kind: 'block', rect: [2.6, 7.6, 3.6, 4.9], z0: 30, z: 34, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', rect: [13, 19, 4.8, 6.6], z0: 30, z: 34, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', rect: [19, 26, 5.6, 7.4], z0: 30, z: 34, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', rect: [26.4, 28.8, 6.4, 7.8], z0: 30, z: 34, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [13.6, 15, 5.4, 6.6], dir: 90, barrels: [[14, 6.6], [14.6, 6.6]], length: 1.2, z: 40, mirror: true },
    { kind: 'mount', rect: [16.6, 18, 5.9, 7.1], dir: 90, barrels: [[17, 7.1], [17.6, 7.1]], length: 1.2, z: 40, mirror: true },
    { kind: 'mount', rect: [23.6, 25, 6.3, 7.5], dir: 90, barrels: [[24, 7.5], [24.6, 7.5]], length: 1.2, z: 40, mirror: true },
    // The flight deck over the hangar, with its lift, and the two catapults before it.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 19, z: 40, half: [[0.3, 0], [0.3, 1], [1.8, 3.3], [8, 4], [12, 4.7], [20, 5.7], [26, 6.5], [29, 6.4], [29, 5.6], [35.5, 5.6], [35.5, 0]] },
    { kind: 'lift', on: 'flight', x: 12.3, y: 0, length: 5.4, width: 4.4 },
    { kind: 'catapult', x0: 30, x1: 39.5, y: -6.3, width: 0.8, z: 46 },
    { kind: 'catapult', x0: 30, x1: 39.5, y: 6.3, width: 0.8, z: 46 },
    // The mainmast on its structure at the deck's forward end.
    { kind: 'block', id: 'afterTower', half: [[27.2, 0], [27.2, 2.2], [31.2, 2.2], [32, 1], [32, 0]], z0: 40, z: 56, colour: 'upper', receives: true },
    { kind: 'mast', x: 29.3, y: 0, legs: [[31, -1.6], [31, 1.6]], z: 112, platform: 0.4, platformZ: 90 },
    // The main battery left to her: four twin 14-inch turrets, two amidships facing aft and two forward.
    { kind: 'turret', dir: 180, half: [[36.8, 1.3], [37.7, 2.2], [40.8, 2.2], [42, 1.3], [42, 0]], barbette: [40, 2], barrels: [-0.6, 0.6], muzzle: 32.2, z0: 26, barbetteZ: 30, z: 39, barrelZ: 35 },
    { kind: 'turret', dir: 180, half: [[43.1, 1.3], [44, 2.2], [46.9, 2.2], [48, 1.3], [48, 0]], barbette: [46.2, 2], barrels: [-0.6, 0.6], muzzle: 38.5, z0: 26, barbetteZ: 40, z: 49, barrelZ: 45 },
    { kind: 'turret', dir: 0, half: [[75.1, 0], [75.1, 1.3], [76.4, 2.2], [79.3, 2.2], [80.2, 1.3]], barbette: [77, 2], barrels: [-0.6, 0.6], muzzle: 85.1, z0: 26, barbetteZ: 29, z: 38, barrelZ: 34 },
    { kind: 'turret', dir: 0, half: [[69, 0], [69, 1.3], [70.3, 2.2], [73.3, 2.2], [74.2, 1.3]], barbette: [71, 2], barrels: [-0.6, 0.6], muzzle: 79.2, z0: 26, barbetteZ: 39, z: 48, barrelZ: 44 },
    // The funnel, the pagoda, and the twin 5-inch mounts on their platforms.
    { kind: 'block', id: 'funnelBase', rect: [48.6, 54, -1.9, 1.9], z0: 26, z: 44, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [49.5, 52.7, -1.1, 1.1], z: 82, grating: true },
    { kind: 'block', id: 'pagoda1', half: [[58.6, 0], [58.6, 1.6], [60, 2.6], [65, 2.6], [68, 1], [68, 0]], z0: 26, z: 58, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda2', half: [[60, 0], [60, 1.6], [64.4, 1.6], [65.6, 0.8], [65.6, 0]], z0: 58, z: 104, colour: 'upper', receives: true },
    { kind: 'block', circle: [62.6, 0, 1.2], z0: 104, z: 128, colour: 'upperLight' },
    { kind: 'mast', x: 62, y: 0, legs: [], z: 138, platform: 0.4, platformZ: 131 },
    { kind: 'tub', x: 49.9, y: 4.2, r: 1.3, z0: 26, z: 36, mirror: true },
    { kind: 'mount', rect: [49.1, 50.7, 3.5, 4.9], dir: 90, barrels: [[49.6, 4.9], [50.2, 4.9]], length: 1.3, z: 44, mirror: true },
    { kind: 'tub', x: 60, y: 4.9, r: 1.3, z0: 26, z: 36, mirror: true },
    { kind: 'mount', rect: [59.2, 60.8, 4.2, 5.6], dir: 90, barrels: [[59.7, 5.6], [60.3, 5.6]], length: 1.3, z: 44, mirror: true },
    { kind: 'tub', x: 68.1, y: 3.6, r: 1.3, z0: 26, z: 36, mirror: true },
    { kind: 'mount', rect: [67.3, 68.9, 2.9, 4.3], dir: 90, barrels: [[67.8, 4.3], [68.4, 4.3]], length: 1.3, z: 44, mirror: true },
  ],
}
