import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Illustrious class, from ONI 201's card "Illustrious Class (4 units)" as condensed and printed for FM 30-50
 * (Office of Naval Intelligence, on Wikimedia Commons, public domain; `art/plans/README.md`): a small line plan and a
 * shaded side view, with her heights written beside them (flight deck 40 feet above the waterline, top of the stack
 * 91½). A first tracing: the hull is the tracer's outline of the plan, enlarged sixfold, and the flight deck, its
 * lifts and accelerator, the island, the 4.5-inch and pom-pom mounts, sponsons, boats and masts are read off the plan
 * over a grid of hundredths of her length, as simple shapes, with heights from the side view. The card names
 * Indomitable among the four, so her record is this one, though her taller hangar, two decks where her sisters had
 * one, and her longer flight deck are not drawn. Her 20 mm guns are too small for the plan to show.
 */

/** A twin 4.5-inch mount as the plan draws one, a dark ring with its barrels trained fore or aft. */
function fourPointFive(x: number, y: number, dir: 0 | 180): Part {
  const end = dir === 0 ? x + 0.9 : x - 0.9
  return { kind: 'mount', rect: [x - 0.9, x + 0.9, y - 0.85, y + 0.85], dir, barrels: [[end, y - 0.22], [end, y + 0.22]], length: 1.5, z: 42 }
}

/** An eight-barrelled pom-pom on its round sponson at the deck's edge, trained outboard. */
function pomPom(x: number, y: number): Part[] {
  const s = Math.sign(y)
  const edge = y + s * 0.55
  return [
    { kind: 'tub', x, y, r: 0.95, z0: 30, z: 38 },
    { kind: 'mount', rect: [x - 0.7, x + 0.7, y - 0.55, y + 0.55], dir: s * 90, barrels: [[x - 0.45, edge], [x - 0.15, edge], [x + 0.15, edge], [x + 0.45, edge]], length: 0.6, z: 40 },
  ]
}

/** The sponson carrying a pair of 4.5-inch mounts, its outer side tapering into the gallery: from x to x, out to y. */
function pairSponson(x0: number, x1: number, taper: number, y: number): Part {
  const s = Math.sign(y)
  const poly: Point[] = x1 > x0
    ? [[x0, s * 5.0], [x0, y - s * 0.5], [x0 + 0.6, y], [taper, y], [x1, s * 6.8], [x1, s * 5.0]]
    : [[x0, s * 5.0], [x0, y - s * 0.5], [x0 - 0.6, y], [taper, y], [x1, s * 6.8], [x1, s * 5.0]]
  return { kind: 'block', poly, z0: 26, z: 36, colour: 'steel', receives: true }
}

// The flight deck's half breadth: narrower aft between the two corner platforms, then her width to the bow.
const FLIGHT: Point[] = [[0.3, 0], [0.3, 3.0], [0.8, 3.4], [4.9, 3.4], [4.9, 5.0], [74, 5.0], [80, 5.25], [85.5, 5.3], [90, 4.9], [95, 4.3], [99, 3.9], [99, 0]]

