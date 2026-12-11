import type { ShipRecord } from '../record.ts'

/**
 * Warspite after her rebuilding of 1934 to 1937, from the line drawing on her ONI 201 sheet as printed for FM 30-50
 * of 1943 (`art/plans/README.md`).
 */
// From a line drawing (FM 30-50's printing of ONI 201), which shows less than Nagato's shaded plan: no casemate
// guns, no boats, and no tones to tell one level from the next. Outlines are the plan's lines; which level each
// belongs to, and every height, is read from the sheet's side view against its scale.
//
// Checked against the public-domain photographs of her rebuilt fit (11 December 2026). Her 1942 starboard
// broadside, IWM A 9701 (Lt D C Oulds, Wikimedia Commons, public domain), corrected for
// perspective by the sea's horizon (the line where her centre line on the water meets it fixes the projective scale
// along her), puts her mainmast at 34.4, funnel at 49.8 to 54.0, foremast at 56.9 and the front of her tower at 65.8
// to 66.4, each within a hundredth of her length of the plan (the photo's own error); her heights in proportion to
// her side agree with the sheet's within a twentieth. Nothing is moved on the photographs' evidence. The round
// platforms abreast the funnel carry the eight-barrel pom-poms, as the plan's symbol in them draws (eight barrels),
// and the twin four-inch mounts are the shielded pairs at the deck's edge; an earlier reading had them the other way
// round. Radar from her 1941 refit at Puget Sound, seen in the 1942 photographs, is added and marked. Her 1942
// Oerlikons are not: no photograph found places them.
export const warspite: ShipRecord = {
  name: 'Warspite',
  asOf: 'as in the manual of 1943, after her rebuilding of 1934 to 1937',
  planLengthFt: 639,
  // Her outline in the plan, the bulges at the waterline: half her breadth at each station, the mean of the two
  // sides as scripts/tracePlan.ts traced them (by eye from 56 to 66, where a boom drawn over the side spoils it).
  hull: [
    [0, 0], [0.3, 0.55], [1, 0.79], [1.5, 1.07], [2, 1.34], [2.5, 1.5], [3, 1.63], [4, 2.13], [6, 3.05], [8, 3.81], [10, 4.38], [12, 4.99], [14, 5.55], [16, 5.99],
    [18, 6.31], [20, 6.54], [22, 6.75], [24, 6.92], [26, 7.06], [28, 7.22], [30, 7.39], [32, 7.44], [34, 7.56], [36, 7.64], [38, 7.7], [40, 7.75], [42, 7.81],
    [44, 7.83], [46, 7.84], [48, 7.85], [50, 7.83], [52, 7.75], [54, 7.67], [56, 7.6], [58, 7.5], [60, 7.4], [62, 7.25], [64, 7.1], [66, 6.9], [68, 6.76], [70, 6.54],
    [72, 6.3], [74, 6.01], [76, 5.72], [78, 5.34], [80, 5.05], [81, 4.88], [82, 4.76], [83, 4.79], [84, 4.76], [85, 4.79], [86, 4.62], [88, 4.28], [90, 3.86],
    [92, 3.42], [94, 2.77], [96, 2.09], [97, 1.66], [98, 1.19], [98.5, 0.96], [99, 0.71], [99.5, 0.45], [100, 0],
  ],
  // The top of the bulges.
  hullZ: 6,
  parts: [
    // The upper deck: the quarterdeck aft, and from 13 forward the plan's second line inboard of the bulge.
    {
      kind: 'deck',
      id: 'upper',
      surface: 'planking',
      z0: 6,
      z: 17,
      half: [
        [0.2, 0], [1, 0.74], [2, 1.29], [3, 1.58], [4, 2.08], [6, 3], [8, 3.76], [10, 4.33], [12, 4.94], [13, 5.15], [15, 5.5], [20, 6.2], [25, 6.62], [30, 6.72],
        [44, 6.72], [45.5, 7.45], [48, 7.6], [51.4, 7.35], [51.8, 6.95], [57, 6.8], [60, 6.55], [62, 6.35], [65, 6.15], [70, 5.85], [75, 5.5], [78, 5.2], [80, 4.9],
        [81, 4.7], [82, 4.71], [84, 4.71], [85, 4.74], [86, 4.57], [88, 4.23], [90, 3.81], [92, 3.37], [94, 2.72], [96, 2.04], [97, 1.61], [98, 1.14], [99, 0.66],
        [99.6, 0.3], [99.9, 0],
      ],
    },
    // The gun on the quarterdeck right aft.
    { kind: 'tub', x: 4.8, y: 0, r: 0.75, z0: 17, z: 19.5 },
    { kind: 'gun', x: 4.8, y: 0, r: 0.3, dir: 180, length: 0.8, z: 24 },
    // The forecastle deck. It ends aft in a point either side of the third turret's barbette; from 62 forward its
    // edge is cut back from the ship's side along the six-inch battery, which the sheet calls recesses and the
    // plan draws without its guns.
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 17,
      z: 24,
      half: [
        [24.6, 0], [24.6, 1.6], [26, 2.6], [33.3, 6.72], [44, 6.72], [45.5, 7.45], [48, 7.6], [51.4, 7.35], [51.8, 6.95], [57, 6.8], [60, 6.55], [61.8, 6.35],
        [62.6, 6], [64.5, 5.9], [65.6, 5.6], [66.6, 5.1], [67.2, 4.78], [80, 4.65], [81, 4.62], [82, 4.71], [84, 4.71], [85, 4.74], [86, 4.57], [88, 4.23],
        [90, 3.81], [92, 3.37], [94, 2.72], [96, 2.04], [97, 1.61], [98, 1.14], [99, 0.66], [99.6, 0.3], [99.9, 0],
      ],
    },
    // The breakwater, and the capstans and cable holders as the plan dots them.
    { kind: 'block', poly: [[80.6, 4.4], [83.8, 1.2], [84, 0.9], [84, 0], [83.8, 0], [83.75, 0.85], [83.6, 1.1], [80.45, 4.25]], z0: 24, z: 26.5, colour: 'upperLight', mirror: true },
    { kind: 'dots', on: 'forecastle', at: [[86.5, 1.7], [87.4, -1.05], [87.4, 0.85], [89.75, 0]], r: 0.36 },
    // The four light mounts in their tubs abreast the third turret, on the quarterdeck.
    { kind: 'tub', x: 27.8, y: 4.5, r: 0.8, z0: 17, z: 27, mirror: true },
    { kind: 'gun', x: 27.8, y: 4.5, r: 0.3, dir: 180, length: 0.7, z: 31, mirror: true },
    { kind: 'tub', x: 29.5, y: 3.75, r: 0.8, z0: 17, z: 27, mirror: true },
    { kind: 'gun', x: 29.5, y: 3.75, r: 0.3, dir: 180, length: 0.7, z: 31, mirror: true },
    // The main battery, each gun house from the plan's own outline of it, which it prints solid.
    { kind: 'turret', dir: 180, half: [[16.6, 1], [16.75, 1.39], [17, 1.74], [17.25, 1.99], [17.5, 2.18], [18, 2.39], [18.5, 2.57], [19, 2.57], [19.5, 2.45], [20, 2.27], [20.5, 2.16], [21, 2.11], [21.5, 2.06], [22, 1.86], [22.2, 1.1]], barbette: [19.8, 2.2], barrels: [-0.64, 0.64], muzzle: 11.4, z0: 17, barbetteZ: 21, z: 28, barrelZ: 25 },
    { kind: 'turret', dir: 180, half: [[24.1, 1], [24.25, 1.43], [24.5, 1.74], [24.75, 2], [25, 2.21], [25.5, 2.46], [26, 2.56], [26.5, 2.65], [27, 2.55], [27.5, 2.45], [28, 2.3], [28.5, 2.2], [29, 2.15], [29.5, 2], [29.75, 1.68], [30, 0.9]], barbette: [27.2, 2.25], barrels: [-0.64, 0.64], muzzle: 18.9, z0: 24, barbetteZ: 31, z: 38, barrelZ: 35 },
    { kind: 'turret', dir: 0, half: [[66.5, 1.3], [66.75, 1.82], [67, 1.94], [67.75, 2.1], [68.5, 2.2], [69.25, 2.33], [69.75, 2.5], [70.25, 2.47], [70.75, 2.38], [71.25, 2.18], [71.75, 1.79], [72, 1.54], [72.25, 1]], barbette: [69.3, 2.25], barrels: [-0.64, 0.64], muzzle: 77.7, z0: 24, barbetteZ: 40, z: 47, barrelZ: 43 },
    { kind: 'turret', dir: 0, half: [[74.1, 0.9], [74.25, 1.74], [74.5, 1.97], [75, 2.06], [75.5, 2.12], [76, 2.17], [76.5, 2.27], [77, 2.41], [77.5, 2.5], [78, 2.48], [78.5, 2.37], [79, 2.15], [79.5, 1.73], [79.75, 1.39], [80, 0.95]], barbette: [77, 2.25], barrels: [-0.64, 0.64], muzzle: 85.1, z0: 24, barbetteZ: 29, z: 36, barrelZ: 32 },
    // The light mounts on the roofs of the two higher turrets.
    { kind: 'tub', x: 27.12, y: 1.1, r: 0.92, z0: 38, z: 40.5, mirror: true },
    { kind: 'gun', x: 27.12, y: 1.1, r: 0.3, dir: 180, length: 0.7, z: 44, mirror: true },
    { kind: 'tub', x: 69.2, y: 1.1, r: 0.9, z0: 47, z: 49.5, mirror: true },
    { kind: 'gun', x: 69.2, y: 1.1, r: 0.3, dir: 0, length: 0.7, z: 53, mirror: true },
    // The after superstructure: a house widening forward to the mainmast, the director on its after end.
    { kind: 'block', half: [[30.5, 0], [30.5, 0.6], [30.9, 0.9], [31.9, 0.9], [32.1, 1.3], [35.2, 2.6], [35.2, 0]], z0: 24, z: 52, colour: 'upper', receives: true },
    { kind: 'block', circle: [31.15, 0, 0.7], z0: 52, z: 56, colour: 'upperLight' },
    { kind: 'block', rect: [34.1, 35, -0.6, 0.6], z0: 52, z: 57, colour: 'upperLight' },
    { kind: 'mast', x: 34.9, y: 0, legs: [], z: 133, platform: 0.3, platformZ: 76 },
    { kind: 'jib', from: [34.9, -1.4], to: [34.9, 1.4], z: 92, width: 0.1, light: true, casts: false },
    // One of the two aerials of her Type 281 air-warning set, at her mainmast head, fitted at Puget Sound in 1941,
    // after the plan's date.
    {
      kind: 'jib',
      from: [34.9, -1.4],
      to: [34.9, 1.4],
      z: 131,
      width: 0.15,
      light: true,
      casts: false,
      offPlan: { plan: 'added', what: 'Type 281 radar aerial', source: 'IWM A 9701 (Lt D C Oulds, 1942, Wikimedia Commons, public domain), her starboard broadside: a frame at the mainmast head, which the 1937 drawing has bare; placed at the mast, its breadth a guess; Type 281 by her refit at Puget Sound (Navypedia, "Queen Elizabeth battleships", Internet Archive copy of 8 September 2019: 12/1941, "+ ... type 271, 281, 4x 282, 284, 2x 285 radars"), whose separate transmitting and receiving aerials (Wikipedia, "Type 281 radar"), one at each masthead as the photographs show them' },
    },
    // The catapult, right across her on the deck abaft the hangars.
    { kind: 'block', rect: [38.95, 39.6, -7.1, 7.1], z0: 24, z: 26.5, colour: 'upperLight' },
    // The deck the anti-aircraft guns stand on, either side of the funnel, its edge running out round the round
    // platforms of the eight-barrel pom-poms; and on it the hangars, a door each side of the centre line facing aft.
    {
      kind: 'block',
      id: 'gunDeck',
      half: [
        [42, 0], [42, 2.45], [43.3, 3.05], [43.3, 4.8], [44.2, 6.05], [46.9, 6.15], [47.3, 6.45], [48.3, 6.65], [49.6, 6.55], [50.2, 6], [50.7, 5.4], [51.2, 5.6],
        [51.4, 5.9], [51.8, 6.1], [53.8, 5.95], [54.8, 5.5], [54.9, 4.95], [56.2, 5], [56.2, 3.45], [55.3, 3.4], [55.3, 0],
      ],
      z0: 24,
      z: 36,
      colour: 'upper',
      receives: true,
    },
    { kind: 'block', id: 'hangar', half: [[42, 0], [42, 2.45], [43.3, 3.05], [46.65, 3.05], [46.65, 0]], z0: 36, z: 50, colour: 'upper', receives: true },
    // The eight-barrel pom-poms, each in its round platform: the plan draws the mount trained abeam, a bar along her
    // with four barrels showing (the upper tier over the lower), muzzles outboard.
    { kind: 'tub', x: 48.5, y: 4.85, r: 1.25, z0: 36, z: 39, mirror: true },
    { kind: 'mount', rect: [47.5, 49.45, 4.45, 4.95], dir: 90, barrels: [[48.07, 4.95], [48.31, 4.95], [48.6, 4.95], [48.86, 4.95]], length: 0.7, z: 43, mirror: true },
    { kind: 'tub', x: 52.8, y: 4.2, r: 1.2, z0: 36, z: 39, mirror: true },
    { kind: 'mount', rect: [51.8, 53.8, 3.85, 4.4], dir: 90, barrels: [[52.33, 4.4], [52.56, 4.4], [52.85, 4.4], [53.09, 4.4]], length: 0.6, z: 43, mirror: true },
    // The twin four-inch mounts at the deck's edge outboard of the pom-poms, each its shield (printed solid) and two
    // barrels: the after pair trained aft, the forward pair forward, as the plan draws them.
    { kind: 'mount', rect: [45.75, 46.55, 5.95, 6.85], dir: 180, barrels: [[45.75, 6.25], [45.75, 6.5]], length: 1, z: 42, mirror: true },
    { kind: 'mount', rect: [53.6, 54.6, 5.4, 6.4], dir: 0, barrels: [[54.6, 5.7], [54.6, 5.95]], length: 1.2, z: 42, mirror: true },
    // The aircraft cranes, one each side: the post, and the jib lying aft over the catapult.
    { kind: 'block', circle: [44.5, 4.55, 0.6], z0: 36, z: 50, colour: 'upperLight', mirror: true },
    { kind: 'jib', from: [45.3, -4.5], to: [34.8, -3.85], z: 52, width: 0.4, light: true },
    { kind: 'jib', from: [45.3, 4.5], to: [34.8, 3.85], z: 52, width: 0.4, light: true },
    // The funnel on its casing, and the searchlight platform round its fore side.
    { kind: 'block', half: [[49.6, 0], [49.6, 1.6], [55.3, 1.6], [55.3, 0]], z0: 36, z: 46, colour: 'upper', receives: true },
    { kind: 'block', half: [[53.2, 0], [53.2, 1.45], [53.6, 1.55], [53.7, 2], [54.3, 2.4], [55, 2.35], [55.3, 1.9], [55.3, 0]], z0: 46, z: 58, colour: 'upperLight', receives: true },
    { kind: 'funnel', capsule: [50.35, 54.9, -1.12, 1.12], z: 82, grating: true, blackTop: true },
    // The deck round the bridge, running forward to a point at the second turret, with a light mount in a tub at
    // its after corner and another half way along.
    { kind: 'block', id: 'bridgeDeck', half: [[55.35, 0], [55.35, 3.4], [58.6, 3.5], [58.6, 4.9], [69.8, 2.55], [70, 0]], z0: 24, z: 32, colour: 'upper', receives: true },
    { kind: 'tub', x: 60.2, y: 3.6, r: 0.8, z0: 32, z: 35, mirror: true },
    { kind: 'gun', x: 60.2, y: 3.6, r: 0.3, dir: 0, length: 0.7, z: 39, mirror: true },
    { kind: 'tub', x: 65.05, y: 2.7, r: 0.75, z0: 32, z: 35, mirror: true },
    { kind: 'gun', x: 65.05, y: 2.7, r: 0.3, dir: 0, length: 0.7, z: 39, mirror: true },
    { kind: 'tub', x: 70.8, y: 3.6, r: 0.7, z0: 24, z: 27, mirror: true },
    { kind: 'gun', x: 70.8, y: 3.6, r: 0.3, dir: 0, length: 0.7, z: 31, mirror: true },
    // The tower bridge, tier on tier. The plan draws each tier's edge only where the one above leaves it showing;
    // how far each reaches fore and aft, and how high, is the side view's.
    { kind: 'block', id: 'tier1', half: [[55.4, 0], [55.4, 3.35], [58.6, 3.45], [61.5, 3.45], [66.4, 1.3], [66.4, 0]], z0: 32, z: 45, colour: 'upper', receives: true },
    { kind: 'block', circle: [58.9, 2.8, 0.5], z0: 45, z: 52, colour: 'upperLight', mirror: true },
    { kind: 'block', id: 'tower', half: [[57.1, 0], [57.1, 2.45], [59.3, 2.45], [60.8, 1.9], [63.5, 1.3], [66.3, 1.25], [66.3, 0]], z0: 45, z: 62, colour: 'upper', receives: true },
    { kind: 'block', rect: [55.3, 57.1, -1.2, 1.2], z0: 59, z: 62, colour: 'upperLight' },
    { kind: 'block', id: 'towerTop', half: [[59.4, 0], [59.4, 1.9], [60.8, 1.35], [61.3, 1.9], [62.2, 2.2], [63, 1.9], [63.5, 1.3], [66.3, 1.25], [66.3, 0]], z0: 62, z: 77, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: [[59.6, 0], [59.6, 1.5], [60.8, 1.35], [63.5, 1.3], [64.5, 1], [64.5, 0]], z0: 77, z: 85, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [60, 62, -0.75, 0.75], z0: 85, z: 88, colour: 'upper' },
    { kind: 'block', circle: [60.7, 0, 0.55], z0: 88, z: 97, colour: 'upperLight' },
    // The pole foremast abaft the tower with its struts, the platform at its head and the director on that.
    { kind: 'mast', x: 58.3, y: 0, legs: [[56.4, -0.6], [56.4, 0.6]], z: 148, platform: 0.95, platformZ: 108 },
    {
      kind: 'jib',
      from: [58.3, -1.5],
      to: [58.3, 1.5],
      z: 145,
      width: 0.15,
      light: true,
      casts: false,
      offPlan: { plan: 'added', what: 'Type 281 radar aerial', source: '"HMS Warspite, Indian Ocean 1942" (Lt D C Oulds, IWM, 16 July 1942, Wikimedia Commons, public domain): two bars across the foremast head, fitted at Puget Sound in 1941, after the plan\'s date; placed at the mast, its breadth a guess; Type 281 by her refit at Puget Sound (Navypedia, "Queen Elizabeth battleships", Internet Archive copy of 8 September 2019: 12/1941, "+ ... type 271, 281, 4x 282, 284, 2x 285 radars"), whose separate transmitting and receiving aerials (Wikipedia, "Type 281 radar"), one at each masthead as the photographs show them' },
    },
    { kind: 'block', circle: [58.3, 0, 0.5], z0: 108, z: 121, colour: 'upperLight' },
  ],
}
