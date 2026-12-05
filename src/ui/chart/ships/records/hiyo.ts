import type { ShipRecord } from '../record.ts'

/**
 * Junyo and Hiyo, from the deck plan and side view of the "Hayataka (Junyo) class" in ONI 222-J of June 1945
 * (`art/plans/README.md`), a sheet it calls provisional. The plan draws her flight deck and what stands round
 * it: the deck's edge, two lifts, the sponsons of her light guns and twin 5-inch mounts, the island with its
 * funnel canted outboard, and her stern and bow are read off it over a grid of hundredths of her length; the
 * hull under the deck is her recorded beam. Heights are from the side view's scale.
 */
export const hiyo: ShipRecord = {
  name: 'Hiyo class',
  asOf: "as on the Office of Naval Intelligence's sheet of June 1945",
  planLengthFt: 745,
  hull: [[0, 4.6], [3.5, 5.4], [10, 5.8], [30, 5.9], [65, 5.9], [78, 5.3], [88, 3.9], [94, 2.8], [96.5, 2.5], [98.5, 1.2], [100, 0]],
  hullZ: 30,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 30, z: 33, hull: { from: 0, to: 100, inset: 0.1 } },
    // The hangars' sides, under the flight deck.
    { kind: 'block', half: [[5, 0], [5, 5.4], [10, 5.8], [66, 5.8], [78, 5.2], [90, 3.4], [90, 0]], z0: 33, z: 48, colour: 'upper' },
    // The sponsons of her light guns aft and of her twin 5-inch mounts.
    { kind: 'block', rect: [9.6, 26, 6.2, 7], z0: 42, z: 46, colour: 'steel', receives: true, mirror: true },
    { kind: 'tub', x: 11.1, y: 7.3, r: 1.1, z0: 40, z: 47, mirror: true },
    { kind: 'tub', x: 13.9, y: 7.3, r: 1.1, z0: 40, z: 47, mirror: true },
    { kind: 'tub', x: 16.6, y: 7.3, r: 1.1, z0: 40, z: 47, mirror: true },
    { kind: 'tub', x: 19.3, y: 7.3, r: 1.1, z0: 40, z: 47, mirror: true },
    { kind: 'tub', x: 22, y: 7.3, r: 1.1, z0: 40, z: 47, mirror: true },
    { kind: 'tub', x: 24.6, y: 7.3, r: 1.1, z0: 40, z: 47, mirror: true },
    { kind: 'tub', x: 33.6, y: 7.5, r: 1.4, z0: 38, z: 46, mirror: true },
    { kind: 'mount', rect: [32.9, 34.3, 6.9, 8.2], dir: 90, barrels: [[33.3, 8.2], [33.9, 8.2]], length: 1.3, z: 52, mirror: true },
    { kind: 'tub', x: 42.7, y: 7.5, r: 1.4, z0: 38, z: 46, mirror: true },
    { kind: 'mount', rect: [42, 43.4, 6.9, 8.2], dir: 90, barrels: [[42.4, 8.2], [43, 8.2]], length: 1.3, z: 52, mirror: true },
    { kind: 'tub', x: 74.8, y: 7.5, r: 1.4, z0: 38, z: 46, mirror: true },
    { kind: 'mount', rect: [74.1, 75.5, 6.9, 8.2], dir: 90, barrels: [[74.5, 8.2], [75.1, 8.2]], length: 1.3, z: 52, mirror: true },
    // The flight deck, narrower at its after end and tapering to its forward edge short of the bow.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 48, z: 52, half: [[3.7, 0], [3.7, 5.5], [9.6, 5.5], [9.6, 6.4], [78, 6.4], [96.5, 4.45], [96.5, 0]] },
    { kind: 'lift', on: 'flight', x: 26.4, y: 0, length: 5.5, width: 5.7 },
    { kind: 'lift', on: 'flight', x: 58.8, y: -0.2, length: 5.7, width: 5.6 },
    // The island, with her funnel canted out to starboard, and the mast.
    { kind: 'block', id: 'island', poly: [[48.4, 5.6], [53.6, 5.6], [54, 4.5], [62.2, 4.5], [62.6, 5.3], [70, 5.3], [70, 6.9], [62, 7.6], [48.4, 7.6]], z0: 52, z: 66, colour: 'upper', receives: true },
    { kind: 'block', rect: [57.4, 61.8, 4.9, 7], z0: 66, z: 90, colour: 'upperLight', receives: true },
    { kind: 'funnel', capsule: [54, 57.2, 6.6, 8.8], z: 108, grating: true },
    { kind: 'mast', x: 59.6, y: 6, legs: [], z: 126, platform: 0.4, platformZ: 104 },
  ],
}
