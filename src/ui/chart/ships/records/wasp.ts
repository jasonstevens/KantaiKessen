import type { ShipRecord } from '../record.ts'

/**
 * Wasp, from the line drawing in FM 30-50 of October 1941 (`art/plans/README.md`). The drawing's hundred units
 * are her flight deck, which it draws as a plain rectangle with her hull dashed in under it; the deck's edge,
 * her gun galleries, lifts and island are read off it over a grid of hundredths of that length. It is a
 * diagram, not a survey: no arrester wires, deck-edge lift or light guns are drawn, and the wires here are
 * added (`offPlan`). Heights are from its side silhouette.
 */
export const wasp: ShipRecord = {
  name: 'Wasp',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 741,
  hull: [[0, 0], [3.3, 0.3], [4, 1.2], [6, 2.2], [9, 3], [13, 3.5], [20, 4.1], [30, 4.6], [40, 4.8], [70, 4.8], [80, 4.3], [86, 3.3], [90, 2.5], [94, 1.5], [97, 0.7], [99.3, 0.2], [100, 0]],
  hullZ: 28,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 28, z: 32, hull: { from: 3.5, to: 99, inset: 0.1 } },
    // The hangar's sides, under the flight deck.
    { kind: 'block', half: [[8, 0], [8, 3], [14, 3.5], [30, 4.5], [72, 4.6], [84, 3.6], [84, 0]], z0: 32, z: 50, colour: 'upper' },
    // The gun galleries at the deck's four corners, two 5-inch guns in each.
    { kind: 'block', rect: [3, 13, 4.6, 5.9], z0: 44, z: 48, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 5.6, y: 5.3, r: 0.4, dir: 150, length: 1.4, z: 54, mirror: true },
    { kind: 'gun', x: 10.6, y: 5.3, r: 0.4, dir: 150, length: 1.4, z: 54, mirror: true },
    { kind: 'block', rect: [72, 81.6, 4.6, 5.8], z0: 44, z: 48, colour: 'steel', receives: true, mirror: true },
    { kind: 'gun', x: 74.2, y: 5.2, r: 0.4, dir: 30, length: 1.4, z: 54, mirror: true },
    { kind: 'gun', x: 78.8, y: 5.2, r: 0.4, dir: 30, length: 1.4, z: 54, mirror: true },
    // The flight deck, square at both ends as the drawing has it, with the island's sponson to starboard.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 50, z: 55, poly: [[0, -4.9], [100, -4.9], [100, 5.1], [59, 5.1], [59, 5.6], [43, 5.6], [43, 5.1], [0, 5.1]] },
    { kind: 'lift', on: 'flight', x: 9.8, y: 0.4, length: 6.5, width: 4.2 },
    { kind: 'lift', on: 'flight', x: 36.9, y: 1.65, length: 3.8, width: 1.9 },
    { kind: 'lift', on: 'flight', x: 48.2, y: -1, length: 7.5, width: 4 },
    { kind: 'wires', on: 'flight', offPlan: { plan: 'added', source: 'arrester gear, which recognition plans never draw: its span and number of wires approximate' }, from: 14, to: 34, count: 8, halfWidth: 4.2 },
    // The island: the funnel in its after part, the bridge before it, and the mast.
    { kind: 'block', id: 'island', rect: [43.2, 58.8, 1.9, 5.5], z0: 55, z: 62, colour: 'upper', receives: true },
    { kind: 'funnel', capsule: [44.6, 49.8, 2.2, 4.6], z: 100, grating: true },
    { kind: 'block', rect: [51.4, 57.6, 2.3, 4.7], z0: 62, z: 80, colour: 'upper', receives: true },
    { kind: 'block', rect: [54.4, 56.2, 2.9, 4.1], z0: 80, z: 90, colour: 'upperLight' },
    { kind: 'mast', x: 53, y: 3.5, legs: [[51.8, 2.6], [51.8, 4.4]], z: 135, platform: 0.5, platformZ: 110 },
    { kind: 'jib', from: [43, 3.8], to: [38.4, 3.8], z: 66 },
  ],
}
