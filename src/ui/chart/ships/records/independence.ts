import type { ShipRecord } from '../record.ts'

/**
 * Independence, from the deck plan and side view on her sheet in the Recognition Pictorial Manual of Naval
 * Vessels, FM 30-50 of 1943 (`art/plans/README.md`). The plan draws her flight deck, the gun tubs along its
 * edges, her small island, her four funnels standing out to starboard and her bow before the deck; they are
 * read off it over a grid of hundredths of her length. It draws no lifts or arrester wires, so she has none
 * here, and the hull under the deck is her recorded waterline beam. Heights are from the side view's scale.
 */
export const independence: ShipRecord = {
  name: 'Independence class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 618,
  hull: [[0, 1.4], [2, 3.5], [6, 4.8], [14, 5.6], [30, 5.8], [62, 5.8], [76, 5], [84, 3.9], [91, 2.7], [95, 1.8], [98, 0.9], [100, 0]],
  hullZ: 24,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 24, z: 28, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'tub', x: 0.9, y: 0, r: 1.2, z0: 28, z: 34 },
    { kind: 'tub', x: 94.4, y: 0, r: 1.2, z0: 28, z: 34 },
    // The hangar's sides, under the flight deck.
    { kind: 'block', half: [[5, 0], [5, 4.4], [14, 5.5], [62, 5.7], [76, 4.9], [86, 3.4], [86, 0]], z0: 28, z: 43, colour: 'upper' },
    // The gun tubs along the deck's edges.
    { kind: 'tub', x: 10.4, y: 7.4, r: 1.2, z0: 38, z: 44, mirror: true },
    { kind: 'tub', x: 15, y: 7, r: 0.7, z0: 38, z: 44, mirror: true },
    { kind: 'block', rect: [20.8, 24, 6.4, 7.5], z0: 38, z: 43, colour: 'steel', receives: true, mirror: true },
    { kind: 'tub', x: 30.3, y: 7.4, r: 1.2, z0: 38, z: 44, mirror: true },
    { kind: 'tub', x: 35.3, y: 7, r: 0.7, z0: 38, z: 44, mirror: true },
    { kind: 'tub', x: 39.9, y: -7.2, r: 0.8, z0: 38, z: 44 },
    { kind: 'block', rect: [45.4, 50, -7.6, -6.6], z0: 38, z: 43, colour: 'steel', receives: true },
    { kind: 'tub', x: 52, y: -7.2, r: 0.7, z0: 38, z: 44 },
    { kind: 'tub', x: 56, y: -7.2, r: 0.7, z0: 38, z: 44 },
    { kind: 'tub', x: 72.4, y: 7, r: 0.8, z0: 38, z: 44, mirror: true },
    { kind: 'tub', x: 77, y: 7.2, r: 1.1, z0: 38, z: 44, mirror: true },
    { kind: 'tub', x: 81.4, y: 6.8, r: 0.7, z0: 38, z: 44, mirror: true },
    // Her four funnels, standing out from the starboard side.
    { kind: 'funnel', capsule: [41.3, 43.3, 7.3, 8.9], z: 62, grating: true },
    { kind: 'funnel', capsule: [45.2, 47.2, 7.3, 8.9], z: 62, grating: true },
    { kind: 'funnel', capsule: [49.6, 51.6, 7.3, 8.9], z: 62, grating: true },
    { kind: 'funnel', capsule: [54.6, 56.6, 7.3, 8.9], z: 62, grating: true },
    // The flight deck, narrowing to its forward end short of the bow.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 43, z: 48, poly: [[2, -6.6], [80, -6.6], [90, -5.9], [91.2, -5], [91.2, 4.8], [90.4, 5.3], [82, 6.6], [2, 6.6]] },
    // The island, with its mast, and the crane before it.
    { kind: 'block', id: 'island', poly: [[59, 6], [60, 5.2], [65.6, 5.4], [66.6, 6.4], [66.6, 7.9], [59, 7.9]], z0: 43, z: 66, colour: 'upper', receives: true },
    { kind: 'block', rect: [61.4, 64.6, 5.7, 7.5], z0: 66, z: 76, colour: 'upperLight' },
    { kind: 'mast', x: 63, y: 6.6, legs: [], z: 114, platform: 0.5, platformZ: 96 },
    { kind: 'jib', from: [67.6, 6.8], to: [72, 6.8], z: 70 },
  ],
}
