import type { Part, ShipRecord } from '../record.ts'

/**
 * Nevada as rebuilt at Puget Sound in 1942, from the Bureau of Ships' camouflage design for her, Measure 31a Design
 * 6B for the "BB-36 class" (1944; photo 19-N-73630, on Wikimedia Commons, public domain; `art/plans/README.md`): a
 * line plan of her decks, clean of the dazzle (it is painted only on her sides), and a side view in dazzle, the
 * plan about 1,060 pixels long on the sheet, enlarged fourfold, its pale paper flattened and its lines darkened. Her
 * outline is measured off the sheet column by column, the plan's lines being too faint and broken for the tracer's
 * hull; every turret, mount, tub, director, the funnel, tower and the superstructure's decks are read off the plan
 * over a grid of hundredths of her length, at their stations; heights are from the side view, about 1.82 pixels to
 * the foot on the sheet. The plan draws her deck's edge, a little inside the bulges, so her breadth here is about
 * 102 feet rather than 108.
 */

/** A twin 5-inch/38 mount in its gun house, trained fore or aft as the plan draws it (dir 0 forward, 180 aft). */
function fiveInch(from: number, to: number, y: number, dir: 0 | 180): Part {
  const s = Math.sign(y)
  const inner = y - s * 1.1
  const outer = y + s * 1.1
  const end = dir === 0 ? to : from
  return { kind: 'mount', rect: [from, to, Math.min(inner, outer), Math.max(inner, outer)], dir, barrels: [[end, y - 0.45], [end, y + 0.45]], length: 2.0, z: 45 }
}

/** A quadruple 40 mm mount on its round tub, trained outboard, with the plan's tub radius. */
function bofors(x: number, y: number, r: number, z0: number): Part[] {
  const s = Math.sign(y)
  const edge = y + s * 0.85
  return [
    { kind: 'tub', x, y, r, z0, z: z0 + 4 },
    { kind: 'mount', rect: [x - 0.95, x + 0.95, y - 0.8, y + 0.8], dir: s * 90, barrels: [[x - 0.5, edge], [x - 0.17, edge], [x + 0.17, edge], [x + 0.5, edge]], length: 1.3, z: z0 + 6 },
  ]
}

/** A part and its mirror on the port side. */
const both = (make: (s: 1 | -1) => Part[]): Part[] => [...make(1), ...make(-1)]

