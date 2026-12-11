import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Danae (D) class, from the plan and side view on "Delhi, Danae, Dauntless, Dragon. Cruisers of the 'D' Class",
 * page 108 of FM 30-51, "Identification of British Naval Ships" (War Department, 29 December 1941; public domain;
 * `art/plans/README.md`): a solid black plan with her decks and fittings in white lines, about 1,490 pixels for her
 * 472 feet over all at the scan's 300 dots to the inch, enlarged threefold, and the page's side view of the Danae
 * group, with no trawler bow, at the plan's scale. Her hull is the tracer's outline of the plan, smoothed where the
 * white lines drawn across her deck run out to her side. Her guns, funnels, torpedo tubes, decks, deckhouses and
 * bridge are read off the plan's pixels in sections across and along her, at the plan's stations, as simple
 * shapes; the side view's parts are drawn about a hundredth of her length aft of the plan's, so its heights are
 * matched to the plan's parts by what they are. A first tracing.
 *
 * Heights are the side view's, above a waterline set so that her forecastle deck stands 20½ feet above it, as the
 * Dragon class sheet of the 1943 FM 30-50 (ONI 201, July 1942) gives: 47½ feet from the waterline and 27 from the
 * forecastle deck to the top of the funnels, which the side view then also gives. The side view draws her low aft,
 * her quarterdeck about 9 feet up, and that is kept.
 *
 * Danae and Dragon are of the Danae group drawn; Durban, of the class's later ships, had a trawler bow, which an
 * overhead drawing hardly shows. The class's three 4-inch guns on the centre line (her data) are not told apart in
 * the plan from the deckhouses they stand on and are not drawn; the two light guns at her sides abreast the funnels
 * are drawn where the plan has them.
 */

/** A 6-inch gun in its open shield on the centre line, at the shield's middle x, its barrel as long as drawn. */
function sixInch(x: number, dir: 0 | 180, length: number, z: number): Part {
  return { kind: 'gun', x, y: 0, r: 0.9, dir, length, z }
}

// Her outline in the plan, the edge of her deck: half her breadth at each station, the mean of her two sides.
const hull: Point[] = [
  [0, 0], [0.5, 0.37], [1.75, 0.9], [3, 1.37], [6, 2.35], [9.25, 3.14], [12, 3.59], [14.5, 3.96], [17, 4.16],
  [20, 4.39], [23, 4.53], [26, 4.66], [29, 4.73], [32, 4.8], [35, 4.88], [38, 4.97], [42, 5.0], [47, 5.03],
  [52, 5.02], [56, 5.02], [60, 4.96], [64, 4.83], [67, 4.7], [70, 4.6], [73, 4.44], [76, 4.29], [79, 4.1],
  [81, 3.98], [83, 3.8], [85, 3.59], [87, 3.35], [89, 3.05], [92, 2.62], [94, 2.2], [97, 1.46], [98.5, 0.9],
  [99.5, 0.42], [100, 0],
]

