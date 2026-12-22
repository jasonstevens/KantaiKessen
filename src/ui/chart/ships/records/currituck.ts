import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Currituck class of seaplane tender, from the booklet of general plans of USS Pine Island (AV-12; US Navy,
 * November 1945, corrected to October 1962; `art/plans/README.md`): the main, upper, superstructure and boat decks,
 * the navigating bridge and the pilot house's top read over a grid of hundredths of her length, and her outboard
 * profile for the heights.
 *
 * The booklet keeps all four 5-inch guns but the light guns had gone by 1962. They are put back from a photograph of
 * USS Currituck from the air at Morotai in October 1944 (80-G-1022364), set square to the plan by her own deck edges,
 * and one of her at Manus that month (NH 55534). The quadruple 40 mm on her fantail is hidden there under the crane
 * and is placed by judgement.
 */
const FT = 540.4
const u = 100 / FT
const { bitts, boat, float, house5, light, multiple, winch } = fittings(FT)
const MAIN = 22
const UPPER = 33
const SUPER = 38
const BOAT = 47.5
const BRIDGE = 54
const TOP = 62
const GONE = { plan: 'added', source: 'USS Currituck (AV-7) at Morotai, October 1944, 80-G-1022364' } as const

/** A boat stowed at an angle: her middle, length, beam and heading (0 ahead, 90 to starboard). */
function slewed(x: number, y: number, z: number, lengthFt: number, beamFt: number, dir: number, square = true): Part[] {
  const a = (dir * Math.PI) / 180
  const shape = (length: number, beam: number): Point[] => {
    const half = curve(square
      ? [[-0.5, 0.36], [-0.44, 0.42], [-0.3, 0.47], [-0.1, 0.5], [0.1, 0.49], [0.25, 0.43], [0.36, 0.33], [0.44, 0.19], [0.48, 0.09], [0.5, 0]]
      : [[-0.5, 0], [-0.48, 0.1], [-0.43, 0.23], [-0.34, 0.37], [-0.22, 0.46], [-0.05, 0.5], [0.12, 0.48], [0.26, 0.41], [0.37, 0.29], [0.45, 0.14], [0.5, 0]], 3)
    return [...half, ...half.filter(([, across]) => across > 0).map(([along, across]): Point => [along, -across]).reverse()].map(([along, across]): Point => {
      const p = along * length * u
      const q = across * beam * u
      return [x + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a)]
    })
  }
  return [
    { kind: 'block', poly: shape(lengthFt, beamFt), z0: z, z: z + 3.2, colour: 'boat' },
    { kind: 'block', poly: shape(lengthFt * 0.86, beamFt * 0.72), z0: z + 3.1, z: z + 3.3, colour: 'deck' },
  ]
}

/** A splinter-shielded tub for a light mount, on its support. */
function tub(x: number, y: number, r: number, z0: number, z: number, what: string, mirror = false): Part {
  return { kind: 'block', circle: [x, y, r], z0, z, colour: 'steel', receives: true, wall: 3.6, mirror, offPlan: { ...GONE, what } }
}

/** A deck hatch or skylight, by its rectangle. */
function box(rect: [number, number, number, number], z0: number, height: number, colour: 'steel' | 'upper' | 'upperLight' = 'upper', mirror = false): Part {
  return { kind: 'block', rect, z0, z: z0 + height, colour, mirror }
}

