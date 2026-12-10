import type { ShipRecord } from '../record.ts'

/**
 * Essex as completed, from the deck plan and side view on her sheet in the Recognition Pictorial Manual of
 * Naval Vessels, FM 30-50 of 1943 (`art/plans/README.md`). The plan draws her flight deck and what stands
 * round it, with no hull under it: the deck's edge, three lifts, gun galleries and island are read off it over
 * a grid of hundredths of her length, her centre line taken as the middle of the deck's two ends, and the hull
 * under it is her recorded waterline beam. No arrester wires are drawn, and the ones here are added
 * (`offPlan`). Heights are from the side view's scale.
 */
export const essex: ShipRecord = {
  name: 'Essex class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 874,
  hull: [[1, 0], [1.6, 2.6], [5, 3.8], [12, 4.8], [25, 5.3], [65, 5.3], [78, 4.6], [88, 3.2], [94, 1.8], [98, 0.6], [99.2, 0]],
  hullZ: 30,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 30, z: 34, hull: { from: 1.2, to: 99, inset: 0.1 } },
    // The hangar's sides, under the flight deck.
    { kind: 'block', half: [[4, 0], [4, 3.6], [12, 4.8], [25, 5.3], [66, 5.3], [78, 4.6], [90, 2.8], [90, 0]], z0: 34, z: 52, colour: 'upper' },
    // The gun galleries along the deck's edge, with the single 5-inch guns to port.
    { kind: 'block', rect: [1, 17, -7.6, -6.1], z0: 46, z: 50, colour: 'steel', receives: true },
    { kind: 'gun', x: 8.6, y: -7, r: 0.45, dir: 250, length: 1.4, z: 56 },
    { kind: 'gun', x: 15, y: -7, r: 0.45, dir: 250, length: 1.4, z: 56 },
    { kind: 'block', rect: [76.5, 87, -7.7, -6.1], z0: 46, z: 50, colour: 'steel', receives: true },
    { kind: 'gun', x: 78.6, y: -7, r: 0.45, dir: 290, length: 1.4, z: 56 },
    { kind: 'gun', x: 85.4, y: -7, r: 0.45, dir: 290, length: 1.4, z: 56 },
    { kind: 'block', rect: [90, 98, -7.3, -6.1], z0: 46, z: 50, colour: 'steel', receives: true },
    { kind: 'block', rect: [22, 31.5, 6.1, 7.2], z0: 46, z: 50, colour: 'steel', receives: true },
    { kind: 'block', rect: [81.5, 86, 6.1, 7], z0: 46, z: 50, colour: 'steel', receives: true },
    // The flight deck, wider to port amidships, with the deck-edge lift standing out from it.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 52, z: 57, poly: [[0.8, -6.1], [17, -6.1], [19, -8.3], [52.5, -8.3], [52.5, -9.8], [59.3, -9.8], [59.3, -8.3], [73.5, -8.3], [77, -6.1], [100, -6.1], [100, 6.1], [0.8, 6.1]] },
    { kind: 'lift', on: 'flight', x: 34.5, y: 0.3, length: 5.5, width: 5.4 },
    { kind: 'lift', on: 'flight', x: 55.9, y: -7.8, length: 6.8, width: 4 },
    { kind: 'lift', on: 'flight', x: 82.9, y: -0.1, length: 5.7, width: 5.6 },
    { kind: 'wires', on: 'flight', offPlan: { plan: 'added', source: 'arrester gear, which recognition plans never draw: its span and number of wires approximate' }, from: 8, to: 28, count: 8, halfWidth: 5.4 },
    // The island: twin 5-inch mounts before and abaft it, the funnel, the bridge and the mast.
    { kind: 'block', id: 'island', rect: [37.4, 69.8, 3.6, 7.2], z0: 52, z: 60, colour: 'upper', receives: true },
    { kind: 'mount', rect: [37.6, 39.2, 4.2, 5.8], dir: 180, barrels: [[37.6, 4.7], [37.6, 5.3]], length: 1.4, z: 66 },
    { kind: 'mount', rect: [40.4, 42, 4.2, 5.8], dir: 180, barrels: [[40.4, 4.7], [40.4, 5.3]], length: 1.4, z: 74 },
    { kind: 'mount', rect: [64.2, 65.8, 4.2, 5.8], dir: 0, barrels: [[65.8, 4.7], [65.8, 5.3]], length: 1.4, z: 74 },
    { kind: 'mount', rect: [66.9, 68.5, 4.2, 5.8], dir: 0, barrels: [[68.5, 4.7], [68.5, 5.3]], length: 1.4, z: 66 },
    { kind: 'block', rect: [44, 62, 3.9, 6.6], z0: 60, z: 76, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [49.8, 53.6, 4.2, 6.2], z: 108, grating: true },
    { kind: 'block', rect: [54.6, 59.6, 4.1, 6.3], z0: 76, z: 96, colour: 'upperLight' },
    { kind: 'mast', x: 54.5, y: 5.2, legs: [[56, 4.4], [56, 6]], z: 145, platform: 0.5, platformZ: 118 },
  ],
}
