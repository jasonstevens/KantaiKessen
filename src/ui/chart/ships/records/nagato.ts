import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Nagato and Mutsu, from the Second Demobilization Bureau's "Japanese Naval Vessels at the End of War" (25 April 1947,
 * edited by Fukui Shizuo), page 1, "Battleship Nagato type: NAGATO" (National Diet Library, CPD-1 reel R01, frame 32,
 * Public Domain Mark; `art/plans/README.md`): a pen drawing of her plan and side view, her light guns drawn as the
 * sheet's symbols (a solid block and two lines for a twin 12.7 cm mount, a dot with three, two or one lines for a
 * triple, twin or single 25 mm gun). The sheet lists 16 triple, 10 twin and 30 single 25 mm guns, 98 in all, and
 * sixteen 14 cm guns: her fit after her refits of June 1944, as she fought off Samar in October 1944, which is the
 * state shown here. Its notes say her mainmast top and funnel were cut down later at Yokosuka for camouflage, but
 * its side view draws both whole, as here.
 *
 * A full tracing of the sheet's plan (3,330 pixels long, turned 1.58 degrees to lie level; `scripts/tracePlan.ts`
 * fits the record's hundred units to it): her outline is the plan's outer line followed from each end (the tracer's
 * own hull loses the thin line aft of the fourth turret); each deck's edge, house, platform, turret, casemate, mount
 * and gun is read off the plan's pixels at its station; where the two sides of the freehand drawing disagree by a
 * little, a part is placed at the mean of the two and mirrored. Heights are from the sheet's side view, at 4.52
 * pixels to the foot. The side view is not in register with the plan along her (its pagoda stands some 2 per cent
 * further aft), so it gives heights only. The pagoda's tiers hide one another from above: the plan draws its widest
 * level, and the tiers above are stepped in from it to the heights the side view gives. Mutsu, lost in June 1943,
 * never had this rig; her fit is `nagato-1942.ts`. Checked against the US Naval Technical Mission to Japan's plate of her in
 * 1945 (report S-06-1, Plate I) and Alexpl's drawing of her in mid-1944 (Wikimedia Commons, CC BY 3.0): they agree
 * with it in the layout of her turrets, superstructure, funnel and mainmast; they lay her catapult on her centre
 * line, which this sheet draws to port, and the record follows them there (marked).
 */

/** A triple 25 mm mount, its three barrels trained to `dir`, its middle at x, y. */
function triple(x: number, y: number, dir: number, z: number, mirror = true): Part {
  const r = (dir * Math.PI) / 180
  const across: Point = [-Math.sin(r), Math.cos(r)]
  const tip: Point = [x + Math.cos(r) * 0.3, y + Math.sin(r) * 0.3]
  const barrels = [-0.18, 0, 0.18].map((o): Point => [Math.round((tip[0] + across[0] * o) * 100) / 100, Math.round((tip[1] + across[1] * o) * 100) / 100])
  return { kind: 'mount', rect: [x - 0.35, x + 0.35, y - 0.35, y + 0.35], dir, barrels, length: 0.6, z, mirror }
}

/** A twin 25 mm mount, as `triple`. */
function twin(x: number, y: number, dir: number, z: number): Part {
  const r = (dir * Math.PI) / 180
  const across: Point = [-Math.sin(r), Math.cos(r)]
  const tip: Point = [x + Math.cos(r) * 0.25, y + Math.sin(r) * 0.25]
  const barrels = [-0.1, 0.1].map((o): Point => [Math.round((tip[0] + across[0] * o) * 100) / 100, Math.round((tip[1] + across[1] * o) * 100) / 100])
  return { kind: 'mount', rect: [x - 0.3, x + 0.3, y - 0.3, y + 0.3], dir, barrels, length: 0.55, z, mirror: true }
}

/** A single 25 mm gun. */
function single(x: number, y: number, dir: number, z: number, mirror = true): Part {
  return { kind: 'gun', x, y, r: 0.2, dir, length: 0.5, z, mirror }
}

