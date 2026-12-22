import type { Part, ShipRecord } from '../record.ts'
import { mooringBitts, derricks, cargoHatch, mast, skylight, vents, winches } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** The poop, the well decks, the boat deck, the bridge, the gun platform over it and the forecastle, in feet above the waterline. */
const [POOP, WELL, BOATS, BRIDGE, TOP, FORECASTLE] = [18, 7, 22, 30, 40, 20]

/** A 5-inch gun on an open mounting: its base plate, its cradle and breech, and the barrel out over the platform's edge. */
const fiveInch = (x: number, dir: 0 | 180, z0: number): Part[] => {
  const ahead = dir ? -1 : 1
  return [
    { kind: 'block', rect: [x - 0.6, x + 0.6, -0.62, 0.62], z0, z: z0 + 0.8, colour: 'upperLight' },
    { kind: 'block', rect: [Math.min(x, x - ahead * 1.9), Math.max(x, x - ahead * 1.9), -0.2, 0.2], z0: z0 + 3, z: z0 + 5, colour: 'upper' },
    { kind: 'gun', x, y: 0, r: 0.42, dir, length: 3.4, z: z0 + 5 },
  ]
}

/** A 3-inch gun and its fellow to port, on the wooden deck. */
const threeInch = (x: number, y: number, dir: number): Part => ({ kind: 'gun', x, y, r: 0.48, dir, length: 2.1, z: BOATS + 6, mirror: true })

/** A light machine gun on its pedestal and its fellow to port. */
const light = (x: number, y: number, z0: number, dir: number): Part => ({ kind: 'gun', x, y, r: 0.22, dir, length: 1.05, z: z0 + 5, mirror: true })

/** The house a mast stands on between its hatches, with the bitts and ventilators beside it. */
const mastHouse = (x: number): Part[] => [
  { kind: 'block', rect: [x - 0.75, x + 0.75, -1.6, 1.6], z0: WELL, z: WELL + 7, colour: 'upper' },
  { kind: 'block', rect: [x - 0.95, x + 0.95, -0.62, 0.62], z0: WELL + 7, z: WELL + 7.8, colour: 'upperLight' },
  ...vents([[x + 0.3, 2.6]], WELL, 9),
]

/** A motor launch in the well: square-sterned, with the decking over her fore end. */
const launch = (x0: number, x1: number, y: number, width: number): Part[] => [
  coveredBoat(x0, x1, y, width, WELL + 1, WELL + 6),
  { kind: 'block', rect: [x0 + (x1 - x0) * 0.32, x0 + (x1 - x0) * 0.6, y - width * 0.36, y + width * 0.36], z0: WELL + 6, z: WELL + 8, colour: 'upper' },
]

/**
 * The American freighter of the First World War's building, from the US Navy's booklet of general plans of USS Regulus
 * (AK-14; `art/plans/README.md`), a ship of the Emergency Fleet Corporation's design 1046, launched at Wilmington,
 * Delaware, in 1920: 391 feet 9 inches long and 52 feet 2 inches broad, with a poop, a bridge house and a forecastle
 * standing above two wells of two hatches each. (The Hog Island ships the class is named for were a like size, without
 * the raised ends; no plan of one was found.) Her decks have drawings of their own, laid together at their frames for
 * the plan her picture is traced from; heights are the outboard profile's.
 *
 * She carries her Navy arms as corrected to March 1942: a 5-inch at each end, four 3-inch, six 20 mm and two .50
 * calibre; the plan of the after platform calls its gun a 3-inch, the profile a 5-inch, and it is drawn the size of
 * the forward one. A freighter in the merchant service had fewer. Left out: the rafts on the poop, the pipe and chain
 * guards, ladders, rails and rigging.
 */
