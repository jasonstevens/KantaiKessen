import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Fiji (Crown Colony) class as in the manual of 1943, from the line plan and side view on ONI 201's "Fiji Class
 * (6 units)" sheet as printed for FM 30-50 (`art/plans/README.md`; public domain, a US government work). The line
 * plan, about 1,390 pixels for her 555½ feet overall, is enlarged threefold; her hull is the tracer's outline of it,
 * and every turret, mount, funnel, house and fitting is read off it over a grid of hundredths of her length. The side
 * view, a shaded drawing with no ruled heights, was enlarged to the plan's scale and set with her stern on the plan's
 * stern; heights are read off it at 7.6 pixels to the foot above the foot of her side, and agree with the two the
 * sheet gives (74 feet from the waterline to the top of the first funnel; the forecastle deck 24 feet up, as 74 less
 * the 50 it gives from the forecastle deck). The side view stands about a unit aft of the plan forward of the bridge,
 * so stations are always the plan's.
 *
 * A first tracing of a small line drawing: what each outline is (a level, a house, a fitting) is read from the side
 * view, and small fittings the plan doesn't explain are drawn as their outlines and named as such. The sheet is of
 * 1942 (it lists Fiji, lost in 1941, and Trinidad, lost in 1942): twelve 6-inch guns in four triple turrets, the
 * twin 4-inch, two eight-barrelled pom-poms on the hangar, the catapult between the funnels, and no radar drawn. The
 * class's data is the same fit. Ceylon, Uganda and Newfoundland were completed with nine guns (no X turret), and
 * Kenya, Mauritius, Jamaica and Bermuda lost X turret in 1944-45 (Nigeria not until 1954, Gambia not in the war):
 * the nine-gun ships in the theatre are drawn by `fiji-nine-gun.ts`.
 */

/** A twin 4-inch mount at her side in its shield, trained outboard, its barrels drawn out over the side. */
function fourInch(x: number, y: number): Part[] {
  const edge = y + 0.8
  return [
    { kind: 'tub', x, y, r: 0.95, z0: 24, z: 26, mirror: true },
    { kind: 'mount', rect: [x - 1.0, x + 1.0, y - 0.8, y + 0.8], dir: 90, barrels: [[x - 0.32, edge], [x + 0.32, edge]], length: 1.4, z: 30, mirror: true },
  ]
}

/** An eight-barrelled pom-pom in its tub, trained outboard. */
function pomPom(x: number, y: number, r: number, z0: number): Part[] {
  const edge = y + 0.5
  return [
    { kind: 'tub', x, y, r, z0, z: z0 + 3, mirror: true },
    { kind: 'mount', rect: [x - 0.7, x + 0.7, y - 0.5, y + 0.5], dir: 90, barrels: [[x - 0.45, edge], [x - 0.15, edge], [x + 0.15, edge], [x + 0.45, edge]], length: 0.45, z: z0 + 5, mirror: true },
  ]
}

/** A triple 6-inch turret's house, its starboard half, from its back at `x0` to its face, `length` long, trained `dir`. */
function tripleHalf(x0: number, length: number, dir: 0 | 180): Point[] {
  const half: Point[] = [[0, 0], [0, 1.2], [0.35, 1.9], [1.0, 2.25], [2.6, 2.3], [length - 0.7, 2.0], [length - 0.1, 1.4], [length, 0]]
  return half.map(([dx, y]): Point => [Math.round((dir === 0 ? x0 + dx : x0 - dx) * 100) / 100, y])
}

// Half her breadth at each station, from the tracer's outline, its transom stern square.
const hull: Point[] = [
  [0, 0], [0.25, 1.25], [0.75, 1.62], [1, 1.71], [5, 2.73], [9, 3.53], [11, 3.9], [13, 4.17], [15, 4.47], [17, 4.68], [19, 4.89], [21, 5.1],
  [23, 5.25], [25, 5.4], [27, 5.5], [29, 5.62], [31, 5.72], [34, 5.82], [37, 5.9], [41, 5.94], [44, 6.0], [47, 6.04], [52, 6.04],
  [58, 6.05], [61, 5.98], [64, 5.95], [68, 5.86], [70, 5.76], [72, 5.7], [74, 5.64], [76, 5.5], [78, 5.36], [80, 5.2], [82, 4.97],
  [84, 4.72], [86, 4.38], [88, 4.0], [90, 3.65], [92, 3.12], [94, 2.52], [96, 1.9], [98, 1.2], [99.5, 0.62], [100, 0],
]

