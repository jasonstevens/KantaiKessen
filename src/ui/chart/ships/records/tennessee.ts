import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Tennessee and California as they stood in 1941, cage masts and all, from the line drawing of the "California class"
 * in FM 30-50 of October 1941 (`art/plans/README.md`), the fullest public-domain plan of them found (no sheet of their
 * Booklets of General Plans is on Wikimedia Commons). A full tracing of that drawing: every outline it draws is
 * measured off its pixels, station by station across her and along her centre line and her turrets' barrels, in the
 * hundred units `scripts/tracePlan.ts` fits to her length as drawn (about 33 pixels to the unit). The drawing is a
 * diagram, not a survey: it draws one deck above the forecastle (the superstructure deck, out to the side
 * amidships), the houses on it, the masts' platforms as rings seen from above, the funnels as their casings with
 * their mouths, and marks each gun with a bar or an arrow; it draws no boats and no bridge decks beyond the
 * foremast's rings. Its dashed line inside the hull aft is her waterline under the overhanging quarterdeck, and is
 * not drawn. The drawing's centre line runs a little to starboard of her middle amidships; fittings drawn a side
 * are placed by the mean of the two. Heights are from its side silhouette, at 5.5 pixels to the foot above its
 * waterline, which is drawn to a rougher scale along her than the plan, so each part's height is taken from the
 * part that is plainly the same in both.
 */

/** A 14-inch gun house as the drawing draws all four: half its breadth at each distance back from its front. */
const HOUSE: [number, number][] = [[0, 1.9], [0.8, 2.6], [5.7, 2.55], [6.3, 1.9], [6.3, 0]]

function turret(front: number, dir: 0 | 180, muzzle: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const back = dir === 180 ? 1 : -1
  const half = HOUSE.map(([d, y]): Point => [Math.round((front + back * d) * 100) / 100, y])
  if (dir === 0) half.reverse()
  return {
    kind: 'turret',
    dir,
    half,
    barbette: [Math.round((front + back * 3.3) * 100) / 100, 2.3],
    barrels: [-1.15, 0, 1.15],
    muzzle,
    z0,
    barbetteZ,
    z,
    barrelZ,
  }
}

