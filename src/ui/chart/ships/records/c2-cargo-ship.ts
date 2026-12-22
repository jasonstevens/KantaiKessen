import type { Part, ShipRecord } from '../record.ts'
import { mooringBitts, derricks, cargoHatch, kingPosts, mast, posts, skylight, vents, winches } from './cargo.ts'
import { coveredBoat } from './fittings.ts'

/** The main deck, the poop, the forecastle and the decks of the bridge house, in feet above the waterline. */
const [DECK, POOP, FORECASTLE, BOATS, BRIDGE, NAVIGATING, FLYING] = [17, 22, 26, 24, 32, 40, 48]

/** A .50 calibre machine gun on its pedestal, and the same to port. */
const machineGun = (x: number, y: number, deck: number, dir: number): Part => ({ kind: 'gun', x, y, r: 0.16, dir, length: 1, z: deck + 4.5, mirror: true })

/** The house a pair of king posts stands on, with the resistors for the winches either side of it. */
const mastHouse = (x0: number, x1: number): Part[] => [
  { kind: 'block', rect: [x0 - 0.3, x1 + 0.3, -1.5, 1.5], z0: DECK, z: DECK + 4, colour: 'upper' },
  { kind: 'block', rect: [x0, x1, -2.75, 2.75], z0: DECK, z: 26.5, colour: 'upper' },
]

/**
 * The C2 cargo ship of the US Maritime Commission's programme, from the US Navy's booklet of general plans of USS
 * Alchiba (AK-23; `art/plans/README.md`), built as the Mormacdove, 459 feet long and 63 broad, five hatches and the
 * house amidships. One sheet gives the main deck, the other the four decks of the house and the inboard profile, laid
 * together at their frames for the plan her picture is traced from; heights are the profile's, above her load draught
 * of 25 feet 10 1/2 inches.
 *
 * She is as the Navy planned her in June 1941, with .50 calibre machine guns and no larger gun drawn. Left out: the
 * paravanes, the oil hose davits, the accommodation ladder, boat davits, chocks, rails and rigging.
 */
