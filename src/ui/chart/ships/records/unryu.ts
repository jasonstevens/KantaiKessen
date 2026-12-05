import type { ShipRecord } from '../record.ts'

/**
 * The Unryu class, from the deck plan and side view on its sheet in ONI 222-J of June 1945
 * (`art/plans/README.md`), which gives her length as an estimate and her side view as provisional. The plan
 * draws her flight deck and what stands round it: the deck's edge, two lifts, the tubs of her light guns, her
 * six twin 5-inch mounts, the island, the two funnels trunked out below the deck to starboard and her bow are
 * read off it over a grid of hundredths of her length; the hull under the deck is her recorded beam. Heights
 * are from the side view's scale.
 */
export const unryu: ShipRecord = {
  name: 'Unryu class',
  asOf: "as on the Office of Naval Intelligence's sheet of June 1945",
  planLengthFt: 743,
  hull: [[0, 3], [3, 4.2], [10, 4.7], [30, 4.9], [62, 4.9], [76, 4.4], [86, 3.4], [92, 2.7], [96, 2.5], [98.4, 1.5], [100, 0]],
  hullZ: 28,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 28, z: 31, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'tub', x: 96.8, y: 0, r: 0.6, z0: 31, z: 36 },
    { kind: 'tub', x: 96.8, y: 1.7, r: 0.6, z0: 31, z: 36, mirror: true },
    // The hangars' sides, under the flight deck.
    { kind: 'block', half: [[4, 0], [4, 4.2], [10, 4.7], [62, 4.9], [76, 4.4], [88, 3.2], [88, 0]], z0: 31, z: 42, colour: 'upper' },
    // The tubs of her light guns along the deck's edges, and her twin 5-inch mounts.
    { kind: 'tub', x: 11.5, y: -6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 14.5, y: -6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 29.5, y: -6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 32.8, y: -6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 35.6, y: -6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 44.8, y: -6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 53.2, y: -6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 56.6, y: -6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 60, y: -6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 63, y: -6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 11.5, y: 6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 14.5, y: 6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 27, y: 6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 30.8, y: 6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 37.2, y: 6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 40.8, y: 6.8, r: 0.9, z0: 38, z: 44 },
    { kind: 'tub', x: 87.5, y: 5, r: 0.8, z0: 38, z: 44, mirror: true },
    { kind: 'tub', x: 20.6, y: 6.6, r: 1.3, z0: 36, z: 43, mirror: true },
    { kind: 'mount', rect: [19.9, 21.3, 6.0, 7.2], dir: 90, barrels: [[20.3, 7.2], [20.9, 7.2]], length: 1.3, z: 49, mirror: true },
    { kind: 'tub', x: 70.8, y: 6.3999999999999995, r: 1.3, z0: 36, z: 43, mirror: true },
    { kind: 'mount', rect: [70.1, 71.5, 5.8, 7.0], dir: 90, barrels: [[70.5, 7.0], [71.1, 7.0]], length: 1.3, z: 49, mirror: true },
    { kind: 'tub', x: 78, y: 5.7, r: 1.3, z0: 36, z: 43, mirror: true },
    { kind: 'mount', rect: [77.3, 78.7, 5.1, 6.3], dir: 90, barrels: [[77.7, 6.3], [78.3, 6.3]], length: 1.3, z: 49, mirror: true },
    // Her two funnels, trunked out of the starboard side below the deck.
    { kind: 'funnel', capsule: [46.2, 49, 6.2, 8.2], z: 42, grating: true },
    { kind: 'funnel', capsule: [51.8, 54.6, 6.2, 8.2], z: 42, grating: true },
    // The flight deck, tapering to its forward edge short of the bow.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 42, z: 46, half: [[0, 0], [0, 3.3], [3, 6.05], [68, 6.05], [78, 5.2], [88, 4.4], [90, 3.9], [96, 3.55], [96, 0]] },
    { kind: 'lift', on: 'flight', x: 21.4, y: 0.1, length: 6, width: 5.8 },
    { kind: 'lift', on: 'flight', x: 64.4, y: -0.1, length: 6.1, width: 5.8 },
    // The island and its mast.
    { kind: 'block', rect: [55.6, 63.4, 6, 8], z0: 36, z: 44, colour: 'steel', receives: true },
    { kind: 'block', id: 'island', rect: [58.6, 67.4, 4.9, 7.2], z0: 46, z: 64, colour: 'upper', receives: true },
    { kind: 'block', rect: [61, 65.6, 5.2, 6.9], z0: 64, z: 76, colour: 'upperLight' },
    { kind: 'mast', x: 63.6, y: 6, legs: [], z: 98, platform: 0.4, platformZ: 84 },
  ],
}