export const fiji: ShipRecord = {
  name: 'Fiji class',
  asOf: 'as in the manual of 1943 (the fit of 1941-42)',
  planLengthFt: 555.5,
  hull,
  // Her quarterdeck, about 16 feet up in the side view.
  hullZ: 16,
  parts: [
    // The quarterdeck, the upper deck aft of X turret and in the catapult's well.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 15, z: 16, hull: { from: 0, to: 100, inset: 0.05 } },
    // The forecastle deck, 24 feet up: carried aft round X turret as a house narrower than the hull, at her full
    // breadth from the after 4-inch mounts forward, and cut in to the catapult's well-deck between the funnels (the
    // sheet: "catapult well-deck between stacks"), as the plan's lines draw it.
    {
      kind: 'deck', id: 'forecastle', surface: 'planking', z0: 16, z: 24, half: [
        [20.3, 0], [20.3, 2.5], [21.8, 4.0], [30.3, 4.0], [30.6, 5.0], [31.5, 5.65],
        ...hull.filter(([x]) => x > 31.5 && x < 44.6).map(([x, y]): Point => [x, Math.round((y - 0.05) * 100) / 100]),
        [44.6, 5.95], [45.5, 4.3], [52.6, 4.3], [53.5, 6.0],
        ...hull.filter(([x]) => x > 53.5).map(([x, y]): Point => [x, Math.round((y - 0.05) * 100) / 100]),
      ],
    },
    // Two small round fittings on the quarterdeck near the stern, which the plan doesn't name.
    { kind: 'block', circle: [7.5, 1.9, 0.4], z0: 16, z: 18, colour: 'upperLight', mirror: true },
    // Y turret on the quarterdeck, trained aft, its middle barrel set back; its roof 26 feet up.
    { kind: 'turret', dir: 180, half: tripleHalf(18.0, 4.3, 180), barbette: [16.0, 1.9], barrels: [-1.2, 0, 1.2], muzzle: 11.1, z0: 16, barbetteZ: 17.5, z: 26, barrelZ: 23.5, barrelWidth: 0.22 },
    // X turret on the house at the after end of the forecastle deck, trained aft over Y; its roof 34 feet up, and the
    // rangefinder across its roof to 39 (the sheet: "conspicuous range-finder is mounted on roof of after high turret").
    { kind: 'turret', dir: 180, half: tripleHalf(24.4, 4.9, 180), barbette: [22.2, 2.0], barrels: [-1.15, 0, 1.15], muzzle: 17.0, z0: 24, barbetteZ: 26, z: 34, barrelZ: 31.5, barrelWidth: 0.22 },
    { kind: 'block', rect: [21.3, 22.6, -2.6, 2.6], z0: 34, z: 38.8, colour: 'upper' },
    // The after superstructure, its deck 37 feet up: the after director on it to 45 feet, the small house forward of
    // it, the four light guns on its sides, their barrels outboard (the plan doesn't name them), and the two round
    // searchlight platforms between the mainmast's legs.
    { kind: 'block', id: 'afterHouse', half: [[25.3, 0], [25.3, 1.85], [26.6, 2.75], [31.6, 3.0], [33.1, 1.7], [33.1, 0]], z0: 24, z: 37, colour: 'steel', receives: true },
    { kind: 'block', circle: [26.2, 0, 0.85], z0: 37, z: 45, colour: 'upperLight' },
    { kind: 'block', rect: [27.0, 28.6, -0.8, 0.8], z0: 37, z: 41, colour: 'upper', receives: true },
    { kind: 'gun', x: 27.9, y: 2.0, r: 0.45, dir: 90, length: 0.75, z: 38.5, mirror: true },
    { kind: 'gun', x: 30.1, y: 2.0, r: 0.45, dir: 90, length: 0.75, z: 38.5, mirror: true },
    { kind: 'block', circle: [31.3, 1.01, 0.62], z0: 37, z: 40, colour: 'upperLight', mirror: true },
    // The mainmast, a light pole with its legs spread aft; its top 113 feet up in the side view and its yard 74.
    { kind: 'mast', x: 30.5, y: 0, legs: [[32.4, -1.2], [32.4, 1.2]], z: 113, platform: 0.3, platformZ: 74 },
    // The house amidships between the after superstructure and the after funnel, to 32 feet.
    { kind: 'block', rect: [33.1, 38.6, -1.75, 1.75], z0: 24, z: 32, colour: 'upper', receives: true },
    // The twin 4-inch, two a side abreast the after superstructure and the after funnel, trained outboard.
    ...fourInch(32.2, 4.4),
    ...fourInch(42.3, 4.4),
    // The six-sided platforms at her sides between the 4-inch mounts, which the plan doesn't name.
    { kind: 'block', poly: [[34.8, 3.9], [35.7, 3.05], [40.0, 3.05], [40.8, 3.9], [39.8, 5.5], [35.9, 5.5]], z0: 24, z: 28, colour: 'upper', mirror: true },
    // The searchlight tower before the after funnel to 44 feet, and the after funnel on its house, tear-drop shaped and
    // pointed aft: its cap 66 feet up.
    { kind: 'block', circle: [41.95, 0, 0.72], z0: 24, z: 44, colour: 'upperLight' },
    { kind: 'block', rect: [41.8, 46.2, -1.75, 1.75], z0: 24, z: 32, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [42.75, 45.95, -0.95, 0.95], z: 66, grating: true },
    // The catapult well: the round-ended crane post at its after end to starboard; the fixed catapult across her, with
    // the round fittings at its after side; and the two long rails the plan draws fore and aft from there to the
    // hangar, read as the cranes' jibs lowered (the side view draws a jib running forward and down to the hangar).
    { kind: 'block', capsule: [43.2, 44.6, 2.3, 4.0], z0: 24, z: 30, colour: 'upper' },
    { kind: 'block', rect: [51.0, 51.8, -4.5, 4.2], z0: 16, z: 27, colour: 'upper' },
    { kind: 'block', circle: [50.5, 3.0, 0.75], z0: 16, z: 25, colour: 'upperLight', mirror: true },
    { kind: 'jib', from: [44.6, 2.95], to: [57.4, 2.95], z: 30, width: 0.4 },
    { kind: 'jib', from: [51.8, -2.6], to: [57.4, -2.6], z: 30, width: 0.4 },
    // The hangar at the forward funnel's and the foremast's foot, out to her sides, its roof 44 feet up; the two small
    // square fittings abaft the funnel; the two eight-barrelled pom-poms on its roof abreast the funnel.
    { kind: 'block', id: 'hangar', rect: [57.4, 64.5, -5.0, 5.0], z0: 24, z: 44, colour: 'steel', receives: true },
    { kind: 'block', rect: [57.4, 58.3, 1.05, 1.85], z0: 44, z: 47, colour: 'upper', mirror: true },
    ...pomPom(59.0, 3.9, 0.95, 44),
    // The forward funnel, tear-drop shaped and pointed aft: its cap 74 feet up (the sheet's height).
    { kind: 'funnel', oval: [57.7, 61.0, -0.9, 0.9], z: 74, grating: true },
    // The foremast, a light pole with its legs spread aft over the hangar; its top 135 feet up and its yard 90.
    { kind: 'mast', x: 63.0, y: 0, legs: [[60.6, -1.5], [60.6, 1.5]], z: 135, platform: 0.4, platformZ: 90 },
    // The bridge, level by level: its broad foot before the hangar, its sides running in to a point at the
    // round tub at its front, to 43 feet; the house about the foremast's foot; the round and six-sided platforms and
    // the light guns on its wings; the bridge over it to 62 feet, pointed forward; the director on it to 73.
    { kind: 'block', id: 'bridgeFoot', half: [[64.5, 0], [64.5, 5.0], [68.0, 4.9], [73.8, 1.6], [74.6, 0.6], [74.6, 0]], z0: 24, z: 43, colour: 'upper', receives: true },
    { kind: 'block', rect: [61.2, 64.1, -2.9, 2.9], z0: 44, z: 52, colour: 'upper', receives: true },
    { kind: 'block', circle: [74.8, 0, 0.45], z0: 43, z: 53, colour: 'upperLight' },
    { kind: 'block', circle: [64.89, 4.51, 0.61], z0: 44, z: 48, colour: 'upperLight', mirror: true },
    { kind: 'block', poly: [[65.9, 3.3], [66.9, 3.3], [67.2, 3.8], [66.9, 4.3], [65.9, 4.3], [65.6, 3.8]], z0: 44, z: 48, colour: 'upperLight', mirror: true },
    { kind: 'gun', x: 67.7, y: 4.0, r: 0.4, dir: 90, length: 0.6, z: 46, mirror: true },
    { kind: 'block', id: 'bridge2', half: [[63.6, 0], [63.6, 1.4], [67.5, 1.4], [67.5, 1.6], [73.0, 1.6], [73.9, 0.8], [74.0, 0]], z0: 43, z: 62, colour: 'upper', receives: true },
    { kind: 'block', circle: [66.7, 0, 0.9], z0: 62, z: 73, colour: 'upperLight' },
    // B turret on its raised barbette, superfiring over A, trained ahead; its roof 43 feet up.
    { kind: 'turret', dir: 0, half: tripleHalf(75.0, 4.3, 0), barbette: [77.0, 1.9], barrels: [-1.25, 0, 1.25], muzzle: 82.1, z0: 34, barbetteZ: 35, z: 43, barrelZ: 39.5, barrelWidth: 0.22 },
    // A turret on the forecastle deck, trained ahead; its roof 35 feet up.
    { kind: 'turret', dir: 0, half: tripleHalf(80.6, 4.4, 0), barbette: [82.7, 1.9], barrels: [-1.25, 0, 1.25], muzzle: 86.8, z0: 24, barbetteZ: 26, z: 35, barrelZ: 32.5, barrelWidth: 0.22 },
    // On the forecastle: the breakwater before A turret, and the capstans.
    { kind: 'block', poly: [[85.4, 4.4], [87.3, 1.55], [87.3, 0], [87.05, 0], [87.05, 1.45], [85.2, 4.4]], z0: 24, z: 27.5, colour: 'steel', mirror: true },
    { kind: 'block', circle: [90.78, 0.95, 0.27], z0: 25, z: 27, colour: 'upperLight', mirror: true },
  ],
}
