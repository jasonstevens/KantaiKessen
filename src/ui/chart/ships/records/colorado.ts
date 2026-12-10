import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Colorado, Maryland and West Virginia as they stood in 1941, cage masts and all, from the line drawing in FM 30-50 of
 * October 1941 (`art/plans/README.md`), the fullest public-domain plan of them found (no sheet of their Booklets of
 * General Plans is on Wikimedia Commons). A full tracing of that drawing: every outline it draws is measured off its
 * pixels, station by station across her and along her centre line and her turrets' axes, in the hundred units
 * `scripts/tracePlan.ts` fits to her length as drawn (about 33 pixels to the unit). The drawing is a diagram, not a
 * survey: it draws one deck above the forecastle (the superstructure deck, out to the side amidships), the houses on
 * it, the masts' platforms as rings seen from above, the funnels as their casings with their mouths, and marks each
 * gun with a bar or an arrow; it draws no boats and no bridge decks beyond the foremast's rings. Its dashed line inside
 * the hull aft is her waterline under the overhanging quarterdeck, and is not drawn. Heights are from its side
 * silhouette, at 5.6 pixels to the foot above its waterline, which is drawn to a rougher scale along her than the
 * plan, so each part's height is taken from the part that is plainly the same in both.
 */

/** A 16-inch gun house as the drawing draws all four: half its breadth at each distance back from its front. */
const HOUSE: [number, number][] = [[0, 1.9], [0.8, 2.65], [6.0, 2.6], [6.6, 1.9], [6.6, 0]]

function turret(front: number, dir: 0 | 180, muzzle: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const back = dir === 180 ? 1 : -1
  const half = HOUSE.map(([d, y]): Point => [Math.round((front + back * d) * 100) / 100, y])
  if (dir === 0) half.reverse()
  return {
    kind: 'turret',
    dir,
    half,
    barbette: [Math.round((front + back * 3.5) * 100) / 100, 2.3],
    barrels: [-0.95, 0.95],
    muzzle,
    z0,
    barbetteZ,
    z,
    barrelZ,
  }
}

