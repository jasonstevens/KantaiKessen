import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The York class's Exeter, from the plan and side view on her page of FM 30-51, "Identification of British Naval
 * Ships" (War Department, 29 December 1941; `art/plans/README.md`): a solid black plan with her decks and fittings
 * in white lines, 1,560 pixels for her 575 feet over all at the scan's 300 dots to the inch, enlarged threefold, and
 * a hatched side view at the plan's scale with no ruled heights. Her hull is the tracer's outline of the plan; her
 * turrets, funnels, decks, bridge, catapults, crane, boats and guns are measured off the plan's pixels in sections
 * across and along her, at the plan's own stations, and her heights off the side view (8.3 pixels to the foot above
 * the foot of her hull). The side view's parts are drawn a few hundredths of her length aft of the plan's, so its
 * heights are matched to the plan's parts by what they are, not by station. A first tracing grown towards a full
 * one: the plan is a small line drawing with no tones, and its fittings at the foot of the masts and between the
 * funnels are read as simple shapes.
 *
 * The page draws her before her refit of 1940-41, with single 4-inch guns, and its caption says "AA guns are now in
 * pairs": the 4-inch here are twin mounts at the single guns' places, marked `offPlan`. Her eight-barrelled
 * pom-poms and the tripod masts of the refit are not in the drawing and not added; her light guns are as drawn.
 */

/** A twin 4-inch mount trained ahead, on its round platform where the plan draws the single gun. */
function fourInch(x: number, y: number): Part[] {
  const offPlan = { plan: 'differs' as const, drawn: 'a single 4-inch gun', source: "the page's own caption, \"AA guns are now in pairs\", and her refit of 1940-41 (Raven and Roberts, British Cruisers of World War Two)" }
  return [
    { kind: 'tub', x, y, r: 0.75, z0: 27, z: 34, mirror: true },
    { kind: 'mount', rect: [x - 0.6, x + 0.6, y - 0.5, y + 0.5], dir: 0, barrels: [[x + 0.6, y - 0.22], [x + 0.6, y + 0.22]], length: 1.4, z: 39, mirror: true, offPlan },
  ]
}

/** A light gun in its shield on the forecastle deck abaft the mainmast, trained abeam as drawn. */
function lightGun(x: number, y: number): Part[] {
  return [{ kind: 'gun', x, y, r: 0.4, dir: 90, length: 0.6, z: 31, mirror: true }]
}

// Her outline in the plan, the edge of her deck: half her breadth at each station, the mean of her two sides.
const hull: Point[] = [
  [0, 0], [0.5, 0.63], [1, 0.85], [3, 1.6], [6, 2.41], [8.5, 2.92], [12, 3.42], [16, 3.86], [20, 4.2], [24, 4.5],
  [28, 4.73], [32, 4.85], [36, 5.05], [40, 5.22], [44, 5.33], [48, 5.4], [52, 5.4], [56, 5.42], [60, 5.36], [64, 5.27],
  [68, 5.12], [72, 4.93], [76, 4.65], [80, 4.37], [84, 4.08], [88, 3.62], [91, 3.05], [94, 2.3], [96, 1.69], [98, 1.05],
  [99.5, 0.45], [100, 0],
]

