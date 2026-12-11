import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Edinburgh class, drawn as Belfast came into the theatre in August 1945, from FM 30-51's plan and side view of
 * "Cruisers, Edinburgh Class" (War Department, December 1941, page 84, leaf 87 of the Internet Archive's scan;
 * `art/plans/README.md`; public domain, a US government work). The plan, a solid black plan with her decks and
 * fittings in white lines about 1,600 pixels for her 613½ feet overall, is enlarged threefold; her hull is the
 * tracer's outline of it, and every turret, mount, funnel, house and fitting is read off it over a grid of
 * hundredths of her length. The side view, a hatched drawing with no ruled heights at the plan's scale, gives the
 * heights at 7.8 pixels to the foot above the foot of her hatched side; it draws her bridge and forward turrets about
 * two hundredths further forward than the plan, so stations are the plan's and only heights are the side view's.
 *
 * A first tracing of a small line drawing: what each outline is (a level, a house, a fitting) is read from the side
 * view, and small fittings the plan doesn't explain are drawn as their outlines and named as such. The plan is of
 * the class as built (Edinburgh and Belfast in 1939-41: her later bulges, which made her 5½ feet broader, are not
 * drawn). Belfast's refit of 1944-45 (`edinburgh` in `src/data/classes/`, after Navypedia and Watton) took off what
 * `leftOut` lists; what it added is not drawn, no source found placing it: four quadruple and four single
 * pom-poms, and the twin and single Oerlikons; nor are her radar aerials.
 */

const REFIT_1945 = 'her refit of 1944-45 for the Far East: "Her two aftmost 4-inch mountings were removed", and her catapult (Wikipedia, "HMS Belfast (C35)", after Wingate, HMS Belfast, pp. 58-61; Navypedia, "Edinburgh light cruisers", 5/1945)'
const REFIT_1942 = 'her rebuilding of 1939-42, which landed her two quadruple 0.5-inch machine guns for Oerlikons (Wikipedia, "HMS Belfast (C35)", after Wingate pp. 39-40; Navypedia, "Edinburgh light cruisers")'

/** A twin 4-inch mount at her side in its shield, trained `dir`, its barrels reaching to `muzzle`. */
function fourInch(x: number, y: number, dir: 0 | 180, muzzle: number): Part[] {
  const face = dir === 0 ? x + 0.4 : x - 0.4
  return [
    { kind: 'tub', x, y, r: 0.95, z0: 25, z: 27, mirror: true },
    { kind: 'mount', rect: [x - 0.4, x + 0.4, y - 0.85, y + 0.85], dir, barrels: [[face, y - 0.3], [face, y + 0.3]], length: Math.round(Math.abs(muzzle - face) * 100) / 100, z: 31, mirror: true },
  ]
}

/** An eight-barrelled pom-pom on its platform at her side, trained outboard. */
function pomPom(x: number, y: number, z0: number): Part[] {
  const edge = y + 0.5
  return [
    { kind: 'tub', x, y, r: 1.0, z0, z: z0 + 3, mirror: true },
    { kind: 'mount', rect: [x - 0.7, x + 0.7, y - 0.5, y + 0.5], dir: 90, barrels: [[x - 0.45, edge], [x - 0.15, edge], [x + 0.15, edge], [x + 0.45, edge]], length: 0.45, z: z0 + 5, mirror: true },
  ]
}

/** A triple 6-inch turret's house, its starboard half, from its back at `x0` to its face, trained `dir`. */
function tripleHalf(x0: number, dir: 0 | 180, length: number): Point[] {
  const k = length / 4.3
  const half: Point[] = [[0, 0], [0, 1.2], [0.35, 1.6], [1.0, 1.75], [2.6, 1.75], [3.6, 1.6], [4.2, 1.25], [4.3, 0]]
  return half.map(([dx, y]): Point => [Math.round((dir === 0 ? x0 + dx * k : x0 - dx * k) * 100) / 100, y])
}

