import type { Part, ShipRecord } from '../record.ts'
import { cargoHatch, skylight, vents } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** The shelter, after, forward and boat decks, the tops of the houses, and the top of the officers' house, in feet above the waterline. */
const [SHELTER, AFTER, FORWARD, BOATS, HOUSES, OFFICERS] = [21, 29, 34, 36, 44, 56]

/** One of her three funnels standing in its casing: the casing from x to x, and the funnel's middle. */
const funnel = (x0: number, x1: number, x: number): Part[] => [
  { kind: 'block', rect: [x0, x1, -1.38, 1.38], z0: HOUSES, z: HOUSES + 3.5, colour: 'upper', receives: true },
  { kind: 'funnel', oval: [x - 1.42, x + 1.42, -1, 1], z: 98, blackTop: true },
]

/** An electric crane on its pillar with its jib lowered inboard, and the same to port. */
const crane = (x: number, y: number, to: [number, number], deck: number): Part[] => [
  { kind: 'block', circle: [x, y, 0.5], z0: deck, z: deck + 9, colour: 'upper', mirror: true },
  { kind: 'jib', from: [x, y], to, z: deck + 13, width: 0.24, light: true },
  { kind: 'jib', from: [x, -y], to: [to[0], -to[1]], z: deck + 13, width: 0.24, light: true },
]

/** Her lifeboats in their davits along the boat deck, stern to bow. */
const LIFEBOATS: readonly (readonly [number, number])[] = [[23.4, 28.1], [29.2, 34], [35.2, 40], [41.2, 46], [47.2, 51.9], [53.2, 58], [59, 63.8], [64.4, 69.1], [70.2, 74.9]]

/**
 * The British troopship, as Empress of Asia and Empress of Russia: Pacific liners taken up as transports, Empress of
 * Asia sunk off Singapore in February 1942. From the Fairfield company's general arrangement of October 1912
 * (`art/plans/README.md`): 588 feet long over her shelter deck and 68 broad, three funnels and a cruiser stern. The
 * sheet draws each deck apart, one under another at the same stations, and they are laid together there for the plan
 * her picture is traced from. The sheet marks no waterline: heights are its side view's above a draught of 29 feet,
 * which is judged, and so are her planked decks, which it doesn't mark either.
 *
 * She is as built. Any guns and rafts she was given as a transport are on no plan found, so none are drawn. Left out:
 * davits, awnings, ladders, rails and rigging.
 */
