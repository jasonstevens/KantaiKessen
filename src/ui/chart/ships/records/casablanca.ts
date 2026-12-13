import type { Part, ShipRecord } from '../record.ts'

/**
 * The Casablanca class, from Thetis Bay's (CVE-90) booklet of general plans (US Naval Repair Base, San Diego, 31 May
 * 1945; US Navy, public domain; Wikimedia Commons, `art/plans/README.md`), at 1/16 inch to the foot. Her length is
 * the flight deck plan's (plate 6) with the fantail aft of it from the hangar deck plan (plate 9), 483 feet; the
 * flight deck, its lifts, wires and catapult are the flight deck plan's, read over a grid of hundredths of that
 * length. The gun sponsons, gun directors and the uptakes standing out from both sides are read off the gallery deck
 * plan (plate 7), laid in register by the two lifts; the island off plate 6's sketch of its foot and the island
 * structure's plate (5), which sets its centre line 45 feet 6 inches to starboard. Heights are the booklet's own
 * "heights above base line" (plate 2) less her designed draught of 19 feet, checked against the outboard profile
 * (plate 3). The sponsons are simple shapes: one block from the deck's edge with a round end at each gun.
 *
 * The booklet is of one of the last ships, corrected to 1945, with the eight twin 40 mm and twenty 20 mm the class
 * carried from 1944; the first ships completed in 1943 had fewer light guns, which this record does not draw apart.
 * The hull under the flight deck, unseen from above but for the fantail, is the hangar deck plan's outline.
 */

/** The deck's edge, the guns' line and the height of the gallery's sponsons. */
const EDGE = 8.2
const GUN = 10.05
const SPONSON_Z0 = 32
const SPONSON_Z = 35

/** A sponson at the gallery deck from `x0` to `x1`, round at each gun, on the side `s` (-1 port, 1 starboard). */
function sponson(x0: number, x1: number, guns: number[], s: -1 | 1): Part[] {
  const [y0, y1] = s > 0 ? [EDGE, GUN] : [-GUN, -EDGE]
  return [
    { kind: 'block', rect: [x0, x1, y0, y1], z0: SPONSON_Z0, z: SPONSON_Z, colour: 'steel', receives: true },
    ...guns.map((x): Part => ({ kind: 'block', circle: [x, s * GUN, Math.min(1.2, (x1 - x0) / 2)], z0: SPONSON_Z0, z: SPONSON_Z, colour: 'steel', receives: true })),
  ]
}

/** Single 20 mm guns on a sponson, pointing outboard. */
function twenty(x0: number, x1: number, guns: number[], s: -1 | 1): Part[] {
  return [
    ...sponson(x0, x1, guns, s),
    ...guns.map((x): Part => ({ kind: 'gun', x, y: s * GUN, r: 0.2, dir: s > 0 ? 90 : 270, length: 0.5, z: 37 })),
  ]
}

/** A twin 40 mm mount on its round sponson, pointing outboard. */
function forty(x: number, s: -1 | 1): Part[] {
  const y = s * GUN
  const muzzles = y + s * 0.5
  return [
    ...sponson(x - 1.2, x + 1.2, [x], s),
    { kind: 'mount', rect: [x - 0.5, x + 0.5, y - 0.5, y + 0.5], dir: s > 0 ? 90 : 270, barrels: [[x - 0.2, muzzles], [x + 0.2, muzzles]], length: 1, z: 38 },
  ]
}

/** A Mark 51 director in its round tub at the gallery's edge. */
function director(x: number, s: -1 | 1): Part[] {
  return [...sponson(x - 0.8, x + 0.8, [x], s), { kind: 'tub', x, y: s * GUN, r: 0.8, z0: SPONSON_Z, z: 40 }]
}

/** The uptakes of one engine room, led out to the side under the flight deck's edge. */
function uptake(x0: number, x1: number, s: -1 | 1): Part {
  return { kind: 'funnel', oval: [x0, x1, s > 0 ? 7.6 : -10.9, s > 0 ? 10.9 : -7.6], z: 46, grating: true }
}

