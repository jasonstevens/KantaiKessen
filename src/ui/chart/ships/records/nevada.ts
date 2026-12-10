import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Nevada and Oklahoma as modernised in 1927-29, the state they kept until Pearl Harbor, from Oklahoma's booklet of
 * general plans (National Archives, public domain, on Wikimedia Commons; `art/plans/README.md`): its main, upper and
 * superstructure deck plans laid over one another in register (each at 1/16 inch to the foot), its outboard profile,
 * and the sheet's separate plans of the bridge's levels. The sheets are undated; they draw her tripod masts, single
 * funnel, eight 5-inch/25 AA guns on the superstructure deck, ten 5-inch/51 in the upper deck, the catapults on the
 * quarterdeck and the third turret, and two 3-inch AA guns on the quarterdeck and two forward. Nevada, her sister,
 * differed in small fittings.
 *
 * Her outline is the plan's deck edge as traced, smoothed; the turrets, barbettes, casemate guns, superstructure
 * deck, gun tubs, houses, funnel, boats, catapults, masts and the deck fittings (bitts, capstans, winches, mushroom
 * vents) are read off the plans over a grid of hundredths of her length. The signal bridge, the navigating bridge and
 * the pilot house top are each the sheet's own plan of that level, set in register by the frame numbers it prints
 * and the conning tower, so their breadths are as drawn. The platforms on the masts are from the profile, their
 * breadths only roughly from the sheet's small plans of them. Heights are from the outboard profile, by hand at 7.28
 * pixels to the foot (its own 120-foot dimension) above its designed waterline of 28 feet 6 inches (row 1,160).
 * The deck plans draw her 571 feet from stem to stern at the deck, a little short of her stated 583 feet overall.
 */

/**
 * A 14-inch gun house as the plans draw them, the triples and the twins alike in form: half its breadth at each
 * distance back from its face, the sloping sides widening to the base round the barbette.
 */
const TRIPLE: [number, number][] = [[0, 0], [0, 1.66], [0.9, 2.3], [2.0, 2.7], [3.3, 2.8], [4.6, 2.6], [5.8, 2.1], [6.5, 1.7], [6.85, 0.9], [6.9, 0]]
const TWIN: [number, number][] = [[0, 0], [0, 1.68], [0.83, 2.15], [1.73, 2.5], [2.93, 2.6], [4.23, 2.3], [5.43, 1.95], [6.23, 1.68], [6.53, 0.9], [6.62, 0]]

function turret(house: [number, number][], front: number, dir: 0 | 180, back: number, barrels: number[], muzzle: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const sign = dir === 180 ? 1 : -1
  const half = house.map(([d, y]): Point => [Math.round((front + sign * d) * 100) / 100, y])
  if (dir === 0) half.reverse()
  return {
    kind: 'turret',
    dir,
    half,
    barbette: [Math.round((front + sign * back) * 100) / 100, 2.55],
    barrels,
    muzzle,
    z0,
    barbetteZ,
    z,
    barrelZ,
  }
}

/** A 5-inch/25 AA gun on the superstructure deck, in its open tub, trained forward as the plan draws it. */
function aaGun(x: number, y: number, length: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 1.3, z0: 32, z: 35, mirror: true },
    { kind: 'gun', x, y, r: 0.35, dir: 0, length, z: 38, mirror: true },
  ]
}

/** A pair of bitts at the deck's edge, either side. */
function bitts(x: number, y: number, z0: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.28, z0, z: z0 + 2, mirror: true },
    { kind: 'tub', x: Math.round((x + 0.85) * 100) / 100, y, r: 0.28, z0, z: z0 + 2, mirror: true },
  ]
}