export const danae: ShipRecord = {
  name: 'Danae (D) class',
  asOf: 'as in the manual of December 1941',
  planLengthFt: 472,
  hull,
  hullZ: 9,
  parts: [
    // The quarterdeck under all, and the forecastle deck from its break at the after control position to the stem.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 8, z: 9, hull: { from: 0, to: 100, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 9,
      z: 20,
      half: [[31.6, 0], [31.6, 4.7], ...hull.filter(([x]) => x >= 32).map(([x, y]): Point => [x, Math.round((y - 0.1) * 100) / 100])],
    },
    // The after superstructure on the quarterdeck: a raised deck pointed aft, from its point 13 per cent of her
    // length from the stern out to her sides' width less a foot or so, and its deckhouse forward to the break.
    { kind: 'deck', id: 'after-shelter', surface: 'steel', z0: 9, z: 20, half: [[13, 0], [16, 1.85], [20.6, 3.3], [27.2, 3.4], [27.5, 1.35], [31.6, 1.35], [31.6, 0]] },
    { kind: 'block', id: 'after-house', rect: [27.6, 31.4, -1.3, 1.3], z0: 20, z: 29, colour: 'upper', receives: true },
    // The after control position over the forecastle's break, built up in two levels to its searchlight.
    { kind: 'block', id: 'after-control', rect: [31.7, 36.3, -1.55, 1.55], z0: 20, z: 31, colour: 'upper', receives: true },
    { kind: 'block', rect: [32.4, 35.7, -1.2, 1.2], z0: 31, z: 38, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 34.1, y: 0, r: 0.55, z: 42 },
    // The mainmast, a pole at the after house's fore end.
    { kind: 'mast', x: 29, y: 0, legs: [], z: 90, platform: 0.25, platformZ: 80 },
    // The 6-inch guns aft: Y on the quarterdeck and X on the after superstructure, both trained aft.
    sixInch(11.9, 180, 2.9, 15),
    sixInch(24.1, 180, 3.1, 26),
    // The centre-line deckhouse amidships under the guns and funnels, narrow abaft the funnels and wider between
    // them and the bridge.
    { kind: 'block', rect: [36.3, 41, -1.35, 1.35], z0: 20, z: 25, colour: 'upper' },
    { kind: 'block', rect: [45, 58.5, -2.2, 2.2], z0: 20, z: 25, colour: 'upper', receives: true },
    // The two sets of triple torpedo tubes a side, on her deck at her sides, fore and aft of the funnels.
    { kind: 'block', rect: [37.6, 42, 3.3, 4.75], z0: 20, z: 24, colour: 'steel', mirror: true },
    { kind: 'block', rect: [57.4, 60.8, 3.3, 4.75], z0: 20, z: 24, colour: 'steel', mirror: true },
    // P gun abaft the funnels on its round platform, trained forward, and Q gun between the forward funnel and the
    // bridge, also trained forward.
    { kind: 'block', poly: [[41, 1.4], [42.2, 3.2], [43.5, 3.7], [45.5, 3.2], [47.3, 2.3], [47.3, -2.3], [45.5, -3.2], [43.5, -3.7], [42.2, -3.2], [41, -1.4]], z0: 20, z: 22, colour: 'steel' },
    sixInch(43.5, 0, 3.1, 28),
    { kind: 'block', poly: [[59.3, 2.2], [61, 3.3], [62.8, 3.2], [64.6, 2.5], [64.6, -2.5], [62.8, -3.2], [61, -3.3], [59.3, -2.2]], z0: 20, z: 22, colour: 'steel' },
    sixInch(61.2, 0, 3.6, 27),
    // The light guns at her sides abreast the house between the funnels.
    { kind: 'gun', x: 52.6, y: 4, r: 0.45, dir: 90, length: 0.6, z: 24, mirror: true },
    // Her two raked funnels, the forward one the broader, and the house between them.
    { kind: 'funnel', oval: [47.85, 50.05, -1.15, 1.15], z: 48 },
    { kind: 'block', rect: [50.2, 53.8, -1.4, 1.4], z0: 25, z: 33, colour: 'upper' },
    { kind: 'funnel', oval: [54, 56.75, -1.3, 1.3], z: 48 },
    // The bridge: its base from Q gun's platform forward, the compass platform over its forward part, and the
    // director's top on the tripod foremast.
    { kind: 'block', id: 'bridge1', rect: [64.6, 72.3, -2.6, 2.6], z0: 20, z: 31, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', rect: [68.6, 72.3, -3.0, 3.0], z0: 31, z: 44, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', rect: [69.2, 71.8, -2.3, 2.3], z0: 44, z: 51, colour: 'upper', receives: true },
    { kind: 'mast', x: 67.6, y: 0, legs: [[66, -1.5], [66, 1.5]], z: 122, platform: 0.3, platformZ: 90 },
    { kind: 'block', circle: [67.2, 0, 1.1], z0: 70, z: 82, colour: 'upperLight' },
    // B gun on its raised platform before the bridge, firing over A, and the deck it stands on, pointed forward.
    { kind: 'deck', id: 'b-gun-deck', surface: 'steel', z0: 20, z: 24, half: [[72.3, 0], [72.3, 3.6], [74, 3.55], [78, 2.6], [81.6, 1.5], [81.6, 0]] },
    { kind: 'block', half: [[73, 0], [73, 2.7], [76, 2.55], [79.6, 1.45], [79.6, 0]], z0: 24, z: 28, colour: 'steel' },
    sixInch(75.5, 0, 3.5, 35),
    // A gun on the forecastle, and the breakwater before it, a V out to her sides.
    sixInch(83.3, 0, 2.3, 27),
    { kind: 'block', poly: [[83.9, 3.55], [86, 0.35], [86.25, 0.35], [84.15, 3.55]], z0: 20, z: 23, colour: 'steel', mirror: true },
  ],
  leftOut: [
    { what: 'Small white marks on the quarterdeck before the after superstructure\'s point', at: [14, 14.8, -1, 1], source: 'FM 30-51\'s plan draws them too small to tell what they are (ventilators or a rangefinder); no other source places them' },
  ],
}