// Half her breadth at each station: the mean of her two sides in the tracer's outline (the print's centre line wanders
// a little forward), with the sponsons of the 4-inch mounts and the pom-poms taken off.
const hull: Point[] = [
  [0, 0], [0.25, 0.58], [0.5, 0.8], [1, 0.96], [2, 1.24], [3, 1.52], [4, 1.8], [5, 2.11], [6, 2.37], [8, 2.84], [10, 3.28],
  [12, 3.62], [14, 3.93], [16, 4.21], [18, 4.42], [20, 4.58], [22, 4.7], [24, 4.86], [26, 4.96], [28, 5.11], [30, 5.18],
  [32, 5.24], [34, 5.3], [36, 5.36], [40, 5.42], [44, 5.45], [62, 5.45], [66, 5.4], [70, 5.3], [72, 5.18], [74, 5.05],
  [76, 4.9], [78, 4.71], [80, 4.55], [82, 4.33], [84, 4.08], [86, 3.77], [88, 3.49], [90, 3.08], [92, 2.68], [94, 2.15],
  [96, 1.58], [97, 1.24], [98, 0.84], [99, 0.46], [99.5, 0.27], [100, 0],
]

export const edinburgh: ShipRecord = {
  name: 'Edinburgh class',
  asOf: 'Belfast in August 1945, on the plan of 1941',
  planLengthFt: 613.5,
  hull,
  // Her quarterdeck, about 17 feet up in the side view.
  hullZ: 17,
  parts: [
    // The quarterdeck, the upper deck from the stern to the house round her after turrets.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 16, z: 17, hull: { from: 0, to: 100, inset: 0.05 } },
    // The forecastle deck, a deck higher (25 feet in the side view), at her full breadth from the after
    // superstructure forward, and carried aft round X and Y turrets as a house narrower than the hull, its edge
    // as the plan draws it.
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 17, z: 25, half: [[14.7, 0], [14.7, 1.7], [16.6, 3.4], [35.0, 3.4], [36.2, 5.31], ...hull.filter(([x]) => x > 36.2).map(([x, y]): Point => [x, Math.round((y - 0.05) * 100) / 100])] },
    // Y turret on the house, trained aft; its roof 34½ feet up.
    { kind: 'turret', dir: 180, half: tripleHalf(18.9, 180, 3.4), barbette: [17.3, 1.7], barrels: [-0.8, 0, 0.8], muzzle: 12.1, z0: 25, barbetteZ: 26, z: 34.5, barrelZ: 32, barrelWidth: 0.22 },
    // X turret on its raised barbette, superfiring over Y, trained aft; its roof 41½ feet up.
    { kind: 'turret', dir: 180, half: tripleHalf(25.8, 180, 4.2), barbette: [23.8, 1.8], barrels: [-0.8, 0, 0.8], muzzle: 18.8, z0: 25, barbetteZ: 33, z: 41.5, barrelZ: 39.5, barrelWidth: 0.22 },
    // The after superstructure, its forward corners cut away, to 40 feet; on it the after director's tower to 50
    // with the director over it to 56, the round after high-angle director on its pillar to 61, and the two oval
    // platforms at its sides (searchlights).
    { kind: 'block', id: 'afterHouse', half: [[27.3, 0], [27.3, 2.0], [28.3, 3.4], [34.9, 3.4], [35.4, 1.6], [35.4, 0]], z0: 25, z: 40, colour: 'steel', receives: true },
    { kind: 'block', rect: [28.2, 28.9, -0.7, 0.7], z0: 40, z: 50, colour: 'upper', receives: true },
    { kind: 'block', rect: [28.0, 29.0, -1.45, 1.45], z0: 50, z: 56, colour: 'upperLight' },
    { kind: 'block', circle: [33.0, 0, 0.45], z0: 40, z: 55, colour: 'upper' },
    { kind: 'block', circle: [33.0, 0, 0.7], z0: 55, z: 61, colour: 'upperLight' },
    { kind: 'block', oval: [32.0, 33.3, 2.35, 2.85], z0: 40, z: 44, colour: 'upperLight', mirror: true },
    // The boat crane on the after superstructure, its jib reaching forward to the after funnel.
    { kind: 'jib', from: [32.6, -2.55], to: [37.4, -0.95], z: 50, width: 0.3 },
    // The low houses at her sides abreast the after funnel, which the plan draws as outlines.
    { kind: 'block', rect: [37.3, 41.7, 3.5, 4.9], z0: 25, z: 30, colour: 'upper', mirror: true },
    // The after funnel, tear-drop shaped and pointed aft: its cap 72 feet up.
    { kind: 'funnel', oval: [37.3, 40.4, -0.95, 0.95], z: 72, grating: true },
    // The mainmast, a tripod between the funnels, its legs spread aft; its top 117 feet up in the side view and
    // its yard 79.
    { kind: 'mast', x: 42.6, y: 0, legs: [[41.2, -1.5], [41.2, 1.5]], z: 117, platform: 0.3, platformZ: 79 },
    // Her twin 4-inch mounts, on sponsons at her sides between the funnels: the after pair trained aft, the forward
    // pair ahead (the plan's after pair, abreast the after funnel, she had landed by 1945: `leftOut`).
    ...fourInch(43.3, 5.0, 180, 41.7),
    ...fourInch(49.3, 5.1, 0, 51.0),
    // The midships house between the 4-inch mounts, to 38 feet, and the two eight-barrelled pom-poms on its
    // platforms out over her sides.
    { kind: 'block', id: 'midHouse', rect: [43.6, 50.2, -3.6, 3.6], z0: 25, z: 38, colour: 'steel', receives: true },
    ...pomPom(46.5, 4.45, 38),
    // The forward funnel, tear-drop shaped and pointed aft: its cap 72 feet up.
    { kind: 'funnel', oval: [50.3, 53.6, -1.05, 1.05], z: 72, grating: true },
    // Her boats on the deck between the forward funnel and the hangars, either side.
    { kind: 'block', rect: [53.6, 61.2, 2.95, 3.65], z0: 25, z: 29, colour: 'boat', mirror: true },
    // The hangars at the foremast's foot, either side of the bridge's after end, their roof 42 feet up.
    { kind: 'block', id: 'hangar', rect: [60.5, 65.4, -4.8, 4.8], z0: 25, z: 42, colour: 'steel', receives: true },
    // The foremast, a tripod at the bridge's after end, its legs spread aft; its top 143 feet up in the side view
    // and its starfish 93.
    { kind: 'mast', x: 64.6, y: 0, legs: [[63.0, -1.6], [63.0, 1.6]], z: 143, platform: 0.4, platformZ: 93 },
    // The bridge, level by level: its foot on the forecastle deck to 36 feet, carried forward round B turret's
    // barbette and narrowing to it, as the plan's lines draw it; the bridge over it, rounded forward, to 50; its
    // upper part to 61; the round high-angle directors at its after corners and the signal lamps forward of them;
    // the director's tower to 72 and the director on it to 78.
    { kind: 'block', id: 'bridge1', half: [[65.4, 0], [65.4, 4.2], [73.3, 4.2], [77.6, 1.95], [77.6, 0]], z0: 25, z: 36, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[65.5, 0], [65.5, 4.2], [70.2, 4.2], [72.2, 2.6], [72.8, 0]], z0: 36, z: 50, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[65.6, 0], [65.6, 2.4], [71.2, 2.4], [72.2, 1.0], [72.2, 0]], z0: 50, z: 61, colour: 'upper', receives: true },
    { kind: 'block', circle: [66.8, 2.95, 0.6], z0: 50, z: 56, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [69.95, 2.9, 0.35], z0: 50, z: 53, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [67.85, 0.15, 0.8], z0: 61, z: 72, colour: 'upper' },
    { kind: 'block', rect: [67.2, 68.5, -0.75, 1.0], z0: 72, z: 78, colour: 'upperLight' },
    // B turret on its raised barbette, superfiring over A, trained ahead; its roof 45 feet up.
    { kind: 'turret', dir: 0, half: tripleHalf(73.6, 0, 4.0), barbette: [75.6, 1.8], barrels: [-0.8, 0, 0.8], muzzle: 80.5, z0: 36, barbetteZ: 37, z: 45, barrelZ: 42, barrelWidth: 0.22 },
    // A turret on the forecastle deck, trained ahead; its roof 38 feet up.
    { kind: 'turret', dir: 0, half: tripleHalf(79.6, 0, 3.6), barbette: [81.5, 1.8], barrels: [-0.8, 0, 0.8], muzzle: 86.2, z0: 25, barbetteZ: 27, z: 38, barrelZ: 35, barrelWidth: 0.22 },
  ],
  leftOut: [
    { what: 'the after pair of twin 4-inch mounts, abreast the after funnel', at: [36.0, 37.6, -6.0, 6.0], source: REFIT_1945 },
    { what: 'the catapult across her between the forward funnel and the hangars', at: [57.2, 58.7, -4.6, 4.8], source: REFIT_1945 },
    { what: 'the two quadruple machine guns by the mainmast', at: [40.5, 42.3, -3.3, 3.3], source: REFIT_1942 },
  ],
}
