import type { Part, ShipRecord } from '../record.ts'

/**
 * Yorktown, Enterprise and Hornet, from Yorktown's booklet of general plans (Newport News Shipbuilding, drawing
 * 200-365, Bu. C&R 216497, finished plan of 21 July 1937; the National Archives, public domain, on Wikimedia Commons;
 * `art/plans/README.md`): its plate of the forecastle deck and the platforms above the main deck. That plate draws
 * her hull at the forecastle and hangar deck, the three lifts' trunks, the island's base and uptakes, and dashed over
 * them the flight deck's ends, its bulge beside the island, the gallery walkways and the four 5-inch gun platforms.
 * It shows her as completed in 1937, before the 1.1-inch guns of 1941 (the class's `asOf` is 7 December 1941).
 *
 * Outlines are read off the plate at its stations (frames 4 feet apart, frame 0 at x 97.7), across her from both
 * sides; the record's hundred units are her 824 feet 9 inches overall, the flight deck's after end to the stem.
 * The booklet's flight deck, island and outboard profile sheets are not in the public domain scans (the National
 * Archives' file of her plans has only this general plan), so the island's levels are from Hornet's booklet plate
 * "Steam heating system in island" (the levels and their frames), and the heights from the earlier record's side
 * view (FM 30-50) and Hornet's booklet (the gallery deck 8 feet 6 inches below the flight deck): each `offPlan`.
 */

/** Frame to station: frame 40 at x 78.3, frames 4 feet apart. */
const frame = (f: number): number => Math.round((78.3 + (40 - f) * 0.486) * 100) / 100

const ISLAND_HEIGHTS = 'heights from the earlier record\'s reading of the side view in FM 30-50 (October 1941), with 8 feet a level'
const HORNET_ISLAND = 'Hornet\'s booklet of general plans, plate 63, "Steam heating system in island" (the National Archives, 75842342): the level\'s frames'

/** A 5-inch/38 on its tub at the edge of a gun platform, trained outboard and fore or aft. */
function fiveInch(x: number, y: number, dir: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.6, z0: 44, z: 47.5 },
    { kind: 'gun', x, y, r: 0.3, dir, length: 1.9, z: 49 },
  ]
}

