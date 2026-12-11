import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * HMAS Adelaide, the last of the Town class of 1910, from the plan and side view on "Cruiser Adelaide", page 224 of
 * FM 30-51, "Identification of British Naval Ships" (War Department, 29 December 1941; public domain;
 * `art/plans/README.md`): a solid black plan with her decks and fittings in white lines, about 1,600 pixels for her
 * 462 feet over all at the scan's 300 dots to the inch, enlarged threefold, and a hatched side view at the plan's
 * scale with no ruled heights, drawn in a sea whose waves' mean is taken as her waterline. Her hull is the plan's
 * outline, read off its pixels at each station, the mean of her two sides (the tracer's own outline stops at the
 * white line drawn across her by the mainmast). Her guns, funnels, deckhouses, searchlight platform and bridge are
 * read off the plan's pixels over a grid of hundredths of her length, as simple shapes, with heights from the side
 * view. A first tracing.
 *
 * The page draws her as refitted in 1938-39, with three funnels, but with nine 6-inch guns: a pair abreast on the
 * forecastle, three pairs at her sides and one on the centre line aft, all in open shields. That is her armament as
 * built (Cassells, via Wikipedia; Navypedia): the refit landed one 6-inch gun (the Sea Power Centre's history of
 * her; Cassells; Navypedia), and the Australian War Memorial's photograph of her of 1924 (C351834) notes the pair on
 * the foredeck as "part of her original configuration", the armament being "later modified and rearranged when she
 * was refitted in 1939". So the drawing is older than the refit in its guns, and the record departs from it there:
 * one gun on the forecastle, on the centre line, as her data has it from photographs (`offPlan`). Two small guns at
 * her sides by the mainmast, trained forward, are drawn as light anti-aircraft guns; the three 4-inch guns her data
 * has are not otherwise told apart in the plan.
 *
 * Her length over all is 462 feet 6.5 inches (Cassells, The Capital Ships, p. 5, via Wikipedia; Navypedia's 141.0 m
 * agrees), which the drawing is scaled to.
 */
const refit = 'her written record: one 6-inch gun landed in her refit at Cockatoo Island of 1938-39 (the Sea Power Centre\'s history of her; Cassells, via Wikipedia, "HMAS Adelaide (1918)"; Navypedia), the pair on the foredeck being "part of her original configuration", "modified and rearranged when she was refitted in 1939" (Australian War Memorial, photograph of 1924, C351834); the one left is drawn on the centre line, as her data has it from photographs, at the pair\'s station'

/** A 6-inch gun in its open shield, at the shield's middle, mirrored to port when it is at her side. */
function sixInch(x: number, y: number, dir: 0 | 180, length: number, z: number): Part {
  return { kind: 'gun', x, y, r: 0.85, dir, length, z, mirror: y !== 0 }
}

// Her outline in the plan, the edge of her deck: half her breadth at each station, the mean of her two sides.
const hull: Point[] = [
  [0, 0], [0.5, 0.35], [1, 0.58], [2, 0.98], [4, 1.6], [6, 2.21], [8, 2.73], [10, 3.14], [12, 3.52], [14, 3.82],
  [16, 4.11], [18, 4.33], [20, 4.48], [22, 4.64], [24, 4.76], [26, 4.95], [30, 5.05], [33, 5.17], [36, 5.2],
  [40, 5.27], [45, 5.27], [50, 5.3], [55, 5.36], [60, 5.36], [64.25, 5.23], [67.25, 5.07], [70, 4.98], [72.75, 4.89],
  [75, 4.8], [77, 4.63], [79.5, 4.48], [83.25, 4.15], [86.25, 3.72], [89.25, 3.2], [92.25, 2.56], [95, 1.8],
  [98, 0.89], [99.5, 0.32], [100, 0],
]

