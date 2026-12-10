import type { Part, ShipRecord } from '../record.ts'

/**
 * Zuiho and Shoho, from SnowCloudInSummer's drawing of Shoho in 1942 on Wikimedia Commons (CC BY-SA 3.0;
 * `art/plans/README.md`), a plan and side view in flat colours at four pixels to the metre by its 50-metre scale.
 * Shoho's drawing is taken rather than the same author's Zuiho of 1944, as the class's data is as of December 1941 and
 * Shoho was sunk in May 1942: it shows the sisters as they began the war, before Zuiho's light guns were multiplied.
 * Every outline and station is read off its pixels, which `scripts/tracePlan.ts` fits to the record's hundred units
 * (its centre line the flight deck's middle white line); heights from its side view, at 4.89 pixels (enlarged) to the
 * foot along her waterline of 664 feet. A first tracing. What the drawing shows that the record leaves out is listed
 * (`leftOut`).
 */

/**
 * A triple 25 mm mount as the drawing draws one: a dark body with its three barrels side by side, trained out over
 * the side (90 to starboard, -90 to port), its body's middle at x, y.
 */
function triple(x: number, y: number, dir: 90 | -90, z: number): Part {
  const edge = y + (dir === 90 ? 0.3 : -0.3)
  return { kind: 'mount', rect: [x - 0.42, x + 0.42, y - 0.3, y + 0.3], dir, barrels: [[x - 0.17, edge], [x, edge], [x + 0.17, edge]], length: 0.5, z }
}

/** A sponson's round tub, its top `z` feet up. */
function tub(x: number, y: number, r: number, z0: number, z: number): Part {
  return { kind: 'block', circle: [x, y, r], z0, z, colour: 'steel', receives: true }
}

/** Galleries along her sides just under the flight deck: from x, to x, from y, to y. */
const GALLERIES: [number, number, number, number][] = [
  [15.3, 18.0, -5.7, -5.0], [25.7, 30.0, -5.9, -5.2], [51.5, 55.2, -6.2, -5.4], [61.4, 64.8, -6.1, -5.4], [66.0, 72.0, -6.8, -4.6],
  [9.4, 11.0, 4.6, 5.3], [13.2, 15.0, 4.8, 5.4], [25.4, 28.2, 5.4, 6.2], [39.6, 43.9, 5.4, 6.2], [50.0, 52.3, 5.4, 6.7], [61.0, 63.5, 4.8, 6.0], [64.6, 72.0, 4.6, 6.58],
]