export const nevadaRebuilt: ShipRecord = {
  name: 'Nevada, as rebuilt',
  asOf: 'as rebuilt, on the camouflage design of 1944',
  planLengthFt: 583,
  // Her deck's edge off the sheet, half her breadth column by column.
  hull: [
    [0, 0], [0.8, 0.85], [1.6, 1.41], [2.3, 1.79], [3.3, 2.07], [3.9, 2.35], [5.4, 3.1], [6.9, 3.85], [8.4, 4.56], [10.6, 5.45], [12.1, 6.02],
    [14.4, 6.63], [16.6, 7], [18.1, 7.42], [21.1, 7.75], [24.2, 8.18], [25.7, 8.32], [27.9, 8.41], [30.2, 8.51], [32.4, 8.65], [36.2, 8.74],
    [53.1, 8.74], [58.7, 8.6], [62.5, 8.27], [68.1, 8.08], [70.8, 7.71], [73.8, 7.38], [76.8, 6.81], [79.8, 6.06], [82.8, 5.36], [85.8, 4.51],
    [88.8, 4.14], [91.1, 3.85], [93.3, 3.48], [94.8, 3.1], [96.3, 2.63], [97.5, 1.88], [98.6, 1.03], [100, 0],
  ],
  hullZ: 19,
  parts: [
    // The quarterdeck, 19 to 20 feet up in the side view, and the forecastle deck from abaft the superstructure to
    // the stem, 26 feet at the bow.
    { kind: 'deck', id: 'main', surface: 'planking', z0: 13, z: 19, hull: { from: 0, to: 100, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 19, z: 26, hull: { from: 35, to: 100, inset: 0.12 } },
    // Astern: the two tear-shaped sponsons over her quarters, the crane at her stern and the catapult on her centre
    // line, turning on the round pivot the plan draws at 8.5.
    ...both((s) => [{ kind: 'tub', x: 2.4, y: s * 2.0, r: 0.95, z0: 14, z: 21 }]),
    { kind: 'block', circle: [2.6, 0, 0.6], z0: 19, z: 23, colour: 'steel' },
    { kind: 'jib', from: [2.6, 0], to: [7.4, 0], z: 45, width: 0.3 },
    { kind: 'block', circle: [8.5, 0, 0.9], z0: 19, z: 22, colour: 'steel' },
    { kind: 'catapult', x0: 3.5, x1: 13.8, y: 0, width: 0.5, z: 23 },
    // Abaft the after turrets, the 20 mm tubs the plan draws, tear-shaped and round, either side.
    ...both((s) => [
      { kind: 'tub', x: 15.2, y: s * 3.9, r: 1.05, z0: 19, z: 22 },
      { kind: 'tub', x: 15.6, y: s * 2.2, r: 0.65, z0: 19, z: 22 },
    ]),
    // The main battery: triple 14-inch turrets at the ends, twin ones firing over them, each house the plan's
    // outline, the barrels as long as it draws them.
    { kind: 'turret', dir: 180, half: [[19.8, 1.7], [20.7, 2.8], [25.5, 2.9], [26.8, 1.9], [26.8, 0]], barbette: [23.5, 2.5], barrels: [-0.85, 0, 0.85], muzzle: 14.5, z0: 19, barbetteZ: 22, z: 31, barrelZ: 27.5 },
    { kind: 'turret', dir: 180, half: [[27.6, 1.5], [28.4, 2.3], [29.9, 2.7], [33.3, 2.4], [33.3, 0]], barbette: [30.7, 2.3], barrels: [-0.8, 0.8], muzzle: 22.3, z0: 19, barbetteZ: 34, z: 42, barrelZ: 38.5 },
    { kind: 'turret', dir: 0, half: [[65.8, 0], [65.8, 2.2], [66.6, 2.7], [70.3, 2.7], [71.5, 2.0]], barbette: [68.5, 2.3], barrels: [-0.8, 0.8], muzzle: 77.4, z0: 26, barbetteZ: 40, z: 49, barrelZ: 44 },
    { kind: 'turret', dir: 0, half: [[72.7, 0], [72.7, 2.2], [73.5, 3.0], [77.8, 3.0], [79.7, 2.0]], barbette: [76.0, 2.6], barrels: [-0.85, 0, 0.85], muzzle: 85.0, z0: 26, barbetteZ: 29, z: 37.5, barrelZ: 34 },
    // The superstructure in its levels: the deckhouse before the after turrets, the broad deck the 5-inch mounts
    // stand on (stepped in abaft them), the deck over it, and the bridge's levels round the funnel and tower.
    { kind: 'block', rect: [33.3, 37.2, -2.4, 2.4], z0: 26, z: 36, colour: 'steel', receives: true },
    { kind: 'block', id: 'shelter', half: [[36.7, 0], [36.7, 6.2], [40.4, 6.2], [40.4, 8.2], [63.4, 8.2], [64.6, 6.0], [64.6, 0]], z0: 26, z: 36, colour: 'steel', receives: true },
    { kind: 'block', half: [[37.2, 0], [37.2, 2.4], [40.0, 2.4], [40.4, 4.6], [62.6, 4.6], [63.4, 2.8], [63.4, 0]], z0: 36, z: 48, colour: 'steel', receives: true },
    { kind: 'block', half: [[44.0, 0], [44.0, 2.6], [61.0, 2.6], [62.4, 1.6], [62.4, 0]], z0: 48, z: 55, colour: 'upper', receives: true },
    { kind: 'block', rect: [50.0, 61.5, -2.2, 2.2], z0: 55, z: 66, colour: 'upper', receives: true },
    { kind: 'block', rect: [53.4, 59.2, -1.9, 1.9], z0: 66, z: 74, colour: 'upperLight', receives: true },
    // The funnel, round in the plan, its raked cap 96 feet up.
    { kind: 'funnel', oval: [50.6, 53.2, -1.3, 1.3], z: 94, blackTop: true },
    // The tower foremast and the director on its top, with the yard over it; aft, the after director on its
    // keyhole-shaped platform, with the searchlight platforms either side, and the stump mainmast before it.
    { kind: 'block', rect: [54.0, 56.6, -1.2, 1.2], z0: 74, z: 96, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [55.3, 0, 1.05], z0: 96, z: 107, colour: 'upperLight' },
    { kind: 'mast', x: 55.6, y: 0, legs: [], z: 114, platform: 0.3, platformZ: 108 },
    { kind: 'block', poly: [[45.0, -1.0], [45.6, -1.35], [46.9, -1.35], [47.6, -0.8], [48.1, -0.5], [48.1, 0.5], [47.6, 0.8], [46.9, 1.35], [45.6, 1.35], [45.0, 1.0]], z0: 55, z: 70, colour: 'upper', receives: true },
    { kind: 'block', circle: [46.2, 0, 1.15], z0: 70, z: 82, colour: 'upperLight' },
    { kind: 'block', mirror: true, capsule: [45.5, 47.2, 1.4, 3.0], z0: 55, z: 60, colour: 'steel' },
    { kind: 'mast', x: 40.6, y: 0, legs: [], z: 66, platform: 0.3, platformZ: 56 },
    { kind: 'block', circle: [38.3, 0, 1.65], z0: 36, z: 50, colour: 'upperLight' },
    { kind: 'block', rect: [41.9, 43.9, -1.2, 1.2], z0: 48, z: 58, colour: 'upper' },
    // The forward directors' round platforms beside the tower.
    { kind: 'block', circle: [57.9, 0, 0.9], z0: 66, z: 70, colour: 'upperLight' },
    // The 5-inch twin mounts, four a side on the broad deck: the after pair trained aft, the forward pair forward.
    ...both((s) => [
      fiveInch(42.6, 44.7, s * 6.9, 180),
      fiveInch(48.0, 50.1, s * 6.9, 180),
      fiveInch(54.3, 56.6, s * 6.9, 0),
      fiveInch(59.7, 62.0, s * 6.9, 0),
    ]),
    // The quadruple 40 mm mounts in their round tubs, four a side, each with its director's small tub beside it.
    ...both((s) => [
      ...bofors(30.85, s * 5.2, 1.6, 19),
      ...bofors(45.3, s * 4.7, 1.2, 48),
      ...bofors(52.2, s * 5.9, 1.65, 48),
      ...bofors(59.7, s * 4.0, 1.4, 55),
      { kind: 'tub', x: 33.2, y: s * 5.0, r: 0.6, z0: 19, z: 25 },
      { kind: 'tub', x: 42.1, y: s * 3.7, r: 0.9, z0: 48, z: 52 },
      { kind: 'tub', x: 49.9, y: s * 3.6, r: 1.0, z0: 48, z: 52 },
      { kind: 'tub', x: 57.0, y: s * 3.6, r: 0.65, z0: 55, z: 59 },
    ]),
    // Abreast the forward superfiring turret, the tear-shaped 20 mm sponsons over the forecastle.
    ...both((s) => [{ kind: 'tub', x: 67.6, y: s * 4.4, r: 1.6, z0: 26, z: 30 }]),
    // On the forecastle: the capstans and the cables to the hawse pipes.
    { kind: 'block', circle: [87.4, 0, 0.5], z0: 26, z: 28, colour: 'steel' },
    { kind: 'block', circle: [92.4, 0, 0.35], z0: 26, z: 28, colour: 'steel' },
    { kind: 'chain', on: 'forecastle', points: [[92.8, -0.85], [97.6, -0.85]] },
    { kind: 'chain', on: 'forecastle', points: [[92.8, 0.8], [97.6, 0.8]] },
  ],
  leftOut: [
    { what: 'the single 20 mm guns in their tubs and along the decks', at: [14, 69.5, -6, 6], source: 'the plan draws their tubs (in the record) but not the guns, which are too small to place at this sheet\'s size' },
    { what: 'the paint labels and colour notes printed on the turret tops and barrels', at: [14, 86, -1.2, 1.2], source: 'paint, not structure: the camouflage design\'s instructions' },
    { what: 'the rigging, radar aerials, yards and small fittings of the tower and the bridge', at: [50, 62, -2.5, 2.5], source: 'too fine to read at this sheet\'s size' },
  ],
}