export const nagato: ShipRecord = {
  name: 'Nagato',
  asOf: 'mid-1944 to October 1944',
  planLengthFt: 738,
  // The plan's outer line, her bulges amidships, followed from each end: half the distance between its two sides.
  hull: [
    [0, 0], [0.2, 0.18], [0.5, 0.35], [1, 0.53], [1.5, 0.7], [2, 0.83], [3, 1.14], [4, 1.44], [5, 1.76], [6, 2.1], [8, 2.55], [10, 3.01], [12, 3.46], [14, 3.89],
    [16, 4.33], [18, 4.72], [20, 5.09], [22, 5.44], [24, 5.75], [26, 6.03], [28, 6.24], [30, 6.44], [32, 6.61], [34, 6.77], [36, 6.89], [38, 7.03], [40, 7.08],
    [42, 7.16], [44, 7.24], [46, 7.29], [48, 7.36], [50, 7.35], [52, 7.35], [54, 7.32], [56, 7.27], [58, 7.2], [60, 7.13], [62, 7.05], [64, 6.84], [66, 6.64],
    [68, 6.42], [70, 6.23], [72, 5.99], [74, 5.74], [76, 5.48], [78, 5.18], [80, 4.85], [82, 4.49], [84, 4.14], [86, 3.79], [88, 3.38], [90, 3.01], [92, 2.52],
    [94, 2.01], [95, 1.75], [96, 1.49], [97, 1.25], [98, 0.97], [99, 0.69], [99.5, 0.49], [100, 0],
  ],
  // The top of her bulges, the line the side view draws along her 10 feet up.
  hullZ: 10,
  parts: [
    // The upper deck: the quarterdeck, whose edge aft is her side, and the strip outside the forecastle as far as
    // the bulges begin, where the plan's second line, the forecastle deck's edge, leaves her side (38.7).
    {
      kind: 'deck',
      id: 'upper',
      surface: 'planking',
      z0: 10,
      z: 14,
      half: [
        [0.15, 0], [0.5, 0.32], [1, 0.5], [2, 0.8], [3, 1.1], [4, 1.4], [6, 2.06], [8, 2.5], [10, 2.96], [12, 3.41], [14, 3.84], [16, 4.28], [18, 4.67], [20, 5.04],
        [22, 5.39], [24, 5.7], [26, 5.98], [28, 6.19], [30, 6.39], [32, 6.56], [34, 6.72], [36, 6.84], [38, 6.98], [38.7, 7.0], [38.7, 0],
      ],
    },
    // The forecastle deck, from its break (with the tongue it runs aft round the third turret's barbette) to the bow:
    // its edge inboard of the bulges, cut in at each lower casemate, and stepping in where the casemates end (66.6)
    // until the bulges end (76); forward of that it is her side.
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 14,
      z: 24,
      half: [
        [26.9, 0], [26.9, 2.38], [30.05, 3.6], [30.1, 5.15], [35.9, 5.25], [36.05, 5.4], [38.4, 5.85], [38.65, 6.1], [39, 6.44], [40, 6.54], [42, 6.6], [44, 6.62],
        [46, 6.67], [48, 6.63], [50, 6.55], [52, 6.47], [54, 6.4], [57, 6.35], [57.25, 6.6], [59.5, 6.35], [59.8, 6.6], [61.7, 6.3], [62, 6.5], [64.1, 6.15],
        [64.4, 6.35], [66, 6.0], [66.6, 5.45], [74, 5.4], [76, 5.43], [78, 5.13], [80, 4.8], [82, 4.44], [84, 4.09], [86, 3.74], [88, 3.33], [90, 2.96], [92, 2.47],
        [94, 1.96], [96, 1.44], [97, 1.2], [98, 0.92], [99, 0.64], [99.5, 0.44], [99.95, 0],
      ],
    },
    // Linoleum laid on the forecastle deck from the third turret's rangefinder to the mainmast's house, the deck her
    // aircraft were handled on round the catapult, in planking either side. The sheet's pen drawing gives no deck's
    // finish; this is from the class's colour drawing, measured off its plan (931 pixels long) to a tenth.
    {
      kind: 'deck',
      id: 'aircraftDeck',
      surface: 'linoleum',
      z0: 24,
      z: 24.05,
      poly: [[30.1, -4.8], [40.0, -4.8], [40.0, 4.8], [30.1, 4.8]],
      offPlan: {
        plan: 'added',
        what: 'linoleum on the forecastle deck abaft the mainmast',
        source: 'Alexpl\'s colour drawing of Nagato as in mid-1944 on Wikimedia Commons ("Nagato1944.png", 2007, CC BY 3.0, <https://commons.wikimedia.org/wiki/File:Nagato1944.png>), which lays this stretch of the forecastle deck in linoleum, a ruled red-brown, from 30.0 to 40.0 per cent of her length and 4.8 a side, among planked decks',
      },
    },
    // The capstans the plan draws as two rings at the bow.
    { kind: 'dots', on: 'forecastle', light: true, at: [[96.2, -0.8], [96.2, 0.8]], r: 0.3 },
    // The four twin 41 cm turrets, each house from the plan's outline of it read edge by edge (12 December 2026),
    // the mean of its two sides: its front rounded, its sides at their widest a third of the way back and narrowing
    // to its flat rear; the superfiring pair with their rangefinders across their rears. The plan draws no hoods on
    // their roofs. The after pair train aft.
    { kind: 'turret', dir: 180, half: [[17.25, 0], [17.4, 1.0], [17.52, 1.3], [17.62, 1.6], [17.8, 1.77], [18.2, 1.98], [18.6, 2.21], [19.0, 2.27], [19.6, 2.3], [20.0, 2.2], [20.4, 2.12], [21.0, 2.04], [22.0, 1.95], [23.0, 1.85], [23.22, 1.83], [23.33, 1.7], [23.33, 0]], hoods: [], barbette: [20.6, 2.3], barrels: [-0.75, 0.75], muzzle: 12.5, z0: 14, barbetteZ: 18, z: 28, barrelZ: 23 },
    { kind: 'turret', dir: 180, half: [[24.8, 0], [24.9, 0.9], [25.0, 1.3], [25.2, 1.6], [25.4, 1.85], [25.6, 2.0], [25.8, 2.11], [26.0, 2.26], [26.2, 2.35], [26.5, 2.4], [27.0, 2.4], [27.6, 2.27], [28.2, 2.19], [28.6, 2.18], [29.2, 2.15], [29.2, 0]], hoods: [], barbette: [27.3, 2.3], barrels: [-0.75, 0.75], muzzle: 19.8, z0: 24, barbetteZ: 33, z: 42, barrelZ: 37 },
    { kind: 'block', rect: [29.2, 30.45, -3.0, 3.0], z0: 33, z: 41, colour: 'upper' },
    { kind: 'turret', dir: 0, half: [[66.8, 0], [66.8, 2.12], [68.0, 2.17], [68.6, 2.23], [69.2, 2.27], [69.6, 2.3], [69.8, 2.27], [70.0, 2.19], [70.2, 2.08], [70.4, 1.98], [70.6, 1.84], [70.85, 1.6], [71.0, 1.3], [71.2, 0.8], [71.3, 0]], hoods: [], barbette: [69.0, 2.3], barrels: [-0.68, 0.68], muzzle: 76.1, z0: 24, barbetteZ: 38, z: 50, barrelZ: 46 },
    { kind: 'block', rect: [65.5, 66.8, -3.0, 3.0], z0: 38, z: 49, colour: 'upper' },
    { kind: 'turret', dir: 0, half: [[72.42, 0], [72.42, 1.75], [72.55, 1.86], [73.2, 1.92], [74.2, 2.03], [75.2, 2.14], [76.0, 2.21], [76.4, 2.17], [76.8, 2.06], [77.2, 1.86], [77.5, 1.6], [77.73, 1.3], [77.9, 1.0], [78.0, 0]], hoods: [], barbette: [75.0, 2.2], barrels: [-0.68, 0.68], muzzle: 82.5, z0: 24, barbetteZ: 30, z: 40, barrelZ: 36 },
    // The 14 cm guns, eight a side: two in casemates under the forecastle deck's after end, firing aft; four in the
    // hull's side forward, under the forecastle deck; two in the shelter deck's side above them. Each where its
    // barrel leaves the plan's edge, as long as the plan draws it.
    { kind: 'casemate', x: 36.05, y: 5.4, dir: 152, length: 1.6, r: 0.4, z0: 15, z: 21, mirror: true },
    { kind: 'casemate', x: 38.65, y: 6.1, dir: 152, length: 1.6, r: 0.4, z0: 15, z: 21, mirror: true },
    { kind: 'casemate', x: 57.25, y: 6.6, dir: 30, length: 1.9, r: 0.4, z0: 15, z: 21, mirror: true },
    { kind: 'casemate', x: 59.8, y: 6.6, dir: 30, length: 1.9, r: 0.4, z0: 15, z: 21, mirror: true },
    { kind: 'casemate', x: 62.0, y: 6.5, dir: 30, length: 1.8, r: 0.4, z0: 15, z: 21, mirror: true },
    { kind: 'casemate', x: 64.4, y: 6.35, dir: 30, length: 1.6, r: 0.4, z0: 15, z: 21, mirror: true },
    // The catapult from the third turret's rangefinder to the mainmast's house, on its turntable. The plan draws it
    // 1.9 to port; the Mission's plate and Alexpl's drawing both lay it on her centre line, as here.
    {
      kind: 'block',
      circle: [34.5, 0, 0.6],
      z0: 24,
      z: 28,
      colour: 'upper',
      offPlan: { plan: 'differs', drawn: 'the turntable 1.9 to port of her centre line', source: 'US Naval Technical Mission to Japan, report S-06-1, Plate I, "NAGATO (BB) Damage" (1945), and Alexpl\'s "Nagato1944.png" (Wikimedia Commons), which both lay the catapult on her centre line' },
    },
    {
      kind: 'catapult',
      x0: 30.75,
      x1: 39.0,
      y: 0,
      width: 0.65,
      z: 31,
      offPlan: { plan: 'differs', drawn: 'the catapult 1.9 to port of her centre line', source: 'US Naval Technical Mission to Japan, report S-06-1, Plate I (1945), and Alexpl\'s "Nagato1944.png", which both lay it on her centre line' },
    },
    // The mainmast: the platform of the after 12.7 cm mounts, its house, the platform over it, the director and
    // the mast with its yard.
    { kind: 'block', rect: [38.6, 41.0, -3.8, 3.8], z0: 24, z: 33, colour: 'steel', receives: true },
    { kind: 'block', half: [[37.2, 0], [37.2, 1.2], [37.6, 1.7], [40.5, 1.7], [40.5, 0]], z0: 24, z: 60, colour: 'upper', receives: true },
    { kind: 'block', rect: [37.0, 40.6, -1.9, 1.9], z0: 60, z: 65, colour: 'steel', receives: true },
    { kind: 'block', rect: [37.5, 39.9, -1.2, 1.2], z0: 65, z: 80, colour: 'upper' },
    { kind: 'mast', x: 39.3, y: 0, legs: [], z: 154, platform: 0.4, platformZ: 117 },
    // The after twin 12.7 cm mounts, trained aft, and four 25 mm guns round the mainmast's house.
    { kind: 'mount', rect: [39.0, 40.3, 2.1, 3.7], dir: 180, barrels: [[39.0, 2.65], [39.0, 3.15]], length: 1.6, z: 37, mirror: true },
    single(38.4, 1.35, 150, 36),
    single(40.75, 1.0, 30, 36),
    // The funnel: the searchlight platform round its after end and the platform round its fore end, with a twin
    // 25 mm mount at each corner, and the funnel's mouth, which the plan draws plain, with no grating.
    { kind: 'block', rect: [44.3, 46.5, -2.5, 2.5], z0: 24, z: 63, colour: 'upper', receives: true },
    { kind: 'block', half: [[46.2, 0], [46.2, 3.1], [46.6, 3.4], [48.7, 3.4], [49.0, 3.0], [49.0, 0]], z0: 24, z: 52, colour: 'steel', receives: true },
    { kind: 'funnel', oval: [45.25, 48.4, -0.8, 0.8], z: 95, blackTop: true },
    twin(45.0, 1.5, 180, 66),
    twin(47.5, 2.35, 90, 55),
    // The superstructure. The shelter deck, its after end square across her, its side recessed round the upper
    // casemates, running forward to the second turret.
    {
      kind: 'block',
      id: 'shelter',
      half: [[53.6, 0], [53.6, 5.45], [53.9, 5.75], [56.1, 5.75], [56.35, 5.5], [57.2, 5.0], [61.9, 5.0], [62.35, 4.6], [63.0, 5.0], [64.0, 5.6], [65.6, 5.2], [66.8, 3.2], [66.8, 0]],
      z0: 24,
      z: 33,
      colour: 'steel',
      receives: true,
    },
    { kind: 'casemate', x: 56.35, y: 5.6, dir: 18, length: 2.0, r: 0.4, z0: 26, z: 32, mirror: true },
    { kind: 'casemate', x: 62.35, y: 4.6, dir: 15, length: 1.4, r: 0.4, z0: 26, z: 32, mirror: true },
    // The level above it, widest at the forward 12.7 cm mounts and closing in round the second turret's barbette.
    {
      kind: 'block',
      id: 'bridgeBase',
      half: [[54.8, 0], [54.8, 3.65], [57.6, 4.6], [59.0, 4.75], [62.0, 4.6], [63.0, 4.1], [65.0, 4.0], [68.4, 2.3], [68.4, 0]],
      z0: 33,
      z: 43,
      colour: 'upper',
      receives: true,
    },
    { kind: 'mount', rect: [57.6, 58.7, 3.5, 4.75], dir: 0, barrels: [[58.7, 3.95], [58.7, 4.35]], length: 1.6, z: 47, mirror: true },
    single(55.45, 3.2, 180, 37),
    triple(63.3, 4.25, 0, 46),
    // The small house abaft the pagoda, with a triple 25 mm mount on its after end, and the pagoda: its base as the
    // plan draws it, with four twin 25 mm mounts a side round its edge, and the tiers above stepped in from it.
    { kind: 'block', half: [[56.1, 0], [56.1, 1.9], [56.4, 2.3], [58.4, 2.35], [58.4, 0]], z0: 43, z: 48, colour: 'upper', receives: true },
    triple(57.1, 0, 180, 51, false),
    { kind: 'block', id: 'pagoda1', half: [[58.5, 0], [58.5, 2.1], [58.9, 2.6], [59.6, 2.75], [64.4, 2.75], [64.9, 2.3], [65.0, 0]], z0: 43, z: 62, colour: 'upper', receives: true },
    twin(59.35, 2.0, 90, 65),
    twin(60.5, 2.3, 90, 65),
    twin(62.2, 1.85, 90, 65),
    twin(64.1, 1.85, 60, 65),
    { kind: 'block', id: 'pagoda2', half: [[59.0, 0], [59.0, 1.9], [59.4, 2.3], [64.2, 2.3], [64.6, 1.9], [64.6, 0]], z0: 62, z: 75, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda3', half: [[59.3, 0], [59.3, 1.7], [59.6, 2.0], [63.9, 2.0], [64.2, 1.7], [64.2, 0]], z0: 75, z: 90, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda4', half: [[59.5, 0], [59.5, 1.5], [59.8, 1.8], [63.7, 1.8], [64.0, 1.5], [64.0, 0]], z0: 90, z: 102, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda5', half: [[59.8, 0], [59.8, 1.3], [60.1, 1.55], [63.3, 1.55], [63.6, 1.3], [63.6, 0]], z0: 102, z: 122, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda6', half: [[60.0, 0], [60.0, 1.5], [63.5, 1.5], [63.5, 0]], z0: 122, z: 140, colour: 'upper', receives: true },
    { kind: 'block', rect: [60.4, 62.8, -1.4, 1.4], z0: 140, z: 152, colour: 'upperLight' },
    // The 25 mm guns on the decks and turrets. Triples: three on the quarterdeck, two on each of the third and
    // second turrets, and two a side on the forecastle deck abreast the mainmast and the funnel.
    triple(3.8, 0, 180, 17, false),
    triple(6.85, 1.5, 90, 17),
    triple(27.8, 1.2, 180, 45),
    triple(68.45, 1.2, 0, 53),
    triple(41.2, 5.3, 0, 27),
    triple(47.85, 5.3, 0, 27),
    // Singles along the quarterdeck (one more to starboard than to port), the forecastle and at the bow.
    ...[[14.1, 3.05], [16.15, 3.6], [18.2, 4.0], [22.7, 4.8], [25.3, 5.2]].map(([x, y]): Part => single(x!, y!, 150, 16)),
    single(17.8, 4.9, 150, 16, false),
    ...[[74.4, 4.9], [77.2, 4.55], [79.8, 4.1], [85.0, 2.78], [86.95, 2.43]].map(([x, y]): Part => single(x!, y!, 20, 26)),
    single(96.0, 0, 0, 27, false),
    single(97.7, 0, 0, 27, false),
  ],
  leftOut: [
    { what: 'the calibres the plan writes on her decks ("40 cm")', at: [9, 90, -1, 1], source: 'lettering, not part of the ship' },
  ],
}
