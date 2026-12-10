import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Ryujo, a full tracing of the shaded plan and side view on her sheet in ONI 41-42, "Japanese Naval Vessels"
 * (Office of Naval Intelligence, November 1942; US Navy, public domain; `art/plans/README.md`), from the 600 dpi
 * scan, on which the plan is about 5,000 pixels long. `scripts/tracePlan.ts` fits the record's hundred units to it,
 * the plan turned half a degree level and its centre line the flight deck's middle stripe; every outline and
 * station here is measured off its pixels, across her station by station, and heights are from its side view,
 * at 9 pixels to the foot against its ruled lines. The side view is drawn a little longer forward than the plan, so
 * its stations are taken as the plan's where its flight deck's ends meet the plan's.
 *
 * The sheet draws her as she was completed in 1933, with her low forecastle. The class's data is of her in
 * December 1941, after the rebuild of 1934-36, which raised the forecastle a deck and replaced the after pair of
 * 5-inch mounts with twin 25 mm guns, and the record follows it there (`offPlan`); the flight deck, its sponsons
 * and the funnels the rebuild left as they were, and they are as drawn. The radio masts are drawn lowered flat
 * out over her sides, as the plan draws them (the side view draws them raised).
 */

/** A rectangle with rounded outer corners, as a polygon: from x to x, from y (inboard) to y (outboard), the radius. */
function sponson(x0: number, x1: number, yIn: number, yOut: number, r: number): Point[] {
  const s = Math.sign(yOut)
  const cy = yOut - s * r
  const round = (v: number): number => Math.round(v * 100) / 100
  const points: Point[] = [[x0, yIn]]
  for (const a of [0, 30, 60, 90]) {
    const t = (a * Math.PI) / 180
    points.push([round(x0 + r - r * Math.cos(t)), round(cy + s * r * Math.sin(t))])
  }
  for (const a of [90, 60, 30, 0]) {
    const t = (a * Math.PI) / 180
    points.push([round(x1 - r + r * Math.cos(t)), round(cy + s * r * Math.sin(t))])
  }
  points.push([x1, yIn])
  return points
}

/** A 5-inch twin mount on its sponson: the sponson, its round tub and the mount, its barrels trained out abeam. */
function fiveInch(x: number, side: 1 | -1, offPlan?: Part['offPlan']): Part[] {
  const tubY = side * 7.45
  const face = side * 8.35
  return [
    { kind: 'block', poly: sponson(x - 1.75, x + 1.75, side * 6.3, side * 8.9, 0.5), z0: 30, z: 37.5, colour: 'steel', receives: true },
    { kind: 'tub', x, y: tubY, r: 1.05, z0: 37.5, z: 39.5 },
    offPlan
      ? { kind: 'mount', rect: [x - 0.35, x + 0.35, Math.min(side * 7.2, side * 7.75), Math.max(side * 7.2, side * 7.75)], dir: side * 90, barrels: [[x - 0.12, side * 7.75], [x + 0.12, side * 7.75]], length: 0.6, z: 41, offPlan }
      : { kind: 'mount', rect: [x - 0.4, x + 0.4, Math.min(side * 6.8, face), Math.max(side * 6.8, face)], dir: side * 90, barrels: [[x - 0.23, face], [x + 0.23, face]], length: 1.55, z: 42 },
  ]
}

/** A round platform for her light guns at the flight deck's edge, half under it. */
function tub(x: number, y: number, r: number, z0 = 36, z = 41): Part {
  return { kind: 'tub', x, y, r, z0, z }
}

const raised = {
  plan: 'differs' as const,
  drawn: 'her forecastle a deck lower, about 15 feet above the water, as she was completed in 1933',
  source: 'her rebuild of 1934-36, which raised the forecastle a deck (Wikipedia, "Japanese aircraft carrier Ryujo"; Jentschura, Jung and Mickel)',
}

