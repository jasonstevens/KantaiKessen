import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Taiho as the United States Navy estimated her in 1944, from ONI 41-42's weekly insert "Taiho CV-10" (Office of
 * Naval Intelligence; Naval History and Heritage Command photograph NH 111667 on Wikimedia Commons, public domain;
 * `art/plans/README.md`): a shaded plan and side view drawn to a scale of 860 feet overall. It is a wartime estimate,
 * not a survey: drawn before any American had seen her, as the sheet's "estimated" displacement and question-marked
 * speed say. The plan prints the flight deck dark and its sponsons solid, so each outline here is read off its
 * pixels at the stations the plan draws them, the plan levelled and its centre line the middle of the bars across her
 * ends; heights from its side view, 5.75 pixels to the foot. Her hundred units are the 855 feet of her written record
 * over the 98.1 units between the plan's ends. Where her written record differs (two lifts, where the sheet says
 * three), the record follows it and says so (`offPlan`).
 */

/** A triple 25 mm mount, its body's middle at x, y, trained `dir` (90 to starboard, -90 to port, 0 ahead). */
function triple(x: number, y: number, dir: 0 | 90 | -90, z: number): Part {
  const out = dir === -90 ? -1 : 1
  if (dir === 0) return { kind: 'mount', rect: [x - 0.25, x + 0.25, y - 0.38, y + 0.38], dir, barrels: [[x + 0.25, y - 0.14], [x + 0.25, y], [x + 0.25, y + 0.14]], length: 0.45, z }
  const edge = y + out * 0.25
  return { kind: 'mount', rect: [x - 0.38, x + 0.38, y - 0.25, y + 0.25], dir, barrels: [[x - 0.14, edge], [x, edge], [x + 0.14, edge]], length: 0.45, z }
}

/**
 * A rounded sponson the plan prints solid beyond the deck's edge, from x to x and out to `y` (port negative), its
 * top 40 feet up, with a triple 25 mm mount on it trained outboard.
 */
function aa(x0: number, x1: number, y: number): Part[] {
  const s = Math.sign(y)
  const inner = s * 5.4
  const x = (x0 + x1) / 2
  return [
    { kind: 'block', oval: [x0, x1, Math.min(inner, y), Math.max(inner, y)], z0: 26, z: 40, colour: 'steel', receives: true },
    triple(x, y - s * 0.5, s > 0 ? 90 : -90, 42),
  ]
}

/**
 * A twin 10 cm mount on its sponson, which the plan draws squarer and further out than the others, with the twin
 * barrels it prints trained abeam out beyond it: from x to x, out to `y`.
 */
function twin(x0: number, x1: number, y: number): Part[] {
  const s = Math.sign(y)
  const x = (x0 + x1) / 2
  const inner = s * 5.4
  const base: Point[] = [[x0, inner], [x0 + 0.25, y], [x1 - 0.25, y], [x1, inner]]
  return [
    { kind: 'block', poly: base, z0: 24, z: 40, colour: 'steel', receives: true },
    { kind: 'mount', rect: [x - 0.55, x + 0.55, Math.min(y - s * 1.1, y - s * 0.15), Math.max(y - s * 1.1, y - s * 0.15)], dir: s * 90, barrels: [[x - 0.12, y - s * 0.15], [x + 0.12, y - s * 0.15]], length: 0.95, z: 45 },
  ]
}

// The flight deck's half breadth where no sponson stands beside it, the mean of its two sides at each station.
const FLIGHT: Point[] = [
  [2.6, 0], [2.6, 5.55], [9.45, 5.55], [9.5, 5.92], [61.5, 5.95], [62, 5.75], [66, 5.7], [70, 5.5], [78.5, 5.5], [78.7, 5.1], [80.6, 5.1],
  [81, 5.3], [82.1, 5.3], [82.5, 4.98], [86, 4.88], [90.5, 4.55], [91.2, 4.7], [92.1, 4.7], [92.7, 4.8], [95.25, 4.63], [95.25, 0],
]

