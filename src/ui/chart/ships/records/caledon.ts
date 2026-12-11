import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The C class's Caledon group, from the plan and side view on "Cruisers, Caledon Class", page 116 of FM 30-51,
 * "Identification of British Naval Ships" (War Department, 29 December 1941; public domain; `art/plans/README.md`):
 * a solid black plan with her decks and fittings in white lines, about 1,560 pixels for her 450 feet over all at
 * the scan's 300 dots to the inch, enlarged threefold, and a hatched side view with no ruled heights. Her hull is
 * the tracer's outline of the plan, smoothed where the fittings at her sides break it. Her guns, funnels, torpedo
 * tubes, deckhouses and bridge are read off the plan's pixels over a grid of hundredths of her length, as simple
 * shapes. The side view is printed about 5 per cent longer than the plan, so its parts lie forward of the plan's
 * by up to four hundredths of her length at the bow, and its heights are matched to the plan's parts by what they
 * are; its scale is her length over all, its waterline set at the foot of her hatched side forward (the foot drawn
 * a few feet lower aft). A first tracing.
 *
 * The plan draws her five 6-inch guns on the centre line (Y on the quarterdeck, X over it on the after
 * superstructure, Q abaft the after funnel, B between the forward funnel and the bridge, A on the forecastle), her
 * two funnels, the forward one the broader, the twin torpedo tubes at her sides, staggered, the two 3-inch
 * anti-aircraft guns abreast the forward funnel and the tripod foremast. The print is blotted over her quarterdeck
 * aft of Y gun; nothing is read there but her outline.
 */

/** A 6-inch gun in its open shield on the centre line, at the shield's middle, its barrel as long as drawn. */
function sixInch(x: number, dir: 0 | 180, length: number, z: number): Part {
  return { kind: 'gun', x, y: 0, r: 0.95, dir, length, z }
}

// Her outline in the plan, the edge of her deck: half her breadth at each station, the mean of her two sides.
const hull: Point[] = [
  [0, 0], [1.5, 0.75], [4.25, 1.75], [9, 2.83], [13, 3.43], [15.5, 3.76], [18.75, 4.01], [22, 4.27], [24.75, 4.46],
  [27.5, 4.56], [30.25, 4.68], [35.5, 4.75], [46, 4.75], [54.25, 4.72], [57.5, 4.65], [60.25, 4.56], [63, 4.49],
  [65.5, 4.4], [68, 4.33], [70.75, 4.21], [74, 4.08], [76.5, 3.94], [79, 3.72], [81.75, 3.56], [84.25, 3.3],
  [87.25, 3.05], [90.5, 2.73], [93.5, 2.12], [97, 1.2], [99, 0.6], [100, 0],
]

export const caledon: ShipRecord = {
  name: 'C class (Caledon group)',
  asOf: 'as in the manual of December 1941',
  planLengthFt: 450,
  hull,
  hullZ: 9,
  parts: [
    // The quarterdeck under all, and the forecastle deck forward of the after superstructure's point, its after
    // part the after superstructure's deck, a V out to her sides.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 8, z: 9, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 9, z: 18, half: [[13.6, 0], [13.6, 1.1], [20, 3.4], [27.4, 3.6], [27.4, 4.45], ...hull.filter(([x]) => x >= 30).map(([x, y]): Point => [x, Math.round((y - 0.1) * 100) / 100])] },
    // Y gun on the quarterdeck and X on the after superstructure, both trained aft.
    sixInch(12.8, 180, 3.8, 15),
    sixInch(25.5, 180, 3.9, 23),
    // The shelter deck along the centre line from the after superstructure to the bridge, widened round Q gun's
    // platform abaft the after funnel, with the after control position on it and the mainmast.
    { kind: 'deck', id: 'shelter', surface: 'steel', z0: 18, z: 24, half: [[27.5, 0], [27.5, 2.2], [44, 2.2], [46.3, 3.5], [50, 3.5], [50.5, 2.3], [67.3, 2.3], [67.3, 0]] },
    { kind: 'mast', x: 32, y: 0, legs: [], z: 80, platform: 0.25, platformZ: 50 },
    { kind: 'block', id: 'after-control', half: [[34.5, 0], [34.5, 1.45], [37.7, 1.45], [37.7, 0]], z0: 24, z: 32, colour: 'upper', receives: true },
    { kind: 'block', rect: [35, 37.2, -1, 1], z0: 32, z: 40, colour: 'upper' },
    sixInch(46.3, 0, 3.2, 28),
    // The twin torpedo tubes, two a side and staggered, the port pair farther forward.
    { kind: 'block', rect: [28.8, 33.4, 3.2, 4.4], z0: 18, z: 22, colour: 'steel' },
    { kind: 'block', rect: [44.6, 48, 3.4, 4.4], z0: 18, z: 22, colour: 'steel' },
    { kind: 'block', rect: [38.2, 42.3, -4.4, -3.6], z0: 18, z: 22, colour: 'steel' },
    { kind: 'block', rect: [48.2, 51.6, -4.4, -3.6], z0: 18, z: 22, colour: 'steel' },
    // The two funnels, the after one round and the forward one the broader, with the house between them, and the
    // 3-inch guns abreast the forward funnel.
    { kind: 'funnel', oval: [51.8, 54.1, -1.1, 1.1], z: 42 },
    { kind: 'block', rect: [54.6, 57.1, -1.75, 1.75], z0: 24, z: 28, colour: 'upper' },
    { kind: 'funnel', oval: [59.1, 62.3, -1.3, 1.3], z: 41 },
    { kind: 'gun', x: 60.1, y: 3.2, r: 0.55, dir: 0, length: 0.9, z: 26, mirror: true },
    // B gun before the bridge, trained forward.
    sixInch(71.4, 0, 2.5, 26),
    // The tripod foremast and the bridge: its base, the compass platform with its rounded front, the spotting top
    // and director on the tripod.
    { kind: 'mast', x: 74.9, y: 0, legs: [[73.1, -1.8], [73.1, 1.7]], z: 100, platform: 0.3, platformZ: 72 },
    { kind: 'block', id: 'bridge1', rect: [73.4, 78, -2.5, 2.5], z0: 18, z: 28, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', rect: [74.2, 79.9, -1.9, 1.9], z0: 28, z: 40, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', oval: [77.6, 80, -1.2, 1.2], z0: 40, z: 45, colour: 'upper', receives: true },
    { kind: 'block', circle: [75.6, 0, 1], z0: 50, z: 58, colour: 'upper' },
    { kind: 'block', circle: [75.8, 0, 0.8], z0: 58, z: 72, colour: 'upperLight' },
    // The screen before the bridge and the breakwater before A gun, each a V out to her sides; A gun.
    { kind: 'block', poly: [[77.3, 3.8], [80, 1.4], [80.25, 1.4], [77.55, 3.8]], z0: 18, z: 21, colour: 'steel', mirror: true },
    sixInch(83.1, 0, 4.2, 25),
    { kind: 'block', poly: [[84.4, 3.4], [86.3, 0.4], [86.55, 0.4], [84.65, 3.4]], z0: 18, z: 21, colour: 'steel', mirror: true },
  ],
}
