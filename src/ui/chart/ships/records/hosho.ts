import type { ShipRecord } from '../record.ts'

/**
 * Hosho, from the shaded plan and side view on her sheet in ONI 41-42 of November 1942
 * (`art/plans/README.md`). Her flight deck's edge, its three painted stripes, the walkways along her sides,
 * her gun positions, the three funnels standing to starboard and her mast are read off the plan over a grid of
 * hundredths of her length; the hull under the deck is her recorded waterline beam, and her bow is the plan's.
 * The plan dashes in her hangar and lifts too faintly to place, so no lifts are drawn, nor the circle painted
 * on her deck. Heights are from the side view's scale.
 */
export const hosho: ShipRecord = {
  name: 'Hosho',
  asOf: "as on the Office of Naval Intelligence's sheet of November 1942",
  planLengthFt: 540.5,
  hull: [[0, 0], [1.5, 2.2], [4, 3.6], [8, 4.6], [14, 5.3], [25, 5.7], [60, 5.7], [75, 5.1], [85, 4.2], [92, 3.2], [94, 3], [96.5, 2.1], [98.5, 1], [100, 0]],
  hullZ: 22,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 22, z: 25, hull: { from: 0, to: 100, inset: 0.1 } },
    // The hangar's sides, under the flight deck.
    { kind: 'block', half: [[5, 0], [5, 3.8], [14, 5.2], [60, 5.6], [75, 5], [88, 3.8], [88, 0]], z0: 25, z: 34, colour: 'upper' },
    // The walkways along her sides and the gun positions standing out from them.
    { kind: 'block', rect: [14, 51, 6.2, 7.1], z0: 31, z: 34, colour: 'steel', receives: true, mirror: true },
    { kind: 'tub', x: 6.6, y: 6.4, r: 0.8, z0: 28, z: 34, mirror: true },
    { kind: 'tub', x: 15.4, y: 7.5, r: 0.8, z0: 28, z: 35, mirror: true },
    { kind: 'gun', x: 15.4, y: 7.5, r: 0.45, dir: 90, length: 1.5, z: 40, mirror: true },
    { kind: 'tub', x: 21.4, y: 7.3, r: 0.7, z0: 28, z: 35, mirror: true },
    { kind: 'block', rect: [67, 79, 5.5, 6.5], z0: 31, z: 34, colour: 'steel', receives: true, mirror: true },
    { kind: 'tub', x: 68.6, y: 6.7, r: 0.8, z0: 28, z: 35 },
    { kind: 'tub', x: 72.2, y: 6.6, r: 0.8, z0: 28, z: 35, mirror: true },
    { kind: 'gun', x: 72.2, y: 6.6, r: 0.45, dir: 90, length: 1.5, z: 40, mirror: true },
    // Her three funnels, upright along the starboard side.
    { kind: 'block', rect: [51, 65, 5.2, 6.4], z0: 28, z: 36, colour: 'steel', receives: true },
    { kind: 'funnel', capsule: [51.6, 53.4, 5.3, 6.2], z: 52, grating: true },
    { kind: 'funnel', capsule: [56.6, 58.4, 5.3, 6.2], z: 52, grating: true },
    { kind: 'funnel', capsule: [62.6, 64.4, 5.3, 6.2], z: 52, grating: true },
    // The flight deck, rounded at the stern and narrowing to its forward edge short of the bow.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 34, z: 38, half: [[0, 0], [0.4, 1.6], [1, 2.6], [3, 4], [6, 5.2], [10, 5.9], [15, 6.3], [20, 6.4], [45, 6.1], [60, 5.8], [70, 5.6], [78, 5.3], [85, 4.6], [90, 4.1], [93.9, 3.9], [93.9, 0]] },
    { kind: 'stripes', on: 'flight', from: 1, to: 93.9, y: [-1.9, 0.1, 2.3] },
    // The mast, to starboard.
    { kind: 'mast', x: 77, y: 5.6, legs: [[75.6, 5], [75.6, 6.2]], z: 88, platform: 0.3, platformZ: 70 },
  ],
}
