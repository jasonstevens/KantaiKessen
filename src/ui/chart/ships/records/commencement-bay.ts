import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Commencement Bay class of escort carrier, from the booklet of general plans of USS Kula Gulf (CVE-108; Todd
 * Pacific Shipyards, BuShips no. CVE108-S0103-513950, finished September 1946; `art/plans/README.md`), at a sixteenth
 * of an inch to the foot: the flight deck (plate 6), the hangar deck for her hull, fantail and gun sponsons (plate 8),
 * both read over a grid of hundredths of her length and in register by their frame numbers and the two lifts, and the
 * island's levels (plate 5), set by the foremast, which plates 5 and 6 both draw. Heights are the plans' own above the
 * base line less her designed draught of 28 feet 10 inches, and the rest off the outboard profile (plate 3).
 *
 * The plan is as she was in 1946, with the two quadruple and twelve twin 40 mm guns and no 20 mm, which the ships
 * that reached the Pacific in 1945 still carried along the gallery walkways: they aren't drawn, for want of a plan
 * that places them. The radar aerials, later than the war, and the whip aerials, lights, nets and winches are left out.
 */
const FT = 557.1
const { boat, multiple } = fittings(FT)
const FLIGHT = 42.4
const WALK = 37
const HANGAR = 17
const FANTAIL = 20.5
/** The island's centre line, to starboard. */
const ISLAND = 7.6

/** Her hangar deck's edge: the hull's outline. */
const HULL: Point[] = curve([
  [0, 0], [0.12, 0.75], [0.6, 1.65], [1.5, 2.65], [3, 3.62], [5, 4.35], [8, 5.08], [12, 5.68], [16, 6.13], [20, 6.48], [25, 6.78], [30, 6.95], [35, 7.05], [50, 7.08], [64, 7.08],
  [69, 6.93], [74, 6.5], [80, 5.78], [86, 4.88], [91, 3.98], [95, 2.98], [97.5, 2.24], [98.8, 1.72], [99.5, 1.16], [99.88, 0.55], [100, 0],
], 3)

/** A twin 40 mm in its round shield, on a sponson or a platform, trained outboard. */
function twin(x: number, y: number, deck: number, shield: number): Part[] {
  const s = Math.sign(y)
  return [
    { kind: 'tub', x, y, r: 1.24, z0: deck, z: shield },
    { kind: 'mount', rect: [x - 0.62, x + 0.62, y - 0.6, y + 0.6], dir: s > 0 ? 90 : 270, barrels: [[x - 0.2, y + s * 0.6], [x + 0.2, y + s * 0.6]], length: 1.15, z: shield + 1.5 },
  ]
}

/** A lookout's or a gun director's tub on the walkway. */
function tub(x: number, y: number, r: number): Part {
  return { kind: 'tub', x, y, r, z0: WALK - 1, z: FLIGHT }
}

const RAFTS_PORT = [15.6, 16.95, 18.3, 21.9, 23.4, 24.75, 26.1, 27.5, 29, 30.35, 46.8, 48.2, 49.55, 52.3, 62.25, 63.5, 65.15, 68.2]
const RAFTS_STARBOARD = [9.15, 11.3, 16.75, 17.95, 19.2, 20.5, 21.9, 23.4, 24.5, 29.8, 52.3]