export const casablanca: ShipRecord = {
  name: 'Casablanca class',
  asOf: 'as in the general plans of Thetis Bay, 1945',
  planLengthFt: 483,
  hull: [[0, 6.2], [1.4, 6.5], [6, 6.6], [72, 6.6], [82, 5.8], [89, 5.2], [95, 3.8], [98.5, 2], [100, 0]],
  hullZ: 17,
  parts: [
    { kind: 'deck', id: 'fantail', surface: 'steel', z0: 16, z: 17, hull: { from: 0, to: 100, inset: 0.1 } },
    // The 5-inch gun on the fantail, abaft the flight deck, its training circle drawn on the hangar deck plan.
    { kind: 'tub', x: 0.9, y: 0, r: 0.9, z0: 17, z: 20 },
    { kind: 'gun', x: 0.9, y: 0, r: 0.5, dir: 180, length: 1.6, z: 22 },
    // The hangar's sides, from the fantail up to the flight deck.
    { kind: 'block', half: [[1.4, 0], [1.4, 6.5], [6, 6.6], [72, 6.6], [82, 5.8], [89, 5.2], [95, 3.8], [98.5, 2], [99, 0]], z0: 17, z: 40, colour: 'upper' },
    // The gallery's sponsons: the twin 40 mm aft and forward, the 20 mm between, and the two directors each side.
    ...forty(13.64, -1),
    ...forty(18.52, -1),
    ...forty(83.04, -1),
    ...forty(88.48, -1),
    ...forty(13.54, 1),
    ...forty(18.42, 1),
    ...forty(81.74, 1),
    ...forty(86.06, 1),
    ...director(21.19, -1),
    ...director(78.31, -1),
    ...director(21.23, 1),
    ...director(78.21, 1),
    ...twenty(24.05, 27.88, [24.96, 26.97], -1),
    ...twenty(32.21, 35.93, [33.11, 35.03], -1),
    ...twenty(45.5, 49.12, [46.4, 48.21], -1),
    ...twenty(59.19, 61.3, [60.19], -1),
    ...twenty(64.52, 68.35, [65.43, 67.34], -1),
    ...twenty(75.39, 77.41, [76.3], -1),
    ...twenty(24.05, 26.27, [24.96], 1),
    ...twenty(31.3, 34.92, [32.11, 33.92], 1),
    ...twenty(42.98, 46.8, [43.88, 45.8], 1),
    ...twenty(49.12, 52.84, [50.03, 51.92], 1),
    ...twenty(57.98, 61.9, [58.98, 61], 1),
    ...twenty(73.98, 76, [74.89], 1),
    // Her two pairs of uptakes, one to each side for each engine room, ending just above the flight deck's edge.
    uptake(38.75, 39.96, -1),
    uptake(55.76, 56.97, -1),
    uptake(38.75, 39.96, 1),
    uptake(55.66, 56.87, 1),
    // The flight deck, 43 feet up: narrowing to its after end over the fantail and to its forward end over the bow.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 40,
      z: 43,
      poly: [[1.36, -6.99], [6.71, -8.35], [79.36, -8.35], [100, -7.28], [100, 7.25], [79.36, 8.38], [6.71, 8.38], [1.36, 7.53]],
    },
    // The signal platform on the port quarter, at the flight deck's edge.
    { kind: 'block', rect: [6.61, 9.84, -9.82, -8.35], z0: 41, z: 43, colour: 'steel', receives: true },
    { kind: 'lift', on: 'flight', x: 13.48, y: 0.05, length: 7.92, width: 8.53 },
    { kind: 'lift', on: 'flight', x: 74.12, y: 0.03, length: 8.53, width: 6.97 },
    // The arresting wires and barriers at the stations the plan draws them, and the catapult track to port forward.
    { kind: 'wires', on: 'flight', from: 13.55, to: 68.5, count: 12, halfWidth: 7.6, at: [13.55, 19.25, 23.86, 27.98, 32.93, 37.69, 43.69, 49.42, 54.68, 60.86, 65.43, 68.5] },
    { kind: 'track', on: 'flight', from: 81.41, to: 99.01, y: -5.18 },
    // The island, standing out from the starboard edge, its centre line 45 feet 6 inches out: the house to the
    // navigating bridge (69 feet above the base line), the gunnery control platform (76 feet) and the tower on it.
    { kind: 'block', id: 'island', rect: [69.54, 73.96, 8.64, 10.15], z0: 35, z: 55, colour: 'upper', receives: true },
    { kind: 'block', id: 'gunneryControl', rect: [70.75, 75.31, 7.9, 11.1], z0: 55, z: 57, colour: 'steel', receives: true },
    { kind: 'block', rect: [71.4, 74.2, 8.8, 10], z0: 57, z: 63, colour: 'upper', receives: true },
    // The lattice mast at frame 60, the SK radar platform at 104 feet and the truck at 125.
    { kind: 'mast', x: 72.78, y: 9.4, legs: [], z: 106, platform: 0.6, platformZ: 85 },
  ],
  leftOut: [
    {
      what: 'the life floats, life nets, crash barrier stanchions and small fittings along the deck\'s edges, and the island\'s searchlights and radar aerials',
      at: [0, 100, -11.4, 11.2],
      source: 'too small to show at the chart\'s scale; the plans draw them, and they are left for a later pass',
    },
  ],
}
