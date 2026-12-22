import type { Point, ShipRecord } from '../record.ts'
import { derricks, cargoHatch, kingPosts, mast, vents, winches, windlass } from './cargo.ts'
import { coveredBoat } from './fittings.ts'

/**
 * The plan's breadths brought to her own: it draws her 64 feet across in 445, an estimate from photographs, where the
 * 2A ships were 18.2 metres in 136.8 (Japanese Wikipedia, Arisan Maru, from Iwashige's book on the wartime ships).
 */
const NARROW = 0.896
const n = (y: number): number => Math.round(y * NARROW * 1000) / 1000
const across = (points: Point[]): Point[] => points.map(([x, y]): Point => [x, n(y)])

/**
 * The type 2A wartime standard cargo ship, from the plan and side view of the "Type A (Modified)" in Supplement 3 of
 * ONI 208-J, 1945 (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`, straight-sided at
 * bow and stern as these ships were built, for plates that needed no bending. Her four hatches, winches, derricks,
 * bridge, engine house, boats and the platforms for her guns are read off the plan over a grid of hundredths of her
 * length, and every height off the side view. The guns themselves the plan leaves off, and so does the record.
 */
export const standardCargoShip2A: ShipRecord = {
  name: 'Type 2A wartime standard cargo ship',
  asOf: 'as in the manual of 1945',
  planLengthFt: 449,
  hull: across([[0, 2.95], [2.5, 3.6], [5, 4.38], [8, 5.32], [10.5, 6.05], [13, 6.55], [16, 6.92], [20, 7.2], [25, 7.4], [30, 7.42], [73, 7.42], [77, 7.27], [80.5, 6.95], [84, 6.38], [86.6, 5.75], [90, 4.27], [95, 2.13], [100, 0]]),
  hullZ: 12,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 11, z: 14.5, hull: { from: 0, to: 87, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 12, z: 26, hull: { from: 86.7, to: 100, inset: 0.1 } },
    ...cargoHatch(29.3, 38, n(2.8), 14.5),
    ...cargoHatch(43.1, 53, n(2.8), 14.5),
    ...cargoHatch(63.3, 73, n(2.8), 14.5),
    ...cargoHatch(77.6, 85.1, n(2.8), 14.5),
    // The engine house aft: the boat deck to her sides, the casing and funnel at its fore end, the gun's round
    // platform on its after end, and two more platforms at her quarters.
    { kind: 'block', half: across([[10.7, 0], [10.7, 3.65], [16.2, 3.65], [16.2, 0]]), z0: 14.5, z: 22, colour: 'upper', receives: true },
    { kind: 'block', id: 'gunPlatform', circle: [10.8, 0, n(2.65)], z0: 20.5, z: 25.5, colour: 'upper', wall: 0.16, receives: true },
    { kind: 'block', id: 'boatDeck', half: across([[16.2, 0], [16.2, 6.85], [20, 7.1], [25, 7.3], [25, 2.35], [28.6, 2.35], [28.6, 0]]), z0: 14.5, z: 22, colour: 'upper', receives: true },
    { kind: 'block', id: 'engineCasing', half: across([[16.2, 0], [16.2, 4.3], [24.4, 4.3], [24.4, 1.75], [27.4, 1.75], [27.4, 0]]), z0: 22, z: 30, colour: 'upper', receives: true },
    { kind: 'funnel', circle: [26, 0, 1.2], z: 52, blackTop: true },
    { kind: 'block', rect: [17.4, 21.3, -n(1.3), n(1.3)], z0: 30, z: 32.2, colour: 'upperLight' },
    coveredBoat(17.1, 23.9, n(5.8), n(1.95), 22, 28.4, { sharp: true, mirror: true }),
    ...vents([[17.4, n(2.2)], [21.3, n(2.2)]], 30, 13),
    ...vents([[28.1, n(1.3)]], 22, 12),
    { kind: 'tub', x: 1.6, y: n(2.4), r: n(1.35), z0: 14, z: 18.5, mirror: true },
    // The bridge: its lower house, the block of cabins, and the navigating bridge from side to side.
    { kind: 'block', id: 'bridgeHouse', half: across([[54.7, 0], [54.7, 5.1], [59.4, 5.1], [59.4, 0]]), z0: 14.5, z: 22, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridgeMid', half: across([[55.6, 0], [55.6, 3.4], [60.9, 3.4], [60.9, 0]]), z0: 22, z: 38, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: across([[59.3, 0], [59.3, 7.38], [60.6, 7.38], [60.95, 5], [61.2, 2.4], [61.3, 0]]), z0: 33, z: 41, colour: 'upper', wall: 0.16, receives: true },
    { kind: 'block', rect: [55.9, 57.5, -n(1.25), n(1.25)], z0: 38, z: 44, colour: 'upperLight' },
    ...vents([[58.6, n(6.6)]], 14.5, 9),
    // Masts, king posts against the bridge, winches and derricks.
    mast(40.5, 77, 61),
    mast(75.4, 77, 61),
    ...vents([[40.7, n(1.7)], [75.6, n(1.7)]], 14.5, 9),
    ...kingPosts(54.3, n(3.55), 14.5, 55),
    ...kingPosts(61.6, n(3.6), 14.5, 55),
    ...winches(39, [n(1.7)], 14.5),
    ...winches(42.1, [n(1.7)], 14.5),
    ...winches(52.7, [n(3.85)], 14.5),
    ...winches(63, [n(3.85)], 14.5),
    ...winches(73.9, [n(1.7)], 15),
    ...winches(76.7, [n(1.7)], 15),
    ...derricks(40.1, 29, n(1.2), n(1.25), 24),
    ...derricks(40.9, 53.2, n(1.2), n(1.25), 24),
    ...derricks(75, 63.3, n(1.25), n(1.25), 26),
    ...derricks(75.8, 85.3, n(1.25), n(1.25), 28),
    ...derricks(54, 44.4, n(3.55), n(4.4), 29),
    ...derricks(61.9, 70.8, n(3.65), n(5), 29),
    ...windlass(91.2, 'forecastle', 26, [95.6, 1]),
    { kind: 'dots', on: 'forecastle', at: [[88.6, 3.7], [88.6, -3.7], [94, 1.8], [94, -1.8]], r: 0.2 },
    { kind: 'dots', on: 'upper', at: [[7, 3.6], [7, -3.6], [33, 6], [33, -6], [48, 6], [48, -6], [68, 6], [68, -6]], r: 0.2 },
  ],
}
