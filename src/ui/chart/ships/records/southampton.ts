import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Southampton (Town) class as in the manual of 1943, from the line plan and side view on ONI 201's "Southampton
 * Class (5 units)" sheet as printed for FM 30-50 (`art/plans/README.md`; public domain, a US government work). The
 * line plan, about 1,400 pixels for her 591½ feet overall, is enlarged threefold; her hull is the tracer's outline of
 * it, and every turret, mount, funnel, house and fitting is read off it over a grid of hundredths of her length. The
 * side view, a shaded drawing with no ruled heights, was enlarged to the plan's scale and set with her stern on the
 * plan's stern, so that its columns are the plan's stations; heights are read off it at 7.1 pixels to the foot above
 * the foot of her side, and checked against the two the sheet gives (76 feet from the waterline to the top of the
 * first funnel, which the side view draws 3 feet higher, and 90 to the top of the forward director). Cross-checked
 * against FM 30-51's plan of the class (December 1941, leaf 91), which draws the same layout white on black.
 *
 * A first tracing of a small line drawing: what each outline is (a level, a house, a fitting) is read from the side
 * view, and small fittings the plan doesn't explain are drawn as their outlines and named as such. The sheet is of
 * 1942 (it lists Southampton, Gloucester and Manchester as lost): the twin 4-inch, the two eight-barrelled pom-poms on
 * the hangar and the quadruple machine guns on the bridge, as the class's data has her in December 1941; no
 * Oerlikons and no radar are drawn.
 */

/** A twin 4-inch mount at her side in its shield, trained `dir`, its barrels reaching to `muzzle`. */
function fourInch(x: number, y: number, dir: 0 | 180, muzzle: number): Part[] {
  const face = dir === 0 ? x + 0.4 : x - 0.4
  return [
    { kind: 'tub', x, y, r: 0.95, z0: 25, z: 27, mirror: true },
    { kind: 'mount', rect: [x - 0.4, x + 0.4, y - 0.85, y + 0.85], dir, barrels: [[face, y - 0.3], [face, y + 0.3]], length: Math.round(Math.abs(muzzle - face) * 100) / 100, z: 31, mirror: true },
  ]
}

/** An eight-barrelled pom-pom in its round tub, trained outboard. */
function pomPom(x: number, y: number, r: number, z0: number): Part[] {
  const edge = y + 0.5
  return [
    { kind: 'tub', x, y, r, z0, z: z0 + 3, mirror: true },
    { kind: 'mount', rect: [x - 0.7, x + 0.7, y - 0.5, y + 0.5], dir: 90, barrels: [[x - 0.45, edge], [x - 0.15, edge], [x + 0.15, edge], [x + 0.45, edge]], length: 0.45, z: z0 + 5, mirror: true },
  ]
}

/** A triple 6-inch turret's house, its starboard half, from its back at `x0` to its face, trained `dir`. */
function tripleHalf(x0: number, dir: 0 | 180): Point[] {
  const half: Point[] = [[0, 0], [0, 1.2], [0.35, 1.85], [1.0, 2.15], [2.6, 2.2], [3.6, 1.9], [4.2, 1.35], [4.3, 0]]
  return half.map(([dx, y]): Point => [Math.round((dir === 0 ? x0 + dx : x0 - dx) * 100) / 100, y])
}

// Half her breadth at each station, from the starboard side of the tracer's outline, with the sponsons of the 4-inch
// mounts and the pom-poms taken off (they are drawn as their tubs).
const hull: Point[] = [
  [0, 0], [0.25, 0.61], [0.5, 0.82], [0.75, 0.96], [2.25, 1.6], [4.25, 2.24], [6, 2.64], [8, 3.03], [10, 3.3], [12, 3.55], [14, 3.74],
  [16, 4.02], [18, 4.12], [20, 4.25], [22, 4.4], [24, 4.54], [26, 4.64], [28, 4.73], [30, 4.8], [32, 4.91], [34, 5.0], [36, 5.05],
  [38, 5.12], [40, 5.16], [43, 5.23], [48, 5.28], [52, 5.28], [56, 5.26], [58, 5.22], [62, 5.14], [66, 5.08], [70, 4.92], [72, 4.86],
  [74, 4.78], [76, 4.66], [78, 4.52], [80, 4.38], [82, 4.22], [84, 4.03], [86, 3.73], [88, 3.55], [90, 3.28], [92, 2.9], [94, 2.48],
  [96, 1.92], [98, 1.2], [99, 0.72], [99.75, 0.31], [100, 0],
]

