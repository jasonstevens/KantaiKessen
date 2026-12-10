import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The London class (Devonshire, Sussex and Shropshire; London herself was rebuilt) and the Norfolk class (Norfolk
 * and Dorsetshire), from ONI 201's sheet "CA Devonshire Class (3 units) — CA Norfolk Class (1 unit)" as printed for
 * the 1943 FM 30-50 (`art/plans/README.md`), which draws the two classes as one ship. The line plan, about 1,410
 * pixels for her 633 feet, is enlarged threefold; her hull is the tracer's outline of it, and her turrets, decks,
 * bridge, funnels, catapult, crane and guns are read off it over a grid of hundredths of her length. Heights are off
 * the sheet's side view, scaled by her 624 feet on the waterline (4.2 pixels to the foot), which stands in register
 * with the plan along her length, and checked against the two heights the sheet gives: 80 feet to the top of the
 * funnels, 61½ to the top of the bridge. A first tracing of a small drawing.
 *
 * Set aside for the Norfolk class: her bridge a deck lower and her anti-aircraft guns placed a little otherwise
 * (FM 30-51, 1941, "Dorsetshire class"), which the sheet doesn't draw apart. The sheet is of 1943: the twin 4-inch,
 * the eight-barrelled pom-poms and the tripod masts it draws were all fitted by 1941.
 */

/** A twin 4-inch mount on the shelter deck, trained `dir`. */
function fourInch(x: number, y: number, dir: 0 | 180): Part[] {
  const face = dir === 0 ? x + 0.6 : x - 0.6
  return [
    { kind: 'tub', x, y, r: 0.7, z0: 33, z: 35, mirror: true },
    { kind: 'mount', rect: [x - 0.6, x + 0.6, y - 0.45, y + 0.45], dir, barrels: [[face, y - 0.2], [face, y + 0.2]], length: 1.6, z: 38, mirror: true },
  ]
}

/** An eight-barrelled pom-pom in its tub at her side, trained outboard. */
function pomPom(x: number, y: number): Part[] {
  const edge = y + 0.55
  return [
    { kind: 'tub', x, y, r: 1.2, z0: 25, z: 36, mirror: true },
    { kind: 'mount', rect: [x - 0.7, x + 0.7, y - 0.55, y + 0.55], dir: 90, barrels: [[x - 0.45, edge], [x - 0.15, edge], [x + 0.15, edge], [x + 0.45, edge]], length: 0.5, z: 39, mirror: true },
  ]
}

/** A light gun in its shield, trained `dir`. */
function lightGun(x: number, y: number, dir: number, z: number): Part[] {
  return [{ kind: 'gun', x, y, r: 0.4, dir, length: 0.9, z, mirror: true }]
}

const hull: Point[] = [
  [0, 0], [0.25, 0.45], [0.75, 0.68], [3, 1.38], [4.25, 1.8], [6, 2.12], [8, 2.57], [10, 2.96], [13.25, 3.47], [16, 3.8],
  [19.25, 4.14], [22.75, 4.46], [26.25, 4.73], [29.5, 4.93], [33, 5.06], [36, 5.14], [40, 5.28], [44, 5.34], [47.5, 5.38],
  [54.5, 5.37], [57, 5.32], [60.5, 5.24], [63.5, 5.12], [67, 4.98], [70, 4.8], [73, 4.67], [76, 4.44], [79, 4.2], [82, 3.97],
  [84.5, 3.71], [86.5, 3.45], [88, 3.27], [90.5, 2.85], [93, 2.42], [96, 1.65], [98, 1], [99.75, 0.31], [100, 0],
]

