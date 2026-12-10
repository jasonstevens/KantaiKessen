import type { Point, ShipRecord } from '../record.ts'

/**
 * New Mexico, Mississippi and Idaho as rebuilt in 1931-34, with a tower bridge in place of their cage masts, from the
 * line drawing of the "Idaho class" in FM 30-50 of October 1941 (`art/plans/README.md`), redone as a full tracing on
 * 11 December 2026: no larger plan of the class (her builder's booklet of general plans) is on Wikimedia Commons or
 * elsewhere in the public domain online. The plan is a line diagram at about 5 pixels to the foot, the turrets' armour
 * hatched. It was cut from the page the wrong way about, her stern to the right (the catapult on her quarterdeck and
 * the one on the third turret's roof, her tower forward of the funnel in the side view), and is now turned end for end.
 * Every outline and station here is measured off its pixels, which `scripts/tracePlan.ts` fits to the record's
 * hundred units, her length of 624 feet: her outline, the deck's edge (the solid line) and her bulges (the dashed),
 * the four turrets with their barbettes, the superstructure deck with the sponsons of her eight 5-inch AA guns, the
 * funnel on its searchlight platform, the tower and bridge, the after tower and mainmast, the forward 5-inch casemate
 * guns, the boat cranes and both catapults. The side view is a silhouette without a scale, so heights are read
 * against her length, at 3.9 pixels to the foot of the page as shown above the waterline it draws. What the plan
 * draws that the record leaves out is listed (`leftOut`).
 */

/** Her deck's edge, the plan's solid line: half her breadth at each station. */
const DECK: Point[] = [
  [0, 0], [2, 1.1], [5, 2.9], [10, 4.7], [15, 5.9], [20, 6.8], [25, 7.25], [30, 7.6], [35, 7.75], [60, 7.8], [65, 7.5], [70, 6.85],
  [75, 6.3], [80, 5.75], [85, 4.9], [90, 3.85], [95, 2.9], [98, 2.05], [99.9, 1.3],
]

/** The part of the deck from `from` to `to`, as a starboard half for a deck part. */
function deckHalf(from: number, to: number): Point[] {
  const at = (x: number): number => {
    let previous: Point = [0, 0]
    for (const point of DECK) {
      if (x <= point[0]) return previous[1] + ((point[1] - previous[1]) * (x - previous[0])) / (point[0] - previous[0] || 1)
      previous = point
    }
    return previous[1]
  }
  const inside = DECK.filter(([x]) => x > from && x < to)
  return [[from, 0], [from, at(from)], ...inside, [to, at(to)], [to, 0]]
}