export const southampton: ShipRecord = {
  name: 'Southampton class',
  asOf: 'as in the manual of 1943 (the fit of 1941-42)',
  planLengthFt: 591.5,
  hull,
  // Her quarterdeck, about 19 feet up in the side view.
  hullZ: 19,
  parts: [
    // The quarterdeck, the upper deck from the stern to the after superstructure.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 18, z: 19, hull: { from: 0, to: 100, inset: 0.05 } },
    // The forecastle deck, a deck higher (25 feet in the side view), at her full breadth from the after superstructure
    // forward and carried aft round X turret as a house narrower than the hull, its edge as the plan draws it.
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 19, z: 25, half: [[21.0, 0], [21.0, 2.4], [22.6, 3.2], [31.5, 3.2], [33.6, 4.95], ...hull.filter(([x]) => x > 33.6).map(([x, y]): Point => [x, Math.round((y - 0.05) * 100) / 100])] },
    // On the quarterdeck: the small house at the stern, its round end aft with a light gun on it trained aft.
    { kind: 'block', half: [[5.55, 0], [5.55, 0.6], [5.9, 0.95], [6.75, 1.05], [7.85, 1.05], [7.85, 0]], z0: 19, z: 23.5, colour: 'upper', receives: true },
    { kind: 'gun', x: 6.15, y: 0, r: 0.3, dir: 180, length: 0.6, z: 25.5 },
    // Y turret on the quarterdeck, trained aft, the middle barrel set back as the plan draws it (the sheet's note: the
    // middle gun was mounted a little aft of the wing guns); its roof 26 feet up.
    { kind: 'turret', dir: 180, half: tripleHalf(19.25, 180), barbette: [17.4, 1.9], barrels: [-1.2, 0, 1.2], muzzle: 12.9, z0: 19, barbetteZ: 20.5, z: 26, barrelZ: 23, barrelWidth: 0.22 },
    // X turret on the house at the after end of the forecastle deck, trained aft over Y; its roof 35 feet up, with the
    // round hood on it to 38.
    { kind: 'turret', dir: 180, half: tripleHalf(25.5, 180), barbette: [23.5, 1.9], barrels: [-1.15, 0, 1.15], muzzle: 19.3, z0: 25, barbetteZ: 27, z: 35, barrelZ: 31, barrelWidth: 0.22 },
    { kind: 'block', circle: [23.9, 0, 0.85], z0: 35, z: 38, colour: 'upperLight' },
    // The after superstructure, pointed aft, its deck 33 feet up; the after director's tower on it to 52 feet with the
    // director over it to 60; the four small round fittings on its sides, which the plan doesn't name (machine guns
    // or searchlights); and the house at the mainmast's foot to 46.
    { kind: 'block', id: 'afterHouse', half: [[27.2, 0], [27.2, 0.9], [29.9, 2.95], [33.7, 2.95], [33.7, 1.05], [34.8, 1.05], [34.8, 0]], z0: 25, z: 33, colour: 'steel', receives: true },
    { kind: 'block', rect: [28.4, 29.8, -0.75, 0.75], z0: 33, z: 52, colour: 'upper', receives: true },
    { kind: 'block', circle: [29.1, 0, 0.8], z0: 52, z: 60, colour: 'upperLight' },
    { kind: 'block', circle: [30.45, 2.25, 0.4], z0: 33, z: 36, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [32.4, 2.25, 0.4], z0: 33, z: 36, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [33.3, 34.8, -1.0, 1.0], z0: 33, z: 46, colour: 'upper', receives: true },
    // The mainmast, a light tripod raked aft, its legs running forward; its top 117 feet up in the side view and its
    // yard 80.
    { kind: 'mast', x: 33.5, y: 0, legs: [[35.2, -0.8], [35.2, 0.8]], z: 117, platform: 0.3, platformZ: 80 },
    // The twin 4-inch mounts, two a side abreast the after funnel on sponsons at her sides: the after pair trained aft,
    // the forward pair ahead.
    ...fourInch(34.6, 3.75, 180, 33.0),
    ...fourInch(41.5, 3.85, 0, 43.6),
    // The oval platforms between the 4-inch mounts, at her sides (the side view draws them as the house there, to 31
    // feet).
    { kind: 'block', oval: [36.3, 40.6, 2.95, 5.0], z0: 25, z: 31, colour: 'upper', mirror: true },
    // The small house and the round searchlight tower before the after funnel, to 36 and 45 feet.
    { kind: 'block', rect: [40.6, 41.75, -0.75, 0.75], z0: 25, z: 36, colour: 'upper', receives: true },
    { kind: 'block', circle: [42.4, 0, 0.63], z0: 25, z: 45, colour: 'upperLight' },
    // The after funnel, tear-drop shaped, shorter than the forward one: its cap 65 feet up.
    { kind: 'funnel', oval: [42.95, 45.95, -1.13, 1.13], z: 65, grating: true },
    // Her boats on their skids either side of the catapult deck, from the after funnel forward.
    { kind: 'block', rect: [44.7, 50.0, 2.35, 3.35], z0: 25, z: 29, colour: 'boat', mirror: true },
    // The fixed catapult across her between the funnels, and the two cranes at its ends, their jibs raised forward
    // (the side view: from 30 feet at the post to 60 at the head).
    { kind: 'block', rect: [50.8, 51.7, -2.8, 2.8], z0: 25, z: 28, colour: 'upper' },
    { kind: 'block', rect: [50.2, 51.7, 2.7, 3.5], z0: 25, z: 32, colour: 'upper', mirror: true },
    { kind: 'jib', from: [51.0, 3.05], to: [53.7, 3.0], z: 50, width: 0.35 },
    { kind: 'jib', from: [51.0, -3.05], to: [53.7, -3.0], z: 50, width: 0.35 },
    // The hangar at the foremast's and forward funnel's foot, its roof 42 feet up, out to her sides; narrower over its
    // forward part to the bridge; the round fittings at its forward corners.
    { kind: 'block', id: 'hangar', rect: [57.4, 61.1, -5.1, 5.1], z0: 25, z: 42, colour: 'steel', receives: true },
    { kind: 'block', id: 'hangarFore', rect: [61.1, 63.8, -3.0, 3.0], z0: 25, z: 42, colour: 'steel', receives: true },
    { kind: 'block', circle: [62.35, 2.95, 0.45], z0: 42, z: 46, colour: 'upperLight', mirror: true },
    // The two eight-barrelled pom-poms on the hangar's roof abreast the forward funnel, their tubs out over her sides.
    ...pomPom(59.4, 4.2, 1.1, 42),
    // The forward funnel, tear-drop shaped and pointed aft, raked: its cap 76 feet up (the sheet's height).
    { kind: 'funnel', oval: [56.9, 60.6, -1.13, 1.13], z: 76, grating: true },
    // The foremast, a light tripod raked aft at the bridge's after end, its legs spread aft; its top 140 feet up in the
    // side view and its starfish 97.
    { kind: 'mast', x: 62.3, y: 0, legs: [[61.0, -1.4], [61.0, 1.4]], z: 140, platform: 0.4, platformZ: 97 },
    // The bridge, level by level: its broad foot on the forecastle deck to 43 feet, pointed forward; the round high-
    // angle directors and the round fittings on it at its after corners; the bridge over it to 63 (the top of the
    // bridge in the side view), with the compass platform's house; the forward director's tower to 84 and the director
    // on it to 90 (the sheet's height).
    { kind: 'block', id: 'bridge1', half: [[63.8, 0], [63.8, 3.4], [69.3, 3.4], [72.0, 1.2], [72.6, 0]], z0: 25, z: 43, colour: 'upper', receives: true },
    { kind: 'block', circle: [65.6, 3.2, 0.7], z0: 43, z: 50, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [66.85, 3.45, 0.62], z0: 43, z: 47, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [67.1, 2.1, 0.34], z0: 43, z: 46, colour: 'upperLight', mirror: true },
    { kind: 'block', id: 'bridge2', half: [[63.6, 0], [63.6, 1.9], [66.0, 1.9], [66.0, 1.6], [71.8, 1.6], [72.5, 0.7], [72.5, 0]], z0: 43, z: 63, colour: 'upper', receives: true },
    { kind: 'block', rect: [67.3, 69.9, -1.1, 1.1], z0: 63, z: 69, colour: 'upper', receives: true },
    { kind: 'block', circle: [64.7, 0, 0.95], z0: 63, z: 84, colour: 'upper' },
    { kind: 'block', rect: [64.0, 65.4, -1.2, 1.2], z0: 84, z: 90, colour: 'upperLight' },
    // The quadruple machine guns on the bridge's wings, trained outboard.
    { kind: 'gun', x: 69.6, y: 2.2, r: 0.35, dir: 90, length: 0.5, z: 45, mirror: true },
    // B turret on its raised barbette, superfiring over A, trained ahead; its roof 45 feet up, with the round hood on
    // it to 50.
    { kind: 'turret', dir: 0, half: tripleHalf(74.55, 0), barbette: [76.6, 1.9], barrels: [-1.15, 0, 1.15], muzzle: 80.8, z0: 36, barbetteZ: 37, z: 45, barrelZ: 42, barrelWidth: 0.22 },
    { kind: 'block', circle: [75.95, 0, 0.9], z0: 45, z: 50, colour: 'upperLight' },
    // A turret on the forecastle deck, trained ahead; its roof 38 feet up.
    { kind: 'turret', dir: 0, half: tripleHalf(80.3, 0), barbette: [82.4, 1.9], barrels: [-1.15, 0, 1.15], muzzle: 86.4, z0: 25, barbetteZ: 27, z: 38, barrelZ: 35, barrelWidth: 0.22 },
    // On the forecastle: the breakwater before A turret, and the capstans.
    { kind: 'block', poly: [[84.85, 3.95], [87.2, 1.25], [87.2, 0], [86.95, 0], [86.95, 1.15], [84.6, 3.95]], z0: 25, z: 28.5, colour: 'steel', mirror: true },
    { kind: 'block', circle: [90.2, 1.12, 0.27], z0: 26, z: 28, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [91.45, 0, 0.27], z0: 26, z: 28, colour: 'upperLight' },
  ],
}