export const nevada: ShipRecord = {
  name: 'Nevada class',
  asOf: 'as modernised in 1927-29, as at Pearl Harbor in December 1941',
  planLengthFt: 583,
  // The deck edge, the mean of her two sides: the quarterdeck's round stern, the forecastle's break at 41.5, the bow.
  hull: [
    [0, 0], [0.25, 0.6], [0.75, 1.06], [1.5, 1.57], [3.25, 2.59], [5.25, 3.58], [8.25, 4.77], [11, 5.45], [12, 6.0], [14, 6.62],
    [17, 7.0], [22, 7.55], [26, 7.83], [32, 8.05], [36.5, 8.3], [41.3, 8.2], [41.6, 8.0], [43, 8.05], [45, 8.5], [48, 8.4],
    [51.5, 8.45], [55.25, 8.45], [58, 8.3], [61, 8.0], [64.25, 7.85], [68, 7.55], [73, 7.4], [74.5, 7.1], [76.25, 6.81],
    [77.5, 6.22], [78.75, 5.51], [79.5, 5.35], [82.5, 5.2], [83.5, 5.1], [85.25, 4.37], [86.5, 4.25], [90.5, 4.0], [92, 3.87],
    [95.75, 2.76], [97, 2.31], [98, 1.86], [98.75, 1.41], [99.5, 0.75], [100, 0],
  ],
  hullZ: 17,
  parts: [
    // The main deck, the quarterdeck, 17 feet up, from the stern to the forecastle's break.
    { kind: 'deck', id: 'main', surface: 'planking', z0: 16, z: 17, hull: { from: 0.3, to: 41.6, inset: 0.15 } },
    // The upper deck, the forecastle, 24 feet up, from the break to the stem.
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 17, z: 24, hull: { from: 41.5, to: 99.8, inset: 0.15 } },
    // The quarterdeck catapult on the centre line, trained fore and aft, its turntable, and the aeroplane crane's
    // foundation and jib at the stern; the second catapult on the roof of the third turret.
    { kind: 'tub', x: 9.0, y: 0, r: 1.05, z0: 17, z: 18 },
    { kind: 'catapult', x0: 2.8, x1: 15.1, y: 0, width: 0.6, z: 20 },
    { kind: 'tub', x: 1.45, y: 0, r: 0.35, z0: 17, z: 21 },
    { kind: 'jib', from: [1.45, 0], to: [5.2, 0], z: 42, width: 0.3 },
    { kind: 'catapult', x0: 27.9, x1: 33.6, y: 0, width: 0.6, z: 44 },
    // The quarterdeck's fittings: the electric capstan, mushroom vents, electric winches, and bitts at the side.
    { kind: 'tub', x: 17.2, y: -1.6, r: 0.42, z0: 17, z: 19 },
    { kind: 'tub', x: 15.6, y: -1.3, r: 0.35, z0: 17, z: 19.5 },
    { kind: 'tub', x: 17.3, y: 1.6, r: 0.35, z0: 17, z: 19.5 },
    { kind: 'tub', x: 24.6, y: 2.7, r: 0.35, z0: 17, z: 19.5, mirror: true },
    { kind: 'tub', x: 33.45, y: 2.45, r: 0.55, z0: 17, z: 20, mirror: true },
    { kind: 'block', rect: [26.6, 27.5, 2.3, 3.4], z0: 17, z: 19, colour: 'steel', mirror: true },
    ...bitts(14.0, 5.95, 17),
    ...bitts(23.9, 7.05, 17),
    ...bitts(34.2, 7.4, 17),
    // The main battery: triple 14-inch turrets at the ends, twins firing over them.
    turret(TRIPLE, 19.7, 180, 2.7, [-0.75, 0, 0.75], 14.2, 17, 21, 30.5, 25.5),
    turret(TWIN, 27.56, 180, 2.9, [-0.68, 0.68], 21.85, 17, 31.5, 38.5, 35),
    turret(TWIN, 72.03, 0, 2.86, [-0.66, 0.66], 78.0, 24, 38, 46.5, 42),
    turret(TRIPLE, 79.28, 0, 2.68, [-0.73, 0, 0.73], 85.23, 24, 28, 37, 31.5),
    // The 3-inch AA guns on the quarterdeck abreast the mainmast, on their raised foundations, trained aft.
    { kind: 'tub', x: 38.0, y: 5.7, r: 1.2, z0: 17, z: 27, mirror: true },
    { kind: 'gun', x: 38.0, y: 5.7, r: 0.3, dir: 180, length: 1.6, z: 29, mirror: true },
    // The motor boats stowed on the quarterdeck either side of the after house, and its punts.
    { kind: 'block', capsule: [32.2, 37.4, 3.0, 4.4], z0: 17, z: 22, colour: 'boat', mirror: true },
    // The house abaft the superstructure deck, round the mainmast's foot: vegetable stowage, vent and hood.
    { kind: 'block', id: 'afterHouse', rect: [34.3, 40.3, -2.1, 2.1], z0: 17, z: 31, colour: 'steel', receives: true },
    { kind: 'block', capsule: [35.9, 38.4, 1.3, 2.1], z0: 31, z: 33, colour: 'boat', mirror: true },
    // The ten 5-inch/51 guns in the upper deck's side under the superstructure deck, five a side, trained forward as
    // drawn, the foremost pair in the superstructure's forward bulkhead.
    { kind: 'casemate', x: 43.6, y: 5.85, dir: 0, length: 1.6, r: 0.4, z0: 25, z: 30, mirror: true },
    { kind: 'casemate', x: 49.0, y: 7.15, dir: 0, length: 1.4, r: 0.4, z0: 25, z: 30, mirror: true },
    { kind: 'casemate', x: 53.6, y: 7.2, dir: 0, length: 1.4, r: 0.4, z0: 25, z: 30, mirror: true },
    { kind: 'casemate', x: 58.3, y: 6.1, dir: 0, length: 1.4, r: 0.4, z0: 25, z: 30, mirror: true },
    { kind: 'casemate', x: 65.0, y: 4.0, dir: 10, length: 2.3, r: 0.4, z0: 25, z: 31, mirror: true },
    // The superstructure deck, 32 feet up, from abaft the boats to the second barbette: out round the AA guns'
    // tubs and the casemates under it, in diagonally to the barbette at its fore end.
    {
      kind: 'deck',
      id: 'superstructure',
      surface: 'steel',
      z0: 24,
      z: 32,
      half: [
        [40.3, 0], [40.3, 4.3], [40.6, 5.0], [41.5, 5.5], [42.4, 6.1], [43.0, 6.5], [44.5, 7.2], [46.5, 7.4], [48.5, 7.6],
        [49.5, 7.8], [53.0, 7.8], [54.5, 7.6], [55.0, 7.2], [56.0, 6.75], [57.0, 6.6], [60.5, 6.6], [61.5, 6.2], [62.3, 5.5],
        [63.6, 5.4], [65.0, 4.5], [66.5, 3.3], [67.8, 2.2], [66.85, 1.2], [66.55, 0],
      ],
    },
    // The eight 5-inch/25 AA guns, four a side.
    ...aaGun(46.0, 5.75, 2.0),
    ...aaGun(50.2, 6.55, 2.4),
    ...aaGun(55.1, 5.6, 2.0),
    ...aaGun(59.6, 5.15, 2.4),
    // The 3-inch AA guns at the superstructure deck's fore corners, above the forward casemates.
    { kind: 'tub', x: 64.4, y: 3.4, r: 1.1, z0: 32, z: 35, mirror: true },
    { kind: 'gun', x: 64.4, y: 3.4, r: 0.3, dir: 0, length: 1.6, z: 38, mirror: true },
    // The funnel, its oval as the superstructure deck plan draws it.
    { kind: 'funnel', oval: [50.5, 54.2, -1.45, 1.45], z: 79, grating: true },
    // The boats on the superstructure deck: the 40-foot motor boat on the centre line, the 50-foot motor launches
    // (each with a 40-foot launch and a 26-foot whale boat nested in it) either side, and the 30-foot sailing whale
    // boats on their davits outboard.
    { kind: 'block', capsule: [40.7, 47.6, -0.85, 0.9], z0: 32, z: 37, colour: 'boat' },
    { kind: 'block', capsule: [42.5, 51.2, 0.95, 3.15], z0: 32, z: 38, colour: 'boat', mirror: true },
    { kind: 'block', capsule: [43.4, 48.6, 7.45, 8.75], z0: 30, z: 35, colour: 'boat', mirror: true },
    // The boat cranes at the superstructure deck's after corners, their jibs topped up forward over the boats.
    { kind: 'tub', x: 40.9, y: 4.9, r: 0.4, z0: 32, z: 38, mirror: true },
    { kind: 'jib', from: [40.9, 4.9], to: [48.0, 2.2], z: 66, width: 0.28 },
    { kind: 'jib', from: [40.9, -4.9], to: [48.0, -2.2], z: 66, width: 0.28 },
    // The captain's quarters on the superstructure deck under the bridge, and the house forward of them.
    { kind: 'block', id: 'captainsHouse', rect: [54.85, 60.15, -2.97, 2.97], z0: 32, z: 44, colour: 'upper', receives: true },
    {
      kind: 'block',
      id: 'ventHouse',
      half: [[61.0, 0], [61.0, 2.93], [63.4, 2.93], [64.7, 1.4], [64.7, 0]],
      z0: 32,
      z: 40,
      colour: 'upper',
      receives: true,
    },
    // The conning tower, its oval as the navigating bridge's plan draws its top.
    { kind: 'block', id: 'conningTower', oval: [62.7, 65.3, -2.04, 2.04], z0: 32, z: 53, colour: 'steel', receives: true },
    // The signal bridge, 44 feet up, from its own plan: its searchlights and saluting guns at the after corners.
    {
      kind: 'block',
      id: 'signalBridge',
      half: [[55.8, 0], [55.8, 3.4], [56.3, 3.6], [62.55, 3.6], [62.55, 0]],
      z0: 44,
      z: 45,
      colour: 'steel',
      receives: true,
    },
    { kind: 'searchlight', x: 55.25, y: 3.35, r: 0.4, z: 47, mirror: true },
    { kind: 'gun', x: 56.6, y: 3.3, r: 0.2, dir: 90, length: 0.6, z: 46.5, mirror: true },
    // The chart house and flag rooms on the signal bridge, under the navigating bridge.
    { kind: 'block', id: 'bridgeHouse', rect: [56.2, 61.8, -2.4, 2.4], z0: 45, z: 52.5, colour: 'upper', receives: true },
    // The navigating bridge, 53 feet up, from its own plan: a triangle wide at its after edge, coming to a point at
    // the conning tower; the pilot house and chart house on it.
    {
      kind: 'block',
      id: 'navBridge',
      half: [[55.34, 0], [55.34, 4.33], [55.8, 4.4], [62.67, 1.1], [62.67, 0]],
      z0: 52.5,
      z: 53.3,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', id: 'pilotHouse', rect: [56.4, 60.5, -1.6, 1.6], z0: 53.3, z: 60, colour: 'upper', receives: true },
    // The pilot house top, 60 feet up, from its own plan: round platforms at its after corners for the 5-inch AA
    // directors, the secondary battery's range finder on the round plate at its fore end.
    {
      kind: 'block',
      id: 'pilotHouseTop',
      half: [[55.0, 0], [55.0, 2.5], [55.4, 3.9], [56.5, 4.5], [57.6, 4.2], [58.3, 3.4], [61.1, 1.5], [62.0, 1.45], [63.4, 1.1], [63.9, 0]],
      z0: 60,
      z: 61,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', rect: [55.9, 57.3, 2.4, 3.6], z0: 63, z: 70.5, colour: 'upper', mirror: true },
    { kind: 'tub', x: 56.55, y: 2.96, r: 0.45, z0: 61, z: 63, mirror: true },
    { kind: 'block', rect: [61.9, 62.9, -1.5, 1.5], z0: 65, z: 67, colour: 'steel' },
    // The tripod masts, each with its fire control top, and the platforms on them: the foremast's secondary battery
    // range finder platform and machine gun platform, the mainmast's range finder and searchlight platforms.
    { kind: 'mast', x: 59.0, y: 0, legs: [[54.7, -2.7], [54.7, 2.7]], z: 127, platform: 1.5, platformZ: 108 },
    { kind: 'block', rect: [57.9, 60.7, -1.5, 1.5], z0: 108, z: 121, colour: 'steel' },
    { kind: 'block', rect: [57.6, 60.4, -1.3, 1.3], z0: 71, z: 73, colour: 'steel' },
    { kind: 'block', rect: [55.3, 60.4, -1.9, 1.9], z0: 88, z: 89, colour: 'steel' },
    { kind: 'mast', x: 37.8, y: 0, legs: [[40.6, -2.0], [40.6, 2.0]], z: 145, platform: 1.6, platformZ: 105 },
    { kind: 'block', rect: [36.2, 39.6, -1.6, 1.6], z0: 105, z: 121, colour: 'steel' },
    { kind: 'block', rect: [37.0, 40.5, -1.4, 1.4], z0: 127, z: 128, colour: 'steel' },
    { kind: 'block', rect: [35.5, 40.0, -2.3, 2.3], z0: 86, z: 87, colour: 'steel' },
    { kind: 'block', rect: [34.5, 40.8, -1.8, 1.8], z0: 61, z: 62.5, colour: 'steel' },
    // The forecastle's fittings: bitts at the sides, the electric winches, the capstans over the chain pipes and
    // the mushroom vents forward of them.
    ...bitts(58.6, 7.3, 24),
    ...bitts(69.0, 6.9, 24),
    ...bitts(79.7, 4.8, 24),
    ...bitts(88.1, 3.58, 24),
    { kind: 'block', rect: [81.2, 82.0, 1.6, 3.4], z0: 24, z: 26, colour: 'steel', mirror: true },
    { kind: 'tub', x: 84.2, y: 1.15, r: 0.5, z0: 24, z: 26, mirror: true },
    { kind: 'tub', x: 86.85, y: 0.62, r: 0.38, z0: 24, z: 26.5, mirror: true },
    { kind: 'tub', x: 85.3, y: -1.9, r: 0.3, z0: 24, z: 26.5 },
  ],
  leftOut: [
    {
      what: 'the chocks, fire plugs, scuttles, hatches, ladders, ready service lockers, booms, paravanes and their stowage, and the sounding platforms',
      at: [0, 100, -9.5, 9.5],
      source: 'too small to show at the chart\'s scale; the plans draw them',
    },
  ],
}