export const britishTroopship: ShipRecord = {
  name: 'British troopship',
  asOf: 'Empress of Asia, as built',
  planLengthFt: 588,
  hull: [[0, 0], [0.04, 0.45], [0.2, 1.02], [0.5, 1.45], [1, 1.89], [1.6, 2.27], [2.3, 2.62], [3.2, 2.98], [4.5, 3.39], [6, 3.76], [8, 4.13], [10, 4.41], [12, 4.63], [14, 4.82], [17, 5.07], [20, 5.28], [23, 5.45], [26, 5.57], [30, 5.67], [35, 5.73], [42, 5.75], [55, 5.75], [62, 5.73], [66, 5.68], [70, 5.59], [73, 5.49], [76, 5.37], [79, 5.23], [82, 5.06], [84, 4.93], [86, 4.75], [88, 4.51], [90, 4.19], [92, 3.77], [93.5, 3.35], [95, 2.83], [96.5, 2.19], [98, 1.4], [99, 0.78], [99.6, 0.36], [100, 0]],
  hullZ: 20,
  parts: [
    { kind: 'deck', id: 'shelter', surface: 'planking', z0: 19, z: SHELTER, hull: { from: 0, to: 6, inset: 0.12 } },
    { kind: 'deck', id: 'forward', surface: 'planking', z0: 19, z: FORWARD, hull: { from: 76, to: 100, inset: 0.12 } },
    { kind: 'deck', id: 'after', surface: 'planking', z0: 19, z: AFTER, half: [...curve([[2.75, 0], [2.95, 1.4], [3.75, 2.98]]), [5, 3.4], [8, 4.02], [10, 4.3], [12, 4.52], [14, 4.71], [17, 4.96], [21, 5.22], [21, 0]] },
    { kind: 'block', circle: [2.35, 0, 0.3], z0: SHELTER, z: SHELTER + 3.5, colour: 'upperLight' },
    // Over the stern: the docking bridge, five boats, the companion and hatches 5 to 3 between four cranes.
    { kind: 'block', capsule: [3.85, 4.5, -3.15, 3.15], z0: AFTER + 7, z: AFTER + 9, colour: 'upper' },
    coveredBoat(5.2, 9.9, 3.72, 1.2, AFTER + 2, AFTER + 7, { sharp: true, mirror: true }),
    coveredBoat(5.2, 10.2, 1.98, 1.55, AFTER + 2, AFTER + 7, { sharp: true, mirror: true }),
    coveredBoat(5.9, 9.6, 0, 1.5, AFTER + 6, AFTER + 12, { sharp: true }),
    { kind: 'block', rect: [9.7, 11, -0.85, 0.85], z0: AFTER, z: AFTER + 8, colour: 'upper' },
    ...cargoHatch(11.9, 14, 1.12, AFTER),
    ...cargoHatch(16.45, 19.4, 1.15, AFTER),
    ...crane(10.8, 2.55, [13.8, 1.75], AFTER),
    ...crane(18.4, 3.32, [15.5, 2.05], AFTER),
    // The boat deck from side to side of her, with nine lifeboats a side.
    { kind: 'deck', id: 'boats', surface: 'planking', z0: 19, z: BOATS, half: [...curve([[19.45, 0], [19.6, 2.2], [20.15, 4.7]]), [20.4, 5.35], [23.4, 5.5], [30, 5.72], [42, 5.8], [62, 5.78], [70, 5.62], [77.9, 5.42], ...curve([[78.3, 4.9], [78.95, 3], [79.5, 0]])] },
    ...LIFEBOATS.map(([x0, x1]) => coveredBoat(x0, x1, 5.75, 1.4, BOATS + 1, BOATS + 6, { sharp: true, mirror: true })),
    { kind: 'mast', x: 21.6, y: 0, legs: [], z: 160, platform: 0.3, platformZ: 110 },
    // The long house on the boat deck, wider where the officers live and carried out to her sides at the bridge.
    { kind: 'block', half: [[22.05, 0], [22.05, 3.8], [69.05, 3.8], [69.05, 4.85], [75.4, 4.85], [75.4, 0]], z0: BOATS, z: HOUSES, colour: 'steel', receives: true },
    { kind: 'block', half: [[75, 0], [75, 4.85], [75.4, 4.85], [75.4, 6], [76.8, 6], ...curve([[77.35, 5], [78.1, 3], [78.6, 0]])], z0: BOATS, z: HOUSES, colour: 'steel', receives: true },
    // Its top: the smoking room's dome, the engine room skylight, the funnels, gymnasium, wireless office and lounge.
    { kind: 'block', rect: [24.65, 31.8, -2.18, 2.18], z0: HOUSES, z: HOUSES + 5, colour: 'upper', receives: true },
    { kind: 'block', rect: [25.3, 31.15, -1.55, 1.55], z0: HOUSES + 5, z: HOUSES + 6.5, colour: 'upperLight' },
    { kind: 'block', rect: [27.6, 28.9, 2.18, 2.85], z0: HOUSES, z: HOUSES + 2, colour: 'upper', mirror: true },
    ...skylight(32.75, 35.05, 1.3, HOUSES, 3),
    ...vents([[24.3, 3.35], [32.25, 1], [35.35, 1], [37.95, 1.72], [44.05, 2.65], [50.5, 1.75], [57.2, 2.85], [63.6, 1.75]], HOUSES, 13),
    ...funnel(37.25, 42.3, 40.2),
    ...skylight(42.85, 44.05, 0.55, HOUSES, 2),
    { kind: 'block', rect: [45.5, 48.25, -2.45, 2.45], z0: HOUSES, z: HOUSES + 8, colour: 'upper' },
    { kind: 'block', rect: [48.25, 50.05, -1.38, 1.38], z0: HOUSES, z: HOUSES + 6, colour: 'upper' },
    ...funnel(50.05, 55.5, 53.1),
    { kind: 'block', rect: [53.1, 55.5, -2.9, -1.38], z0: HOUSES, z: HOUSES + 7, colour: 'upper' },
    { kind: 'block', rect: [53.9, 55.5, 1.38, 2.9], z0: HOUSES, z: HOUSES + 7, colour: 'upper' },
    { kind: 'block', rect: [55.5, 62.7, -2.4, 2.4], z0: HOUSES, z: HOUSES + 5, colour: 'upper', receives: true },
    { kind: 'block', rect: [56.2, 62.05, -1.75, 1.75], z0: HOUSES + 5, z: HOUSES + 6.5, colour: 'upperLight' },
    ...funnel(63.2, 68.05, 66),
    // The officers' house and wheelhouse, and the bridge over them with its wings.
    { kind: 'block', rect: [68.25, 77.6, -3.2, 3.2], z0: HOUSES, z: OFFICERS - 1, colour: 'upper' },
    { kind: 'block', half: [[68.15, 0], [68.15, 3.35], [75.4, 3.35], [75.4, 6], [76.8, 6], ...curve([[77.35, 5], [78.1, 3], [78.6, 0]])], z0: OFFICERS - 1.5, z: OFFICERS, colour: 'steel', receives: true },
    { kind: 'block', poly: [...curve([[78.4, 0], [77.9, 3], [77.15, 5]]), [76.65, 5.86], [76.8, 6], ...curve([[77.35, 5], [78.1, 3], [78.6, 0]])], z0: OFFICERS, z: OFFICERS + 3.5, colour: 'upperLight', mirror: true },
    ...vents([[70.3, 2.8]], OFFICERS, 12),
    { kind: 'block', rect: [70.85, 73.5, -1.35, 1.35], z0: OFFICERS, z: OFFICERS + 3, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [75.6, 0, 0.26], z0: OFFICERS, z: OFFICERS + 5, colour: 'upperLight' },
    { kind: 'searchlight', x: 77.65, y: 0, r: 0.3, z: OFFICERS + 5 },
    // The fore deck: hatch 2 between its cranes, the steerage entrance with the foremast through it, hatch 1.
    ...cargoHatch(80, 82.2, 1.1, FORWARD),
    ...crane(83.1, 3.05, [80.3, 1.85], FORWARD),
    { kind: 'block', half: [[82.95, 0], [82.95, 2.38], [86.05, 2.38], ...curve([[86.1, 2.36], [86.7, 1.3], [86.95, 0]])], z0: FORWARD, z: FORWARD + 8, colour: 'upper', receives: true },
    { kind: 'block', poly: [[84.55, -0.95], [85.15, -1.45], [85.6, -0.95], [85, -0.45]], z0: FORWARD + 8, z: FORWARD + 11, colour: 'upperLight', mirror: true },
    { kind: 'mast', x: 84, y: 0, legs: [], z: 161, platform: 0.5, platformZ: 78 },
    { kind: 'block', poly: [[85.2, 4.55], [85.36, 4.6], [87.05, 2.35], [86.9, 2.25]], z0: FORWARD, z: FORWARD + 3.5, colour: 'upperLight', mirror: true },
    ...cargoHatch(87.45, 89.7, 1.05, FORWARD),
    { kind: 'block', rect: [90.5, 91.7, 0.6, 1.8], z0: FORWARD, z: FORWARD + 0.8, colour: 'steel', mirror: true },
    { kind: 'block', circle: [91.1, 1.2, 0.36], z0: FORWARD, z: FORWARD + 3.5, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'forward', points: [[91.5, 1], [96, 0.68]] },
    { kind: 'chain', on: 'forward', points: [[91.5, -1], [96, -0.68]] },
    { kind: 'block', capsule: [95.9, 97, 0.45, 0.95], z0: FORWARD, z: FORWARD + 1.2, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [94, 1.7, 0.3], z0: FORWARD, z: FORWARD + 3.4, colour: 'upperLight', mirror: true },
    { kind: 'jib', from: [94.4, 0], to: [97, 0], z: FORWARD + 8, width: 0.2, light: true },
  ],
}
