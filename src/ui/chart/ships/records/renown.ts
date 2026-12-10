import type { Part, ShipRecord } from '../record.ts'

/**
 * Renown as rebuilt (1936 to 1939), from the line plan and side view on the "Repulse class (1 unit: Renown)" sheet of
 * ONI 201 as printed for the 1943 FM 30-50 (`art/plans/README.md`), enlarged fourfold. A full tracing of a small line
 * drawing, as Warspite's is: every outline and station is measured off the plan's own lines, across and along her,
 * at the fit `scripts/tracePlan.ts` makes of it; which level each outline belongs to, and every height, is read from
 * the sheet's side view against her 787 feet 9 inches on the waterline (3.32 pixels to the foot). The side view is
 * drawn a little shorter between her turrets than the plan (about 6 per cent), so its parts are matched to the
 * plan's by what they are, not by station. A line drawing shows no tones, so it tells no planking from steel: her
 * forecastle and quarterdeck are planked, as built, and the levels above them steel. The data's Repulse takes this
 * record too, as the manual classes her, though she was never rebuilt and differed above the deck.
 */

/** One of her ten 4.5-inch twin turrets, three a side forward and two aft, as the plan draws them: barrels inboard of the middle. */
function fourPointFive(x0: number, x1: number, dir: 0 | 180, barrelY: [number, number], length: number): Part {
  const face = dir === 0 ? x1 : x0
  return { kind: 'mount', rect: [x0, x1, 3.65, 5.15], dir, barrels: [[face, barrelY[0]], [face, barrelY[1]]], length, z: 43, mirror: true }
}

/** An eight-barrelled pom-pom, its barrels in two rows of four, trained `dir`. */
function pomPom(x: number, y: number, dir: 0 | 90 | 180, z: number, mirror: boolean): Part {
  const across = [-0.45, -0.15, 0.15, 0.45]
  if (dir === 90) return { kind: 'mount', rect: [x - 0.6, x + 0.6, y - 0.45, y + 0.35], dir, barrels: across.map((d) => [x + d, y + 0.35]), length: 0.55, z, mirror }
  const face = dir === 0 ? x + 0.45 : x - 0.45
  return { kind: 'mount', rect: [x - 0.45, x + 0.45, y - 0.6, y + 0.6], dir, barrels: across.map((d) => [face, y + d]), length: 0.55, z, mirror }
}

/** A small round tub with a light gun in it, drawn on the plan as a circle with a dot. */
function lightGun(x: number, y: number, z0: number, dir: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.5, z0, z: z0 + 3, mirror: true },
    { kind: 'gun', x, y, r: 0.15, dir, length: 0.4, z: z0 + 4, mirror: true },
  ]
}

