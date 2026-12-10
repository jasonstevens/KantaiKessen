import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Shokaku and Zuikaku as of October 1942, from SnowCloudInSummer's drawing of Shokaku on Wikimedia Commons
 * (CC BY-SA 3.0; `art/plans/README.md`), a plan and side view in flat colours at about four pixels to the metre.
 * It is far fuller than the wartime recognition plan (ONI 41-42), which drew one funnel where she had two and no lifts,
 * and agrees with photographs of her. Every outline and station here is measured off its pixels, which
 * `scripts/tracePlan.ts` fits to the record's hundred units (its centre line the flight deck's middle white line);
 * heights from its side view, at 4.9 pixels to the foot along her length of 844 feet.
 * What the drawing shows that the record leaves out is listed (`leftOut`): the red and white rounddown and the
 * wireless aerials.
 */

/** A rectangle with rounded corners, as a polygon: from x to x, from y to y, the corners' radius. */
function rounded(x0: number, x1: number, y0: number, y1: number, r: number): Point[] {
  const points: Point[] = []
  const corners: [number, number, number][] = [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]]
  for (const [cx, cy, start] of corners) {
    for (const step of [0, 45, 90]) {
      const angle = ((start + step) * Math.PI) / 180
      points.push([Math.round((cx + r * Math.cos(angle)) * 100) / 100, Math.round((cy + r * Math.sin(angle)) * 100) / 100])
    }
  }
  return points
}

/**
 * A triple 25 mm mount as the drawing draws one: a dark body with its three barrels side by side, trained `dir`
 * (90 to starboard, -90 to port, 0 ahead, 180 astern), its body's middle at x, y.
 */
function triple(x: number, y: number, dir: 0 | 90 | -90 | 180, z: number): Part {
  const out = dir === 90 || dir === 0 ? 1 : -1
  if (dir === 90 || dir === -90) {
    const edge = y + out * 0.28
    return { kind: 'mount', rect: [x - 0.42, x + 0.42, y - 0.28, y + 0.28], dir, barrels: [[x - 0.15, edge], [x, edge], [x + 0.15, edge]], length: 0.5, z }
  }
  const edge = x + out * 0.28
  return { kind: 'mount', rect: [x - 0.28, x + 0.28, y - 0.42, y + 0.42], dir, barrels: [[edge, y - 0.15], [edge, y], [edge, y + 0.15]], length: 0.5, z }
}

/** A sponson's round tub for light guns, its top `z` feet up on a conical support. */
function tub(x: number, y: number, r: number, z0: number, z: number): Part {
  return { kind: 'block', circle: [x, y, r], z0, z, colour: 'steel', receives: true }
}

/** Galleries along her sides just under the flight deck: from x, to x, and how far out each reaches (port negative). */
const GALLERIES: [number, number, number][] = [
  [9.65, 11.95, -5.72], [11.95, 13.9, -5.84], [14.7, 18.5, -5.94], [18.8, 20.4, -6.3], [29.5, 31.0, -6.02], [31.0, 32.6, -6.33],
  [32.6, 41.2, -6.1], [41.2, 56.5, -6.06], [56.5, 64.6, -6.35], [64.6, 69.1, -6.1],
  [9.2, 10.6, 5.6], [10.6, 18.5, 5.85], [18.5, 23.6, 6.0], [23.6, 27.7, 6.05], [30.4, 33.3, 6.17], [35.75, 38, 6.14], [38, 46, 5.87], [46, 55, 5.6], [55, 59.4, 5.85],
]