export const illustrious: ShipRecord = {
  name: 'Illustrious class',
  asOf: 'as on the card printed for FM 30-50, 1943',
  planLengthFt: 740,
  // Her hull, the hangar's sides carried up to the flight deck; the plan draws her side as the gallery's edge.
  hull: [[0, 0], [0.2, 3.0], [1, 4.6], [3, 5.4], [8, 6.2], [18, 6.5], [70, 6.5], [75, 6.3], [80, 5.8], [85, 5.3], [90, 4.4], [95, 3.2], [98, 1.8], [100, 0]],
  hullZ: 26,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 22, z: 26, hull: { from: 0, to: 100, inset: 0.1 } },
    // The hangar's sides, and the gallery along each side under the flight deck's edge.
    { kind: 'block', half: [[1, 0], [1, 4.6], [3, 5.2], [8, 5.9], [85, 5.0], [95, 3.1], [98, 1.6], [98, 0]], z0: 26, z: 37, colour: 'upper' },
    { kind: 'block', rect: [18.4, 74.5, -6.8, -5.0], z0: 32, z: 35.5, colour: 'steel', receives: true },
    { kind: 'block', rect: [18.4, 74.5, 5.0, 6.8], z0: 32, z: 35.5, colour: 'steel', receives: true },
    // The after platforms at the flight deck's corners, a little below it.
    { kind: 'block', rect: [0.4, 4.9, 3.4, 5.0], z0: 34, z: 37, colour: 'steel', receives: true, mirror: true },
    // The 4.5-inch twin mounts, a pair at each corner of the flight deck on sponsons, trained fore and aft.
    pairSponson(9.4, 18.4, 15.6, -7.0),
    pairSponson(9.4, 18.4, 15.6, 6.95),
    pairSponson(85.5, 74.5, 78.5, -6.7),
    pairSponson(85.5, 74.5, 78.5, 6.5),
    fourPointFive(11.0, -5.15, 180),
    fourPointFive(14.5, -5.15, 180),
    fourPointFive(11.0, 5.3, 180),
    fourPointFive(14.5, 5.3, 180),
    fourPointFive(79.6, -5.5, 0),
    fourPointFive(82.9, -5.5, 0),
    fourPointFive(79.6, 5.0, 0),
    fourPointFive(82.9, 5.0, 0),
    // The six eight-barrelled pom-poms: two to port, four to starboard about the island.
    ...pomPom(49.9, -6.9),
    ...pomPom(58.5, -6.8),
    ...pomPom(46.0, 5.9),
    ...pomPom(49.9, 6.8),
    ...pomPom(66.3, 6.3),
    ...pomPom(70.9, 6.3),
    // Their directors, the round platforms the plan draws at the deck's edge.
    { kind: 'block', circle: [28.4, -6.6, 0.55], z0: 33, z: 42, colour: 'upperLight' },
    { kind: 'block', circle: [67.7, -6.6, 0.55], z0: 33, z: 42, colour: 'upperLight' },
    { kind: 'block', circle: [27.8, 6.6, 0.55], z0: 33, z: 42, colour: 'upperLight' },
    // Small diamond-shaped platforms at the deck's edge, aft and forward, with nothing the plan draws on them.
    ...[[23.2, -6.6], [23.2, 6.6], [95.1, -4.6], [95.1, 4.6]].map(([x, y]): Part => ({
      kind: 'block',
      poly: [[x! - 1.2, y!], [x! - 0.5, y! - 0.8], [x! + 0.5, y! - 0.8], [x! + 1.2, y!], [x! + 0.5, y! + 0.8], [x! - 0.5, y! + 0.8]],
      z0: 30,
      z: 36,
      colour: 'steel',
      receives: true,
    })),
    // Her boats in the galleries amidships, and the boat crane to port.
    { kind: 'block', oval: [33, 45.5, -7.6, -6.3], z0: 30, z: 35, colour: 'boat' },
    { kind: 'block', oval: [33, 47, 6.3, 7.6], z0: 30, z: 35, colour: 'boat' },
    { kind: 'block', circle: [39.3, -6.9, 0.5], z0: 30, z: 38, colour: 'steel' },
    { kind: 'jib', from: [39.3, -6.9], to: [36, -6.9], z: 62, width: 0.25 },
    // The wireless masts, raised, at the deck's edge each side.
    ...[20, 32, 46.5, 75].flatMap((x): Part[] => [
      { kind: 'mast', x, y: -6.9, legs: [], z: 80, platform: 0.15, platformZ: 75 },
      { kind: 'mast', x, y: 6.9, legs: [], z: 80, platform: 0.15, platformZ: 75 },
    ]),
    // The flight deck, armoured, with her two lifts and the accelerator forward to port.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 37, z: 40, half: FLIGHT },
    { kind: 'lift', on: 'flight', x: 12.95, y: 0, length: 5.9, width: 3.0 },
    { kind: 'lift', on: 'flight', x: 81.2, y: 0, length: 6.0, width: 3.2 },
    { kind: 'track', on: 'flight', from: 67.8, to: 94, y: -2.8 },
    // The island to starboard: its base on the flight deck's edge, a tier over it, the bridge, the funnel with its
    // grating in its after part, the tripod mast and the director.
    { kind: 'block', id: 'island', poly: [[51.5, 5.0], [52.5, 4.1], [64, 4.1], [66.5, 4.7], [68, 5.8], [67, 7.4], [52.5, 7.6], [51.5, 7.0]], z0: 40, z: 55, colour: 'upper', receives: true },
    { kind: 'block', rect: [53, 65, 4.4, 7.0], z0: 55, z: 65, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [59, 65.5, 4.6, 6.8], z0: 65, z: 72, colour: 'upperLight', receives: true },
    { kind: 'funnel', oval: [52.5, 57.2, 4.6, 6.6], z: 91.5, grating: true },
    { kind: 'mast', x: 59.5, y: 5.8, legs: [[58.8, 5.3], [58.8, 6.3]], z: 145, platform: 0.4, platformZ: 100 },
    { kind: 'block', circle: [61.5, 5.8, 0.6], z0: 72, z: 88, colour: 'upperLight' },
  ],
}