export const taiho: ShipRecord = {
  name: 'Taiho',
  asOf: 'as the United States Navy estimated her in 1944',
  planLengthFt: 872,
  // Her hull: the ends as the plan draws them beyond the flight deck, square-ended, and between them the beam of
  // 91 feet her written record gives (the plan's flight deck hides it).
  hull: [[0.5, 0], [0.5, 4.2], [0.9, 4.35], [2.6, 5.0], [10, 5.2], [70, 5.2], [80, 4.9], [90, 4.5], [95.3, 4.6], [98.4, 3.6], [98.65, 3.45], [98.65, 0]],
  hullZ: 24,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 20, z: 24, hull: { from: 10, to: 95, inset: 0.1 } },
    // Astern, under the flight deck's after end, her open quarterdeck; forward, her enclosed bow carried up to the
    // flight deck, both printed light beyond its dark.
    { kind: 'deck', id: 'quarterdeck', surface: 'steel', z0: 24, z: 35, poly: [[0.5, -4.2], [2.7, -5.0], [2.7, 5.0], [0.5, 4.2]] },
    { kind: 'block', poly: [[95.2, -4.6], [98.4, -3.6], [98.65, -3.45], [98.65, 3.45], [98.4, 3.6], [95.2, 4.6]], z0: 24, z: 47, colour: 'steel', receives: true },
    // The hangars' sides under the flight deck.
    { kind: 'block', half: [[2.7, 0], [2.7, 5.0], [10, 5.2], [70, 5.2], [80, 4.9], [90, 4.5], [95.2, 4.5], [95.2, 0]], z0: 24, z: 46, colour: 'upper' },
    // The gallery strip the plan draws outboard of the flight deck to port.
    { kind: 'block', rect: [19, 61.5, -6.3, -5.9], z0: 42, z: 45, colour: 'steel', receives: true },
    { kind: 'block', rect: [27.5, 30.25, 5.9, 6.5], z0: 42, z: 45, colour: 'steel', receives: true },
    // The six twin 10 cm mounts, three a side.
    ...twin(25.0, 26.75, -7.2),
    ...twin(63.5, 65.5, -7.2),
    ...twin(70.5, 72.5, -6.9),
    ...twin(22.25, 24.25, 7.4),
    ...twin(31.5, 33.5, 7.4),
    ...twin(70.5, 72.5, 6.9),
    // The rounded sponsons, each with a triple 25 mm mount: along the port side, and to starboard aft of the island.
    ...aa(15.0, 16.5, -6.8),
    ...aa(18.25, 19.75, -6.8),
    ...aa(32.0, 33.25, -6.85),
    ...aa(34.75, 36.0, -6.93),
    ...aa(37.5, 38.75, -6.95),
    ...aa(40.25, 41.0, -6.63),
    ...aa(42.5, 43.5, -6.65),
    ...aa(44.0, 45.25, -7.0),
    ...aa(50.0, 51.25, -7.05),
    ...aa(53.25, 54.25, -7.05),
    ...aa(56.5, 57.75, -7.1),
    ...aa(59.5, 60.5, -6.8),
    ...aa(13.5, 14.75, 7.0),
    ...aa(16.25, 17.25, 7.0),
    ...aa(25.5, 26.5, 6.8),
    ...aa(37.5, 38.75, 6.88),
    ...aa(40.0, 41.25, 7.2),
    ...aa(42.75, 44.0, 7.2),
    ...aa(45.5, 47.75, 7.22),
    // Two small platforms to port, smaller than the rest, with nothing the plan draws on them.
    { kind: 'block', oval: [21.0, 21.75, -6.55, -5.4], z0: 30, z: 40, colour: 'steel', receives: true },
    { kind: 'block', poly: [[28.9, -5.9], [29.4, -6.45], [29.9, -5.9]], z0: 30, z: 40, colour: 'steel', receives: true },
    // The flight deck, of armoured steel (printed dark), with the four lines the plan draws across it, and her two lifts.
    { kind: 'deck', id: 'flight', surface: 'steel', z0: 44, z: 48.5, half: FLIGHT },
    ...[17.9, 24.5, 52.95, 66.85].map((x): Part => ({ kind: 'line', on: 'flight', points: [[x, -5.9], [x, 5.0]] })),
    {
      kind: 'lift',
      on: 'flight',
      x: 14.9,
      y: 0,
      length: 5.2,
      width: 5.2,
      offPlan: { plan: 'added', source: "the outline plan on the same sheet, which draws a lift here, and her written record (two lifts)" },
    },
    {
      kind: 'lift',
      on: 'flight',
      x: 77.3,
      y: 0,
      length: 5.2,
      width: 5.2,
      offPlan: { plan: 'added', source: "the outline plan on the same sheet, which draws a lift here, and her written record (two lifts)" },
    },
    // The island, to starboard and overhanging the side: its base from the pointed after end forward, the low
    // structure forward of it at the deck's edge, two tiers to the bridge, and the funnel canted out to starboard.
    { kind: 'block', id: 'island', poly: [[47.5, 6.1], [49.6, 5.0], [61.5, 5.0], [63.0, 5.8], [63.0, 6.6], [61.5, 7.2], [49.6, 7.2]], z0: 46, z: 62, colour: 'upper', receives: true },
    { kind: 'block', poly: [[61.5, 5.1], [66.9, 5.1], [66.9, 5.9], [65.5, 6.3], [61.5, 6.3]], z0: 46, z: 52, colour: 'steel', receives: true },
    { kind: 'block', rect: [50.8, 61.6, 5.3, 7.0], z0: 62, z: 74, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [51.2, 61.0, 5.4, 6.9], z0: 74, z: 82, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [51.9, 55.7, 6.3, 9.0], z0: 50, z: 117, colour: 'upper' },
    { kind: 'block', rect: [52.0, 55.6, 6.3, 7.25], z0: 117, z: 118, colour: 'steel' },
    // On the island: the radar aft, the tripod mast and the radar abaft it, a director and a searchlight forward.
    { kind: 'block', rect: [48.2, 49.6, 5.9, 6.3], z0: 62, z: 71, colour: 'upperLight' },
    { kind: 'mast', x: 57.3, y: 6.2, legs: [[56.8, 6.2]], z: 138, platform: 0.3, platformZ: 120 },
    { kind: 'block', rect: [58.0, 59.8, 6.0, 6.4], z0: 82, z: 95, colour: 'upperLight' },
    { kind: 'tub', x: 64.5, y: 5.7, r: 0.45, z0: 52, z: 54 },
    triple(64.5, 5.7, 0, 56),
    { kind: 'searchlight', x: 62.6, y: 5.6, r: 0.22, z: 54 },
  ],
}