export const newMexico: ShipRecord = {
  name: 'New Mexico class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 624,
  // Her outline seen from above: the deck's edge at her ends, her bulges (the plan's dashed line) amidships.
  hull: [
    [0, 0], [1, 0.7], [3, 1.8], [5, 2.9], [10, 4.7], [15, 6], [20, 7], [25, 7.7], [30, 8.2], [35, 8.55], [40, 8.65], [60, 8.65],
    [65, 8.45], [70, 7.9], [75, 7.3], [80, 6.1], [85, 4.95], [90, 3.9], [95, 2.9], [98, 2.05], [99.5, 1.4], [100, 0],
  ],
  hullZ: 14,
  parts: [
    // The quarterdeck, and the deck a level up from just abaft the after turrets to the bow.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 14, z: 18, half: deckHalf(0, 18) },
    { kind: 'deck', id: 'main', surface: 'planking', z0: 14, z: 26, half: deckHalf(18, 99.9) },
    // The main battery: four triple 14-inch turrets, the inner pair firing over the outer, each on its barbette as
    // the plan rings it; the third turret's barrels drawn reaching out over the fourth's roof, the second's over the first's.
    { kind: 'turret', dir: 180, half: [[18.6, 1.6], [19.2, 2.5], [24.6, 2.5], [25.1, 1.8], [25.1, 0]], barbette: [21.4, 2.8], barrels: [-1, 0, 1], muzzle: 13.15, z0: 26, barbetteZ: 28, z: 34, barrelZ: 31 },
    { kind: 'turret', dir: 180, half: [[26.6, 1.6], [27.2, 2.5], [32.6, 2.5], [33.1, 1.8], [33.1, 0]], barbette: [29.1, 2.8], barrels: [-1, 0, 1], muzzle: 19.4, z0: 26, barbetteZ: 41, z: 51, barrelZ: 45 },
    { kind: 'turret', dir: 0, half: [[65.8, 0], [65.8, 1.8], [66.3, 2.5], [71.7, 2.5], [72.3, 1.6]], barbette: [69.9, 2.8], barrels: [-0.95, 0.1, 1.1], muzzle: 78.9, z0: 36, barbetteZ: 41, z: 50, barrelZ: 45 },
    { kind: 'turret', dir: 0, half: [[73.4, 0], [73.4, 1.8], [73.9, 2.5], [79.2, 2.5], [79.8, 1.6]], barbette: [77.25, 2.8], barrels: [-0.8, 0.15, 1.1], muzzle: 84.8, z0: 26, barbetteZ: 28, z: 35, barrelZ: 31 },
    // The two catapults: one on her quarterdeck, the other on the third turret's roof, angled across it.
    { kind: 'block', rect: [3.05, 13.1, -0.3, 0.5], z0: 18, z: 21, colour: 'steel', receives: true },
    { kind: 'block', poly: [[24, 1.6], [35, -0.4], [35, 0.25], [24, 2.4]], z0: 51, z: 53, colour: 'steel' },
    // The superstructure deck, pointed aft, with the sponsons of the AA guns at its sides and stepping in forward to
    // the second turret's barbette.
    {
      kind: 'block',
      id: 'level01',
      half: [[35.9, 0], [35.9, 1.1], [37.1, 2.7], [39.3, 4.9], [41.1, 5.6], [44.5, 5.6], [44.6, 6.1], [46.9, 6.1], [47.3, 7], [54.2, 7], [54.6, 6], [59.6, 6], [60.9, 4.65], [64.8, 4.6], [65.8, 3.6], [65.8, 0]],
      z0: 26,
      z: 36,
      colour: 'steel',
      receives: true,
    },
    // Her eight single 5-inch AA guns, each on its round mounting, trained ahead as drawn.
    { kind: 'gun', x: 44.3, y: 5.05, r: 0.55, dir: 0, length: 1.7, z: 42, mirror: true },
    { kind: 'gun', x: 48.1, y: 6.25, r: 0.55, dir: 0, length: 1.7, z: 42, mirror: true },
    { kind: 'gun', x: 53.2, y: 6.2, r: 0.55, dir: 0, length: 1.6, z: 42, mirror: true },
    { kind: 'gun', x: 57.9, y: 5.15, r: 0.55, dir: 0, length: 1.6, z: 42, mirror: true },
    // The boat cranes, their jibs stowed reaching aft along the deck.
    { kind: 'jib', from: [50.3, 4.3], to: [42.3, 4.25], z: 50 },
    { kind: 'jib', from: [50.3, -4.3], to: [42.3, -4.25], z: 50 },
    // The after superstructure: the low house along the centre line, the base of the after tower, its director and
    // the mainmast.
    { kind: 'block', rect: [35.9, 39.2, -0.6, 0.6], z0: 36, z: 40, colour: 'steel', receives: true },
    { kind: 'block', id: 'afterTower', rect: [39.2, 43, -2.2, 2.2], z0: 36, z: 46, colour: 'upper', receives: true },
    { kind: 'block', circle: [40.6, 0, 1], z0: 46, z: 72, colour: 'upper', receives: true },
    { kind: 'block', rect: [40.1, 41.1, -0.6, 0.6], z0: 72, z: 78, colour: 'upperLight' },
    { kind: 'mast', x: 39.8, y: 0, legs: [], z: 122, platform: 0.3, platformZ: 100 },
    // The funnel, on the bow-tie platform of its four searchlights, and the house between it and the tower.
    { kind: 'block', half: [[49.5, 0], [49.5, 1], [49.1, 2.7], [52.7, 2.7], [52.3, 1], [52.3, 0]], z0: 36, z: 57, colour: 'steel', receives: true },
    { kind: 'searchlight', x: 50.3, y: 2.15, r: 0.3, z: 60, mirror: true },
    { kind: 'searchlight', x: 51.6, y: 2.15, r: 0.3, z: 60, mirror: true },
    { kind: 'funnel', oval: [49.5, 52.5, -0.95, 0.95], z: 87, blackTop: true },
    { kind: 'block', rect: [52.5, 54.6, -0.7, 0.7], z0: 36, z: 50, colour: 'upper', receives: true },
    // The tower bridge: the bridge's house, the tower over it with the main battery's director on top and the
    // foremast; forward of it the 02 level carrying the forward guns and the conning tower, its armour hatched.
    { kind: 'block', id: 'bridge', rect: [55.7, 61.2, -2.05, 2.05], z0: 36, z: 60, colour: 'upper', receives: true },
    { kind: 'block', id: 'tower', half: [[54.6, 0], [54.6, 0.7], [56.1, 1.2], [58, 1.2], [59.3, 0.6], [59.3, 0]], z0: 60, z: 100, colour: 'upper', receives: true },
    { kind: 'block', circle: [56.1, 0, 0.8], z0: 100, z: 106, colour: 'upperLight' },
    { kind: 'mast', x: 56.1, y: 0, legs: [], z: 112, platform: 0.3, platformZ: 106 },
    { kind: 'block', id: 'level02', half: [[59.3, 0], [59.3, 3.7], [61.5, 3.8], [63.6, 3.6], [65.1, 2], [65.1, 0]], z0: 36, z: 46, colour: 'steel', receives: true },
    { kind: 'block', oval: [62.3, 64.8, -1.9, 1.9], z0: 46, z: 54, colour: 'upper', receives: true },
    // The forward 5-inch casemate guns either side of the second turret, one trained ahead and one out on the bow.
    { kind: 'casemate', x: 65.9, y: 3.1, dir: 0, length: 3.2, r: 0.45, z0: 26, z: 34, mirror: true },
    { kind: 'casemate', x: 66.3, y: 3.6, dir: 50, length: 2.6, r: 0.45, z0: 26, z: 34, mirror: true },
  ],
  leftOut: [
    { what: 'the oval drawn on the quarterdeck catapult', at: [7.5, 9.7, -1.1, 1.1], source: 'not identifiable at the plan\'s size (its car or an aircraft)' },
    { what: 'the small ring at her stern', at: [1.2, 2, -0.4, 0.5], source: 'too small to draw at any scale the chart shows her (her ensign staff\'s foot)' },
    { what: 'the boat booms drawn out over her sides', at: [41.8, 60.3, -8.9, 8.9], source: 'swung in at sea, as booms are' },
    { what: 'the steps drawn inside her deck\'s edge at her ends', at: [6.5, 14, -6, 6], source: 'not identifiable at the plan\'s size (the plan\'s marks of her flare or hawse)' },
    { what: 'the steps drawn inside her deck\'s edge forward', at: [79, 91, -5.8, 5.8], source: 'not identifiable at the plan\'s size (the plan\'s marks of her flare or hawse)' },
    { what: 'the small dark teardrops on the bridge\'s forward level, trained out', at: [59.5, 63.5, -3.9, 3.9], source: 'too small to draw at any scale the chart shows her (machine guns, most likely)' },
    { what: 'the plan\'s "A-A" labels by the AA guns', at: [44.5, 58, -5, 5], source: 'printed lettering, not part of her' },
  ],
}