export const renown: ShipRecord = {
  name: 'Renown',
  asOf: 'as in the manual of 1943, after her rebuilding of 1936 to 1939',
  planLengthFt: 794,
  // The plan's outer line, her bulges at the waterline: the tracer's outline, the mean of her two sides, smoothed
  // across the catapult drawn out over her side at 37.5 to 39.
  hull: [
    [0, 0], [0.25, 0.35], [0.5, 0.46], [2, 0.98], [3.75, 1.44], [5, 1.73], [7, 2.17], [9.5, 2.7], [12, 3.18], [14, 3.53], [16, 3.85], [18.25, 4.13],
    [20, 4.33], [22.5, 4.77], [24.75, 5.07], [26.5, 5.25], [28.5, 5.49], [30, 5.64], [32.5, 5.81], [35, 5.95], [37.25, 6.04], [39.25, 6.08], [42.5, 6.14],
    [46, 6.17], [49, 6.19], [52, 6.17], [55.25, 6.1], [57, 6.03], [58.25, 5.96], [60.25, 5.82], [61.5, 5.64], [63, 5.5], [65, 5.38], [67.5, 5.24], [70.5, 5.16],
    [72.25, 4.99], [74, 4.86], [76.5, 4.71], [79, 4.5], [80.25, 4.4], [82, 4.27], [83.5, 4.16], [85.75, 3.92], [88, 3.66], [90.25, 3.36], [92.25, 3.0],
    [94.25, 2.56], [95.75, 2.13], [98.25, 1.19], [99.75, 0.36], [100, 0],
  ],
  // The top of the bulges.
  hullZ: 8,
  parts: [
    // The quarterdeck, from the stern to the forecastle's break, 21 feet up in the side view.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 8, z: 21, hull: { from: 0, to: 21.2, inset: 0.1 } },
    // The forecastle deck, from the break at the after superstructure's tip to the stem, 26 feet up amidships and
    // rising to 31 at the stem: its edge the plan's second line inboard of the bulge from 24 to 60, and the hull's
    // own outline where the two lines run together.
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 8,
      z: 26,
      half: [
        [21, 0], [21, 4.45], [23, 4.55], [25, 4.6], [27, 4.82], [28, 4.96], [29, 5.08], [30, 5.17], [32, 5.3], [34, 5.4], [36, 5.47], [40, 5.6], [44, 5.66],
        [48, 5.65], [52, 5.57], [56, 5.43], [58, 5.42], [60, 5.3], [61.5, 5.5], [63, 5.4], [65, 5.28], [67.5, 5.14], [70.5, 5.06], [72.25, 4.89], [74, 4.76],
        [76.5, 4.61], [79, 4.4], [82, 4.17], [85.75, 3.82], [88, 3.56], [90.25, 3.26], [92.25, 2.9], [94.25, 2.46], [95.75, 2.03], [98.25, 1.09], [99.65, 0.26],
        [99.9, 0],
      ],
    },
    // Y turret on the quarterdeck, trained aft: its house from 15.6 to 20.3, its roof 35 feet up and its barrels 29.
    { kind: 'turret', dir: 180, half: [[15.55, 0.9], [16, 1.6], [16.5, 1.9], [17.2, 2.05], [18, 1.95], [19, 1.65], [20, 1.45], [20.3, 0.8], [20.3, 0]], barbette: [17.6, 2.0], barrels: [-0.58, 0.55], muzzle: 11.35, z0: 21, barbetteZ: 25, z: 35, barrelZ: 29, barrelWidth: 0.3 },
    // The after superstructure: its deck pointed aft from 20.8, out to the 4.5-inch turrets' sponsons from 28 and
    // squared off across her at 34.65, 34 feet up; the house on it to 41.
    {
      kind: 'block',
      id: 'afterDeck',
      half: [[20.8, 0], [21, 0.75], [22, 1.3], [23, 1.9], [24, 2.5], [25, 3.15], [26, 3.7], [27, 3.7], [28.1, 5.05], [34.65, 5.05], [34.65, 0]],
      z0: 26,
      z: 34,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', id: 'afterHouse', rect: [26.9, 34.6, -1.8, 1.8], z0: 34, z: 41, colour: 'upper', receives: true },
    // On the after superstructure: the pom-pom in its tub at its pointed after end, trained aft; a light gun either
    // side abaft the house; the after director on its round pedestal and the house it stands on, about the
    // mainmast.
    { kind: 'tub', x: 23.0, y: 0, r: 1.15, z0: 34, z: 38 },
    pomPom(23.0, 0, 180, 42, false),
    ...lightGun(26.15, 1.45, 41, 90),
    { kind: 'block', circle: [29.0, 0, 0.55], z0: 41, z: 51, colour: 'upperLight' },
    { kind: 'block', rect: [30.5, 31.6, -0.65, 0.65], z0: 41, z: 49, colour: 'upper', receives: true },
    // Her after 4.5-inch turrets, two a side on the sponsons, trained aft.
    fourPointFive(29.9, 31.45, 180, [3.95, 4.4], 1.1),
    fourPointFive(32.5, 34.05, 180, [3.95, 4.4], 1.05),
    // The mainmast, a tripod with its legs aft, its spreader 89 feet up and its pole to 136.
    { kind: 'mast', x: 33.2, y: 0, legs: [[31.7, -1.0], [31.7, 1.0]], z: 136, platform: 0.6, platformZ: 89 },
    // The catapult across the deck between the after superstructure and the hangars, run out over both sides.
    { kind: 'block', rect: [37.78, 38.47, -6.5, 6.5], z0: 26, z: 30, colour: 'steel' },
    // The aircraft cranes, one a side on the deck at the hangars' after corners, their jibs lowered aft.
    { kind: 'block', circle: [42.8, 5.45, 0.5], z0: 26, z: 34, colour: 'upper', mirror: true },
    { kind: 'jib', from: [42.8, -5.45], to: [38.3, -3.55], z: 55, width: 0.25 },
    { kind: 'jib', from: [42.8, 5.45], to: [38.3, 3.55], z: 55, width: 0.25 },
    // The shelter deck, from the hangars' after end at 41.6 to the B barbette, its forward edge narrowing to it;
    // 33 feet up.
    {
      kind: 'block',
      id: 'shelter',
      half: [[41.6, 0], [41.6, 5.6], [48, 5.6], [52, 5.52], [56, 5.38], [60, 5.25], [64.5, 5.0], [66, 3.6], [67, 2.95], [68, 2.5], [70.2, 2.1], [70.2, 0]],
      z0: 26,
      z: 33,
      colour: 'steel',
      receives: true,
    },
    // The hangars either side of the forward funnel, their roof 46 feet up.
    { kind: 'block', id: 'hangar', rect: [41.6, 48.0, -3.9, 3.9], z0: 33, z: 46, colour: 'upper', receives: true },
    // The forward 4.5-inch turrets, three a side on the shelter deck, trained ahead.
    fourPointFive(49.3, 50.9, 0, [4.3, 4.8], 1.1),
    fourPointFive(52.1, 53.7, 0, [4.3, 4.8], 1.1),
    fourPointFive(54.8, 56.5, 0, [4.05, 4.57], 1.3),
    // The pom-poms in their tubs abreast the forward funnel, trained out on the beam.
    { kind: 'tub', x: 48.5, y: 3.1, r: 0.95, z0: 33, z: 47, mirror: true },
    pomPom(48.5, 3.1, 90, 50, true),
    // The funnels, oval and alike, their caps 89 feet up.
    { kind: 'funnel', oval: [42.85, 46.65, -1.05, 1.05], z: 89, grating: true },
    { kind: 'block', rect: [46.9, 48.6, -0.95, 0.95], z0: 46, z: 52, colour: 'upper', receives: true },
    { kind: 'block', id: 'foreHouse', half: [[49.3, 0], [49.3, 2.95], [54.7, 2.95], [56.5, 2.2], [60.3, 2.3], [61, 2.75], [62, 2.1], [63, 1.75], [64, 1.3], [65.2, 0.7], [65.5, 0]], z0: 33, z: 45, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [50.0, 53.6, -1.0, 1.0], z: 89, grating: true },
    // Light guns in round tubs on the forward superstructure and abreast the bridge.
    ...lightGun(51.8, 1.9, 45, 90),
    ...lightGun(61.15, 3.6, 33, 90),
    // The bridge, level by level as the side view gives them: the tower to 66 feet, the upper bridge over it to 78,
    // and the director control tower on top to 88; the house abaft it at the foremast's foot.
    { kind: 'block', rect: [55.0, 57.3, -0.65, 0.65], z0: 45, z: 52, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridgeTower', half: [[57.6, 0], [57.6, 1.6], [60.8, 1.6], [61.5, 1.2], [64.6, 1.0], [65.0, 0.5], [65.0, 0]], z0: 45, z: 66, colour: 'upper', receives: true },
    { kind: 'block', id: 'upperBridge', half: [[58.0, 0], [58.0, 2.0], [61.0, 1.9], [61.6, 1.0], [64.0, 0.95], [64.5, 0]], z0: 66, z: 78, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [61.8, 0, 0.6], z0: 78, z: 88, colour: 'upper' },
    // The foremast, a tripod with its legs aft, its lantern 117 feet up and its pole to 160.
    { kind: 'mast', x: 56.4, y: 0, legs: [[54.2, -1.0], [54.2, 1.0]], z: 160, platform: 0.8, platformZ: 117 },
    // B turret on its barbette over the shelter deck, with two round mountings drawn on its roof, and A on the
    // forecastle; both trained ahead. Heights from the side view: B's roof 50 feet up, A's 41.
    { kind: 'turret', dir: 0, half: [[65.5, 0], [65.5, 2.0], [69, 2.05], [69.6, 1.8], [70.2, 1.2], [70.5, 0.6]], barbette: [68.0, 2.0], barrels: [-0.58, 0.55], muzzle: 75, z0: 33, barbetteZ: 37, z: 50, barrelZ: 46, barrelWidth: 0.3 },
    { kind: 'block', circle: [66.6, 0.9, 0.45], z0: 50, z: 52, colour: 'upperLight', mirror: true },
    { kind: 'turret', dir: 0, half: [[72.0, 0], [72.0, 1.2], [72.5, 1.45], [74, 1.8], [75, 2.05], [76, 1.95], [76.5, 1.6], [77, 1.2], [77.3, 0.6]], barbette: [74.6, 2.0], barrels: [-0.58, 0.55], muzzle: 81.2, z0: 26.5, barbetteZ: 29, z: 41, barrelZ: 37, barrelWidth: 0.3 },
    // The breakwater across the forecastle ahead of A turret.
    { kind: 'block', poly: [[77.2, -4.5], [80.1, -1.25], [80.1, 1.25], [77.2, 4.5], [77.4, 4.5], [80.3, 1.25], [80.3, -1.25], [77.4, -4.5]], z0: 27, z: 30, colour: 'steel' },
    // The capstans on the forecastle.
    ...([[84.6, -1.1], [84.6, 0.8], [84.6, 1.75], [87.5, 0.1]] as const).map(([x, y]): Part => ({ kind: 'block', circle: [x, y, 0.3], z0: 28, z: 30, colour: 'upper' })),
  ],
  leftOut: [
    { what: 'the pair of lines either side of the centre line on the deck between the after superstructure and the catapult, and the smaller lines and marks on the superstructure decks', at: [34.7, 37.7, -2.9, 2.9], source: 'what they are is not clear from a line drawing this small' },
    { what: 'the narrow strip outboard of each hangar, between its side and the shelter deck\'s edge', at: [41.6, 48.8, 3.9, 4.7], source: 'drawn as the shelter deck, round the hangar; boats, if it shows them, too small to tell' },
    { what: 'her rigging, yards and aerials, drawn in the side view', at: [30, 60, -1, 1], source: 'too fine to draw at any scale the chart shows her' },
  ],
}