export const c2CargoShip: ShipRecord = {
  name: 'C2 cargo ship',
  asOf: 'USS Alchiba, 1941',
  planLengthFt: 459.1,
  hull: [[0, 0], [0.08, 0.5], [0.3, 0.95], [0.7, 1.47], [1.2, 1.95], [2, 2.46], [3, 2.9], [4, 3.24], [5, 3.52], [6.5, 3.84], [8, 4.09], [10, 4.41], [12, 4.77], [14, 5.12], [17, 5.58], [20, 5.97], [23, 6.29], [26, 6.52], [29, 6.67], [32, 6.76], [36, 6.83], [40, 6.86], [55, 6.86], [62, 6.86], [66, 6.85], [69, 6.83], [72, 6.77], [75, 6.63], [78, 6.4], [81, 6.07], [84, 5.62], [86, 5.24], [87.5, 4.95], [89.3, 4.67], [91, 4.31], [92, 4.07], [93.5, 3.61], [95, 3.07], [96, 2.65], [97, 2.18], [98, 1.62], [98.7, 1.18], [99.3, 0.77], [99.7, 0.46], [99.93, 0.2], [100, 0]],
  hullZ: 16,
  parts: [
    { kind: 'deck', id: 'main', surface: 'steel', z0: 16, z: DECK, hull: { from: 7, to: 90, inset: 0.14 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 16, z: POOP, hull: { from: 0, to: 8.4, inset: 0.14 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 16, z: FORECASTLE, hull: { from: 89.3, to: 100, inset: 0.18 } },
    // The poop: capstan, bitts, the ventilators and the trunk at its break.
    { kind: 'block', circle: [2.75, 0, 0.36], z0: POOP, z: POOP + 3.4, colour: 'upperLight' },
    ...mooringBitts([[6.3, 2.5]], POOP, 0.5),
    ...vents([[4.35, 2.45]], POOP, 11),
    { kind: 'block', rect: [7.35, 8.4, -0.55, 0.55], z0: POOP, z: 29, colour: 'upper' },
    { kind: 'block', rect: [9.05, 10.05, -2.25, 2.25], z0: DECK, z: DECK + 4, colour: 'upper' },
    { kind: 'block', circle: [9.55, -0.7, 0.24], z0: DECK + 4, z: DECK + 5.5, colour: 'upperLight' },
    ...vents([[10.4, 1.5]], DECK, 8),
    // The after hatches, the king posts between them and their derricks lowered over them.
    ...cargoHatch(12.75, 19.4, 2.32, DECK, 3.5),
    ...mastHouse(22.15, 23.25),
    ...kingPosts(22.7, 2.5, DECK, 65),
    mast(22.4, 91, 65),
    ...winches(20.4, [1.4], DECK),
    ...winches(24.85, [1.4], DECK),
    ...derricks(22, 13.4, 2.35, 1.2, 28),
    { kind: 'block', rect: [25.95, 26.85, -2.3, 2.3], z0: DECK, z: DECK + 3.5, colour: 'steel' },
    { kind: 'block', rect: [25.95, 26.4, 0.75, 2.3], z0: DECK + 3.5, z: 25, colour: 'upper', mirror: true },
    ...cargoHatch(26.85, 31.4, 2.32, DECK, 3.5),
    coveredBoat(23.65, 29.35, -5.2, 0.84 * 2, DECK + 1, DECK + 6, { sharp: true }),
    ...posts([[31.4, 5.35]], DECK, 53, 0.28),
    ...winches(31.05, [3.7], DECK),
    ...derricks(31.2, 27.4, 5.25, 1.2, 27),
    ...mooringBitts([[12.3, 4.25]], DECK, 0.5),
    // The house: the boat deck out to her sides, then the bridge, navigating and flying bridge decks, each on its house.
    { kind: 'block', half: [[31.6, 0], [31.6, 6.6], [35, 6.72], [40, 6.78], [49.15, 6.78], [49.15, 0]], z0: DECK, z: BOATS, colour: 'steel', receives: true },
    coveredBoat(32.65, 38.75, 5.82, 1.78, BOATS + 1.5, BOATS + 6.5, { sharp: true, mirror: true }),
    { kind: 'block', rect: [32.4, 38.4, -4.1, 4.1], z0: BOATS, z: BRIDGE - 1, colour: 'upper' },
    { kind: 'block', rect: [40.6, 47.3, -5.95, 5.95], z0: BOATS, z: BRIDGE - 1, colour: 'upper' },
    { kind: 'block', half: [[32.2, 0], [32.2, 4], [32.4, 4.22], [38.75, 4.22], [38.75, 4.85], [40.85, 4.85], [40.85, 5.85], [41.05, 6.02], [47.5, 6.02], [47.5, 0]], z0: BRIDGE - 1, z: BRIDGE, colour: 'steel', receives: true },
    ...vents([[35.15, 4.05]], BRIDGE, 9),
    { kind: 'block', rect: [47.4, 48.55, -0.55, 0.55], z0: BOATS, z: 30, colour: 'upper' },
    ...winches(48.3, [3.25], BOATS),
    ...posts([[47.1, 4.05]], BRIDGE, 62, 0.3),
    ...derricks(47.6, 51.9, 3.95, 1.2, 40),
    { kind: 'block', rect: [33, 40.9, -3.42, 3.42], z0: BRIDGE, z: NAVIGATING - 1, colour: 'upper' },
    { kind: 'block', rect: [41.45, 47.4, -5.9, 5.9], z0: BRIDGE, z: NAVIGATING - 1, colour: 'upper' },
    { kind: 'block', half: [[33, 0], [33, 3.3], [33.2, 3.5], [39.55, 3.5], [40.9, 4.2], [40.9, 5.82], [41.15, 6.05], [46.35, 6.05], [46.35, 6.95], [47.5, 6.95], [47.5, 0]], z0: NAVIGATING - 1, z: NAVIGATING, colour: 'steel', receives: true },
    { kind: 'block', capsule: [42.1, 44.35, 4.9, 5.95], z0: NAVIGATING, z: NAVIGATING + 2.6, colour: 'boat', mirror: true },
    { kind: 'block', capsule: [42.4, 44.05, 5.15, 5.7], z0: NAVIGATING + 2.6, z: NAVIGATING + 2.9, colour: 'deck', mirror: true },
    // The machinery casing with its skylight and the funnel, and the machine guns abaft it with their ammunition boxes.
    machineGun(33.95, 2.55, NAVIGATING, 150),
    { kind: 'block', rect: [33.2, 34.25, 0.98, 1.36], z0: NAVIGATING, z: NAVIGATING + 2.5, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [35.55, 40.85, -1.88, 1.88], z0: NAVIGATING, z: 44, colour: 'upper', receives: true },
    ...skylight(39.05, 40.7, 1.7, 44, 2),
    { kind: 'funnel', oval: [34.85, 38.6, -1.42, 1.42], z: 65, blackTop: true },
    { kind: 'block', circle: [39.65, -2.72, 0.4], z0: NAVIGATING, z: NAVIGATING + 7, colour: 'upperLight' },
    { kind: 'block', circle: [37, 2.6, 0.4], z0: NAVIGATING, z: NAVIGATING + 7, colour: 'upperLight' },
    // The captain's quarters and the wheelhouse, with the flying bridge over them and its wings.
    { kind: 'block', rect: [41, 45.4, -3.25, 3.25], z0: NAVIGATING, z: FLYING, colour: 'upper', receives: true },
    { kind: 'block', half: [[45.2, 0], [45.2, 2.6], [46.35, 2.6], [46.35, 7], [47.55, 7], [47.55, 0]], z0: FLYING - 1, z: FLYING + 3.5, colour: 'upper', wall: 0.13, receives: true },
    { kind: 'block', rect: [45.4, 47.45, -2.5, 2.5], z0: NAVIGATING, z: FLYING, colour: 'upper' },
    machineGun(41.75, 2.32, FLYING, 120),
    { kind: 'block', rect: [41.4, 42.25, -1, 1], z0: FLYING, z: FLYING + 4, colour: 'upperLight' },
    { kind: 'searchlight', x: 43.25, y: 0, r: 0.42, z: 57 },
    { kind: 'block', circle: [46.15, 0, 0.2], z0: FLYING + 3.5, z: FLYING + 5, colour: 'upperLight' },
    // The forward hatches, king posts, winches and derricks.
    ...cargoHatch(49.95, 60.85, 2.3, DECK, 3.5),
    ...winches(61.75, [1.35], DECK),
    ...mastHouse(63.45, 64.6),
    ...kingPosts(64, 2.5, DECK, 65),
    mast(63.85, 90, 65),
    ...winches(66.35, [1.35], DECK),
    ...derricks(63.3, 55, 2.35, 1.2, 28),
    ...derricks(64.8, 70.5, 2.35, 1.2, 28),
    ...cargoHatch(67.2, 73.9, 2.3, DECK, 3.5),
    ...winches(74.85, [1.35], DECK),
    ...mastHouse(76.5, 77.55),
    ...kingPosts(77.05, 2.5, DECK, 64),
    ...winches(79.4, [1.35], DECK),
    ...cargoHatch(80.4, 86.95, 2.3, DECK, 3.5),
    ...derricks(77.8, 86, 2.35, 1.2, 28),
    ...winches(88.35, [1.4], DECK),
    ...posts([[89.6, 1.9]], DECK, 62, 0.28),
    ...mooringBitts([[50.15, 5.65], [88.2, 3.95]], DECK, 0.5),
    // The forecastle: the breakwater across its after end, the windlass and its cables, and the fore hatch.
    { kind: 'block', poly: [[89.4, 4.5], [89.65, 4.5], [90.75, 1.35], [90.5, 1.35]], z0: FORECASTLE, z: FORECASTLE + 3.5, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [90.5, 90.72, -1.35, 1.35], z0: FORECASTLE, z: FORECASTLE + 3.5, colour: 'upperLight' },
    { kind: 'block', rect: [91.4, 92.9, -1, 1], z0: FORECASTLE, z: FORECASTLE + 3, colour: 'upper' },
    { kind: 'block', rect: [91.55, 91.95, -1.35, 1.35], z0: FORECASTLE + 3, z: FORECASTLE + 4.6, colour: 'upperLight' },
    { kind: 'chain', on: 'forecastle', points: [[92.9, 0.36], [95.4, 0.36]] },
    { kind: 'chain', on: 'forecastle', points: [[92.9, -0.36], [95.4, -0.36]] },
    { kind: 'block', circle: [95.65, 0.38, 0.32], z0: FORECASTLE, z: FORECASTLE + 1.4, colour: 'upperLight', mirror: true },
    ...cargoHatch(96.4, 97.35, 0.45, FORECASTLE, 2),
  ],
}
