import type { ShipRecord } from '../record.ts'

/**
 * Zuiho and Shoho, from the deck plan of Zuiho as she was sunk in October 1944 and the side view with it, on
 * the "Zuiho class" sheet of ONI 222-J of June 1945 (`art/plans/README.md`). The plan draws her flight deck
 * and what stands round it: the deck's edge and round-down, two lifts, the lines painted forward, the tubs of
 * her light guns, her four twin 5-inch mounts, the funnel to starboard and her bow are read off it over a grid
 * of hundredths of her length; the hull under the deck is her recorded beam. The sheet gives her length as
 * 712 feet, and her recorded 674 is used. Heights are from the side view's scale.
 */
export const zuiho: ShipRecord = {
  name: 'Zuiho class',
  asOf: 'as Zuiho was in October 1944',
  planLengthFt: 674,
  hull: [[0, 0], [1, 2], [4, 3.4], [10, 4.1], [30, 4.4], [62, 4.4], [76, 3.9], [88, 2.9], [96.3, 2], [98.5, 1.1], [100, 0]],
  hullZ: 24,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 24, z: 27, hull: { from: 0, to: 100, inset: 0.1 } },
    // The hangar's sides, under the flight deck.
    { kind: 'block', half: [[5, 0], [5, 3.6], [10, 4.1], [62, 4.4], [76, 3.9], [86, 3], [86, 0]], z0: 27, z: 38, colour: 'upper' },
    // The tubs of her light guns along the deck's edges, and her twin 5-inch mounts.
    { kind: 'tub', x: 11, y: -6.6, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 13.2, y: -6.6, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 34.2, y: -6.8, r: 0.9, z0: 34, z: 40 },
    { kind: 'tub', x: 37.6, y: -6.8, r: 0.9, z0: 34, z: 40 },
    { kind: 'tub', x: 41, y: -6.8, r: 0.9, z0: 34, z: 40 },
    { kind: 'tub', x: 44, y: -6.6, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 47.6, y: -6.8, r: 0.9, z0: 34, z: 40 },
    { kind: 'tub', x: 51.2, y: -6.8, r: 0.9, z0: 34, z: 40 },
    { kind: 'tub', x: 64.6, y: -7.2, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 74.6, y: -5.9, r: 0.7, z0: 34, z: 40 },
    { kind: 'tub', x: 80.2, y: -5.3, r: 0.7, z0: 34, z: 40 },
    { kind: 'tub', x: 84, y: -5.2, r: 0.7, z0: 34, z: 40 },
    { kind: 'tub', x: 88, y: -5.4, r: 0.9, z0: 34, z: 40 },
    { kind: 'tub', x: 11, y: 6.5, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 14, y: 6.3, r: 0.6, z0: 34, z: 40 },
    { kind: 'tub', x: 25.6, y: 7, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 31.5, y: 6.9, r: 1.3, z0: 34, z: 40 },
    { kind: 'tub', x: 37, y: 6.9, r: 1.3, z0: 34, z: 40 },
    { kind: 'tub', x: 41, y: 6.9, r: 1.3, z0: 34, z: 40 },
    { kind: 'tub', x: 50.4, y: 6.8, r: 0.7, z0: 34, z: 40 },
    { kind: 'tub', x: 52.4, y: 6.8, r: 0.7, z0: 34, z: 40 },
    { kind: 'tub', x: 64.4, y: 7.4, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 72.6, y: 6.8, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 80.4, y: 5.2, r: 0.7, z0: 34, z: 40 },
    { kind: 'tub', x: 84, y: 5, r: 0.7, z0: 34, z: 40 },
    { kind: 'tub', x: 88, y: 5.2, r: 0.9, z0: 34, z: 40 },
    { kind: 'tub', x: 19.4, y: 6.6, r: 1.4, z0: 32, z: 39, mirror: true },
    { kind: 'mount', rect: [18.7, 20.1, 6.0, 7.3], dir: 90, barrels: [[19.1, 7.3], [19.7, 7.3]], length: 1.3, z: 45, mirror: true },
    { kind: 'tub', x: 56.2, y: 6.7, r: 1.4, z0: 32, z: 39, mirror: true },
    { kind: 'mount', rect: [55.5, 56.9, 6.1, 7.4], dir: 90, barrels: [[55.9, 7.4], [56.5, 7.4]], length: 1.3, z: 45, mirror: true },
    // Her funnel, trunked out of the starboard side below the deck.
    { kind: 'funnel', capsule: [45.4, 48.2, 6.2, 7.8], z: 38, grating: true },
    // The flight deck, with the round-down at its after end, tapering to its forward edge short of the bow.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 38, z: 42, half: [[1.5, 0], [1.5, 4.8], [8, 5.3], [8, 5.85], [60, 5.95], [70, 5.3], [80, 4.8], [90, 3.9], [96.3, 3.2], [96.3, 0]] },
    { kind: 'lift', on: 'flight', x: 25, y: 0, length: 6.3, width: 6.5 },
    { kind: 'lift', on: 'flight', x: 57, y: -0.1, length: 6.1, width: 6.3 },
    { kind: 'stripes', on: 'flight', from: 8, to: 95.6, y: [-0.1] },
    { kind: 'stripes', on: 'flight', from: 62, to: 91, y: [-2.9, 2.5] },
  ],
}