export const currituck: ShipRecord = {
  name: 'Currituck class',
  asOf: 'Currituck in October 1944',
  planLengthFt: FT,
  hull: curve([
    [0, 0], [0.04, 1.05], [0.25, 2.08], [0.5, 2.5], [1, 3.12], [1.5, 3.6], [2, 3.98], [3, 4.54], [4, 4.92], [5, 5.2], [6, 5.44], [8, 5.8], [10, 6.06], [12, 6.23], [15, 6.38], [18, 6.46], [25, 6.52], [35, 6.54], [50, 6.52],
    [55, 6.46], [60, 6.36], [65, 6.22], [70, 6.03], [75, 5.76], [78, 5.54], [81, 5.24], [84, 4.88], [86, 4.62], [88, 4.32], [90, 3.96], [92, 3.52], [94, 2.98], [96, 2.32], [97.5, 1.69], [98.8, 1], [99.6, 0.42], [100, 0],
  ], 3),
  hullZ: 21,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 20, z: MAIN, hull: { from: 0, to: 40, inset: 0.14 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 20, z: UPPER, hull: { from: 53, to: 100, inset: 0.12 } },
    // The seaplane deck: the after crane on its machinery house, the refuelling and rearming boats, hatches and bitts.
    tub(3.05, -3.7, 1.3, MAIN, MAIN + 3, 'A quadruple 40 mm on her fantail, its place judged: the crane hides it in the photograph.'),
    ...multiple(3.05, -3.7, MAIN + 2, 180, 4, { lengthFt: 8, widthFt: 9 }),
    { kind: 'block', circle: [1.97, 1.92, 1.02], z0: MAIN, z: 54, colour: 'upper' },
    { kind: 'block', circle: [1.97, 1.92, 1.2], z0: 53.4, z: 54.4, colour: 'steel', receives: true },
    { kind: 'block', circle: [1.97, 1.92, 0.4], z0: 54, z: 72, colour: 'upperLight' },
    { kind: 'jib', from: [2.9, 1.86], to: [13.4, 1.2], z: 62, width: 0.62 },
    box([3.1, 3.72, -0.68, -0.06], MAIN, 3),
    box([4.05, 5.32, -1.36, -0.74], MAIN, 3, 'upperLight'),
    box([5.05, 6.05, 1.36, 1.98], MAIN, 4),
    box([6.15, 6.8, 1.38, 1.98], MAIN, 3, 'steel'),
    box([10.55, 11.45, -0.12, 1.36], MAIN, 3.5),
    ...slewed(9.1, -4.05, MAIN + 1.5, 42, 11.3, 0),
    ...slewed(9.1, -1.92, MAIN + 1.5, 42, 11.3, 0),
    ...slewed(8.75, 4.88, MAIN + 1.5, 35, 8.2, 10),
    ...slewed(15.9, 4.7, MAIN + 1.5, 35, 8.2, 7),
    ...slewed(26.35, -4.62, MAIN + 1.5, 35, 9.6, 1),
    ...slewed(28.8, -2.7, MAIN + 1.5, 35, 9.6, 0),
    ...bitts(18.3, 6, MAIN, { mirror: true }),
    ...bitts(25, 6, MAIN, { mirror: true }),
    { kind: 'block', circle: [4.25, 4.62, 0.36], z0: MAIN, z: MAIN + 4, colour: 'upperLight' },
    { kind: 'block', circle: [35.05, 4.78, 0.34], z0: MAIN, z: MAIN + 4, colour: 'upperLight', mirror: true },
    box([17.85, 19.4, -1.9, -0.98], MAIN, 3.5),
    box([24.2, 25.7, -1.98, -1.02], MAIN, 3.5),
    box([32.1, 33.5, -4.25, -3.35], MAIN, 3.5),
    box([19.5, 21, 3.78, 4.72], MAIN, 3.5),
    box([24.45, 25.95, 4.22, 5.2], MAIN, 3.5),
    box([32.55, 34, 4.5, 5.45], MAIN, 3.5),
    box([21.9, 22.4, 1, 1.52], MAIN, 2.5, 'upperLight'),
    box([28.75, 29.25, 3.6, 4.15], MAIN, 2.5, 'upperLight', true),
    box([34.6, 35.05, 3.6, 4.1], MAIN, 2.5, 'upperLight', true),
    // The hangar under the boat deck, open aft; her crane stands on its port corner and No. 3 gun's house on the other.
    { kind: 'block', half: [[36.4, 0], [36.4, 6.42], [45, 6.42], [53.6, 6.36], [53.85, 6.2], [53.85, 0]], z0: MAIN, z: BOAT, colour: 'steel', receives: true, wall: 1.6 },
    { kind: 'block', circle: [37.15, -5.55, 0.95], z0: BOAT, z: 73, colour: 'upper' },
    { kind: 'block', circle: [37.15, -5.55, 1.1], z0: 72.4, z: 73.4, colour: 'steel', receives: true },
    { kind: 'block', circle: [37.15, -5.55, 0.36], z0: 73, z: 92, colour: 'upperLight' },
    { kind: 'jib', from: [38, -5.25], to: [45.9, -2.35], z: 66, width: 0.6 },
    box([36.5, 37.75, -4.1, -3.85], BOAT, 4),
    box([36.5, 37.6, 2.35, 2.75], BOAT, 4),
    { kind: 'block', rect: [36.45, 40.15, 4.2, 6.4], z0: BOAT, z: 53, colour: 'upper', receives: true },
    { ...house5(38.95, 53, 180), y: 5.3 } as Part,
    { ...house5(49.2, BOAT, 180), y: -5.3 } as Part,
    // Her own boats, stowed athwartships.
    ...slewed(39.6, -0.12, BOAT + 1.6, 24, 9.2, -90),
    ...slewed(41.98, -0.05, BOAT + 1.6, 50, 13.6, 90),
    ...slewed(44.52, -0.4, BOAT + 1.6, 40, 11.8, -90),
    ...slewed(46.6, 0.18, BOAT + 1.6, 35, 8, 90),
    // The funnel, the trash burner's house, and the after director on the house abaft them.
    box([48.55, 50.45, -1.6, 3.1], BOAT, 6.5),
    { kind: 'tub', x: 49.35, y: 0, r: 0.72, z0: 54, z: 60 },
    box([50.45, 53.45, 1.2, 3.02], BOAT, 7),
    { kind: 'funnel', oval: [50.05, 53.25, -1.02, 1.02], z: 82, grating: true, blackTop: true },
    box([51.95, 53.3, -5.7, -3.95], BOAT, 3, 'upperLight'),
    ...[48.2, 49.65, 51.1, 52.55].flatMap(x => [
      { ...light(x, 5.85, BOAT, 90, { barrelFt: 6 })[0], offPlan: { ...GONE, what: 'A 20 mm at the edge of the boat deck.' } } as Part,
    ]),
    ...[41.6, 43.1, 44.6, 46.1].flatMap(x => [
      { ...light(x, -5.85, BOAT, -90, { barrelFt: 6 })[0], offPlan: { ...GONE, what: 'A 20 mm at the edge of the boat deck.' } } as Part,
    ]),
    // The superstructure deck, out to her sides, drawn in to the rounded end that carries No. 2 gun.
    {
      kind: 'block', z0: SUPER - 1.2, z: SUPER, colour: 'steel', receives: true,
      half: [[53.8, 0], [53.8, 6.3], ...curve([[53.8, 6.3], [60, 6.2], [65, 6.08], [70, 5.9], [74.4, 5.66]]), [79.4, 3.35], ...curve([[79.4, 3.35], [81.2, 2.42], [82.4, 1.5], [83.05, 0.7], [83.2, 0]])],
    },
    { kind: 'block', half: [[54, 0], [54, 5.1], [70, 5], [76.8, 4.7], [79, 3.2], [81, 2.3], [82.6, 1.1], [82.8, 0]], z0: UPPER - 2, z: SUPER - 1, colour: 'upper' },
    ...boat(56.7, 5.5, SUPER + 6, 26, 7.2, { mirror: true }),
    ...float(61, 5.35, SUPER + 3, 12, 5.4, { across: true, mirror: true }),
    ...float(62.2, 5.35, SUPER + 3, 12, 5.4, { across: true, mirror: true }),
    ...float(63.4, 5.35, SUPER + 3, 12, 5.4, { across: true, mirror: true }),
    // The house, its top the forward part of the boat deck, with the boats' repair shop and the winches.
    {
      kind: 'block', z0: SUPER, z: BOAT, colour: 'steel', receives: true, wall: 1.4,
      half: [[53.8, 0], [53.8, 4.02], [69.6, 4.02], ...curve([[69.6, 4.02], [71.4, 3.86], [73.4, 3.36], [75.4, 2.58], [76.9, 1.9]]), [76.95, 0]],
    },
    box([55.2, 57.25, -2.02, 2.05], BOAT, 7.5),
    ...winch(56.6, 3.35, BOAT, 6, 4, { mirror: true }),
    // The quadruple 40 mm ahead of the bridge, on the deckhouse behind No. 2 gun.
    tub(77.6, 0, 1.36, SUPER, 49.5, 'A quadruple 40 mm in its tub behind No. 2 gun.'),
    ...multiple(77.6, 0, 48.5, 0, 4, { lengthFt: 8, widthFt: 9 }),
    // The bridge: the radio and plotting rooms, the navigating bridge over them with its wings, and the pilot house.
    {
      kind: 'block', z0: BOAT, z: BRIDGE - 1, colour: 'upper',
      half: [[60.2, 0], [60.2, 2.7], [72, 2.7], ...curve([[72, 2.7], [73.8, 2.3], [75.2, 1.5], [75.9, 0.7], [76.05, 0]])],
    },
    {
      kind: 'block', z0: BRIDGE - 1.2, z: BRIDGE, colour: 'steel', receives: true, wall: 3.4,
      half: [
        [58.8, 0], [58.8, 1.2], [59.4, 1.2], [59.4, 2.82], [64.95, 2.82], [64.95, 4.28], [67.6, 4.28], [71.1, 3.05], [72.55, 3.05], ...curve([[72.55, 3.05], [74.1, 2.24], [75.2, 1.32], [75.7, 0.6], [75.8, 0]]),
      ],
    },
    tub(66.6, 4.95, 1.24, SUPER, BRIDGE + 1, 'A twin 40 mm in its tub at the wing of the bridge.', true),
    ...multiple(66.6, 4.95, BRIDGE, 0, 2, { mirror: true }),
    { ...light(60.3, 2.05, BRIDGE, 90, { barrelFt: 6, mirror: true })[0], offPlan: { ...GONE, what: 'A 20 mm at the after end of the bridge.' } } as Part,
    { ...light(62, 2.2, BRIDGE, 90, { barrelFt: 6, mirror: true })[0], offPlan: { ...GONE, what: 'A 20 mm at the after end of the bridge.' } } as Part,
    {
      kind: 'block', z0: BRIDGE, z: TOP, colour: 'upper', receives: true, wall: 2.8,
      half: [[62, 0], [62, 1.7], [71.1, 1.7], [71.1, 2.4], ...curve([[71.1, 2.4], [72.3, 2.26], [73.3, 1.72], [73.95, 0.9], [74.15, 0]])],
    },
    box([63.8, 66.4, -0.72, 0.66], TOP, 7),
    { kind: 'mast', x: 63.6, y: 0, legs: [[62.5, -1], [62.5, 1], [64.7, -1], [64.7, 1]], z: 92, platform: 0.9, platformZ: 88, offPlan: { ...GONE, what: 'The lattice tower abaft the mast.' } },
    { kind: 'mast', x: 67, y: 0, legs: [], z: 125, platform: 0.6, platformZ: 104 },
    { kind: 'searchlight', x: 68.35, y: 1.42, r: 0.44, z: 68, mirror: true },
    { kind: 'block', circle: [69.75, 0, 0.88], z0: TOP, z: 69, colour: 'upper' },
    { kind: 'block', rect: [69, 70.75, -1.05, 1.05], z0: 69, z: 77, colour: 'upperLight' },
    { kind: 'block', half: [[71.75, 0], [71.75, 1.1], [73.3, 0.55], [73.3, 0]], z0: TOP, z: TOP + 2.5, colour: 'steel' },
    // Forward: No. 2 gun on the superstructure deck's end, No. 1 on the forecastle, and the light guns.
    house5(81.1, SUPER, 0),
    house5(87, UPPER, 0),
    tub(83.3, 3.65, 1.02, UPPER, UPPER + 3.5, 'A twin 40 mm on the forecastle, abreast No. 2 gun.', true),
    ...multiple(83.3, 3.65, UPPER + 2.5, 0, 2, { mirror: true, widthFt: 6, depthFt: 6 }),
    { kind: 'tub', x: 80.95, y: 4.1, r: 0.62, z0: UPPER, z: UPPER + 9, mirror: true, offPlan: { ...GONE, what: 'The director beside each twin 40 mm.' } },
    box([83.4, 85, -0.82, 0.82], UPPER, 4),
    { kind: 'jib', from: [82.1, 3.3], to: [87.6, 2.35], z: UPPER + 4, width: 0.16 },
    { kind: 'jib', from: [82.1, -3.3], to: [87.6, -2.35], z: UPPER + 4, width: 0.16 },
    ...bitts(80, 4.85, UPPER, { mirror: true }),
    ...bitts(86.8, 4, UPPER, { mirror: true }),
    ...bitts(93.4, 2.75, UPPER, { mirror: true }),
    { kind: 'block', circle: [90.7, 0.66, 0.42], z0: UPPER, z: UPPER + 4.5, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [90.5, 1.42, 0.32], z0: UPPER, z: UPPER + 4, colour: 'upperLight', mirror: true },
    box([91.2, 91.95, 0.4, 1.08], UPPER, 2.4, 'steel', true),
    { kind: 'chain', on: 'forecastle', points: [[91.8, -0.74], [95.4, -0.95]] },
    { kind: 'chain', on: 'forecastle', points: [[91.8, 0.74], [95.4, 0.95]] },
    // The quadruple 40 mm over her stem, with its director abaft it.
    { kind: 'tub', x: 94.6, y: 0, r: 0.5, z0: UPPER, z: UPPER + 10, offPlan: { ...GONE, what: 'The director of the bow mount.' } },
    tub(97.45, 0, 1.5, UPPER, UPPER + 5, 'A quadruple 40 mm in its tub over the stem.'),
    ...multiple(97.45, 0, UPPER + 4, 0, 4, { lengthFt: 8, widthFt: 9 }),
  ],
}
