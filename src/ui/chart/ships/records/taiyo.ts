import type { Part, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { mountAbeam } from './fittings.ts'

/** A single 12 cm high-angle gun in its round tub on a sponson, trained out over the side, and its fellow to port. */
const heavyGun = (x: number, y: number): Part[] => [
  { kind: 'block', circle: [x, y, 1.72], z0: 23, z: 37.5, colour: 'steel', receives: true, mirror: true },
  { kind: 'tub', x, y, r: 1.72, z0: 37.5, z: 41, mirror: true },
  { kind: 'gun', x, y: y - 0.1, r: 0.55, dir: 90, length: 2.35, z: 44, mirror: true },
]

/** A twin 25 mm mount on its half-round sponson at the gallery's edge, one a side. */
const lightGun = (x: number): Part[] => [1, -1].flatMap((s): Part[] => [
  { kind: 'block', circle: [x, s * 7.65, 1.42], z0: 34, z: 38, colour: 'steel', receives: true },
  { kind: 'tub', x, y: s * 7.65, r: 1.42, z0: 38, z: 41 },
  mountAbeam(x, s * 7.35, s as 1 | -1, 2, 43.5, { length: 0.8, deep: 0.7, body: 0.75, apart: 0.3 }),
])

/**
 * The escort carriers Taiyo, Unyo and Chuyo, from ONI 222-J's line plan and side view of the Otaka class (its reading
 * of Taiyo's name) in the war loss section of June 1945 (`art/plans/README.md`): a flush flight deck without an
 * island, stopping short of the bow. Her flight deck, galleries, sponsons, lifts and markings are read off the plan
 * over a grid of hundredths of her length, with heights from the side view by its scale of feet. Her bow is the
 * plan's; the rest of her hull is under the flight deck, and is drawn to the manual's beam of 74 feet with a liner's
 * round stern, which the plan doesn't show.
 *
 * She carries the plan's six single 12 cm guns, which Taiyo had; Unyo, who had four twin
 * 12.7 cm mounts instead by the class's data, is drawn as she is. The small plan draws no arrester wires and nothing on
 * the forecastle, so neither is drawn, and doesn't say what the flight deck was laid with: it is planked, as the
 * other Japanese carriers' are. The small round tub aft of the second gun is taken for a searchlight's.
 */
export const taiyo: ShipRecord = {
  name: 'Taiyo class',
  asOf: "as in the Office of Naval Intelligence's manual of June 1945",
  planLengthFt: 590,
  hull: [[0, 0], [0.08, 0.7], [0.3, 1.4], [0.7, 2.05], [1.3, 2.75], [2.2, 3.45], [4, 4.4], [7, 5.3], [10, 5.78], [15, 6.12], [20, 6.24], [30, 6.27], [70, 6.24], [76, 6.02], [82, 5.55], [86, 5.14], [89.5, 4.74], [92, 4.38], [94, 3.88], [96, 3.13], [97.5, 2.36], [98.5, 1.65], [99.2, 1.05], [99.7, 0.55], [99.9, 0.28], [100, 0]],
  hullZ: 22,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 22, z: 23, hull: { from: 0, to: 82, inset: 0.1 } },
    { kind: 'deck', id: 'fore', surface: 'steel', z0: 22, z: 27, hull: { from: 81.8, to: 91.6, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 22, z: 33, hull: { from: 91.4, to: 100, inset: 0.1 } },

    // The hangar's sides, and the gallery along each side of her under the flight deck's edge.
    { kind: 'block', half: [[15.2, 0], [15.2, 6], [70, 6.1], [76, 5.9], [82, 5.4], [87.2, 4.9], [87.2, 0]], z0: 23, z: 42, colour: 'upper' },
    { kind: 'block', half: [[8, 0], [8, 7.78], [77.2, 7.78], [82.3, 5.6], [82.3, 0]], z0: 36, z: 38.5, colour: 'steel', receives: true },
    { kind: 'block', poly: [...curve([[36.3, 7.7], [36.7, 8.4], [37.4, 8.75], [38.3, 8.3], [39.1, 7.78]]), [39.1, 7], [36.3, 7]], z0: 34, z: 38.5, colour: 'steel', receives: true, mirror: true },
    ...[53.35, 55.9].map((x): Part => ({ kind: 'block', oval: [x - 1.25, x + 1.25, -8.45, -6.8], z0: 34, z: 38.5, colour: 'steel', receives: true })),
    { kind: 'block', circle: [26.7, 7.95, 0.82], z0: 34, z: 39.5, colour: 'steel', receives: true, mirror: true },
    { kind: 'searchlight', x: 26.7, y: 7.95, r: 0.5, z: 43, mirror: true },
    { kind: 'block', circle: [76.3, 6.75, 0.5], z0: 38.5, z: 42.5, colour: 'upperLight', mirror: true },

    // The funnel, turned down over the starboard side, and the wireless mast lowered flat outboard.
    { kind: 'block', poly: [[52.75, 7], [52.75, 8.7], [55.75, 9.15], [56.05, 8.9], [56.05, 7]], z0: 31, z: 42, colour: 'upper', receives: true },
    { kind: 'block', poly: [[53.1, 8.05], [53.1, 8.5], [55.6, 8.88], [55.7, 8.05]], z0: 42, z: 42.6, colour: 'steel' },
    { kind: 'jib', from: [72.3, 7.4], to: [72.3, 14], z: 41, width: 0.3 },

    // The guns: a 12 cm at each sponson aft and forward, and the twin 25 mm between.
    ...heavyGun(19.25, 8.05),
    ...heavyGun(32.9, 8.05),
    ...heavyGun(84.55, 6.1),
    ...lightGun(46.25),
    ...lightGun(59.35),
    ...lightGun(64.4),

    // The flight deck: the steel rounddown with its corners cut off and a wing each side, and the deck itself.
    { kind: 'block', half: [[0, 0], [0, 4.6], [3.7, 7.25], [7.3, 7.25], [7.3, 0]], z0: 42.5, z: 45.4, colour: 'steel', receives: true },
    { kind: 'block', rect: [5.25, 7.95, 7.3, 11.05], z0: 42, z: 43.6, colour: 'steel', receives: true, mirror: true },
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 43, z: 46, half: [[7.15, 0], [7.15, 7.25], [30, 7.12], [60, 7.05], [69, 7.02], [76, 6.35], [82.5, 5.6], [89.6, 4.72], [89.6, 0]] },
    { kind: 'lift', on: 'flight', x: 14.55, y: 0, length: 6.85, width: 7.1 },
    { kind: 'lift', on: 'flight', x: 73.1, y: 0, length: 6.85, width: 7.1 },
    { kind: 'stripes', on: 'flight', from: 7.2, to: 89.5, y: [0] },
    { kind: 'stripes', on: 'flight', from: 7.6, to: 69.4, y: [-5.55, 5.55] },
    { kind: 'ring', on: 'flight', circle: [24.2, 0, 2.95] },
  ],
}
