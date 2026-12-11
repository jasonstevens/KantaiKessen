import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Dido class as in the manual of 1943, the five-turret ships, from the line plan and side view on ONI 201's "Dido
 * Class" sheet as printed for FM 30-50 (`art/plans/README.md`; public domain, a US government work). The line plan,
 * about 1,400 pixels for her 512 feet overall, is enlarged threefold; her hull is the tracer's outline of it, and
 * every turret, mount, funnel, house and fitting is read off it over a grid of hundredths of her length. The side
 * view, a shaded drawing with no ruled heights, was enlarged to the plan's scale and set with her stern on the plan's
 * stern; heights are read off it at 8.1 pixels to the foot above the foot of her side, and agree with the sheet's
 * (62 feet from the waterline to the top of the first funnel, 73 to the top of the forward director, both within a
 * foot or two; its forecastle deck 22 feet up, as 62 less 40).
 *
 * A first tracing of a small line drawing: what each outline is (a level, a house, a fitting) is read from the side
 * view, and small fittings the plan doesn't explain are drawn as their outlines and named as such. The sheet draws
 * five twin 5.25-inch turrets, three forward, the two quadruple pom-poms abreast the after funnel and no radar: Dido,
 * Euryalus, Sirius and (from 1942, when her Q turret was fitted) Phoebe as in 1941-42, which is how the class's data
 * has her. Not drawn apart, all on this record: Charybdis, with four twin 4.5-inch in open shields (FM 30-50 page 199,
 * "Charybdis Group"), and the Bellona group, Spartan and Black Prince, with four turrets (no Q turret), a lower
 * bridge and upright funnels and masts.
 */

/** A twin 5.25-inch turret's house, its starboard half, from its back at `x0` to its face, trained `dir`. */
function twinHalf(x0: number, length: number, dir: 0 | 180): Point[] {
  const half: Point[] = [[0, 0], [0, 0.9], [0.35, 1.45], [1.2, 1.7], [length - 1.1, 1.6], [length - 0.35, 1.15], [length, 0]]
  return half.map(([dx, y]): Point => [Math.round((dir === 0 ? x0 + dx : x0 - dx) * 100) / 100, y])
}

/** A quadruple pom-pom in its tub at her side, trained outboard. */
function pomPom(x: number, y: number): Part[] {
  const edge = y + 0.45
  return [
    { kind: 'tub', x, y, r: 0.95, z0: 25, z: 28, mirror: true },
    { kind: 'mount', rect: [x - 0.55, x + 0.55, y - 0.45, y + 0.45], dir: 90, barrels: [[x - 0.35, edge], [x - 0.12, edge], [x + 0.12, edge], [x + 0.35, edge]], length: 0.45, z: 30, mirror: true },
  ]
}

/** A light gun in its round tub, trained `dir`. */
function lightGun(x: number, y: number, r: number, dir: number, z0: number): Part[] {
  return [
    { kind: 'tub', x, y, r, z0, z: z0 + 2.5, mirror: true },
    { kind: 'gun', x, y, r: 0.3, dir, length: r, z: z0 + 4, mirror: true },
  ]
}

// Half her breadth at each station, from the starboard side of the tracer's outline.
const hull: Point[] = [
  [0, 0], [0.5, 0.75], [2, 1.59], [4, 2.24], [6, 2.75], [8, 3.19], [10, 3.53], [14, 4.04], [16, 4.22], [18, 4.31], [20, 4.44], [23, 4.57],
  [26, 4.67], [28, 4.8], [33, 4.84], [38, 4.85], [42, 4.82], [46, 4.92], [50, 4.93], [56, 4.88], [62, 4.83], [64, 4.78], [66, 4.72],
  [68, 4.6], [72, 4.47], [76, 4.39], [78, 4.25], [80, 4.19], [82, 4.05], [84, 3.84], [86, 3.58], [88, 3.4], [90, 3.14], [92, 2.79],
  [94, 2.36], [96, 1.8], [98, 1.07], [99.5, 0.4], [100, 0],
]