export const shokaku: ShipRecord = {
  name: 'Shokaku class',
  asOf: 'October 1942',
  planLengthFt: 844,
  // Her hull: the stern and bow as the drawing draws them, and between, under the flight deck, her beam of 85 feet.
  hull: [[0, 0], [0.25, 1.1], [0.5, 1.6], [0.75, 2.3], [1.25, 2.84], [1.9, 3.2], [3, 3.9], [5, 4.6], [8, 4.95], [12, 5.05], [75, 5.05], [80, 4.7], [84, 4.45], [88, 4.25], [91, 4.05], [93, 3.75], [95, 3.1], [96, 2.66], [97.25, 2.27], [98.5, 1.77], [99.25, 1.22], [99.7, 0.7], [100, 0]],
  hullZ: 32,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 28, z: 32, hull: { from: 0, to: 100, inset: 0.1 } },
    // The hangars' sides, under the flight deck.
    { kind: 'block', half: [[4, 0], [4, 4.85], [12, 4.95], [75, 4.95], [80, 4.5], [89, 3.95], [95, 3.3], [95, 0]], z0: 32, z: 43, colour: 'upper' },
    // Astern, under the rounddown: a rounded gallery with a triple 25 mm mount a side, trained aft.
    { kind: 'block', oval: [0.05, 1.95, -3.1, 3.1], z0: 28, z: 31.3, colour: 'steel', receives: true },
    triple(1.3, 1.85, 180, 33),
    triple(1.3, -1.85, 180, 33),
    // Between them, on her centre line, a round fitting the drawing draws as a ring with a dot.
    { kind: 'block', circle: [1.48, 0.07, 0.34], z0: 31.3, z: 32.5, colour: 'steel' },
    ...GALLERIES.map(([x0, x1, y]): Part => ({ kind: 'block', rect: [x0, x1, Math.min(y, Math.sign(y) * 4.9), Math.max(y, Math.sign(y) * 4.9)], z0: 40, z: 44.5, colour: 'steel', receives: true })),
    { kind: 'block', poly: [[23.6, -4.9], [23.6, -5.6], [25.0, -6.5], [26.4, -5.6], [26.4, -4.9]], z0: 40, z: 44.5, colour: 'steel', receives: true },
    // Platforms a side at the flight deck's after end.
    { kind: 'block', rect: [4.0, 5.45, 5.07, 7.33], z0: 43, z: 46.4, colour: 'steel', receives: true, mirror: true },
    // The 5-inch twin mounts: two a side aft, to port further aft than to starboard, and two a side forward, each on
    // a rounded sponson whose top is 39 feet up over a conical support, their barrels trained out over the side.
    { kind: 'block', oval: [20.9, 23.6, -7.0, -5.0], z0: 17, z: 39, colour: 'steel', receives: true },
    { kind: 'mount', rect: [21.5, 23.25, -6.27, -5.42], dir: -90, barrels: [[22.16, -6.27], [22.52, -6.27]], length: 0.95, z: 44 },
    { kind: 'block', oval: [26.4, 29.5, -7.0, -5.0], z0: 17, z: 39, colour: 'steel', receives: true },
    { kind: 'mount', rect: [27.05, 28.85, -6.27, -5.42], dir: -90, barrels: [[27.78, -6.27], [28.14, -6.27]], length: 0.95, z: 44 },
    { kind: 'block', oval: [27.7, 30.4, 5.0, 7.28], z0: 17, z: 39, colour: 'steel', receives: true },
    { kind: 'mount', rect: [28.36, 29.8, 5.57, 6.72], dir: 90, barrels: [[28.85, 6.72], [29.2, 6.72]], length: 0.9, z: 44 },
    { kind: 'block', oval: [33.3, 35.75, 5.0, 7.3], z0: 17, z: 39, colour: 'steel', receives: true },
    { kind: 'mount', rect: [33.85, 35.3, 5.57, 6.72], dir: 90, barrels: [[34.34, 6.72], [34.7, 6.72]], length: 0.9, z: 44 },
    { kind: 'block', oval: [70.7, 73.36, -6.35, -4.6], z0: 17, z: 39, colour: 'steel', receives: true },
    { kind: 'mount', rect: [70.94, 72.7, -6.27, -4.88], dir: -90, barrels: [[71.73, -6.27], [72.03, -6.27]], length: 0.5, z: 44 },
    { kind: 'block', oval: [78.3, 80.95, -5.72, -4.2], z0: 17, z: 39, colour: 'steel', receives: true },
    { kind: 'mount', rect: [78.6, 80.53, -5.0, -4.21], dir: -90, barrels: [[79.48, -5.0], [79.77, -5.0]], length: 1.0, z: 44 },
    { kind: 'block', oval: [71.49, 74.39, 4.6, 6.6], z0: 17, z: 39, colour: 'steel', receives: true },
    { kind: 'mount', rect: [71.97, 74.02, 4.72, 6.17], dir: 90, barrels: [[72.7, 6.17], [73.0, 6.17]], length: 0.75, z: 44 },
    { kind: 'block', oval: [78.17, 80.83, 4.2, 5.93], z0: 17, z: 39, colour: 'steel', receives: true },
    { kind: 'mount', rect: [78.72, 80.65, 4.12, 5.39], dir: 90, barrels: [[79.38, 5.39], [79.68, 5.39]], length: 0.9, z: 44 },
    // The triple 25 mm mounts on round sponsons at the deck's edge: four to starboard aft, six along the port side,
    // two to port abreast the island and two to starboard between the funnels and the island.
    ...[11.7, 14.2].flatMap((x): Part[] => [tub(x, 5.9, 0.8, 22, 39.5), triple(x, 5.8, 90, 42)]),
    ...[20.17, 22.76].flatMap((x): Part[] => [tub(x, 6.25, 0.85, 22, 39.5), triple(x, 6.05, 90, 42)]),
    ...[33.93, 36.44, 42.24, 44.85, 47.75, 50.45].flatMap((x): Part[] => [tub(x, -6.45, 0.9, 22, 39.5), triple(x, -6.35, -90, 42)]),
    ...[57.35, 63.29].flatMap((x): Part[] => [tub(x, -6.78, 0.65, 22, 39.5), triple(x, -6.68, -90, 42)]),
    ...[55.72, 58.44].flatMap((x): Part[] => [tub(x, 6.5, 0.93, 22, 39.5), triple(x, 6.4, 90, 42)]),
    // Single 25 mm guns in small tubs to starboard aft, and searchlights at the deck's edge.
    ...[16.4, 17.87].flatMap((x): Part[] => [tub(x, 6.15, 0.42, 30, 39.5), { kind: 'gun', x, y: 6.15, r: 0.2, dir: 90, length: 0.35, z: 41 }]),
    { kind: 'searchlight', x: 38.6, y: -6.45, r: 0.36, z: 42 },
    { kind: 'searchlight', x: 40.05, y: -6.45, r: 0.36, z: 42 },
    { kind: 'searchlight', x: 55.6, y: -6.35, r: 0.36, z: 42 },
    { kind: 'searchlight', x: 61.42, y: 6.62, r: 0.36, z: 46 },
    // A boat to port abreast the island.
    { kind: 'block', oval: [58.9, 62.3, -7.65, -6.57], z0: 41, z: 44, colour: 'boat' },
    // Her two funnels, turned out and down over the starboard side abaft the island, so that from above it is their
    // casings that show, each leaning aft as it reaches outboard; their tops at the flight deck's height.
    { kind: 'block', poly: [[46.94, 5.57], [50.02, 5.57], [49.18, 7.38], [45.98, 7.38]], z0: 25, z: 45, colour: 'steel', receives: true },
    { kind: 'block', poly: [[51.9, 5.57], [54.96, 5.57], [53.69, 7.38], [50.5, 7.38]], z0: 25, z: 45, colour: 'steel', receives: true },
    // The flight deck: a steel margin round the planked deck, which is also the steel strip beside the funnels and
    // the steel forward end; and astern of the planking, the rounddown.
    {
      kind: 'block',
      poly: [
        [4.0, -5.0], [8.0, -5.0], [8.2, -5.1], [11.9, -5.1], [12.2, -5.19], [14.9, -5.19], [15.2, -5.29], [17.9, -5.29], [18.2, -5.39], [22.9, -5.39], [23.2, -5.48], [24.9, -5.48], [25.2, -5.58], [28.9, -5.58], [29.2, -5.68], [69.4, -5.68],
        [70.2, -5.29], [71.2, -4.9], [72.2, -4.71], [76.2, -4.61], [78.2, -4.52], [81.2, -4.23], [84.2, -4.03], [87.2, -3.84], [90.2, -3.65], [93.2, -3.45], [95.0, -3.35],
        [95.0, 3.5], [92.2, 3.62], [89.2, 3.82], [86.2, 4.01], [83.2, 4.2], [78.2, 4.3], [77.2, 4.4], [75.2, 4.59], [73.2, 4.69], [72.2, 4.78], [70.2, 4.98], [69.5, 5.46],
        [27.2, 5.46], [26.7, 5.36], [23.2, 5.36], [22.7, 5.27], [17.2, 5.27], [16.7, 5.17], [11.2, 5.17], [10.7, 5.07], [4.0, 5.07],
      ],
      z0: 43,
      z: 46.4,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', poly: [[1.88, -3.43], [2.9, -4.42], [4.05, -4.42], [4.05, 4.42], [2.9, 4.42], [1.88, 3.43]], z0: 42.5, z: 45, colour: 'steel', receives: true },
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 43,
      z: 46.5,
      poly: [
        [4.05, -4.23], [8.0, -4.23], [8.2, -4.32], [11.9, -4.32], [12.2, -4.42], [14.9, -4.42], [15.2, -4.52], [17.9, -4.52], [18.2, -4.61], [27.9, -4.61], [28.2, -4.71], [29.2, -4.81], [30.2, -4.9], [31.2, -5.0], [32.2, -5.1], [34.9, -5.1], [35.2, -5.19], [37.9, -5.19], [38.2, -5.29], [68.9, -5.29],
        [69.2, -5.19], [70.2, -4.81], [71.2, -4.52], [72.2, -4.32], [73.2, -4.23], [75.2, -4.13], [77.2, -4.03], [78.2, -3.94], [80.2, -3.84], [82.2, -3.74], [84.2, -3.65], [85.2, -3.55], [87.2, -3.45], [89.2, -3.36], [89.47, -3.36],
        [89.47, 3.43], [88.2, 3.43], [85.2, 3.53], [83.2, 3.62], [81.2, 3.72], [80.5, 3.8], [78.2, 3.82], [76.2, 4.01], [74.2, 4.2], [72.2, 4.4], [70.2, 4.59], [69.0, 4.98], [68.0, 4.6], [61.0, 4.6], [59.2, 3.33], [46.37, 3.33], [46.37, 5.07],
        [38.2, 5.07], [37.9, 4.98], [34.2, 4.98], [33.9, 4.88], [29.2, 4.88], [28.9, 4.78], [26.2, 4.78], [25.9, 4.69], [19.2, 4.69], [18.9, 4.49], [11.2, 4.49], [10.9, 4.4], [4.05, 4.4],
      ],
    },
    // What is painted on it: three white lines along it, the outer two broken at the forward lift; a line across it
    // abaft that lift; a dashed line along the steel strip beside the funnels; lines fanning towards the bow over the
    // steel forward end; and her identifying mark forward.
    { kind: 'line', on: 'flight', points: [[62.71, -5.29], [62.71, 4.36]] },
    ...([[47.6, 49.03], [50.48, 51.93], [53.39, 54.84], [56.29, 57.74], [59.19, 60.63]] as const).map(([x0, x1]): Part => ({ kind: 'line', on: 'flight', points: [[x0, 3.52], [x1, 3.52]] })),
    ...([[3.22, 0.25], [1.67, 0.13], [0.78, 0.06], [-0.78, -0.06], [-1.67, -0.13], [-3.22, -0.25]] as const).map(([y0, y1]): Part => ({ kind: 'line', on: 'flight', points: [[89.5, y0], [94.95, y1]] })),
    { kind: 'line', on: 'flight', points: [[87.41, -1.07], [88.56, 1.04]] },
    { kind: 'line', on: 'flight', points: [[88.45, -0.7], [88.45, -0.3]] },
    { kind: 'line', on: 'flight', points: [[88.72, -0.7], [88.72, -0.3]] },
    { kind: 'stripes', on: 'flight', from: 4.1, to: 94.95, y: [-0.01] },
    { kind: 'stripes', on: 'flight', from: 4.1, to: 61.9, y: [-1.6, 1.585] },
    { kind: 'stripes', on: 'flight', from: 68.45, to: 89.47, y: [-1.6, 1.585] },
    // Her three lifts, the forward one the widest, and the hatches the drawing shows near the deck's edges.
    { kind: 'lift', on: 'flight', x: 17.19, y: 0.27, length: 5.1, width: 4.63 },
    { kind: 'lift', on: 'flight', x: 42.02, y: -0.02, length: 5.05, width: 4.65 },
    { kind: 'lift', on: 'flight', x: 65.9, y: 0, length: 5.05, width: 6.1 },
    { kind: 'hatch', on: 'flight', rect: [15.1, 16.2, 3.4, 4.3] },
    { kind: 'hatch', on: 'flight', rect: [38.45, 39.5, -4.33, -3.37] },
    { kind: 'hatch', on: 'flight', rect: [60.76, 61.8, -4.94, -3.97] },
    // The folding windbreak forward of the forward lift, lying flat in its panels.
    { kind: 'hatch', on: 'flight', rect: [72.45, 73.84, -3.97, 3.94] },
    { kind: 'hatch', on: 'flight', rect: [73.84, 74.5, -3.97, 3.94] },
    // Arrester wires where the drawing draws them, and the two crash barriers abreast the funnels.
    { kind: 'wires', on: 'flight', from: 20.67, to: 38.06, count: 5, halfWidth: 4.85, at: [20.67, 24.63, 28.88, 33.13, 38.06] },
    { kind: 'wires', on: 'flight', from: 47.15, to: 51.01, count: 2, halfWidth: 4.6 },
    { kind: 'wires', on: 'flight', from: 62.32, to: 68.6, count: 2, halfWidth: 4.2 },
    { kind: 'wires', on: 'flight', from: 76.43, to: 76.43, count: 1, halfWidth: 3.9, at: [76.43] },
    { kind: 'wires', on: 'flight', from: 55.75, to: 56.24, count: 3, halfWidth: 4.9 },
    { kind: 'wires', on: 'flight', from: 58.36, to: 58.85, count: 3, halfWidth: 4.9 },
    // The lattice wireless masts, two a side, lowered flat outboard as she worked aircraft.
    { kind: 'jib', from: [19.8, -6.0], to: [19.8, -10.9], z: 45, width: 0.3 },
    { kind: 'jib', from: [24.55, 6.0], to: [24.55, 10.7], z: 45, width: 0.3 },
    { kind: 'jib', from: [31.7, -6.0], to: [31.7, -10.9], z: 45, width: 0.3 },
    { kind: 'jib', from: [36.89, 6.0], to: [36.89, 10.7], z: 45, width: 0.3 },
    // The island, to starboard forward of the funnels: its platforms aft, forward and outboard at the flight deck,
    // with a triple 25 mm mount on each and a boat outboard; then its tiers, each at the stations and height the
    // drawing gives, to the bridge with its wing reaching inboard over the deck, the director and the radar on top.
    { kind: 'block', id: 'island', poly: rounded(58.9, 62.8, 4.6, 6.4, 0.3), z0: 46.4, z: 49, colour: 'upper', receives: true },
    tub(59.72, 5.15, 0.6, 46.4, 49.5),
    triple(59.72, 5.15, 180, 51),
    { kind: 'block', poly: rounded(67.6, 70.1, 5.0, 6.2, 0.3), z0: 46.4, z: 48, colour: 'upper', receives: true },
    tub(69.55, 5.27, 0.5, 46.4, 48.5),
    triple(69.55, 5.27, 0, 50),
    { kind: 'block', poly: rounded(62.6, 68.8, 6.0, 7.5, 0.35), z0: 40, z: 52, colour: 'upper', receives: true },
    { kind: 'block', oval: [64.0, 66.96, 6.66, 7.44], z0: 52, z: 54.5, colour: 'boat' },
    tub(63.42, 7.14, 0.55, 50, 54),
    triple(63.42, 7.14, 90, 56),
    tub(67.75, 7.05, 0.6, 50, 54),
    triple(67.75, 7.05, 90, 56),
    { kind: 'block', poly: rounded(62.6, 68.4, 4.4, 6.4, 0.35), z0: 46.4, z: 57.6, colour: 'upper', receives: true },
    { kind: 'block', poly: rounded(63.0, 67.6, 4.4, 6.2, 0.3), z0: 57.6, z: 63.1, colour: 'upperLight', receives: true },
    { kind: 'block', poly: rounded(63.3, 67.4, 4.5, 6.1, 0.3), z0: 63.1, z: 67.2, colour: 'upperLight', receives: true },
    { kind: 'block', poly: rounded(63.6, 67.2, 4.6, 6.0, 0.25), z0: 67.2, z: 71.5, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [64.1, 66.9, 4.05, 4.7], z0: 67.2, z: 70.5, colour: 'upperLight', receives: true },
    { kind: 'block', oval: [63.7, 65.36, 4.75, 5.75], z0: 71.5, z: 77.4, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [64.5, 5.25, 0.15], z0: 77.4, z: 81.5, colour: 'upperLight' },
    { kind: 'block', rect: [63.95, 65.1, 5.15, 5.35], z0: 81.5, z: 85.6, colour: 'upperLight' },
    // The tripod mast at the island's after end, its top platform where the drawing draws it.
    { kind: 'mast', x: 61.9, y: 5.58, legs: [[61.2, 5.58]], z: 105, platform: 0.4, platformZ: 77 },
    // A small round platform a side at the flight deck's forward edge.
    { kind: 'tub', x: 91.95, y: 4.1, r: 0.37, z0: 40, z: 44, mirror: true },
    // On the forecastle, a raised platform with a triple 25 mm mount a side, trained ahead.
    { kind: 'block', oval: [95.1, 97.5, -2.2, 2.2], z0: 32, z: 40, colour: 'steel', receives: true },
    triple(96.3, 1.31, 0, 42),
    triple(96.3, -1.31, 0, 42),
  ],
  leftOut: [
    { what: 'the red and white stripes painted on the rounddown', at: [1.88, 4.05, -4.42, 4.42], source: "the record's paints, which have no red" },
    { what: 'the wireless aerials strung along her port side, and the poles carrying them', at: [64, 79.5, -7.7, -6.2], source: 'too fine to draw at any scale the chart shows her' },
  ],
}