export const enterprise: ShipRecord = {
  name: 'Yorktown class',
  asOf: 'as completed in 1937, the booklet of general plans',
  planLengthFt: 824.75,
  // The hull at the forecastle and hangar deck, the mean of its two sides: the open stern's transom at frame 186,
  // aft of which only the flight deck and the after platform under it reach.
  hull: [
    [6.2, 0], [6.2, 4.75], [6.8, 5.2], [7.5, 5.5], [14, 5.4], [18, 4.95], [26, 5.1], [35, 5.4], [40, 5.45], [62, 5.45],
    [68, 5.3], [75, 5.05], [80, 4.95], [85, 4.75], [89, 4.5], [91, 4.28], [93, 3.93], [95, 3.5], [97, 2.6], [98.5, 1.7], [99.5, 0.7], [100, 0],
  ],
  hullZ: 40,
  parts: [
    // The gallery walkways the plate draws dashed outboard of the flight deck, on the gallery deck.
    { kind: 'block', id: 'walkwayPort', poly: [[22, -5.2], [35, -5.45], [78.9, -5.45], [78.9, -6.05], [72.5, -6.05], [72.5, -6.55], [71.8, -6.55], [71.8, -6.3], [35, -6.2], [26, -5.9], [22, -5.4]], z0: 45.5, z: 46.5, colour: 'steel' },
    { kind: 'block', id: 'walkwayAftStarboard', poly: [[22, 5.2], [43, 5.45], [43, 6.1], [37, 6.1], [33, 5.6], [26, 5.4], [22, 5.35]], z0: 45.5, z: 46.5, colour: 'steel' },
    { kind: 'block', id: 'walkwayForwardStarboard', poly: [[63.8, 5.45], [78.9, 5.45], [78.9, 6.05], [67.6, 6.05], [65, 6.4], [63.8, 6.4]], z0: 45.5, z: 46.5, colour: 'steel' },
    // The four 5-inch gun platforms, each with two guns on tubs at its edge.
    { kind: 'block', id: 'gunsAftPort', poly: [[7.6, -5.45], [14.6, -5.4], [14, -6.05], [7.6, -6.05]], z0: 44, z: 46.5, colour: 'steel', receives: true },
    { kind: 'block', id: 'gunsAftStarboard', poly: [[7.6, 5.45], [14.6, 5.4], [14, 6.05], [7.6, 6.05]], z0: 44, z: 46.5, colour: 'steel', receives: true },
    { kind: 'block', id: 'gunsForwardPort', poly: [[78.9, -5.45], [86.6, -5.3], [86.6, -5.7], [86, -6.05], [79.5, -6.05], [78.9, -5.9]], z0: 44, z: 46.5, colour: 'steel', receives: true },
    { kind: 'block', id: 'gunsForwardStarboard', poly: [[78.9, 5.45], [86.6, 5.3], [86.6, 5.7], [86, 6.05], [79.5, 6.05], [78.9, 5.9]], z0: 44, z: 46.5, colour: 'steel', receives: true },
    ...fiveInch(8.6, -5.75, 180),
    ...fiveInch(12.5, -5.75, 180),
    ...fiveInch(8.6, 5.75, 180),
    ...fiveInch(12.5, 5.75, 180),
    ...fiveInch(81.1, -5.75, 0),
    ...fiveInch(84.6, -5.75, 0),
    ...fiveInch(81.4, 5.75, 0),
    ...fiveInch(84.7, 5.75, 0),
    // The flight deck: its after end and its narrowed forward end as the plate draws them over the stern and the
    // bow, its sides along the hull's, and its bulge beside the island out to the line drawn there.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      offPlan: { plan: 'added', source: 'her flight deck\'s sides between its ends, which the plate draws only by the gallery walkways and the hull\'s side under them: taken as the hull\'s side', what: 'flight deck sides' },
      z0: 52,
      z: 55,
      poly: [
        [0, -5], [18, -5], [22, -5.2], [35, -5.45], [78.9, -5.45], [86.6, -5.3], [93.9, -5.2], [98.6, -3.45],
        [98.6, 3.45], [93.9, 5.2], [86.6, 5.3], [78.9, 5.45], [63.8, 5.45], [63.8, 6.85], [43, 6.85], [43, 5.45], [22, 5.2], [18, 5], [0, 5],
      ],
    },
    // The three lifts, over their trunks as the plate draws them (the middle one to starboard of the centre line).
    { kind: 'lift', on: 'flight', x: 10.6, y: 0.07, length: 5.8, width: 5.35 },
    { kind: 'lift', on: 'flight', x: 39.55, y: 0.97, length: 5.7, width: 5.26 },
    { kind: 'lift', on: 'flight', x: 82.3, y: 0, length: 5.4, width: 5.7 },
    // Not in the plate: arrester wires, the two flight deck catapults and the deck's painted lines.
    { kind: 'wires', on: 'flight', offPlan: { plan: 'added', source: 'arrester gear, which the general plans of the decks below don\'t draw: its span and number of wires approximate' }, from: 15, to: 34, count: 9, halfWidth: 4.1 },
    { kind: 'track', on: 'flight', offPlan: { plan: 'added', source: 'her two flight deck catapults, in the written record; their places approximate' }, from: 86, to: 97.5, y: -1.9 },
    { kind: 'track', on: 'flight', offPlan: { plan: 'added', source: 'her two flight deck catapults, in the written record; their places approximate' }, from: 86, to: 97.5, y: 1.9 },
    { kind: 'stripes', on: 'flight', offPlan: { plan: 'added', source: 'the painted lines of US carriers of the time, which the plans leave off' }, from: 3, to: 97, y: [-3.3, 0, 3.3] },
    // The island, frames 71 to 106. Its base on the flight deck is the plate's: the uptakes and air intakes in a
    // house at the deck's edge from x 46.3 to 63.4. Its levels above are Hornet's.
    { kind: 'block', id: 'island', poly: [[46.3, 2.2], [63.4, 2.2], [63.4, 5.55], [46.3, 5.55]], z0: 55, z: 64, colour: 'upper', receives: true },
    { kind: 'block', id: 'communicationPlatform', offPlan: { plan: 'added', source: `${HORNET_ISLAND}, 72 to 106; ${ISLAND_HEIGHTS}` }, poly: [[frame(106), 2.3], [frame(72), 2.3], [frame(72), 5.5], [frame(106), 5.5]], z0: 64, z: 72, colour: 'upper', receives: true },
    {
      kind: 'block',
      id: 'flagBridge',
      offPlan: { plan: 'added', source: `${HORNET_ISLAND}, 71 to 106 with its rounded front; ${ISLAND_HEIGHTS}` },
      poly: [[frame(106), 2.4], [frame(74), 2.4], [frame(72), 2.8], [frame(71), 3.85], [frame(72), 4.9], [frame(74), 5.4], [frame(106), 5.4]],
      z0: 72,
      z: 80,
      colour: 'upper',
      receives: true,
    },
    {
      kind: 'block',
      id: 'navigatingBridge',
      offPlan: { plan: 'added', source: `${HORNET_ISLAND}, the pilot house, chart house and passage from 71 to 94; ${ISLAND_HEIGHTS}` },
      poly: [[frame(94), 2.5], [frame(74), 2.5], [frame(72), 2.9], [frame(71), 3.85], [frame(72), 4.8], [frame(74), 5.3], [frame(94), 5.3]],
      z0: 80,
      z: 88,
      colour: 'upperLight',
      receives: true,
    },
    { kind: 'block', id: 'secondaryConning', offPlan: { plan: 'added', source: `${HORNET_ISLAND}, the secondary conning station, 102 to 106; ${ISLAND_HEIGHTS}` }, rect: [frame(106), frame(102), 2.5, 5.3], z0: 80, z: 88, colour: 'upperLight' },
    // The funnel over the plate's three uptakes, x 48.3 to 56.1.
    { kind: 'funnel', offPlan: { plan: 'differs', drawn: 'the three uptakes in the island\'s base', source: 'the uptakes\' span on the plate, carried up as one funnel as photographs show her; its height from FM 30-50', what: 'funnel' }, capsule: [48.3, 56.1, 3.0, 5.2], z: 105, uptakes: 3 },
    { kind: 'mast', offPlan: { plan: 'added', source: 'her tripod mast, as the earlier record read it off FM 30-50' }, x: 58.2, y: 3.85, legs: [[57.6, 2.7], [57.6, 5.0]], z: 140, platform: 0.55, platformZ: 115 },
    // The 1.1-inch quadruple mounts of 1941 (the class's data), two before and two abaft the island.
    { kind: 'mount', offPlan: { plan: 'added', source: 'the class\'s data: four quadruple 1.1-inch mounts before and abaft the island, fitted in 1941, after the plan; places approximate' }, rect: [64.2, 65.6, 3.0, 4.2], dir: 0, barrels: [[65.6, 3.3], [65.6, 3.5], [65.6, 3.7], [65.6, 3.9]], length: 0.6, z: 58 },
    { kind: 'mount', offPlan: { plan: 'added', source: 'the class\'s data: four quadruple 1.1-inch mounts before and abaft the island, fitted in 1941, after the plan; places approximate' }, rect: [64.2, 65.6, 4.5, 5.7], dir: 0, barrels: [[65.6, 4.8], [65.6, 5.0], [65.6, 5.2], [65.6, 5.4]], length: 0.6, z: 58 },
    { kind: 'mount', offPlan: { plan: 'added', source: 'the class\'s data: four quadruple 1.1-inch mounts before and abaft the island, fitted in 1941, after the plan; places approximate' }, rect: [44.4, 45.8, 3.0, 4.2], dir: 180, barrels: [[44.4, 3.3], [44.4, 3.5], [44.4, 3.7], [44.4, 3.9]], length: 0.6, z: 58 },
    { kind: 'mount', offPlan: { plan: 'added', source: 'the class\'s data: four quadruple 1.1-inch mounts before and abaft the island, fitted in 1941, after the plan; places approximate' }, rect: [44.4, 45.8, 4.5, 5.7], dir: 180, barrels: [[44.4, 4.8], [44.4, 5.0], [44.4, 5.2], [44.4, 5.4]], length: 0.6, z: 58 },
    // Not in the plan: a deck park, to see aircraft against the deck.
    { kind: 'aircraft', offPlan: { plan: 'added', source: 'none: a deck park, to see aircraft against the deck' }, spanM: 12.6, at: [[18, -2.75], [22.4, -2.75], [26.8, -2.75], [31.2, -2.75], [20.2, 2.75], [24.6, 2.75], [29, 2.75], [33.4, 2.75]], z: 62 },
  ],
  leftOut: [
    { what: 'the motor launch, dinghies and punt on the after platform', at: [1.7, 6.2, -4.5, 4.5], source: 'stowed under the flight deck\'s after end, which hides them from above' },
    { what: 'the two sailing whaleboats and the motor whaleboat beside the island', at: [44.5, 58.5, 5.6, 6.9], source: 'stowed under the flight deck\'s bulge beside the island, which hides them from above' },
    { what: 'the forecastle deck\'s fittings (capstans, wildcats, bitts, hawse pipes) and the hangar\'s rooms', at: [62, 100, -5.5, 5.5], source: 'under the flight deck, which hides them from above' },
  ],
}