export const hogIslander: ShipRecord = {
  name: 'American freighter',
  asOf: 'USS Regulus, March 1942',
  planLengthFt: 391.75,
  hull: [[0, 0], [0.03, 0.62], [0.1, 1.2], [0.25, 1.82], [0.5, 2.42], [1, 3.2], [1.6, 3.87], [2.3, 4.42], [3.2, 4.91], [4.5, 5.36], [6, 5.68], [8, 5.94], [10, 6.12], [12, 6.26], [14, 6.38], [17, 6.51], [20, 6.58], [23, 6.62], [26, 6.65], [30, 6.66], [48, 6.66], [66, 6.66], [70, 6.64], [73, 6.59], [76, 6.48], [79, 6.31], [82, 6.06], [84, 5.86], [86, 5.65], [88, 5.42], [90, 5.17], [92, 4.85], [93.5, 4.5], [95, 3.95], [96.5, 3.18], [98, 2.1], [99, 1.22], [99.5, 0.72], [99.85, 0.32], [100, 0]],
  hullZ: 6.5,
  parts: [
    { kind: 'deck', id: 'wells', surface: 'steel', z0: 6, z: WELL, hull: { from: 13, to: 91, inset: 0.14 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 6, z: POOP, hull: { from: 0, to: 14.05, inset: 0.14 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 6, z: FORECASTLE, hull: { from: 90.3, to: 100, inset: 0.16 } },
    // The poop: the steering gear in its house, and the 5-inch gun on its round platform with the tower of the 20 mm guns before it.
    { kind: 'block', rect: [1.45, 3.4, -0.62, 0.62], z0: POOP, z: POOP + 4, colour: 'upper' },
    ...vents([[2.55, 3.45]], POOP, 6),
    ...mooringBitts([[4.5, 3.35], [12.45, 3.95]], POOP, 0.6),
    { kind: 'block', half: [[3.36, 0], ...curve([[3.4, 0.6], [4.35, 2.38], [6.7, 3.36], [9.05, 2.4]]), [9.05, 1.72], [12.6, 1.72], [12.6, 0]], z0: 24, z: 30, colour: 'upper', wall: 0.14, receives: true },
    ...fiveInch(6.72, 180, 27),
    { kind: 'block', half: [[9.72, 0], [9.72, 1.7], ...curve([[9.75, 1.9], [10.2, 2.75], [11.15, 3.08], [12.1, 2.75], [12.5, 1.9]]), [12.52, 1.7], [12.52, 0]], z0: POOP, z: 39, colour: 'upper', wall: 0.14, receives: true },
    light(11.1, 1.6, 36, 120),
    { kind: 'block', rect: [12.95, 13.75, -0.75, 0.75], z0: POOP, z: POOP + 4.5, colour: 'upperLight' },
    // The after well: hatches 4 and 3 with the mainmast and its winches between them, launches at the sides.
    ...cargoHatch(15.3, 23.8, 2.95, WELL),
    ...winches(25.15, [1.28], WELL),
    ...mastHouse(27.05),
    mast(27, 78, 57),
    ...winches(28.75, [1.28], WELL),
    ...cargoHatch(30, 38.9, 2.95, WELL),
    ...derricks(26.2, 14.6, 1.35, 2.75, 19),
    ...derricks(27.9, 39.4, 1.35, 5.1, 21),
    { kind: 'block', rect: [24.75, 27.3, 3.2, 3.95], z0: WELL, z: WELL + 5, colour: 'upper', mirror: true },
    ...launch(17.7, 25.1, 4.9, 2.2),
    ...launch(29.25, 36.9, 5, 2.25),
    ...launch(29.25, 35.9, -5.02, 1.9),
    ...mooringBitts([[37.4, 5.7]], WELL, 0.45),
    // The bridge house: its sides, the wooden boat deck, and two 3-inch guns at its after corners behind a splinter screen.
    { kind: 'block', rect: [39.9, 64.6, -6.42, 6.42], z0: WELL, z: BOATS - 1, colour: 'steel' },
    { kind: 'deck', id: 'boats', surface: 'planking', z0: BOATS - 1, z: BOATS, half: [[39.9, 0], [39.9, 6.42], [64.6, 6.42], [64.6, 0]] },
    ...[[40.2, 43.4], [44, 47]].map(([a, b]): Part => ({ kind: 'block', rect: [a!, b!, 6.5, 6.85], z0: 12, z: 20, colour: 'boat', mirror: true })),
    { kind: 'block', poly: [[40.05, 2.55], [41.4, 2.6], ...curve([[41.6, 2.62], [42.6, 2.95], [43.5, 3.7], [44.1, 4.7]]), [44.1, 6.3], [43.95, 6.3], [43.95, 4.75], ...curve([[43.4, 3.82], [42.5, 3.1], [41.6, 2.76]]), [40.05, 2.7]], z0: BOATS, z: BOATS + 4, colour: 'upper', mirror: true },
    threeInch(42.1, 4.45, 180),
    { kind: 'block', rect: [40.05, 41.3, 1.75, 2.5], z0: BOATS, z: BOATS + 3, colour: 'upperLight', mirror: true },
    { kind: 'block', poly: [[43.3, 3.6], [44.15, 2.95], [44.95, 3.95], [44.1, 4.6]], z0: BOATS, z: BOATS + 3, colour: 'upperLight', mirror: true },
    // The machinery casing with its skylight, ventilators and funnel, the .50 calibre guns on a platform across it.
    { kind: 'block', rect: [43.1, 54.2, -1.95, 1.95], z0: BOATS, z: BOATS + 4, colour: 'upper', receives: true },
    ...skylight(43.75, 46.35, 0.95, BOATS + 4, 3),
    ...vents([[43.5, 1.55], [46.2, 1.55], [53.6, 1.45]], BOATS + 4, 5),
    { kind: 'block', circle: [42.75, 1.85, 0.2], z0: BOATS, z: BOATS + 9, colour: 'upperLight' },
    { kind: 'block', half: [[46.7, 0], [46.7, 1.75], ...curve([[46.75, 2.2], [47.3, 2.9], [48.1, 3.15], [48.9, 2.9], [49.5, 2.2]]), [49.55, 1.75], [49.55, 0]], z0: 29, z: 33.5, colour: 'upper', wall: 0.14, receives: true },
    light(48.15, 1.65, 30, 60),
    { kind: 'funnel', circle: [51.75, 0, 0.82], z: 51, blackTop: true },
    { kind: 'block', capsule: [50.95, 52.6, 1.35, 1.75], z0: BOATS + 4, z: BOATS + 5.5, colour: 'upperLight', mirror: true },
    coveredBoat(46.7, 53.4, 5.85, 1.85, BOATS + 1.5, BOATS + 6, { sharp: true }),
    // Two more 3-inch guns amidships, each in a screen that stands out over her side.
    { kind: 'block', poly: [[54.35, 7.05], [54.35, 5.1], ...curve([[54.6, 4.3], [55.4, 3.4], [56.4, 3.18], [57.4, 3.4], [58.2, 4.3]]), [58.45, 5.1], [58.45, 7.05]], z0: BOATS, z: BOATS + 4, colour: 'upper', wall: 0.14, receives: true, mirror: true },
    threeInch(56.4, 5.62, 0),
    // The captain's house, the bridge from side to side of her, the pilot house, and the 20 mm guns on the platform over it.
    { kind: 'block', rect: [57.55, 64.4, -2.85, 2.85], z0: BOATS, z: BRIDGE - 1, colour: 'upper' },
    { kind: 'block', half: [[57.1, 0], [57.1, 3.05], [63.3, 3.05], [63.3, 6.3], [64.65, 6.3], [64.65, 0]], z0: BRIDGE - 1, z: BRIDGE, colour: 'steel', receives: true },
    { kind: 'block', rect: [63.3, 64.65, 3.05, 6.3], z0: BRIDGE, z: BRIDGE + 3.5, colour: 'upper', wall: 0.14, receives: true, mirror: true },
    { kind: 'block', rect: [57.55, 58.1, -1.95, -0.75], z0: BRIDGE, z: BRIDGE + 6, colour: 'upperLight' },
    { kind: 'block', rect: [59.5, 63.4, -2.05, 2.05], z0: BRIDGE, z: TOP - 1, colour: 'upper' },
    { kind: 'block', poly: curve([[59.45, -1.15], [58.75, -0.95], [58.2, 0], [58.75, 0.95], [59.45, 1.15]]), z0: TOP - 1, z: TOP + 0.5, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 58.75, y: 0, r: 0.42, z: TOP + 4 },
    { kind: 'block', half: [[59.35, 0], [59.35, 3.8], ...curve([[59.4, 4.15], [59.75, 4.75], [60.5, 5.02]]), ...curve([[64.6, 5.02], [65.3, 4.75], [65.75, 4.1], [65.75, 3.1], [65.2, 2.4]]), [65.2, 0]], z0: TOP - 1, z: TOP + 4, colour: 'upper', wall: 0.14, receives: true },
    light(60.85, 3.55, TOP + 1, 150),
    light(64.25, 3.5, TOP + 1, 35),
    { kind: 'block', rect: [60.1, 61, -0.55, 0.55], z0: TOP, z: TOP + 6, colour: 'upperLight' },
    { kind: 'block', circle: [64.75, 0, 0.32], z0: TOP, z: TOP + 6, colour: 'upperLight' },
    // The forward well: hatches 2 and 1, the foremast and its winches, and a raft at either side.
    ...mooringBitts([[68.5, 5.6], [87.2, 4.1]], WELL, 0.45),
    ...cargoHatch(65.9, 73.9, 2.9, WELL),
    ...winches(75.2, [1.35], WELL),
    ...mastHouse(77.3),
    mast(77.25, 79, 57),
    ...winches(79.05, [1.35], WELL),
    ...cargoHatch(80.5, 88.05, 2.9, WELL),
    ...derricks(76.5, 66.2, 1.4, 3.2, 19),
    ...derricks(78.1, 88.9, 1.4, 3.2, 19),
    { kind: 'block', capsule: [76, 78.6, 5.2, 5.95], z0: WELL + 1, z: WELL + 9, colour: 'boat', mirror: true },
    { kind: 'block', capsule: [76.4, 78.2, 5.45, 5.7], z0: WELL + 9, z: WELL + 9.4, colour: 'deck', mirror: true },
    // The forecastle and the 5-inch gun's platform over its after end.
    { kind: 'block', half: [[88.2, 0], [88.2, 3.15], [92.8, 3.22], ...curve([[93, 3.22], [94.2, 2.92], [95.25, 2.35]]), [94.3, 1.18], [94.3, 0]], z0: 26, z: 30.5, colour: 'upper', wall: 0.14, receives: true },
    ...fiveInch(92.55, 0, 27.5),
    { kind: 'block', rect: [88.4, 89.2, -2, -1], z0: 27, z: 30, colour: 'upperLight' },
    ...mooringBitts([[93.4, 3.75], [96, 2.3]], FORECASTLE, 0.5),
    { kind: 'block', capsule: [96.3, 97.9, 0.45, 0.85], z0: FORECASTLE, z: FORECASTLE + 1, colour: 'upperLight', mirror: true },
    ...vents([[98.7, 0]], FORECASTLE, 5),
  ],
}