export const commencementBay: ShipRecord = {
  name: 'Commencement Bay class',
  asOf: 'Kula Gulf in 1946',
  planLengthFt: FT,
  hull: HULL,
  hullZ: FANTAIL - 1,
  parts: [
    { kind: 'deck', id: 'fantail', surface: 'steel', z0: 17, z: FANTAIL, hull: { from: 0, to: 40, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 17, z: 28, hull: { from: 60, to: 100, inset: 0.1 } },
    { kind: 'chain', on: 'forecastle', points: [[93, -0.7], [96.4, -1.25]] },
    { kind: 'chain', on: 'forecastle', points: [[93, 0.7], [96.4, 1.25]] },
    // The fantail: a quadruple 40 mm on each quarter in its round shield, their directors, and the platforms abreast.
    { kind: 'block', poly: [[2.2, 3.6], [2.55, 5], [6.55, 6.95], [8.3, 5], [8.3, 3.6]], z0: 17, z: FANTAIL + 0.3, colour: 'steel', receives: true, mirror: true },
    ...[-2.9, 2.9].flatMap((y): Part[] => [
      { kind: 'tub', x: 1.5, y, r: 1.62, z0: FANTAIL - 3, z: 27.5 },
      { kind: 'tub', x: 2.95, y: y * 0.33, r: 0.52, z0: FANTAIL, z: 29 },
      ...multiple(1.5, y, 24, 180, 4, { widthFt: 9, depthFt: 9, lengthFt: 7 }),
    ]),
    // The side sponsons at the hangar deck, two twin 40 mm on each, aft and forward, and the whaleboats between.
    { kind: 'block', half: [[32.15, 0], [32.15, 7], [34, 8.8], [43.3, 8.8], [45, 7], [45, 0]], z0: 8, z: HANGAR, colour: 'steel', receives: true },
    { kind: 'block', half: [[53, 0], [53, 7], [55, 8.8], [60.6, 8.8], [62.6, 8.55], [68.3, 8.45], [69.6, 7], [69.6, 0]], z0: 8, z: HANGAR, colour: 'steel', receives: true },
    ...[-1, 1].flatMap(s => [
      ...twin(38.35, s * 7.98, HANGAR, 23), ...twin(42.05, s * 7.95, HANGAR, 31),
      ...twin(56.45, s * 7.92, HANGAR, 31), ...twin(60.5, s * 7.92, HANGAR, 23),
      ...boat(50.1, s * 8.15, HANGAR + 2, 26, 7.5),
    ]),
    { kind: 'block', half: [[46.4, 0], [46.4, 7.6], [52, 7.6], [52, 0]], z0: 14, z: HANGAR, colour: 'steel', receives: true },
    // The hangar's sides, up to the flight deck.
    { kind: 'block', half: [[8.3, 0], [8.3, 5.05], ...HULL.filter(([x]) => x > 8.6 && x < 88), [90.5, 2.4], [90.5, 0]], z0: HANGAR, z: WALK, colour: 'upper' },
    // The gallery walkway along the flight deck's edge, with its lookouts' and directors' tubs and the life rafts.
    { kind: 'block', half: [[4.6, 0], [4.6, 7.72], [73.6, 7.78], [94.55, 5.55], [94.55, 0]], z0: WALK - 1.5, z: WALK, colour: 'steel', receives: true },
    ...RAFTS_PORT.map((x): Part => ({ kind: 'block', capsule: [x - 0.52, x + 0.52, -8.12, -7.74], z0: WALK - 2, z: WALK + 0.8, colour: 'upperLight' })),
    ...RAFTS_STARBOARD.map((x): Part => ({ kind: 'block', capsule: [x - 0.52, x + 0.52, 7.74, 8.12], z0: WALK - 2, z: WALK + 0.8, colour: 'upperLight' })),
    ...[-1, 1].flatMap(s => [tub(6.55, s * 7.8, 0.54), tub(38.2, s * 7.8, 0.48), tub(43.95, s * 8.02, 0.58), tub(54.35, s * 7.95, 0.54), tub(91.2, s * 5.95, 0.46)]),
    tub(87.85, -6.62, 0.54),
    { kind: 'block', rect: [8.55, 10.25, -8.15, -6.9], z0: WALK, z: FLIGHT - 1, colour: 'steel', receives: true },
    // The house on the starboard side under and round the island, and the platform of the jettisoning ramp to port.
    { kind: 'block', poly: [[61.9, 6.5], [61.9, 8.3], [77.9, 8.35], [77.9, 6.5]], z0: 30, z: FLIGHT - 2.4, colour: 'steel', receives: true },
    { kind: 'block', rect: [61.75, 66.1, -8.05, -7], z0: WALK - 1, z: FLIGHT - 0.6, colour: 'steel', receives: true },
    // Her four uptakes, two to a side, turned out over the walkway.
    { kind: 'funnel', oval: [13.45, 14.95, 7.72, 8.32], z: FLIGHT + 0.8, grating: true, mirror: true },
    { kind: 'funnel', oval: [34.2, 35.75, 7.35, 7.95], z: FLIGHT + 0.8, grating: true, mirror: true },
    // The twin 40 mm forward, level with the flight deck.
    { kind: 'block', poly: [[77.6, 6.2], [77.6, 7.9], [80.2, 8], [81.9, 7.2], [84.4, 6.9], [86.4, 6.6], [86.4, 5.6]], z0: 33, z: FLIGHT - 4, colour: 'steel', receives: true, mirror: true },
    ...[-1, 1].flatMap(s => [
      { kind: 'block' as const, circle: [78.95, s * 7.85, 1.24] as [number, number, number], z0: 30, z: FLIGHT, colour: 'steel' as const, receives: true },
      ...twin(78.95, s * 7.85, FLIGHT, 46.4),
      { kind: 'block' as const, circle: [83.2, s * 7.18, 1.24] as [number, number, number], z0: 30, z: FLIGHT - 4.5, colour: 'steel' as const, receives: true },
      ...twin(83.2, s * 7.18, FLIGHT - 4.5, 41.8),
    ]),
    // The flight deck, narrowing forward, rounded down at both ends.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 39, z: FLIGHT, half: [[4, 0], [4, 7], [73.2, 7.05], [95.1, 5], [95.1, 0]] },
    { kind: 'line', on: 'flight', points: [[4.8, -7], [4.8, 7]] },
    { kind: 'line', on: 'flight', points: [[94.65, -5], [94.65, 5]] },
    { kind: 'lift', on: 'flight', x: 27.15, y: 0.72, length: 7.9, width: 7.45 },
    { kind: 'lift', on: 'flight', x: 73.8, y: 0.72, length: 7.85, width: 7.35 },
    // Nine arresting wires and four barriers where the plan draws them, and the two catapults.
    { kind: 'wires', on: 'flight', from: 12.7, to: 67.4, count: 13, halfWidth: 6.4, at: [12.7, 17.1, 21.95, 27, 32.4, 37.7, 42.85, 47.6, 52.45, 60.3, 62.4, 64.4, 67.4] },
    { kind: 'block', poly: [[67.8, -5.72], [70.4, -5.45], [70.4, -5.2], [94.3, -2.84], [94.3, -2.66], [70.4, -4.95], [67.8, -5.15]], z0: FLIGHT, z: FLIGHT + 0.15, colour: 'steel' },
    { kind: 'track', on: 'flight', from: 72.5, to: 94.6, y: 2.2 },
    // The island: the house on the flight deck, the flag bridge, the navigating bridge, the air defence level with its
    // control station, and the searchlight platform round the foremast.
    { kind: 'block', rect: [68.6, 74, 7.1, 8.35], z0: 35, z: 49, colour: 'upper' },
    { kind: 'block', rect: [70.95, 72.4, 8.3, 8.75], z0: 35, z: 49, colour: 'upper' },
    { kind: 'block', poly: [[67.9, 6.02], [73.75, 6.02], [74.4, 6.72], [74.4, 8.65], [73.45, 9.3], [68.4, 9.3], [67.9, 8.3]], z0: 48, z: 49.6, colour: 'steel', receives: true, wall: 0.4 },
    { kind: 'block', rect: [69.2, 73.5, 7, 8.3], z0: 49, z: 56.4, colour: 'upper' },
    { kind: 'block', poly: [[68.2, 6.2], [70.4, 6.2], [70.4, 5.92], [72.3, 5.92], [72.3, 6.22], [73.8, 6.22], [74.25, 6.75], [74.25, 8.55], [73.6, 9.12], [69.1, 9.1], [68.2, 8.1]], z0: 52.5, z: 57.6, colour: 'upper', receives: true, wall: 3.5 },
    { kind: 'block', rect: [72.35, 73.25, 5.65, 6.25], z0: 56, z: 58.4, colour: 'steel' },
    { kind: 'block', rect: [72.35, 73.25, 9.1, 9.66], z0: 56, z: 58.4, colour: 'steel' },
    { kind: 'block', poly: [[69.35, 5.97], [73.75, 5.97], [74.1, 6.8], [74.35, ISLAND], [74.1, 8.55], [73.7, 9.2], [70.35, 9.2], [70.35, 8.2], [69.35, 8.2]], z0: 57.5, z: 63.4, colour: 'steel', receives: true, wall: 1.8 },
    { kind: 'block', rect: [72.4, 73.5, 7, 8.2], z0: 63.4, z: 70, colour: 'upper' },
    { kind: 'block', poly: [...curve([[68.1, 7], [67.6, 7.25], [67.5, ISLAND], [67.6, 7.95], [68.1, 8.2]]), [70.35, 8.2], [70.35, 7]], z0: 69, z: 70.4, colour: 'steel', receives: true },
    { kind: 'searchlight', x: 70, y: 7.45, r: 0.24, z: 73 },
    { kind: 'searchlight', x: 68.2, y: 7.85, r: 0.2, z: 73 },
    { kind: 'mast', x: 69.35, y: 7.05, legs: [[70.9, 6.6], [70.9, 7.9]], z: 124, platform: 0.7, platformZ: 98 },
    // The aircraft boom, laid aft along the edge, and the 40 mm director forward of the island.
    { kind: 'jib', from: [69.6, 8.5], to: [61.9, 8.5], z: 45, width: 0.26 },
    { kind: 'tub', x: 75.35, y: 8.02, r: 0.62, z0: 39, z: 52 },
  ],
}