export const london: ShipRecord = {
  name: 'London class',
  asOf: 'as in the manual of 1943',
  planLengthFt: 633,
  hull,
  // Her flush upper deck, about 25 feet above the water aft, rising forward.
  hullZ: 25,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 24, z: 25, hull: { from: 0, to: 100, inset: 0.1 } },
    // The shelter deck amidships, from abaft the catapult to the bridge, and the raised decks the superfiring
    // turrets stand on: round X turret aft, and from the bridge to B turret forward.
    { kind: 'deck', id: 'shelter', surface: 'steel', z0: 25, z: 33, half: [[41.2, 0], [41.2, 5.1], ...hull.filter(([x]) => x > 41.2 && x < 64.6).map(([x, y]): Point => [x, Math.round((y - 0.15) * 100) / 100]), [64.6, 4.95], [64.6, 0]] },
    { kind: 'deck', id: 'x-deck', surface: 'steel', z0: 25, z: 33, half: [[20.2, 0], [20.2, 2.2], [21.2, 2.95], [26, 2.95], [27.1, 2.2], [27.1, 0]] },
    { kind: 'deck', id: 'b-deck', surface: 'steel', z0: 25, z: 39, half: [[64.6, 0], [64.6, 4.6], [76.8, 2.95], [79.9, 1.6], [79.9, 0]] },
    // The main battery, two turrets at each end, the inner of each pair firing over the outer.
    { kind: 'turret', dir: 180, half: [[14.8, 0], [14.8, 1.2], [15.3, 1.6], [16, 1.7], [18.4, 1.7], [19, 1.3], [19.1, 0]], barbette: [17.2, 1.3], barrels: [-0.38, 0.38], muzzle: 11.7, z0: 25, barbetteZ: 27, z: 34, barrelZ: 31, barrelWidth: 0.25 },
    { kind: 'turret', dir: 180, half: [[21.8, 0], [21.8, 1.2], [22.3, 1.6], [23, 1.7], [25.5, 1.7], [26.3, 1], [26.4, 0]], barbette: [24.3, 1.4], barrels: [-0.38, 0.38], muzzle: 19, z0: 33, barbetteZ: 35, z: 44, barrelZ: 39, barrelWidth: 0.25 },
    { kind: 'turret', dir: 0, half: [[73.4, 0], [73.4, 1.2], [73.9, 1.7], [75, 1.8], [77, 1.6], [77.8, 1], [77.9, 0]], barbette: [75.4, 1.4], barrels: [-0.4, 0.4], muzzle: 80.9, z0: 39, barbetteZ: 41, z: 50, barrelZ: 45, barrelWidth: 0.25 },
    { kind: 'turret', dir: 0, half: [[80.9, 0], [80.9, 1.2], [81.4, 1.7], [82.5, 1.75], [84.4, 1.6], [85.1, 1], [85.2, 0]], barbette: [82.9, 1.4], barrels: [-0.4, 0.4], muzzle: 88.3, z0: 25, barbetteZ: 27, z: 38, barrelZ: 33, barrelWidth: 0.25 },
    // The breakwater on the forecastle before A turret.
    { kind: 'block', poly: [[85.3, 3.4], [88, 1], [88, 0], [87.75, 0], [87.75, 0.9], [85.1, 3.25]], z0: 25, z: 28, colour: 'steel', mirror: true },
    // The tripod mainmast at the fore end of X turret's deck; the after deckhouse with its directors; the
    // eight-barrelled pom-poms in their tubs at her sides abreast it.
    { kind: 'mast', x: 27.7, y: 0, legs: [[28.6, -0.7], [28.6, 0.7]], z: 120, platform: 0.4, platformZ: 82 },
    { kind: 'block', id: 'after-house', rect: [27.5, 37.2, -1.4, 1.4], z0: 25, z: 42, colour: 'upper', receives: true },
    { kind: 'block', rect: [30.6, 34.4, -1.1, 1.1], z0: 42, z: 50, colour: 'upper', receives: true },
    { kind: 'block', circle: [31.4, 0, 0.6], z0: 50, z: 53, colour: 'upperLight' },
    { kind: 'block', circle: [33.4, 0, 0.55], z0: 50, z: 57, colour: 'upperLight' },
    ...pomPom(34.2, 3.9),
    // The catapult on its turntable abaft the funnels, and the crane at her starboard side with its jib inboard.
    { kind: 'block', circle: [40.2, 0, 1.75], z0: 25, z: 33, colour: 'steel' },
    { kind: 'catapult', x0: 37.2, x1: 44.1, y: 0, width: 0.6, z: 36 },
    { kind: 'block', rect: [36.9, 38.4, 2.4, 4.1], z0: 25, z: 40, colour: 'upper' },
    { kind: 'jib', from: [38, 3.3], to: [42.8, 1.55], z: 60 },
    // The twin 4-inch on the shelter deck, two a side abreast the after funnel.
    ...fourInch(43, 3.9, 180),
    ...fourInch(48.3, 3.9, 0),
    // The three funnels, the middle one the widest, with the boat deck round the middle one and the house between
    // the middle and forward funnels.
    { kind: 'funnel', oval: [46.1, 48.6, -1.2, 1.2], z: 80 },
    { kind: 'block', id: 'boat-deck', poly: [[50, -3.5], [57, -3.5], [57, 3.4], [50, 3.4]], z0: 33, z: 41, colour: 'upper', receives: true },
    { kind: 'block', rect: [49.3, 50.9, -0.6, 0.6], z0: 41, z: 46, colour: 'upper' },
    { kind: 'funnel', oval: [51.3, 54.2, -1.25, 1.25], z: 80 },
    { kind: 'block', rect: [55.2, 57.3, -1.3, 1.3], z0: 41, z: 50, colour: 'upper' },
    { kind: 'funnel', oval: [57.3, 59.8, -1.1, 1.1], z: 80 },
    // Light guns on the shelter deck and the bridge's wings, and the machine guns at her sides.
    ...lightGun(54.3, 2.6, 180, 44),
    ...lightGun(60.6, 2.5, 180, 37),
    ...lightGun(57.5, 4.3, 90, 36),
    ...lightGun(65.5, 4.3, 90, 41),
    // The foremast's tripod, and the bridge in its levels to the director on its top; the two round fittings
    // before it on B turret's deck.
    { kind: 'mast', x: 62.5, y: 0, legs: [[61.6, -0.7], [61.6, 0.7]], z: 120, platform: 0.4, platformZ: 89 },
    { kind: 'block', id: 'bridge1', half: [[60.6, 0], [60.6, 1.5], [63.4, 1.5], [64.6, 4.6], [66, 4.4], [69.1, 3.6], [69.1, 0]], z0: 33, z: 46, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[63.4, 0], [63.4, 1.5], [66, 2.7], [68.8, 2.7], [68.8, 0]], z0: 46, z: 55, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[65, 0], [65, 1.6], [68.2, 1.6], [68.2, 0]], z0: 55, z: 61.5, colour: 'upper', receives: true },
    { kind: 'block', circle: [66.5, 0, 0.9], z0: 61.5, z: 76, colour: 'upperLight' },
    { kind: 'block', rect: [68.6, 70.2, -0.95, 0.95], z0: 39, z: 46, colour: 'upper' },
    { kind: 'block', circle: [71.2, 2.17, 0.8], z0: 39, z: 44, colour: 'upperLight', mirror: true },
  ],
  leftOut: [
    { what: 'The looped outline round the foot of the after funnel, out to her sides', at: [46, 48.6, -3, 3], source: "the sheet's small line plan doesn't say what it is (a platform or the boats' booms); the side view shows nothing standing there" },
  ],
}
