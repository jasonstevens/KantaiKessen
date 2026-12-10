import type { Part, ShipRecord } from '../record.ts'

/**
 * Junyo and Hiyo, from the plan and side view of the "Hayataka (Junyo) class" in ONI 222-J, "The Japanese Navy"
 * (Office of Naval Intelligence, June 1945, public domain; `art/plans/README.md`), cut from the Internet Archive's
 * 300 dpi scan of the page, the largest there is, and enlarged twofold. The sheet calls all its data provisional,
 * and its drawing is an intelligence officer's, so her proportions are approximate. It shows Junyo as in 1944-45.
 * Every outline and station here is read off its pixels, which `scripts/tracePlan.ts` fits to the record's hundred
 * units along the two lines the plan prints down the flight deck's middle; heights from its side view, at 4.94
 * pixels to the foot by its scale of heights. The plan draws the flight deck from above, so the hull under it is her
 * recorded beam of 88 feet, shaped at her ends as the plan's bow and the side view's stern are.
 */

/**
 * A triple 25 mm mount as the plan draws one: a dark body with its barrels trained `dir` (90 to starboard, 0 ahead),
 * its middle at x, y. Mirrored, it is drawn again to port, trained out.
 */
function triple(x: number, y: number, dir: 0 | 90, z: number, mirror: boolean): Part {
  if (dir === 90) {
    const edge = y + 0.3
    return { kind: 'mount', rect: [x - 0.42, x + 0.42, y - 0.3, y + 0.3], dir, barrels: [[x - 0.15, edge], [x, edge], [x + 0.15, edge]], length: 0.55, z, mirror }
  }
  const edge = x + 0.3
  return { kind: 'mount', rect: [x - 0.3, x + 0.3, y - 0.42, y + 0.42], dir, barrels: [[edge, y - 0.15], [edge, y], [edge, y + 0.15]], length: 0.55, z, mirror }
}

/** The six round sponsons a side abaft the after lift, each with a triple 25 mm mount, at the plan's stations. */
const AFTER_TUBS = [11.2, 13.9, 16.6, 19.3, 22.0, 24.65]

/** The twin 5-inch mounts, three a side, each on a D-shaped sponson: the sponson's ends and the mount's. */
const FIVE_INCH: [number, number, number, number][] = [
  [32.45, 35.15, 33.1, 34.45],
  [41.6, 44.4, 42.25, 43.65],
  [73.7, 76.5, 74.3, 75.65],
]