export const york: ShipRecord = {
  name: 'York class (Exeter)',
  asOf: 'as in the manual of December 1941, her 4-inch guns as refitted',
  planLengthFt: 575,
  hull,
  // The foot of her hatched side at her quarterdeck, about 17 feet up.
  hullZ: 17,
  parts: [
    // The quarterdeck under all, and the forecastle deck from its break abaft the mainmast to the stem: the break
    // drawn as a short point round the after deckhouse, out to her sides 27 per cent of her length from the stern.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 17, z: 18, hull: { from: 0, to: 100, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 18,
      z: 27,
      half: [[23.6, 0], [23.6, 1.5], [27, 2.8], [27.3, 4.55], ...hull.filter(([x]) => x >= 28).map(([x, y]): Point => [x, Math.round((y - 0.15) * 100) / 100])],
    },
    // The deck the bridge and B turret stand on, its sides straight from the foremast to abreast B turret.
    { kind: 'deck', id: 'shelter', surface: 'steel', z0: 27, z: 37, half: [[59.7, 0], [59.7, 3], [74.3, 3], [76.2, 2], [77.4, 1.6], [77.4, 0]] },
    // The main battery: A and B forward, B firing over A, and Y aft, each house outlined round its dark roof.
    { kind: 'turret', dir: 180, half: [[17.8, 0], [17.9, 1], [18.6, 1.7], [19.5, 1.95], [21.5, 1.95], [22.3, 1.5], [22.6, 0]], barbette: [20, 1.6], barrels: [-0.7, 0.7], muzzle: 14.25, z0: 18, barbetteZ: 21, z: 29, barrelZ: 25, barrelWidth: 0.3 },
    { kind: 'turret', dir: 0, half: [[71.3, 0], [71.3, 1.5], [71.8, 2.1], [73, 2.3], [75.6, 2.1], [76.6, 1.4], [77, 0]], barbette: [73.9, 1.7], barrels: [-0.6, 0.6], muzzle: 80, z0: 37, barbetteZ: 40, z: 50, barrelZ: 46, barrelWidth: 0.3 },
    { kind: 'turret', dir: 0, half: [[79, 0], [79, 1.4], [79.6, 1.95], [80.6, 2.1], [82.6, 1.9], [83.4, 1.3], [83.6, 0]], barbette: [81.5, 1.5], barrels: [-0.75, 0.75], muzzle: 86.8, z0: 27, barbetteZ: 30, z: 39, barrelZ: 35, barrelWidth: 0.3 },
    // The breakwater across the forecastle before A turret, a V to her sides.
    { kind: 'block', poly: [[84.4, 3.9], [87.4, 1.2], [87.4, 0], [87.1, 0], [87.1, 1.1], [84.2, 3.7]], z0: 27, z: 30, colour: 'steel', mirror: true },
    // Aft: the rounded fitting at the forecastle's break, the after deckhouse with its director and searchlight,
    // the mainmast between them, and the light guns abeam of it.
    { kind: 'block', capsule: [23.7, 24.5, -1, 1], z0: 27, z: 33, colour: 'upper' },
    { kind: 'block', id: 'after-house', rect: [26.2, 31, -1.45, 1.45], z0: 27, z: 42, colour: 'upper', receives: true },
    { kind: 'block', circle: [27.8, 0, 0.55], z0: 42, z: 50, colour: 'upperLight' },
    { kind: 'searchlight', x: 31.2, y: 0, r: 0.5, z: 47 },
    { kind: 'mast', x: 29.4, y: 0, legs: [], z: 170, platform: 0.3, platformZ: 90 },
    ...lightGun(27.9, 3.1),
    ...lightGun(29.9, 3.1),
    // The two catapults, fixed at angles out to either side from a round platform on the centre line, and the crane
    // whose pillar stands at the starboard catapult's outer end, its jib lying across her to port.
    { kind: 'block', circle: [39.2, 0, 1.9], z0: 27, z: 29, colour: 'steel' },
    { kind: 'block', poly: [[38.81, -0.43], [44.11, -4.83], [44.49, -4.37], [39.19, 0.03]], z0: 31, z: 34, colour: 'steel' },
    { kind: 'block', poly: [[39.05, -0.06], [44.75, 3.34], [44.45, 3.86], [38.75, 0.46]], z0: 31, z: 34, colour: 'steel' },
    { kind: 'block', circle: [44.5, 3.2, 0.8], z0: 27, z: 36, colour: 'upper' },
    { kind: 'jib', from: [44.5, 3.2], to: [40.2, -4.6], z: 45 },
    // The boats in pairs at her sides abreast the funnels.
    { kind: 'block', rect: [46, 51.3, 2.7, 4.75], z0: 27, z: 32, colour: 'boat', mirror: true },
    // Her two upright funnels, the forward one the larger, with the house between them and the searchlights beside
    // the after one; the house before the forward funnel.
    { kind: 'funnel', oval: [44.5, 48, -1, 1], z: 79 },
    { kind: 'searchlight', x: 47.3, y: 1.75, r: 0.45, z: 45, mirror: true },
    { kind: 'block', rect: [48.1, 49.9, -1, 1], z0: 27, z: 45, colour: 'upper' },
    { kind: 'funnel', oval: [50.5, 53.7, -1.15, 1.15], z: 79 },
    { kind: 'block', rect: [53.7, 57.8, -1.1, 1.1], z0: 27, z: 40, colour: 'upper', receives: true },
    // The 4-inch guns, two a side abreast the forward funnel.
    ...fourInch(54, 3.9),
    ...fourInch(59, 3.9),
    // The foremast, and the bridge built up in three levels to the director on its top.
    { kind: 'mast', x: 60.3, y: 0, legs: [], z: 170, platform: 0.3, platformZ: 90 },
    { kind: 'block', id: 'bridge1', half: [[60.6, 0], [60.6, 2.95], [68.5, 2.95], [69.8, 2.2], [69.8, 0]], z0: 37, z: 49, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[61.2, 0], [61.2, 2.4], [67.8, 2.4], [68.8, 1.6], [68.8, 0]], z0: 49, z: 60, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', rect: [62.8, 66.6, -1.9, 1.9], z0: 60, z: 65, colour: 'upper', receives: true },
    { kind: 'block', circle: [64.6, 0, 1], z0: 65, z: 76, colour: 'upperLight' },
  ],
  leftOut: [
    { what: 'A hooked fitting at each side of the forecastle deck abaft the mainmast', at: [31, 32.7, -4.8, 4.8], source: 'FM 30-51\'s plan draws it too small to tell what it is (a boat\'s davits or a torpedo mounting); no other source places it' },
  ],
}