export const colorado: ShipRecord = {
  name: 'Colorado class',
  asOf: 'as in the manual of October 1941, before the rebuilding of 1942-44',
  planLengthFt: 624,
  // The drawing's outline of her deck edge, the mean of its two sides.
  hull: [
    [0, 0], [1, 0.97], [2, 1.6], [4, 2.62], [7, 3.69], [9.5, 4.42], [12, 5.03], [15.5, 5.65], [18, 6.1], [21, 6.53], [24, 6.85], [26, 7.1],
    [31, 7.5], [34, 7.67], [37, 7.8], [41, 7.88], [44, 7.92], [58, 7.9], [62.75, 7.82], [65.5, 7.8], [68, 7.68], [70.75, 7.5], [73.5, 7.32],
    [76.25, 7.05], [79.5, 6.72], [82, 6.35], [84, 6.0], [86.75, 5.56], [89, 5.0], [91.5, 4.35], [93.75, 3.64], [96.25, 2.62], [98, 1.68],
    [99.5, 0.7], [100, 0],
  ],
  hullZ: 18,
  parts: [
    // The quarterdeck, 20 feet up in the side view, and the forecastle deck, 24 feet, from the break the drawing's
    // dashed waterline runs out to (under the superstructure deck) to the stem.
    { kind: 'deck', id: 'main', surface: 'planking', z0: 18, z: 20, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 20, z: 24, hull: { from: 37, to: 100, inset: 0.15 } },
    // The main battery: four twin 16-inch turrets, the inner pair firing over the outer. Each house from its front
    // plate to its after end, along the axis; the barrels where the drawing ends them. Heights from the side view:
    // the lower houses' roofs at 31 and 33 feet, the upper at 48 aft and 44 forward.
    turret(23.1, 180, 17.1, 20, 22, 31, 25),
    turret(30.2, 180, 24.5, 20, 37, 48, 42),
    turret(81.45, 0, 87.65, 24, 26, 33, 29),
    turret(74.1, 0, 80.25, 24, 36, 44, 40),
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
        [32.6, 0], [32.6, 2.6], [37.1, 5.5], [41.9, 5.5], [43.5, 6.45], [46.1, 6.45], [48.1, 7.65], [53.8, 7.65], [55.3, 6.6], [58.6, 6.6],
        [59.9, 5.4], [60.0, 2.5], [60.7, 2.4], [61.0, 2.0], [61.0, 0],
      ],
    },
    // The secondary battery, 5-inch/51 guns in the hull below the superstructure deck's edge, the drawing's bars
    // marked 5", three a side trained aft and two forward, each barrel as long as it is drawn.
    { kind: 'casemate', x: 35.9, y: 4.8, dir: 180, length: 1.7, r: 0.4, z0: 25, z: 31, mirror: true },
    { kind: 'casemate', x: 42.7, y: 6.1, dir: 180, length: 2.0, r: 0.4, z0: 25, z: 31, mirror: true },
    { kind: 'casemate', x: 47.5, y: 7.25, dir: 180, length: 1.7, r: 0.4, z0: 25, z: 31, mirror: true },
    { kind: 'casemate', x: 55.1, y: 7.15, dir: 0, length: 1.4, r: 0.4, z0: 25, z: 31, mirror: true },
    { kind: 'casemate', x: 59.3, y: 5.95, dir: 0, length: 1.6, r: 0.4, z0: 25, z: 31, mirror: true },
    // A sixth 5-inch gun a side, drawn as a round mount on the superstructure deck abreast the after tower, its long
    // barrel trained aft.
    { kind: 'tub', x: 37.0, y: 4.0, r: 0.55, z0: 33, z: 35, mirror: true },
    { kind: 'gun', x: 37.0, y: 4.0, r: 0.4, dir: 180, length: 2.8, z: 36, mirror: true },
    // The 5-inch/25 anti-aircraft guns, four a side on the superstructure deck, each drawn as a small round mount
    // with its barrel's arrow: one abreast the after tower trained out, and three along the deck's edge forward.
    { kind: 'tub', x: 38.8, y: 4.95, r: 0.4, z0: 33, z: 35, mirror: true },
    { kind: 'gun', x: 38.8, y: 4.95, r: 0.3, dir: 90, length: 1.2, z: 36, mirror: true },
    { kind: 'tub', x: 50.0, y: 6.85, r: 0.4, z0: 33, z: 35, mirror: true },
    { kind: 'gun', x: 50.0, y: 6.85, r: 0.3, dir: 0, length: 0.9, z: 36, mirror: true },
    { kind: 'tub', x: 55.1, y: 6.15, r: 0.4, z0: 33, z: 35, mirror: true },
    { kind: 'gun', x: 55.1, y: 6.15, r: 0.3, dir: 0, length: 1.4, z: 36, mirror: true },
    { kind: 'tub', x: 59.0, y: 4.75, r: 0.4, z0: 33, z: 35, mirror: true },
    { kind: 'gun', x: 59.0, y: 4.75, r: 0.3, dir: 180, length: 1.0, z: 36, mirror: true },
    // The round platforms at the deck's edge between the funnels, drawn as double rings.
    { kind: 'tub', x: 52.5, y: 7.0, r: 0.7, z0: 33, z: 36, mirror: true },
    // The after superstructure on the superstructure deck, its outline from the starboard side: the rounded house
    // round the after tower, a waist, and the broader house forward of it under the mainmast, 42 feet up.
    {
      kind: 'block',
      id: 'afterHouse',
      half: [[36.3, 0], [36.4, 1.8], [37.2, 2.6], [40.2, 2.6], [40.9, 1.8], [41.6, 1.75], [45.3, 3.95], [46.5, 3.5], [47.4, 3.2], [47.4, 0]],
      z0: 33,
      z: 42,
      colour: 'steel',
      receives: true,
    },
    // On it: the after tower, the oval the drawing hatches; the small house before it; the house under the mainmast,
    // with a searchlight on each of its forward corners; and the cage mainmast, whose top platform is the ring.
    { kind: 'block', oval: [36.9, 40.3, -1.65, 1.7], z0: 42, z: 50, colour: 'upper', receives: true },
    { kind: 'block', rect: [41.1, 43.0, -1.1, 1.1], z0: 42, z: 46, colour: 'upper' },
    { kind: 'block', rect: [43.0, 47.3, -2.0, 2.05], z0: 42, z: 50, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 45.9, y: 1.95, r: 0.45, z: 52, mirror: true },
    // The fitting drawn as a dark block with two lines aft at each side of the after house, read as a light gun.
    { kind: 'gun', x: 45.0, y: 3.25, r: 0.2, dir: 180, length: 0.9, z: 44, mirror: true },
    { kind: 'mast', x: 44.9, y: 0, legs: [], z: 118, platform: 1.4, platformZ: 100 },
    // The funnels: each drawn as its square casing with the round mouth inside it, 71 feet high in the side view.
    { kind: 'block', rect: [49.9, 52.55, -1.07, 1.07], z0: 33, z: 64, colour: 'upper' },
    { kind: 'funnel', circle: [51.3, 0, 0.85], z: 71, grating: true },
    { kind: 'block', rect: [57.6, 60.6, -1.15, 1.2], z0: 33, z: 64, colour: 'upper' },
    { kind: 'funnel', circle: [59.27, 0, 0.85], z: 71, grating: true },
    // The boat cranes beside the after funnel: each post, drawn as a small double ring, with its jib laid forward.
    { kind: 'block', circle: [51.15, 5.2, 0.35], z0: 33, z: 50, colour: 'upper', mirror: true },
    { kind: 'jib', from: [51.15, -5.2], to: [57.5, -5.2], z: 50 },
    { kind: 'jib', from: [51.15, 5.2], to: [57.5, 5.2], z: 50 },
    // The conning tower, bridge and cage foremast, which the drawing draws as five rings about the mast, each a level
    // of the bridge seen from above, from the conning tower's 1.77 out to the top's 0.75; heights from the side view's
    // bridge, 44 to 72 feet, and the top at 100.
    { kind: 'block', circle: [64.36, 0, 1.77], z0: 24, z: 44, colour: 'upper', receives: true },
    { kind: 'block', circle: [64.36, 0, 1.5], z0: 44, z: 56, colour: 'upper', receives: true },
    { kind: 'block', circle: [64.36, 0, 1.25], z0: 56, z: 64, colour: 'upper', receives: true },
    { kind: 'block', circle: [64.36, 0, 1.0], z0: 64, z: 72, colour: 'upperLight' },
    { kind: 'mast', x: 64.36, y: 0, legs: [], z: 118, platform: 0.75, platformZ: 100 },
    // The unlabelled arrows the drawing prints on the bridge like its AA marks, read as light guns: one a side
    // trained out, and one a side trained ahead.
    { kind: 'gun', x: 63.7, y: 2.1, r: 0.15, dir: 90, length: 0.6, z: 46, mirror: true },
    { kind: 'gun', x: 66.0, y: 0.8, r: 0.15, dir: 0, length: 0.6, z: 46, mirror: true },
    // The round platforms on the forecastle a side abaft the forward turrets.
    { kind: 'tub', x: 66.95, y: 2.85, r: 0.55, z0: 24, z: 30, mirror: true },
  ],
}