export const hiyo: ShipRecord = {
  name: 'Hiyo class',
  asOf: "as on the Office of Naval Intelligence's sheet of June 1945 (Junyo in 1944-45)",
  planLengthFt: 745,
  // Her beam of 88 feet amidships; the stern as the side view rounds it, the bow as the plan draws it forward of
  // the flight deck.
  hull: [[0, 4.4], [1, 4.9], [3, 5.4], [8, 5.8], [14, 5.9], [70, 5.9], [78, 5.6], [84, 4.9], [90, 3.9], [94, 3.0], [96.5, 2.45], [98, 1.75], [99.5, 0.65], [100, 0]],
  hullZ: 35,
  parts: [
    // Her upper deck, 35 feet up aft by the side view, and the forecastle under the flight deck's forward end,
    // open at its sides, rising to 44 feet at her stem.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 31, z: 35, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 35, z: 44, hull: { from: 80, to: 100, inset: 0.1 } },
    // The hangars' sides, from the upper deck to the flight deck, ending where the side view opens the forecastle.
    { kind: 'block', half: [[3.85, 0], [3.85, 5.2], [9.5, 5.3], [10, 5.8], [77, 5.8], [81, 5.6], [85.8, 5.0], [85.8, 0]], z0: 35, z: 53, colour: 'upper' },
    // The gallery along both sides just under the flight deck, 44 to 47.5 feet up: set in to 6.4 abaft the
    // flight deck's step, out to 7 from there to the forward 5-inch mounts, and tapering into the deck's edge.
    {
      kind: 'block',
      half: [[3.85, 5.2], [3.85, 6.38], [9.5, 6.4], [9.7, 7.0], [77.5, 7.0], [78.5, 6.66], [79.5, 6.55], [80.5, 6.14], [80.5, 5.2]],
      z0: 44,
      z: 47.5,
      colour: 'steel',
      receives: true,
    },
    // To starboard it widens out under the island, from abaft it to its forward end.
    { kind: 'block', poly: [[44.4, 6.2], [44.4, 7.0], [48.0, 7.9], [48.25, 8.06], [66.4, 8.06], [70.0, 7.1], [70.0, 6.2]], z0: 44, z: 47.5, colour: 'steel', receives: true },
    // Six round sponsons a side abaft the after lift, on pillars, each with a triple 25 mm mount trained out.
    ...AFTER_TUBS.flatMap((x): Part[] => [
      { kind: 'tub', x, y: 7.0, r: 1.0, z0: 40, z: 47.5, mirror: true },
      triple(x, 7.25, 90, 51, true),
    ]),
    // The twin 5-inch mounts on their D-shaped sponsons, 47.5 feet up over conical supports, trained out.
    ...FIVE_INCH.flatMap(([s0, s1, m0, m1]): Part[] => {
      const mid = (m0 + m1) / 2
      return [
        { kind: 'block', oval: [s0, s1, 5.9, 9.05], z0: 39, z: 47.5, colour: 'steel', receives: true, mirror: true },
        { kind: 'mount', rect: [m0, m1, 7.0, 8.45], dir: 90, barrels: [[mid - 0.15, 8.45], [mid + 0.15, 8.45]], length: 0.85, z: 58, mirror: true },
      ]
    }),
    // Astern, the flight deck's after end, its sides drawn in to the stern; a little lower than the deck.
    { kind: 'block', poly: [[0.1, -5.15], [3.85, -6.33], [3.85, 6.33], [0.1, 5.15]], z0: 50, z: 55.5, colour: 'steel', receives: true },
    // The flight deck, 56 feet up: narrower abaft its step at 9.5, with a recess at each 5-inch sponson, cut in on
    // the starboard side round the island, and tapering forward to its square end short of the bow.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 53,
      z: 56.3,
      poly: [
        [3.85, -5.3], [9.6, -5.3], [9.6, -6.17], [32.6, -6.17], [33.0, -5.95], [34.6, -5.95], [35.1, -6.17], [41.8, -6.17], [42.1, -5.97], [44.1, -5.97], [44.4, -6.17],
        [73.7, -6.17], [74.2, -5.97], [76.1, -5.97], [76.5, -6.17], [77.5, -6.14], [81, -5.75], [83.5, -5.53], [87, -5.11], [89.5, -4.83], [91.5, -4.61], [94, -4.39], [96.5, -4.25],
        [96.5, 4.4], [91, 4.97], [88, 5.33], [85.5, 5.75], [81.5, 6.11], [79, 6.3], [76.5, 6.3], [76.1, 6.0], [74.2, 6.0], [73.7, 6.17],
        [70.4, 6.17], [70.4, 5.6], [68.6, 5.33], [62.7, 5.33], [62.7, 4.95], [61.45, 4.93], [60.6, 4.56], [54, 4.56], [54, 5.31], [48.25, 5.31], [48.25, 6.17],
        [44.4, 6.17], [44.1, 5.97], [42.1, 5.97], [41.8, 6.17], [35.1, 6.17], [34.6, 5.95], [33.0, 5.95], [32.6, 6.17], [9.6, 6.17], [9.6, 5.3], [3.85, 5.3],
      ],
    },
    { kind: 'lift', on: 'flight', x: 26.45, y: 0, length: 5.6, width: 5.6 },
    { kind: 'lift', on: 'flight', x: 58.9, y: 0, length: 5.7, width: 5.7 },
    // The two lines the plan prints along the flight deck's middle.
    { kind: 'line', on: 'flight', points: [[3.9, -0.39], [96.4, -0.39]] },
    { kind: 'line', on: 'flight', points: [[3.9, 0.39], [96.4, 0.39]] },
    // The island, to starboard, standing on the gallery outboard of the deck's edge: its base, 63 feet up by the
    // side view, the length of the island, with what stands on it level by level.
    {
      kind: 'block',
      id: 'island',
      poly: [[48.25, 5.08], [54, 5.08], [54, 4.6], [60.6, 4.6], [61.45, 5.0], [62.7, 5.0], [62.7, 5.46], [65.4, 5.46], [65.4, 5.2], [68.6, 5.2], [70.4, 5.6], [70.4, 7.1], [66.4, 7.5], [48.25, 7.58]],
      z0: 47.5,
      z: 63,
      colour: 'upper',
      receives: true,
    },
    // Abaft the funnel: a house in four cells, then a broader one, then the steps up to the bridge behind the funnel.
    { kind: 'block', rect: [48.25, 50.33, 5.08, 7.58], z0: 63, z: 66, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [50.33, 52.0, 5.08, 8.0], z0: 63, z: 69, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [52.0, 53.0, 5.25, 7.6], z0: 63, z: 83, colour: 'upper', receives: true },
    { kind: 'block', rect: [52.6, 54.0, 5.75, 7.0], z0: 63, z: 90, colour: 'upperLight', receives: true },
    // The bridge forward of the funnel, its sides walked round at its lower level and chamfered forward: its lower
    // level 80 feet up, its upper 93, and the compass platform on top, 95.
    { kind: 'block', poly: [[54.0, 4.6], [60.6, 4.6], [61.45, 5.0], [61.45, 7.0], [60.6, 7.5], [54.0, 7.5]], z0: 63, z: 80, colour: 'upper', receives: true },
    { kind: 'block', poly: [[56.9, 5.08], [60.6, 5.08], [61.3, 5.5], [61.3, 6.9], [60.6, 7.3], [56.9, 7.3]], z0: 80, z: 93, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [57.2, 59.9, 5.5, 7.0], z0: 93, z: 95, colour: 'upper', receives: true },
    // The round fitting on the bridge forward (a rangefinder), and the pole mast at its after end.
    { kind: 'block', circle: [60.17, 6.36, 0.35], z0: 93, z: 97, colour: 'upper' },
    { kind: 'mast', x: 57.4, y: 6.3, legs: [], z: 105, platform: 0.2, platformZ: 98 },
    // Forward of the bridge: a rounded house to 80 feet, a narrow one, an eight-sided one, and at the island's
    // forward end a round tub with a triple 25 mm mount, trained ahead.
    { kind: 'block', rect: [61.65, 62.73, 4.97, 7.8], z0: 63, z: 80, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [62.73, 65.4, 5.46, 7.2], z0: 63, z: 66, colour: 'upperLight', receives: true },
    { kind: 'block', poly: [[65.4, 5.6], [65.85, 5.2], [67.9, 5.2], [68.6, 5.6], [68.6, 7.0], [67.9, 7.4], [65.85, 7.4], [65.4, 7.0]], z0: 63, z: 68, colour: 'upperLight', receives: true },
    { kind: 'tub', x: 69.5, y: 6.45, r: 0.85, z0: 56, z: 63 },
    triple(69.6, 6.45, 0, 66, false),
    // Abaft the island, outboard: a round tub at the foot of the after mast, which rises through it.
    { kind: 'tub', x: 49.25, y: 8.17, r: 0.45, z0: 50, z: 58 },
    { kind: 'mast', x: 49.25, y: 8.17, legs: [], z: 93.5, platform: 0.25, platformZ: 84 },
    // Beside the funnel, outboard, a round sponson with a searchlight.
    { kind: 'tub', x: 57.9, y: 8.75, r: 0.66, z0: 50, z: 57 },
    { kind: 'searchlight', x: 57.75, y: 8.72, r: 0.3, z: 60 },
    // The funnel, canted out over the starboard side: its trunk leaving the island, and its casing and mouth well
    // outboard of the deck's edge, its black top 120 feet up.
    { kind: 'block', capsule: [54.1, 56.9, 6.3, 7.9], z0: 63, z: 100, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [53.7, 57.1, 7.2, 10.1], z: 120, grating: true, blackTop: true },
  ],
}