export const dido: ShipRecord = {
  name: 'Dido class',
  asOf: 'as in the manual of 1943 (the five-turret ships, 1941-42)',
  planLengthFt: 512,
  hull,
  // Her quarterdeck, 15 feet up in the side view.
  hullZ: 15,
  parts: [
    // The quarterdeck, the upper deck aft of the after superstructure.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 14, z: 15, hull: { from: 0, to: 100, inset: 0.05 } },
    // The forecastle deck, 20 feet up amidships (22 forward), carried aft round X turret as a house narrower than the
    // hull, at her full breadth from the light guns' tubs forward, as the plan's lines draw it.
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 15, z: 20, half: [[20.1, 0], [20.1, 1.0], [22.5, 3.3], [30.4, 3.3], [31.0, 4.75], ...hull.filter(([x]) => x > 31.0).map(([x, y]): Point => [x, Math.round((y - 0.05) * 100) / 100])] },
    // Y turret on the quarterdeck, trained aft; its roof 26 feet up.
    { kind: 'turret', dir: 180, half: twinHalf(19.3, 3.6, 180), barbette: [17.5, 1.5], barrels: [-0.8, 0.8], muzzle: 13.3, z0: 15, barbetteZ: 16.5, z: 26, barrelZ: 23, barrelWidth: 0.22 },
    // X turret on the house at the after end of the forecastle deck, trained aft over Y; its roof 32 feet up.
    { kind: 'turret', dir: 180, half: twinHalf(24.5, 3.6, 180), barbette: [22.7, 1.5], barrels: [-0.75, 0.75], muzzle: 19.0, z0: 20, barbetteZ: 21.5, z: 32, barrelZ: 29.5, barrelWidth: 0.22 },
    // The light guns in their round tubs at the after end of the full-breadth forecastle deck.
    ...lightGun(31.0, 3.9, 0.85, 180, 20),
    // The after superstructure, its deck 27 feet up: the after control position at its after end to 34 feet with the
    // after director on it to 42; the two small round fittings either side of the mainmast's foot.
    { kind: 'block', id: 'afterHouse', half: [[28.4, 0], [28.4, 1.8], [29.9, 2.5], [32.5, 3.5], [34.6, 1.85], [38.4, 1.85], [38.4, 0]], z0: 20, z: 27, colour: 'steel', receives: true },
    { kind: 'block', rect: [28.4, 31.0, -1.45, 1.45], z0: 27, z: 34, colour: 'upper', receives: true },
    { kind: 'block', circle: [29.6, 0, 0.75], z0: 34, z: 42, colour: 'upperLight' },
    { kind: 'block', circle: [33.3, 1.5, 0.3], z0: 27, z: 30, colour: 'upperLight', mirror: true },
    // The mainmast, a light tripod raked aft close abaft the after funnel, its legs spread forward; its top 110 feet up
    // and its yard 62.
    { kind: 'mast', x: 31.6, y: 0, legs: [[34.0, -1.4], [34.0, 1.4]], z: 110, platform: 0.3, platformZ: 62 },
    // The after funnel, tear-drop shaped and pointed aft, raked: its cap 62 feet up, as high as the forward one (the
    // sheet: "two separated raking broad stacks of equal height").
    { kind: 'funnel', oval: [35.2, 38.7, -1.15, 1.15], z: 62, grating: true },
    // The two ringed round platforms abaft the after funnel, each with a fitting the plan doesn't name, to 35 feet.
    { kind: 'block', circle: [39.7, 1.9, 1.1], z0: 20, z: 32, colour: 'steel', mirror: true },
    { kind: 'block', rect: [39.2, 40.3, 1.45, 2.35], z0: 32, z: 35, colour: 'upper', mirror: true },
    // The two quadruple pom-poms in their sponsons at her sides abreast the after funnel.
    ...pomPom(41.3, 3.75),
    // The house amidships between the funnels, out to her sides from abaft the pom-poms, 25 feet up, with its narrower
    // middle raised to 28 and the small round fittings at its corners.
    { kind: 'block', id: 'midHouse', half: [[42.6, 0], [42.6, 4.8], [50.0, 4.8], [50.0, 0]], z0: 20, z: 25, colour: 'steel', receives: true },
    { kind: 'block', half: [[39.9, 0], [39.9, 0.8], [45.0, 0.8], [45.0, 1.85], [48.1, 1.85], [48.1, 0]], z0: 25, z: 28, colour: 'upper', receives: true },
    { kind: 'block', circle: [44.0, 1.8, 0.45], z0: 25, z: 28, colour: 'upperLight', mirror: true },
    // The round fittings in their square platforms at her sides abaft the forward funnel, which the plan doesn't name.
    { kind: 'block', rect: [50.0, 52.6, 2.55, 4.75], z0: 20, z: 27, colour: 'steel', mirror: true },
    { kind: 'block', circle: [51.38, 3.69, 0.86], z0: 27, z: 31, colour: 'upperLight', mirror: true },
    // The forward funnel, tear-drop shaped and pointed aft, raked: its cap 62 feet up (the sheet's height), its casing
    // round its forward end.
    { kind: 'block', half: [[50.0, 0], [50.0, 0.5], [51.0, 1.15], [53.8, 1.15], [54.8, 0.4], [54.8, 0]], z0: 20, z: 30, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [50.0, 53.6, -1.1, 1.1], z: 62, grating: true },
    // The foremast, a tripod raked aft, its legs spread aft; its top 134 feet up and its starfish 85.
    { kind: 'mast', x: 55.9, y: 0, legs: [[54.6, -1.4], [54.6, 1.4]], z: 134, platform: 0.45, platformZ: 85 },
    // The deckhouse the bridge and Q and B turrets stand on, from the foremast to B turret, its deck 31 feet up: wide
    // abreast the bridge, narrowing past Q turret to B's barbette.
    { kind: 'block', id: 'shelter', half: [[55.2, 0], [55.2, 2.0], [57.2, 2.0], [61.4, 3.9], [63.3, 3.9], [63.3, 3.0], [71.0, 3.0], [75.0, 2.6], [77.5, 2.6], [80.9, 1.0], [80.9, 0]], z0: 20, z: 31, colour: 'steel', receives: true },
    // The house at the foremast's foot to 38 feet, and the round fitting beside it.
    { kind: 'block', rect: [55.2, 57.2, -2.0, 2.0], z0: 31, z: 38, colour: 'upper', receives: true },
    { kind: 'block', circle: [57.71, 1.87, 0.36], z0: 31, z: 34, colour: 'upperLight' },
    // The light guns on the sponsons at the bridge's after corners, trained outboard, and the capsule-shaped fittings
    // by them.
    { kind: 'block', rect: [58.6, 60.5, 3.0, 4.6], z0: 20, z: 31, colour: 'steel', mirror: true },
    ...lightGun(59.46, 3.85, 0.6, 90, 31),
    { kind: 'block', capsule: [57.9, 59.2, 2.15, 2.6], z0: 31, z: 34, colour: 'upper', mirror: true },
    // The bridge, level by level: its body on the deckhouse to 57 feet, rounded aft; the tower on it to 63 with the
    // compass platform's screen across its fore end; the forward director at its after end to 73 (the sheet's
    // height); and the small fittings at its fore corners.
    { kind: 'block', id: 'bridge1', half: [[59.9, 0], [59.9, 1.6], [60.4, 2.25], [68.6, 2.25], [68.6, 0]], z0: 31, z: 57, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[61.6, 0], [61.6, 1.8], [65.0, 1.8], [65.0, 0]], z0: 57, z: 63, colour: 'upper', receives: true },
    { kind: 'block', rect: [64.6, 65.0, -1.7, 1.7], z0: 63, z: 65, colour: 'upperLight' },
    { kind: 'block', circle: [60.7, 0, 1.0], z0: 57, z: 73, colour: 'upperLight' },
    { kind: 'block', poly: [[65.6, 0], [66.0, 0.4], [66.6, 0], [66.0, -0.4]], z0: 57, z: 60, colour: 'upperLight' },
    { kind: 'block', circle: [68.02, 1.35, 0.25], z0: 31, z: 34, colour: 'upperLight' },
    { kind: 'block', rect: [68.3, 69.3, 1.75, 2.25], z0: 31, z: 34, colour: 'upper', mirror: true },
    { kind: 'block', rect: [69.4, 70.0, -0.5, 0.5], z0: 31, z: 34, colour: 'upper' },
    { kind: 'block', rect: [70.2, 70.8, -0.4, 0.4], z0: 31, z: 34, colour: 'upper' },
    // Q turret on the deckhouse, superfiring over B, trained ahead; its roof 47 feet up.
    { kind: 'turret', dir: 0, half: twinHalf(71.4, 3.6, 0), barbette: [73.2, 1.5], barrels: [-0.8, 0.8], muzzle: 77.2, z0: 31, barbetteZ: 33, z: 47, barrelZ: 43.5, barrelWidth: 0.22 },
    // B turret on its barbette at the deckhouse's fore end, superfiring over A, trained ahead; its roof 40 feet up.
    { kind: 'turret', dir: 0, half: twinHalf(76.7, 3.0, 0), barbette: [78.2, 1.5], barrels: [-0.8, 0.8], muzzle: 82.6, z0: 31, barbetteZ: 32, z: 40, barrelZ: 37.5, barrelWidth: 0.22 },
    // A turret on the forecastle deck, trained ahead; its roof 35 feet up.
    { kind: 'turret', dir: 0, half: twinHalf(82.2, 3.4, 0), barbette: [83.9, 1.5], barrels: [-0.8, 0.8], muzzle: 88.1, z0: 22, barbetteZ: 23, z: 35, barrelZ: 31.5, barrelWidth: 0.22 },
    // On the forecastle: the breakwater before A turret, and the capstans.
    { kind: 'block', poly: [[84.6, 3.75], [86.35, 1.45], [86.35, 0], [86.1, 0], [86.1, 1.35], [84.35, 3.75]], z0: 22, z: 25, colour: 'steel', mirror: true },
    { kind: 'block', circle: [90.04, 0.8, 0.25], z0: 22, z: 24, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [91.31, 0, 0.45], z0: 22, z: 24, colour: 'upperLight' },
  ],
}
