import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Pennsylvania and Arizona as modernised in 1929-31, the state they kept until Pearl Harbor, from Arizona's booklet
 * of general plans (National Archives, "Alphabetical Series of Ship Engineering Drawings", public domain, on
 * Wikimedia Commons; `art/plans/README.md`): its main, upper and superstructure deck plans, laid over one another in
 * register (each at 1/16 inch to the foot), and its outboard profile. The sheets are undated; they draw her tripod
 * masts, single funnel, eight 5-inch/25 AA guns on the superstructure deck, the catapults on the quarterdeck and the
 * third turret, and the foundations of the 1.1-inch guns of 1941. Pennsylvania, her sister, differed in small fittings.
 *
 * Her outline is the plan's deck edge, measured station by station from both sides; the turrets, barbettes, casemate
 * guns, superstructure deck, gun tubs, funnel, boats, catapults and masts are read off the plans over a grid of
 * hundredths of her length. Heights are from the outboard profile, which draws her below the waterline too, by hand
 * at 7.4 pixels to the foot above its designed waterline. The bridge's levels are read from the profile; their
 * breadths only roughly from the superstructure deck plan, as the sheet's separate drawings of each level were not
 * laid in register.
 */

/** A 14-inch triple gun house as the plans draw all four: half its breadth at each distance back from its face. */
const HOUSE: [number, number][] = [[0, 0], [0, 1.5], [2.25, 2.6], [4.95, 2.6], [6.6, 1.95], [6.6, 0]]

function turret(front: number, dir: 0 | 180, barbetteR: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const back = dir === 180 ? 1 : -1
  const half = HOUSE.map(([d, y]): Point => [Math.round((front + back * d) * 100) / 100, y])
  if (dir === 0) half.reverse()
  return {
    kind: 'turret',
    dir,
    half,
    barbette: [Math.round((front + back * 2.55) * 100) / 100, barbetteR],
    barrels: [-0.75, 0, 0.75],
    muzzle: Math.round((front - back * 5.15) * 100) / 100,
    z0,
    barbetteZ,
    z,
    barrelZ,
  }
}

/** A 5-inch/25 AA gun in its open tub behind the ballistic shield, trained outboard. */
function aaGun(x: number, y: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 1.6, z0: 33, z: 37, mirror: true },
    { kind: 'gun', x, y, r: 0.35, dir: 90, length: 1.7, z: 38, mirror: true },
  ]
}