export const tennessee: ShipRecord = {
  name: 'Tennessee class',
  asOf: 'as in the manual of October 1941, before the rebuilding of 1942-44',
  planLengthFt: 624,
  // The drawing's outline of her deck edge, the mean of its two sides.
  hull: [
    [0, 0], [1, 1.08], [2, 1.6], [3, 2.08], [4, 2.5], [6, 3.26], [8, 3.85], [10, 4.41], [12, 4.83], [14, 5.28], [16, 5.65], [18, 6.0], [20.5, 6.3],
    [23, 6.64], [25, 6.9], [27.5, 7.1], [33.75, 7.57], [38.25, 7.75], [41, 7.78], [60, 7.8], [62, 7.75], [66, 7.7], [69, 7.56], [72.25, 7.37],
    [77, 6.96], [80.5, 6.5], [83.5, 6.1], [85, 5.8], [87.5, 5.38], [90, 4.75], [92.5, 4.09], [95, 3.18], [96.25, 2.62], [97.75, 1.82],
    [98.5, 1.29], [99.25, 0.84], [100, 0],
  ],
  hullZ: 18,
  parts: [
    // The quarterdeck, 19 feet up in the side view, and the forecastle deck, 24 feet, from the break the drawing's
    // dashed waterline runs out to (under the superstructure deck) to the stem.
    { kind: 'deck', id: 'main', surface: 'planking', z0: 18, z: 19, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 19, z: 24, hull: { from: 38, to: 100, inset: 0.15 } },
    // The main battery: four triple 14-inch turrets, the inner pair firing over the outer. Each house from its front
    // plate to its after end, along the axis; the barrels where the drawing ends them. Heights from the side view:
    // the lower houses' roofs at 30 and 34 feet, the upper at 44 aft and 42 forward.
    turret(23.5, 180, 17.9, 20, 22, 30, 25),
    turret(31.05, 180, 24.65, 20, 35, 44, 39),
    turret(80.95, 0, 87.3, 24, 26, 34, 29),
    turret(73.8, 0, 80.3, 24, 34, 42, 38),
    // The superstructure deck, 33 feet up, its edge from the starboard side station by station: in to the after
    // superfiring turret's barbette, out in three steps to the side amidships, in again in two steps forward, and
    // round the foot of the foremost funnel's casing at its fore end.
    {
      kind: 'deck',
      id: 'superstructure',
      surface: 'steel',
      z0: 24,
      z: 33,
      half: [
        [33.0, 0], [33.0, 3.0], [36.5, 5.5], [42.0, 5.5], [43.6, 6.6], [46.3, 6.6], [48.0, 7.6], [53.75, 7.6], [55.4, 6.6], [58.4, 6.6],
        [59.9, 5.55], [60.1, 2.55], [60.75, 2.4], [61.0, 1.6], [61.0, 0],
      ],
    },
    // The secondary battery, 5-inch/51 guns in the hull below the superstructure deck's edge, the drawing's bars
    // marked 5", three a side trained aft and two forward, each barrel as long as it is drawn.
    { kind: 'casemate', x: 35.8, y: 4.85, dir: 180, length: 1.5, r: 0.4, z0: 25, z: 31, mirror: true },
    { kind: 'casemate', x: 42.3, y: 5.9, dir: 180, length: 1.7, r: 0.4, z0: 25, z: 31, mirror: true },
    { kind: 'casemate', x: 47.6, y: 7.1, dir: 180, length: 1.9, r: 0.4, z0: 25, z: 31, mirror: true },
    { kind: 'casemate', x: 54.7, y: 7.05, dir: 0, length: 1.7, r: 0.4, z0: 25, z: 31, mirror: true },
    { kind: 'casemate', x: 59.1, y: 6.0, dir: 0, length: 1.6, r: 0.4, z0: 25, z: 31, mirror: true },
    // A sixth 5-inch gun a side, drawn as a round mount on the superstructure deck abreast the after tower, its long
    // barrel trained aft.
    { kind: 'tub', x: 37.05, y: 3.95, r: 0.55, z0: 33, z: 35, mirror: true },
    { kind: 'gun', x: 37.05, y: 3.95, r: 0.4, dir: 180, length: 2.75, z: 36, mirror: true },
    // The anti-aircraft guns, each drawn as a small round mount with its barrel's arrow: the pair marked 3" abreast the
    // after tower, and three 5-inch/25 a side along the deck's edge forward.
    { kind: 'tub', x: 39.0, y: 4.7, r: 0.4, z0: 33, z: 35, mirror: true },
    { kind: 'gun', x: 39.0, y: 4.7, r: 0.3, dir: 180, length: 0.9, z: 36, mirror: true },
    { kind: 'tub', x: 50.0, y: 6.75, r: 0.4, z0: 33, z: 35, mirror: true },
    { kind: 'gun', x: 50.0, y: 6.75, r: 0.3, dir: 0, length: 0.8, z: 36, mirror: true },
    { kind: 'tub', x: 55.0, y: 6.2, r: 0.4, z0: 33, z: 35, mirror: true },
    { kind: 'gun', x: 55.0, y: 6.2, r: 0.3, dir: 0, length: 1.6, z: 36, mirror: true },
    { kind: 'tub', x: 59.0, y: 4.9, r: 0.4, z0: 33, z: 35, mirror: true },
    { kind: 'gun', x: 59.0, y: 4.9, r: 0.3, dir: 180, length: 1.0, z: 36, mirror: true },
    // The round platforms at the deck's edge between the funnels, drawn as double rings.
    { kind: 'tub', x: 52.65, y: 6.8, r: 0.7, z0: 33, z: 36, mirror: true },
    // The after superstructure on the superstructure deck, its outline from the starboard side: the rounded house
    // round the after tower, a waist, and the broader house forward of it under the mainmast, 42 feet up.
    {
      kind: 'block',
      id: 'afterHouse',
      half: [[37.3, 0], [37.35, 1.6], [38.0, 2.35], [40.1, 2.35], [40.6, 1.5], [41.2, 1.6], [42.0, 2.25], [45.0, 3.85], [46.2, 3.8], [47.0, 3.4], [47.45, 2.9], [47.45, 0]],
      z0: 33,
      z: 42,
      colour: 'steel',
      receives: true,
    },
    // The small square houses a side abreast the mainmast, drawn in thin line against the after house.
    { kind: 'block', rect: [42.65, 45.1, 2.6, 4.75], z0: 33, z: 39, colour: 'steel', mirror: true, receives: true },
    // On the after house: the after tower, the oval the drawing hatches; the small house before it; the house under
    // the mainmast, with a searchlight on each of its forward corners; the cage mainmast, whose top platform is the
    // ring; and the fitting drawn as a dark block with two lines aft at each side of the house, read as a light gun.
    { kind: 'block', oval: [37.75, 40.45, -1.75, 1.75], z0: 42, z: 50, colour: 'upper', receives: true },
    { kind: 'block', rect: [41.25, 42.1, -0.8, 0.8], z0: 42, z: 46, colour: 'upper' },
    { kind: 'block', rect: [43.15, 46.4, -1.75, 1.75], z0: 42, z: 50, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 45.75, y: 1.9, r: 0.45, z: 52, mirror: true },
    { kind: 'gun', x: 45.25, y: 3.45, r: 0.2, dir: 180, length: 1.1, z: 44, mirror: true },
    { kind: 'mast', x: 44.84, y: 0, legs: [], z: 120, platform: 1.25, platformZ: 100 },
    // The funnels: each drawn as its square casing with the round mouth inside it, 70 feet high in the side view.
    { kind: 'block', rect: [50.0, 52.6, -1.12, 1.12], z0: 33, z: 63, colour: 'upper' },
    { kind: 'funnel', circle: [51.36, 0, 0.88], z: 70, grating: true },
    { kind: 'block', rect: [57.96, 60.74, -1.05, 1.05], z0: 33, z: 63, colour: 'upper' },
    { kind: 'funnel', circle: [59.3, 0, 0.88], z: 70, grating: true },
    // The boat cranes beside the after funnel: each post, drawn as a small double ring, with its jib laid forward.
    { kind: 'block', circle: [51.1, 5.45, 0.4], z0: 33, z: 50, colour: 'upper', mirror: true },
    { kind: 'jib', from: [51.1, -5.45], to: [57.35, -5.45], z: 50 },
    { kind: 'jib', from: [51.1, 5.45], to: [57.35, 5.45], z: 50 },
    // The conning tower, bridge and cage foremast, which the drawing draws as rings about the mast, each a level of
    // the bridge seen from above, from the conning tower's 1.75 in to the top's 0.69; heights from the side view's
    // bridge, 44 to 76 feet, and the top at 100.
    { kind: 'block', circle: [64.37, 0, 1.75], z0: 24, z: 44, colour: 'upper', receives: true },
    { kind: 'block', circle: [64.37, 0, 1.4], z0: 44, z: 56, colour: 'upper', receives: true },
    { kind: 'block', circle: [64.37, 0, 1.15], z0: 56, z: 66, colour: 'upper', receives: true },
    { kind: 'block', circle: [64.37, 0, 0.95], z0: 66, z: 76, colour: 'upperLight' },
    { kind: 'mast', x: 64.37, y: 0, legs: [], z: 120, platform: 0.69, platformZ: 100 },
    // The unlabelled arrows the drawing prints on the bridge like its AA marks, read as light guns: one a side
    // trained out, and one a side trained ahead.
    { kind: 'gun', x: 63.7, y: 2.3, r: 0.15, dir: 90, length: 0.6, z: 46, mirror: true },
    { kind: 'gun', x: 66.0, y: 0.85, r: 0.15, dir: 0, length: 0.6, z: 46, mirror: true },
    // The round platforms on the forecastle: a pair a side before the superstructure deck, one abreast the bridge and
    // one abaft the forward turrets, each drawn as a ring.
    { kind: 'tub', x: 61.9, y: 4.75, r: 0.65, z0: 24, z: 30, mirror: true },
    { kind: 'tub', x: 64.95, y: 3.2, r: 0.55, z0: 24, z: 30, mirror: true },
    { kind: 'tub', x: 66.95, y: 2.75, r: 0.55, z0: 24, z: 30, mirror: true },
  ],
}