export const ryujo: ShipRecord = {
  name: 'Ryujo',
  asOf: 'December 1941, as rebuilt in 1934-36; drawn from ONI 41-42 of November 1942',
  planLengthFt: 553.7,
  // Her hull: astern, the round stern the plan dashes in under the flight deck's overhang; amidships, her side as
  // the plan shows it beyond the deck's edge; forward, the bow ahead of the flight deck.
  hull: [
    [0.4, 0], [1, 1.6], [2, 2.35], [4, 3.05], [6, 3.8], [8, 4.4], [10, 4.9], [12, 5.3], [14, 5.8], [16, 6.1], [18, 6.3], [20, 6.4], [24, 6.45],
    [72, 6.45], [80, 6.4], [84, 6.2], [85.5, 5.6], [86, 5.4], [87, 4.75], [88.5, 4.36], [89, 4.13], [89.5, 3.71], [90, 3.6], [92, 3.07],
    [94, 2.57], [96, 1.98], [98, 1.39], [99, 1.07], [99.5, 0.89], [99.8, 0.7], [100, 0],
  ],
  hullZ: 12,
  parts: [
    // The quarterdeck, open under the flight deck's overhang, 10 feet up in the side view.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 8, z: 10, hull: { from: 0, to: 16, inset: 0.1 } },
    // The forecastle ahead of the flight deck, dark on the plan.
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 22, z: 24, hull: { from: 88.4, to: 100, inset: 0.05 }, offPlan: raised },
    { kind: 'chain', on: 'forecastle', points: [[93.2, 0.55], [98, 0.6]] },
    // On it, at the flight deck's forward edge: a capstan on the centre line and a fitting to port.
    { kind: 'tub', x: 88.6, y: -0.1, r: 0.3, z0: 24, z: 26 },
    { kind: 'tub', x: 88.75, y: -3.2, r: 0.3, z0: 24, z: 26 },
    // The hangars' sides under the flight deck, out to her side as the plan shows it beyond the deck's edge; the side
    // view puts their foot on the hull 12 feet up and the flight deck's underside at 43.
    {
      kind: 'block',
      half: [[12, 0], [12, 5.3], [14, 5.8], [16, 6.1], [18, 6.3], [20, 6.4], [24, 6.45], [72, 6.45], [80, 6.4], [84, 6.2], [85.5, 5.6], [86, 5.4], [87, 4.75], [88.4, 4.4], [88.4, 0]],
      z0: 12,
      z: 43,
      colour: 'upper',
    },
    // Houses and boats along the port side's gallery, darker than the side.
    { kind: 'block', rect: [24, 31.6, -6.7, -6.3], z0: 30, z: 37, colour: 'upper' },
    { kind: 'block', rect: [32.8, 34, -6.8, -6.3], z0: 30, z: 37, colour: 'upper' },
    { kind: 'block', rect: [35.8, 38.2, -6.97, -6.3], z0: 30, z: 37, colour: 'upper' },
    // Platforms a side at the flight deck's after corners.
    { kind: 'block', rect: [3.95, 5.8, 5.4, 7.3], z0: 40, z: 44.5, colour: 'steel', receives: true, mirror: true },
    // Her two funnels, trunked out of the starboard side and turned down, so that from above only their trunks show,
    // their mouths hidden under them: drawn as the plan does, in the grey of her upperworks.
    { kind: 'block', colour: 'upper', z0: 22, poly: [[38.9, 6.1], [41.2, 6.1], [40.6, 6.9], [40, 7.7], [39.5, 7.96], [39, 7.9], [38.4, 7.6], [38.1, 7.2], [38.4, 6.6]], z: 40 },
    { kind: 'block', colour: 'upper', z0: 22, poly: [[42.95, 6.1], [47.1, 6.1], [46.5, 7.05], [46, 7.8], [45.5, 8.5], [45, 8.57], [44, 8.46], [43, 8.12], [42.4, 7.85], [42.05, 7.3], [42.2, 6.9]], z: 40 },
    // The 5-inch twin mounts on their sponsons, three to port and two to starboard as the plan draws them, the
    // sponsons' tops 37 feet up in the side view. The aftermost to port held twin 25 mm guns after the rebuild.
    ...fiveInch(42.66, -1, {
      plan: 'differs',
      drawn: 'a twin 5-inch mount, as she was completed',
      source: 'her rebuild of 1934-36, which replaced the after pair of 5-inch mounts with twin 25 mm guns (Wikipedia, "Japanese aircraft carrier Ryujo"; the class data, four 5-inch and two twin 25 mm mounts)',
      what: 'twin 25 mm mount',
    }),
    ...fiveInch(54.65, -1),
    ...fiveInch(66.7, -1),
    ...fiveInch(59.13, 1),
    ...fiveInch(66.75, 1),
    // To starboard abaft the funnels, the after starboard sponson as the plan draws it after the rebuild: a rounded
    // sponson with twin 25 mm guns.
    { kind: 'block', poly: [[47.5, 6.1], [47.5, 7.2], [47.9, 7.65], [48.6, 7.75], [49.4, 7.65], [49.8, 7.2], [49.8, 6.1]], z0: 30, z: 37.5, colour: 'steel', receives: true },
    { kind: 'mount', rect: [48.3, 49, 6.6, 7.15], dir: 90, barrels: [[48.55, 7.15], [48.75, 7.15]], length: 0.55, z: 39 },
    // Round platforms for her light guns at the flight deck's edge, half under it, as the plan draws them.
    tub(13.9, -5.95, 1.05),
    tub(13.9, 5.95, 1.05),
    tub(22.45, -5.8, 1.25),
    tub(22.45, 5.85, 1.25),
    tub(45.7, -6.55, 0.25),
    tub(46.5, -6.55, 0.45),
    tub(47.5, -6.55, 0.45),
    tub(48.5, -6.55, 0.25),
    tub(49.5, -6.55, 0.45),
    tub(50.3, -6.55, 0.25),
    tub(51.1, -6.55, 0.45),
    tub(62.75, 6.5, 0.48),
    tub(70.85, 6.65, 0.45),
    // Ahead of the after lift's well, under the deck's forward end: the bridge's wings and their fittings, each side.
    { kind: 'block', poly: [[72.5, -6.3], [73.4, -6.9], [73.6, -7.2], [78.9, -7.2], [79.5, -6.65], [84.1, -6.65], [84.1, -5.25], [86.4, -5.25], [86.4, -4.4], [72.5, -4.4]], z0: 30, z: 40.5, colour: 'upper' },
    { kind: 'block', poly: [[73, 5.4], [73, 7.05], [77.8, 7.55], [78, 6.95], [84.1, 6.95], [84.1, 5.6], [86.4, 5.25], [86.4, 4.6], [73, 4.6]], z0: 30, z: 40.5, colour: 'upper' },
    // Open platforms a side of the navigating bridge, white on the plan.
    { kind: 'block', rect: [79.95, 82.05, -6.25, -4.7], z0: 38, z: 41, colour: 'steel', receives: true },
    { kind: 'block', rect: [79.95, 82.0, 5.0, 6.55], z0: 38, z: 41, colour: 'steel', receives: true },
    { kind: 'mount', rect: [82.5, 82.95, 5.7, 6.2], dir: 0, barrels: [[82.95, 5.85], [82.95, 6.05]], length: 0.4, z: 41.5 },
    // Searchlights and directors on the bridge's wings.
    tub(73.75, -6.6, 0.4, 40.5, 42),
    tub(75.4, -6.2, 0.45, 40.5, 42),
    tub(76.9, -6.85, 0.6, 40.5, 42),
    tub(73.6, 6.45, 0.5, 40.5, 42),
    tub(74.4, 7.05, 0.3, 40.5, 42),
    tub(75.4, 6.1, 0.5, 40.5, 42),
    tub(76.95, 6.75, 0.65, 40.5, 42),
    tub(85.9, 5.1, 0.2, 40.5, 42),
    // The flight deck, rounded down at its after end and narrowing to its square forward edge short of the bow.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 43,
      z: 46,
      half: [[0, 0], [0, 5.05], [2, 5.3], [4, 5.45], [6, 5.6], [8, 5.75], [10, 5.85], [12, 5.92], [14, 5.95], [72, 5.95], [74, 5.6], [76, 5.42], [78, 5.2], [79.2, 4.8], [80, 4.58], [88.35, 4.55], [88.35, 0]],
    },
    // Its paint: crosswise white bands on the round-down, the three long stripes, the ring and two small squares aft.
    { kind: 'stripes', on: 'flight', from: 0, to: 4.05, y: [-4.28, -3.14, -1.99, -0.84, 0.31, 1.46, 2.61, 3.74, 4.88] },
    { kind: 'stripes', on: 'flight', from: 4.05, to: 88.35, y: [-1.74, 0, 1.74] },
    { kind: 'ring', on: 'flight', circle: [18.3, 0, 2.5] },
    { kind: 'hatch', on: 'flight', rect: [4.3, 5.1, -2.85, -2.15] },
    { kind: 'hatch', on: 'flight', rect: [4.3, 5.1, 2.35, 3.05] },
    // Her four radio masts, lowered flat out over her sides as the plan draws them.
    { kind: 'jib', from: [39, -6.0], to: [39, -10.3], z: 44, width: 0.12 },
    { kind: 'jib', from: [79.6, -6.4], to: [79.6, -10.3], z: 44, width: 0.12 },
    { kind: 'jib', from: [33.9, 6.4], to: [33.9, 10.3], z: 44, width: 0.12 },
    { kind: 'jib', from: [71.6, 6.4], to: [71.6, 10.3], z: 44, width: 0.12 },
  ],
  leftOut: [
    {
      what: 'the dashed outlines under the flight deck: the hull astern, the hangars along each side and the bridge forward',
      at: [0.4, 88.4, -5.9, 5.9],
      source: 'hidden lines of what lies under the flight deck, drawn as the hull and hangar sides below it',
    },
  ],
}