export const pennsylvania: ShipRecord = {
  name: 'Pennsylvania class',
  asOf: 'as modernised in 1929-31, as at Pearl Harbor in December 1941',
  planLengthFt: 608,
  // The deck edge, the mean of her two sides: the quarterdeck's stepped stern and the forecastle's fine bow.
  hull: [
    [0, 0], [1, 0.8], [2.5, 1.85], [5, 3.1], [7.5, 3.8], [8.8, 4.05], [9.5, 4.55], [10, 4.8], [12.5, 5.5], [15, 5.85], [17.5, 6.45],
    [20, 6.85], [24, 7.2], [28, 7.55], [32, 7.65], [62, 7.77], [66, 7.43], [70, 7.1], [74, 6.5], [78, 6.0], [79.3, 5.45], [80, 5.36],
    [82.5, 5.2], [85, 4.9], [87.5, 4.2], [90, 3.45], [92.5, 3.3], [95, 3.1], [97.5, 2.45], [99, 1.5], [100, 0],
  ],
  hullZ: 17,
  parts: [
    // The main deck, the quarterdeck, 18 feet up, from the stern to the forecastle's break at frame 91.
    { kind: 'deck', id: 'main', surface: 'planking', z0: 17, z: 18, hull: { from: 0.3, to: 41, inset: 0.15 } },
    // The upper deck, the forecastle, 26 feet up, from the break to the stem.
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 18, z: 26, hull: { from: 40.9, to: 99.8, inset: 0.15 } },
    // The quarterdeck catapult on its turntable on the centre line, trained fore and aft, and the aircraft crane at the
    // stern; the second catapult on the roof of the third turret, trained across her.
    { kind: 'tub', x: 8.95, y: 0, r: 1.0, z0: 18, z: 19 },
    { kind: 'catapult', x0: 1.8, x1: 9.7, y: 0, width: 0.66, z: 22 },
    { kind: 'jib', from: [1.6, 0], to: [4.2, 0], z: 40, width: 0.3 },
    { kind: 'jib', from: [24.5, 1.2], to: [34.0, -0.1], z: 47, width: 0.6 },
    // The main battery: four triple 14-inch turrets, the second and third superfiring.
    turret(18.55, 180, 2.4, 18, 21, 33, 28),
    turret(26.2, 180, 2.74, 18, 34, 44, 39),
    turret(72.1, 0, 2.74, 26, 40, 49.6, 44),
    turret(79.45, 0, 2.4, 26, 28, 38.5, 33),
    // The 5-inch/51 casemate guns in the upper deck's side under the superstructure, five a side, trained abeam.
    { kind: 'casemate', x: 44.7, y: 5.9, dir: 90, length: 1.6, r: 0.4, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 50.1, y: 7.0, dir: 90, length: 1.0, r: 0.4, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 55.2, y: 7.0, dir: 90, length: 1.0, r: 0.4, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 60.7, y: 5.85, dir: 90, length: 2.6, r: 0.4, z0: 20, z: 25, mirror: true },
    { kind: 'casemate', x: 64.4, y: 3.6, dir: 70, length: 2.0, r: 0.4, z0: 26, z: 31, mirror: true },
    // The house round the mainmast's foot, abaft the superstructure deck, stepped in toward the mast.
    {
      kind: 'block',
      id: 'mainmastHouse',
      half: [[36.4, 0], [36.4, 2.2], [37.6, 2.2], [38.0, 3.2], [40.5, 3.2], [40.5, 0]],
      z0: 18,
      z: 33,
      colour: 'steel',
      receives: true,
    },
    // The superstructure deck, 33 feet up, from the mainmast to the second barbette: out round the 5-inch AA guns' tubs
    // between its waterways, in diagonally to the barbette at its fore end.
    {
      kind: 'deck',
      id: 'superstructure',
      surface: 'steel',
      z0: 26,
      z: 33,
      half: [
        [40.5, 0], [40.5, 4.0], [42.6, 4.4], [43.6, 5.6], [44.2, 6.3], [47.6, 6.6], [48.4, 7.4], [56.4, 7.4], [57.2, 6.6], [61.5, 6.4],
        [62.6, 5.6], [63.4, 5.0], [66.8, 2.6], [67.4, 0],
      ],
    },
    // The eight 5-inch/25 AA guns, four a side, numbered from forward.
    ...aaGun(46.4, 5.6),
    ...aaGun(51.9, 6.1),
    ...aaGun(57.3, 5.2),
    ...aaGun(61.4, 4.1),
    // The 1.1-inch gun foundations abreast the conning tower, either side of the second barbette.
    { kind: 'tub', x: 64.9, y: 3.5, r: 1.05, z0: 33, z: 36, mirror: true },
    // The funnel, its oval as the plan draws it.
    { kind: 'funnel', oval: [50.8, 54.8, -1.4, 1.4], z: 82, grating: true },
    // The boats on the superstructure deck between the funnel and the mainmast: the 50-foot motor launches nested on
    // the centre line, the 40-foot barge to port, the whale boats on their cranes' davits at the sides.
    { kind: 'block', capsule: [41.8, 49.0, -1.1, 0.6], z0: 33, z: 39, colour: 'boat' },
    { kind: 'block', capsule: [42.7, 50.3, 1.4, 3.2], z0: 33, z: 39, colour: 'boat' },
    { kind: 'block', capsule: [43.7, 49.8, -3.3, -1.4], z0: 33, z: 38, colour: 'boat' },
    { kind: 'block', capsule: [40.3, 44.8, 4.5, 6.0], z0: 33, z: 37, colour: 'boat', mirror: true },
    // The boat cranes either side of the mainmast house.
    { kind: 'tub', x: 40.3, y: 4.2, r: 0.4, z0: 26, z: 36, mirror: true },
    { kind: 'jib', from: [40.3, 4.2], to: [46.5, 2.6], z: 52, width: 0.25 },
    { kind: 'jib', from: [40.3, -4.2], to: [46.5, -2.6], z: 52, width: 0.25 },
    // The bridge: the conning tower, the house abaft it, and the navigating and flag bridges above, each level from
    // the profile.
    { kind: 'tub', x: 63.8, y: 0, r: 1.3, z0: 33, z: 47 },
    { kind: 'block', id: 'bridgeHouse', half: [[57.8, 0], [57.8, 2.4], [62.4, 2.4], [63.2, 1.6], [63.2, 0]], z0: 33, z: 50, colour: 'upper', receives: true },
    { kind: 'block', id: 'flagBridge', half: [[58.6, 0], [58.6, 2.8], [63.6, 2.8], [64.6, 1.8], [64.6, 0]], z0: 50, z: 55, colour: 'steel', receives: true },
    { kind: 'block', id: 'navBridge', half: [[59.2, 0], [59.2, 2.6], [63.8, 2.6], [64.8, 1.6], [64.8, 0]], z0: 55, z: 62, colour: 'upper', receives: true },
    { kind: 'block', id: 'rangefinderPlatform', half: [[59.6, 0], [59.6, 1.9], [62.6, 1.9], [63.4, 1.2], [63.4, 0]], z0: 62, z: 69, colour: 'steel', receives: true },
    // The tripod masts, each with its fire control top.
    { kind: 'mast', x: 60.2, y: 0, legs: [[52.4, -1.9], [52.4, 1.9]], z: 122, platform: 1.6, platformZ: 107 },
    { kind: 'mast', x: 36.7, y: 0, legs: [[40.2, -2.6], [40.2, 2.6]], z: 123, platform: 1.6, platformZ: 102 },
  ],
  leftOut: [
    {
      what: 'the hatches, vents, winches, capstans, bitts and booms on the main and upper decks, and the paravanes',
      at: [0, 100, -9, 9],
      source: 'too small to show at the chart\'s scale; the plans draw them, and they are left for a later pass',
    },
  ],
}