export const zuiho: ShipRecord = {
  name: 'Zuiho class',
  asOf: 'as Shoho was in 1942',
  planLengthFt: 675,
  // Her hull: the stern and bow as the drawing draws them, and between, under the flight deck, her beam of 59.7 feet.
  hull: [[0, 0], [0.3, 1.0], [1, 1.8], [2.4, 2.15], [5, 3.2], [10, 4.0], [20, 4.4], [62, 4.42], [70, 4.2], [80, 3.6], [86, 3.1], [90.3, 2.55], [92.6, 2.2], [95, 1.55], [98, 0.8], [99.4, 0.35], [100, 0]],
  hullZ: 15,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 15, z: 18, hull: { from: 0, to: 100, inset: 0.1 } },
    // A round fitting on her stern.
    { kind: 'block', circle: [1.4, 0, 0.4], z0: 18, z: 19.5, colour: 'steel' },
    // The hangar's sides, under the flight deck.
    { kind: 'block', half: [[8, 0], [8, 4.0], [12, 4.3], [62, 4.4], [72, 4.2], [80, 3.6], [86, 3.1], [89.6, 2.7], [89.6, 0]], z0: 18, z: 38, colour: 'upper' },
    // The galleries along her sides.
    ...GALLERIES.map(([x0, x1, y0, y1]): Part => ({ kind: 'block', rect: [x0, x1, y0, y1], z0: 33, z: 38.5, colour: 'steel', receives: true })),
    // The rounddown at the flight deck's after end, and its wings a side.
    { kind: 'block', rect: [2.4, 8.1, -4.05, 4.05], z0: 34, z: 39.5, colour: 'steel', receives: true },
    { kind: 'block', poly: [[6.8, 4.55], [8.6, 4.55], [8.6, 7.6], [6.9, 7.6]], z0: 36, z: 40.5, colour: 'steel', receives: true, mirror: true },
    // The flight deck: its steel margin and steel after end, and the planked deck within.
    {
      kind: 'block',
      poly: [
        [8.1, -4.9], [12, -5.2], [24.5, -5.25], [24.5, -5.56], [62.3, -5.56], [63.5, -5.0], [75, -5.0], [80, -4.55], [85, -3.67], [90.3, -2.9],
        [90.3, 3.03], [85, 3.67], [80, 4.55], [75, 4.93], [63.5, 4.93], [62.3, 5.69], [25, 5.69], [25, 5.18], [15.9, 5.18], [12, 5.05], [8.1, 4.9],
      ],
      z0: 38,
      z: 40.9,
      colour: 'steel',
      receives: true,
    },
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 38,
      z: 41,
      poly: [
        [15.9, -4.17], [23.8, -4.17], [23.8, -4.8], [62.0, -4.8], [63.5, -4.6], [65, -4.3], [75, -4.3], [89.6, -2.53],
        [89.6, 2.53], [75, 4.43], [65, 4.43], [63.5, 4.6], [62, 4.8], [30.5, 4.8], [30.5, 4.12], [15.9, 4.12],
      ],
    },
    // What is painted and fitted on it: three white lines along it, its two lifts, the arrester wires with their
    // posts at the deck's edges, the joints across it, two crash barriers, the folding windbreak and two round
    // fittings.
    { kind: 'stripes', on: 'flight', from: 15.9, to: 89.6, y: [0] },
    { kind: 'stripes', on: 'flight', from: 15.9, to: 89.6, y: [-2.45, 2.58] },
    { kind: 'lift', on: 'flight', x: 27.45, y: 0, length: 5.9, width: 5.4 },
    { kind: 'lift', on: 'flight', x: 58.5, y: 0.1, length: 6.1, width: 6.0 },
    { kind: 'wires', on: 'flight', from: 23.8, to: 47.8, count: 6, halfWidth: 4.8, at: [23.8, 31.3, 35.4, 40.0, 43.9, 47.8] },
    { kind: 'wires', on: 'flight', from: 18.5, to: 18.5, count: 1, halfWidth: 4.15, at: [18.5] },
    ...[38.3, 46.8, 55.1].map((x): Part => ({ kind: 'line', on: 'flight', points: [[x, -4.8], [x, 4.8]] })),
    { kind: 'wires', on: 'flight', from: 62.2, to: 62.7, count: 2, halfWidth: 4.4 },
    { kind: 'wires', on: 'flight', from: 64.7, to: 65.1, count: 2, halfWidth: 4.3 },
    { kind: 'hatch', on: 'flight', rect: [67.1, 68.6, -3.67, 3.92] },
    { kind: 'dots', on: 'flight', at: [[37.0, -3.85], [32.5, 3.95]], r: 0.55 },
    // The twin 12.7 cm mounts, two a side, each on a sponson with a planked deck, its barrels trained out.
    { kind: 'block', oval: [19.4, 24.0, -6.95, -4.8], z0: 18, z: 30, colour: 'deck', receives: true },
    { kind: 'mount', rect: [20.8, 22.8, -6.1, -5.0], dir: -90, barrels: [[21.6, -6.1], [22.0, -6.1]], length: 1.1, z: 33 },
    { kind: 'block', oval: [20.1, 23.4, 5.2, 7.45], z0: 18, z: 30, colour: 'deck', receives: true },
    { kind: 'mount', rect: [21.0, 23.0, 5.3, 6.6], dir: 90, barrels: [[21.5, 6.6], [22.0, 6.6]], length: 1.5, z: 33 },
    { kind: 'block', oval: [55.2, 59.9, -7.3, -5.2], z0: 18, z: 30, colour: 'deck', receives: true },
    { kind: 'mount', rect: [56.45, 58.7, -6.2, -5.3], dir: -90, barrels: [[57.45, -6.2], [57.85, -6.2]], length: 1.6, z: 33 },
    { kind: 'block', oval: [55.2, 59.9, 5.2, 7.6], z0: 18, z: 30, colour: 'deck', receives: true },
    { kind: 'mount', rect: [56.45, 58.7, 5.3, 6.6], dir: 90, barrels: [[57.35, 6.6], [57.7, 6.6]], length: 1.4, z: 33 },
    // The 25 mm mounts on round sponsons, three a side, drawn with three barrels each.
    ...([[36.2, -6.4, 1.1], [40.8, -6.4, 1.1], [65.6, -6.8, 0.9]] as const).flatMap(([x, y, r]): Part[] => [tub(x, y, r, 30, 37), triple(x, y, -90, 38.5)]),
    ...([[32.0, 6.4, 1.05], [37.3, 6.5, 1.1], [65.7, 6.9, 0.9]] as const).flatMap(([x, y, r]): Part[] => [tub(x, y, r, 30, 37), triple(x, y, 90, 38.5)]),
    // Small round tubs: a single gun's to starboard aft, two by the masts, and a searchlight a side forward.
    tub(16.6, 5.6, 0.5, 30, 37),
    { kind: 'gun', x: 16.6, y: 5.6, r: 0.2, dir: 90, length: 0.35, z: 38 },
    tub(44.1, -6.4, 0.45, 30, 37),
    tub(34.4, 6.5, 0.5, 30, 37),
    { kind: 'searchlight', x: 73.6, y: -5.9, r: 0.4, z: 38 },
    { kind: 'searchlight', x: 73.2, y: 6.2, r: 0.4, z: 38 },
    // Her funnel, turned down over the starboard side abaft the forward 12.7 cm mounts' sponson.
    { kind: 'block', rect: [46.7, 50.0, 6.0, 7.6], z0: 22, z: 34, colour: 'upper', receives: true },
    // Her boats, a side forward, out on their davits.
    { kind: 'block', oval: [75.0, 79.3, -6.95, -5.7], z0: 26, z: 30, colour: 'boat' },
    { kind: 'block', oval: [74.9, 79.2, 5.8, 7.2], z0: 26, z: 30, colour: 'boat' },
    // The wireless masts, lowered flat outboard as she worked aircraft: two a side and one more to port forward.
    { kind: 'jib', from: [30.9, -5.6], to: [30.9, -13.7], z: 41, width: 0.3 },
    { kind: 'jib', from: [45.7, -5.6], to: [45.7, -13.7], z: 41, width: 0.3 },
    { kind: 'jib', from: [71.4, -5.0], to: [71.4, -13.7], z: 41, width: 0.3 },
    { kind: 'jib', from: [30.2, 5.6], to: [30.2, 13.4], z: 41, width: 0.3 },
    { kind: 'jib', from: [45.6, 5.6], to: [45.6, 13.4], z: 41, width: 0.3 },
    // On the forecastle: the anchor cables to the hawses, and the fittings on her middle line.
    { kind: 'chain', on: 'upper', points: [[90.4, -0.9], [96.1, -1.0]] },
    { kind: 'chain', on: 'upper', points: [[90.4, 0.9], [96.1, 1.0]] },
    { kind: 'block', circle: [96.1, 1.0, 0.3], z0: 18, z: 19, colour: 'steel', mirror: true },
    { kind: 'dots', on: 'upper', at: [[96.0, 0], [96.6, 0], [98.8, 0]], r: 0.15 },
  ],
  leftOut: [
    { what: 'the red and white stripes painted on the rounddown and its wings', at: [2.4, 8.6, -7.6, 7.6], source: "the record's paints, which have no red" },
    { what: 'the frames and aerials strung between the lowered wireless masts, and the ensign', at: [29, 72, -14, 14], source: 'too fine to draw at any scale the chart shows her' },
  ],
}
