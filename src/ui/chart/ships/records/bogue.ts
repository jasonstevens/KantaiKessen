import type { Part, ShipRecord } from '../record.ts'

/** A sponson at the flight deck's edge, out to the side `s` (-1 port, 1 starboard), and its gun tubs. */
function sponson(x0: number, x1: number, s: number, tubs: number[], r: number): Part[] {
  const out = s * 10.4
  return [
    { kind: 'block', rect: [x0, x1, Math.min(s * 7.4, out), Math.max(s * 7.4, out)], z0: 44, z: 48, colour: 'steel', receives: true },
    ...tubs.map((x): Part => ({ kind: 'tub', x, y: s * 9.7, r, z0: 44, z: 50 })),
  ]
}

/**
 * The Bogue class, from the deck plan and side view on her sheet (ONI 54-R, "Bogue, Prince William classes",
 * supplement of 8 April 1943) in the Recognition Pictorial Manual of Naval Vessels, FM 30-50 of 1943
 * (`art/plans/README.md`). Her flight deck, its two lifts, the catapult forward to port, the island out to
 * starboard, the sponsons along the deck's edges with their 40 mm and 20 mm tubs, the two 5-inch guns on the stern
 * and the two 40 mm on the forecastle are read off the plan over a grid of hundredths of her length, as simple
 * shapes. The plan draws the flight deck, not the hull under it, so the hull is her recorded 69 ft 6 in waterline
 * beam, narrowed to the stern and bow as the plan shows them past the deck's ends. Heights are from the sheet's
 * side view and the heights it prints (deck 54 ft, bridge 73 ft, mast 90 ft). The Ruler class, the same C3 hull
 * built for the Royal Navy, takes this record: her flight deck some 4 m longer forward and her British light-gun
 * fit are not drawn.
 */
export const bogue: ShipRecord = {
  name: 'Bogue class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 494,
  hull: [[0, 2.4], [1, 3.6], [3, 4.8], [6, 5.8], [10, 6.5], [16, 7], [62, 7], [72, 6.8], [80, 6.2], [86, 5.3], [91, 4.3], [94, 3.6], [97, 2.2], [100, 0]],
  hullZ: 30,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 26, z: 30, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 30, z: 43, hull: { from: 93, to: 100, inset: 0.1 } },
    // The two 5-inch guns on the stern, under the flight deck's overhang, and the 40 mm on the forecastle.
    { kind: 'tub', x: 1.6, y: 1.9, r: 1.1, z0: 30, z: 33, mirror: true },
    { kind: 'gun', x: 1.6, y: 1.9, r: 0.5, dir: 180, length: 1.6, z: 35, mirror: true },
    { kind: 'tub', x: 95.4, y: 2.4, r: 0.9, z0: 43, z: 47, mirror: true },
    // The hangar's sides, under the flight deck.
    { kind: 'block', half: [[4, 0], [4, 6.2], [10, 6.6], [62, 6.9], [80, 6.1], [86, 5.2], [93, 4.2], [93, 0]], z0: 30, z: 50, colour: 'upper' },
    // The sponsons along the deck's edges: a 40 mm tub fore and aft each side, and the 20 mm in threes between.
    ...sponson(22.4, 28.3, -1, [23.7, 27.3], 0.9),
    ...sponson(31.5, 37.4, -1, [32.5, 34.4, 36.4], 0.6),
    ...sponson(45.3, 50.8, -1, [46.3, 48.1, 49.8], 0.6),
    ...sponson(64.8, 70.9, -1, [65.8, 67.9, 69.9], 0.6),
    ...sponson(75.6, 85.4, -1, [76.6, 79.2, 84.3], 0.9),
    ...sponson(88.6, 90.4, -1, [89.4], 0.6),
    ...sponson(22.6, 28.5, 1, [23.9, 27.5], 0.9),
    ...sponson(31.7, 37.6, 1, [32.7, 34.6, 36.6], 0.6),
    ...sponson(46.4, 52.9, 1, [47.4, 49.5, 51.9], 0.6),
    ...sponson(57.6, 63.9, 1, [58.6, 60.8, 62.9], 0.6),
    ...sponson(74, 85.5, 1, [75, 76.5, 79.4, 84.5], 0.9),
    ...sponson(88.8, 90.6, 1, [89.6], 0.6),
    // The square housings amidships, either side.
    { kind: 'block', rect: [39.4, 42.6, 7.4, 10.6], z0: 40, z: 50, colour: 'steel', receives: true, mirror: true },
    // The flight deck, with its two lifts and the catapult forward to port.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 50, z: 54, poly: [[5, -7.5], [89, -7.5], [93.2, -6.6], [93.2, 6.6], [89, 7.5], [5, 7.5]] },
    { kind: 'lift', on: 'flight', x: 16.4, y: -0.4, length: 6.9, width: 9.2 },
    { kind: 'lift', on: 'flight', x: 75.8, y: -0.2, length: 8.8, width: 7.3 },
    { kind: 'catapult', x0: 71.9, x1: 92.6, y: -6, width: 0.6, z: 54 },
    // The island, out over the starboard edge, with its bridge and the tripod mast.
    { kind: 'block', id: 'island', poly: [[65.5, 8.4], [67, 7.3], [72, 7.3], [73.3, 8.4], [72, 9.5], [67, 9.5]], z0: 48, z: 73, colour: 'upper', receives: true },
    { kind: 'block', rect: [67.6, 71.6, 7.8, 9.1], z0: 73, z: 78, colour: 'upperLight' },
    { kind: 'mast', x: 69.6, y: 8.4, legs: [], z: 90, platform: 0.5, platformZ: 82 },
  ],
}