export const adelaide: ShipRecord = {
  name: 'Town class of 1910 (Adelaide)',
  asOf: 'as in the manual of December 1941',
  planLengthFt: 462,
  hull,
  hullZ: 10,
  parts: [
    // The quarterdeck under all, and the forecastle deck from its after end, pointed aft round the after
    // deckhouse, to the stem.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 9, z: 10, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 10, z: 20, half: [[18.9, 0], [18.9, 2], [19.6, 2.9], [24, 3.3], [24.2, 4.66], ...hull.filter(([x]) => x >= 26).map(([x, y]): Point => [x, Math.round((y - 0.1) * 100) / 100])] },
    // The after gun on the quarterdeck, trained aft; the after deckhouse and the narrow house forward of it to the
    // mainmast; and the after pair of side guns, trained aft.
    sixInch(17.5, 0, 180, 3.9, 18),
    { kind: 'block', id: 'after-house', rect: [20, 24, -2.7, 2.7], z0: 20, z: 27, colour: 'upper', receives: true },
    { kind: 'block', rect: [24, 29.5, -1.3, 1.3], z0: 20, z: 25, colour: 'upper' },
    sixInch(26.6, 3.9, 180, 2.9, 25),
    // The mainmast, its derrick stowed forward along the centre line, and the light guns abreast it.
    { kind: 'mast', x: 29.9, y: 0, legs: [], z: 85, platform: 0.25, platformZ: 75 },
    { kind: 'jib', from: [29.9, 0], to: [35.2, 0], z: 30 },
    { kind: 'gun', x: 31.3, y: 4, r: 0.45, dir: 0, length: 1.2, z: 24, mirror: true },
    // The after control position: a house with its two searchlights and the tower between them, and the house
    // forward of it.
    { kind: 'block', id: 'after-control', rect: [35, 41.8, -2, 2], z0: 20, z: 30, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 36.6, y: 0, r: 0.45, z: 42 },
    { kind: 'block', rect: [37.6, 38.2, -0.5, 0.5], z0: 30, z: 46, colour: 'upper' },
    { kind: 'searchlight', x: 39.1, y: 0, r: 0.45, z: 42 },
    { kind: 'block', rect: [41.8, 45.6, -1.3, 1.3], z0: 20, z: 34, colour: 'upper' },
    // The three funnels, the after one the smallest, raked; the searchlight platform across her between the after
    // two, a searchlight at each end; the side guns abreast the after funnel.
    { kind: 'funnel', circle: [46.65, 0, 1.05], z: 52 },
    sixInch(50.3, 3.9, 0, 3.2, 26),
    { kind: 'funnel', circle: [53.15, 0, 1.35], z: 54 },
    { kind: 'block', rect: [56.4, 57.3, -3, 3], z0: 20, z: 30, colour: 'steel' },
    { kind: 'block', oval: [55.5, 58.1, 2.5, 4.2], z0: 20, z: 30, colour: 'steel', mirror: true },
    { kind: 'searchlight', x: 56.8, y: 3.35, r: 0.5, z: 34, mirror: true },
    { kind: 'funnel', circle: [61.35, 0, 1.35], z: 53 },
    // The houses along the centre line forward to the bridge, the first standing in the forward funnel's place.
    { kind: 'block', rect: [63.1, 65.5, -1.3, 1.3], z0: 20, z: 35, colour: 'upper' },
    { kind: 'block', rect: [65.7, 71.3, -1.3, 1.3], z0: 20, z: 27, colour: 'upper', receives: true },
    // The forward pair of side guns abreast the bridge, trained forward.
    sixInch(70, 4, 0, 3.6, 27),
    // The foremast, and the bridge: its base pointed forward over the forecastle, three levels on it and the top.
    { kind: 'mast', x: 71, y: 0, legs: [[69.6, -1], [69.6, 1]], z: 140, platform: 0.3, platformZ: 80 },
    { kind: 'block', id: 'bridge1', poly: [[71.5, -3.4], [74, -3.3], [77.8, -2], [78.3, -0.8], [78.3, 0.8], [77.8, 2], [74, 3.3], [71.5, 3.4]], z0: 20, z: 27, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', rect: [72, 77.7, -2, 2], z0: 27, z: 36, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', rect: [72.5, 77.2, -1.8, 1.8], z0: 36, z: 44, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge4', rect: [73, 76.8, -1.5, 1.5], z0: 44, z: 51, colour: 'upper', receives: true },
    { kind: 'block', circle: [71.2, 0, 0.9], z0: 62, z: 80, colour: 'upperLight' },
    // The forward gun on the forecastle, trained forward, where the drawing has a pair abreast.
    { kind: 'gun', offPlan: { plan: 'differs', source: refit, drawn: 'a pair of 6-inch guns abreast on the forecastle', what: '6-inch gun' }, x: 81, y: 0, r: 0.85, dir: 0, length: 3.6, z: 27 },
  ],
}
