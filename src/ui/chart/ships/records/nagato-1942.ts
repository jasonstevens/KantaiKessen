import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Nagato class's fit until June 1944 (`FITS` in `index.ts`): Mutsu throughout (lost at Hashirajima on 8 June
 * 1943) and Nagato until her refit at Kure in June 1944, before the light guns of 1943-44 were added. Drawn on the
 * same sheet as `nagato.ts` (the Second Demobilization Bureau's "Japanese Naval Vessels at the End of War", 1947,
 * page 1; National Diet Library, Public Domain Mark; `art/plans/README.md`), every outline as that record traces it,
 * with her wartime additions taken off by her written record (Wikipedia, "Japanese battleship Nagato" and
 * "Nagato-class battleship", and the works they cite; the class data's armament as of December 1941: eighteen 14 cm
 * guns, four twin 12.7 cm mounts, ten twin 25 mm mounts): the 25 mm triples and singles of 1943-44 and the radar
 * left out (`leftOut`), and the 14 cm gun a side landed in 1944 put back (marked). The hull, decks, turrets,
 * superstructure, funnel, mainmast and catapult were not changed in these refits and stand as the sheet draws them.
 * It replaces a tracing of ONI 41-42's sheet of October 1942.
 */

const SOURCE = 'her written record (Wikipedia, "Japanese battleship Nagato", and the works it cites): added in 1943-44, most at Kure in June 1944; before then she had only ten twin 25 mm mounts'

/** A twin 25 mm mount, its two barrels trained to `dir`, its middle at x, y. */
function twin(x: number, y: number, dir: number, z: number): Part {
  const r = (dir * Math.PI) / 180
  const across: Point = [-Math.sin(r), Math.cos(r)]
  const tip: Point = [x + Math.cos(r) * 0.25, y + Math.sin(r) * 0.25]
  const barrels = [-0.1, 0.1].map((o): Point => [Math.round((tip[0] + across[0] * o) * 100) / 100, Math.round((tip[1] + across[1] * o) * 100) / 100])
  return { kind: 'mount', rect: [x - 0.3, x + 0.3, y - 0.3, y + 0.3], dir, barrels, length: 0.55, z, mirror: true }
}

export const nagato1942: ShipRecord = {
  name: 'Nagato',
  asOf: 'until June 1944, before her light guns were added',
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
    // The ninth gun a side, landed in 1944: the foremost of the lower row, whose empty casemate the sheet's side view
    // draws (and its plan's edge steps in at), its barrel as long as the next aft.
    {
      kind: 'casemate',
      x: 66.3,
      y: 5.9,
      dir: 30,
      length: 1.6,
      r: 0.4,
      z0: 15,
      z: 21,
      mirror: true,
      offPlan: { plan: 'added', source: 'her written record (Wikipedia, "Japanese battleship Nagato", and the works it cites: two of her eighteen 14 cm guns landed in 1944, leaving the sixteen the 1947 sheet lists); placed at the empty casemate the sheet\'s side view draws forward of the four lower guns' },
    },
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
    // The after twin 12.7 cm mounts, trained aft, which stood there before the war.
    { kind: 'mount', rect: [39.0, 40.3, 2.1, 3.7], dir: 180, barrels: [[39.0, 2.65], [39.0, 3.15]], length: 1.6, z: 37, mirror: true },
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
    // The small house abaft the pagoda, and the pagoda: its base as the
    // plan draws it, with three twin 25 mm mounts a side round its edge (the plan draws four), and the tiers above stepped in from it.
    { kind: 'block', half: [[56.1, 0], [56.1, 1.9], [56.4, 2.3], [58.4, 2.35], [58.4, 0]], z0: 43, z: 48, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda1', half: [[58.5, 0], [58.5, 2.1], [58.9, 2.6], [59.6, 2.75], [64.4, 2.75], [64.9, 2.3], [65.0, 0]], z0: 43, z: 62, colour: 'upper', receives: true },
    twin(59.35, 2.0, 90, 65),
    twin(60.5, 2.3, 90, 65),
    twin(62.2, 1.85, 90, 65),
    { kind: 'block', id: 'pagoda2', half: [[59.0, 0], [59.0, 1.9], [59.4, 2.3], [64.2, 2.3], [64.6, 1.9], [64.6, 0]], z0: 62, z: 75, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda3', half: [[59.3, 0], [59.3, 1.7], [59.6, 2.0], [63.9, 2.0], [64.2, 1.7], [64.2, 0]], z0: 75, z: 90, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda4', half: [[59.5, 0], [59.5, 1.5], [59.8, 1.8], [63.7, 1.8], [64.0, 1.5], [64.0, 0]], z0: 90, z: 102, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda5', half: [[59.8, 0], [59.8, 1.3], [60.1, 1.55], [63.3, 1.55], [63.6, 1.3], [63.6, 0]], z0: 102, z: 122, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda6', half: [[60.0, 0], [60.0, 1.5], [63.5, 1.5], [63.5, 0]], z0: 122, z: 140, colour: 'upper', receives: true },
  ],
  leftOut: [
    { what: 'the calibres the plan writes on her decks ("40 cm")', at: [9, 90, -1, 1], source: 'lettering, not part of the ship' },
    { what: 'the triple and single 25 mm guns on the quarterdeck and the forecastle, and the singles at the bow', at: [3, 98, -5.5, 5.5], source: SOURCE },
    { what: 'the triple 25 mm mounts on the third and second turrets\' roofs', at: [27, 69, -1.6, 1.6], source: SOURCE },
    { what: 'the triple 25 mm mounts on the forecastle deck abreast the mainmast and the funnel', at: [40.7, 48.4, -5.8, 5.8], source: SOURCE },
    { what: 'the 25 mm guns round the mainmast\'s house', at: [38, 41.2, -1.6, 1.6], source: SOURCE },
    { what: 'the triple 25 mm mounts abaft the pagoda and on its wings, and the single gun aft of the forward 12.7 cm mount each side', at: [55, 64, -4.7, 4.7], source: SOURCE },
    { what: 'the foremost twin 25 mm mount each side of the pagoda (her ten twin mounts of before the war are taken as the plan\'s other ten; which ten is not recorded)', at: [63.7, 64.5, -2.3, 2.3], source: SOURCE },
    { what: 'the radar atop the pagoda (the side view\'s "radio locater")', at: [60.4, 62.8, -1.4, 1.4], source: 'her written record: Type 21 radar fitted in 1943 (Wikipedia, "Japanese battleship Nagato"); not drawn, as Mutsu never had it and Nagato had it for only part of this fit' },
  ],
}
