import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Ise and Hyuga as battleships, before their after turrets gave way to a flight deck in 1943, traced in full from
 * the shaded plan and side view on their sheet in ONI 41-42 of October 1942 (`art/plans/README.md`), by the method
 * in its "Writing a full tracing". Her hull is the plan's own outline by `scripts/tracePlan.ts`; her gun houses,
 * casemate shields, decks, the tiers of the pagoda, the after tower, the funnel and the smaller fittings are read
 * edge by edge off the plan at its full size (`scripts/planPatches.ts`), from its starboard side, as the sheet's
 * printed shadows fall to port. Heights are from the sheet's side view against its ruled lines, every 15 feet, the
 * view cut to the plan's own columns so a station of one is the same station of the other.
 *
 * Wikimedia Commons holds two copies of the same sheet ("ONI-Ise-classDrawing.jpg", 1,000 pixels wide, and "Ise
 * class drawing.jpg", 905 pixels, both public domain): both are far smaller than this scan at 600 dots to the
 * inch, so the plan is kept.
 */

/** A twin 14-inch turret's house, as the plan draws the forward pair: from its back (`x0`) to its face (`x1`). */
function house(x0: number, x1: number, w: number): Point[] {
  const length = x1 - x0
  const at = (f: number): number => Math.round((x0 + f * length) * 100) / 100
  return [[at(0), 0], [at(0), 1.35], [at(0.17), w], [at(0.78), w], [at(1), 1.3], [at(1), 0]]
}

/** The same house turned to train aft: its face at `x0`, its back at `x1`. */
function houseAft(x0: number, x1: number, w: number): Point[] {
  return house(-x1, -x0, w).map(([x, y]): Point => [Math.round(-x * 100) / 100, y]).reverse()
}

/** A 5.5-inch gun in its casemate under the forecastle deck, its shield where the tracer found it. */
function casemate(x: number, y: number, dir: number, length: number): Part {
  return { kind: 'casemate', x, y, dir, length, r: 0.42, z0: 15, z: 21, mirror: true }
}

export const ise: ShipRecord = {
  name: 'Ise class',
  asOf: "as on the Office of Naval Intelligence's sheet of October 1942",
  planLengthFt: 683,
  // Her outline in the plan, the bulges at the waterline: half her breadth at each station, the mean of her two
  // sides as scripts/tracePlan.ts traced them, the casemate guns drawn out over her side taken off it (`booms`).
  hull: [
    [0, 0], [0.25, 0.35], [0.5, 0.5], [1, 0.77], [1.25, 0.89], [2.5, 1.46], [4, 2.04], [5.5, 2.54], [8, 3.22], [9, 3.46], [11.25, 3.74],
    [11.5, 4.05], [15.5, 4.83], [19, 5.38], [22.5, 5.82], [25.5, 6.13], [26, 6.45], [29.75, 6.66], [33, 6.84], [37.25, 7.15], [42.75, 7.4],
    [46.5, 7.53], [52.5, 7.6], [58, 7.48], [62.75, 7.23], [65.75, 7.02], [68.75, 6.72], [72.75, 6.2], [76.25, 5.62], [78.25, 5.2],
    [80.25, 4.73], [83.75, 3.8], [84.25, 3.75], [87.5, 3.64], [89, 3.51], [92.25, 2.91], [95.25, 2.14], [97.75, 1.29], [99, 0.74],
    [99.5, 0.56], [99.75, 0.41], [100, 0],
  ],
  hullZ: 10,
  parts: [
    // The upper deck, 13 feet up at her stern by the side view: the quarterdeck, and forward of it the strip
    // along each side outboard of the forecastle deck, over the casemates.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 10, z: 13, hull: { from: 0, to: 100, inset: 0.1 } },
    // The forecastle deck, 24 feet up, from the third turret to the stem: its after edge stepping out from the
    // turret's barbette to her side, its sides inboard of the casemates, and forward of the knuckle at 84 the whole
    // breadth of her.
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 13,
      z: 24,
      half: [
        [43.9, 0], [43.9, 2.4], [47.5, 4.5], [49.6, 4.7], [52, 5.6], [55, 5.75], [58, 5.6], [60, 5.5], [62.75, 5.35], [66, 5.05], [68.75, 4.8],
        [72, 4.3], [75, 3.95], [78, 3.9], [80.25, 4.2], [82, 3.95], [83.75, 3.72], [84.25, 3.67], [87.5, 3.56], [89, 3.43], [92.25, 2.83],
        [95.25, 2.06], [97.75, 1.21], [99, 0.66], [99.7, 0.3], [99.9, 0],
      ],
    },
    // On the forecastle: the two capstans, the cables from them to the hawse pipes, the round fitting on its plate
    // on the centre line, the hatch forward of it and the bitts towards the stem.
    { kind: 'ring', on: 'forecastle', circle: [86.75, 1.5, 0.55] },
    { kind: 'ring', on: 'forecastle', circle: [86.75, -1.45, 0.55] },
    { kind: 'chain', on: 'forecastle', points: [[87.3, 1.45], [96.6, 1.05]] },
    { kind: 'chain', on: 'forecastle', points: [[87.3, -1.4], [96.6, -1.05]] },
    { kind: 'block', half: [[88.35, 0], [88.35, 0.95], [89.95, 0.95], [89.95, 0]], z0: 24, z: 24.6, colour: 'steel' },
    { kind: 'block', circle: [89.15, 0, 0.42], z0: 24.6, z: 26, colour: 'upper' },
    { kind: 'hatch', on: 'forecastle', rect: [90.1, 91.3, -0.32, 0.32] },
    { kind: 'dots', on: 'forecastle', at: [[95.3, 0], [96.9, 0], [97.6, 0], [98.4, 0], [87.6, 0.55], [87.6, -0.55]], r: 0.2 },
    // The catapult on the quarterdeck, a lattice trained out to starboard, and the crane abreast of it to port, its
    // jib lowered forward along the deck; the side view stands its post 6.8 per cent from her stern and its jib's
    // head 47 feet up when raised.
    { kind: 'block', poly: [[3.25, 0.85], [12.75, 3.15], [12.85, 3.75], [3.4, 1.55]], z0: 13, z: 18, colour: 'steel', receives: true },
    { kind: 'block', circle: [6.75, -1.45, 0.35], z0: 13, z: 22, colour: 'upper' },
    { kind: 'jib', from: [6.75, -1.45], to: [12.6, -1.45], z: 22, width: 0.5, light: true },
    // The main battery: six twin 14-inch turrets in three pairs, the inner of each pair firing over the outer. Each
    // house is read off the plan from its starboard side; the after pairs train aft, the forward pair ahead, and
    // each barrel is as long as the plan draws it. Heights from the side view: the after pair's roofs 28 and 37.5
    // feet up, the amidships pair's 29.5 and 39, the forward pair's 35.5 and 46.5.
    { kind: 'turret', dir: 180, half: houseAft(13.9, 19.25, 2.6), barbette: [17.0, 2.1], barrels: [-0.68, 0.68], muzzle: 9.1, z0: 13, barbetteZ: 18, z: 28, barrelZ: 22, barrelWidth: 0.34 },
    { kind: 'turret', dir: 180, half: houseAft(20.4, 24.3, 2.45), barbette: [22.6, 2.1], barrels: [-0.68, 0.68], muzzle: 15.4, z0: 13, barbetteZ: 28.5, z: 37.5, barrelZ: 31.5, barrelWidth: 0.34 },
    { kind: 'turret', dir: 180, half: houseAft(35.1, 40.2, 2.5), barbette: [37.9, 2.1], barrels: [-0.68, 0.68], muzzle: 30.0, z0: 13, barbetteZ: 20, z: 29.5, barrelZ: 22.5, barrelWidth: 0.34 },
    { kind: 'turret', dir: 180, half: houseAft(41.35, 45.5, 2.45), barbette: [43.6, 2.1], barrels: [-0.68, 0.68], muzzle: 36.4, z0: 13, barbetteZ: 30, z: 39, barrelZ: 33.5, barrelWidth: 0.34 },
    { kind: 'turret', dir: 0, half: house(68.3, 73.3, 2.5), barbette: [70.6, 2.1], barrels: [-0.68, 0.68], muzzle: 78.5, z0: 24, barbetteZ: 35, z: 46.5, barrelZ: 39, barrelWidth: 0.34 },
    { kind: 'turret', dir: 0, half: house(74.4, 79.4, 2.45), barbette: [76.6, 2.1], barrels: [-0.68, 0.68], muzzle: 84.4, z0: 24, barbetteZ: 26, z: 35.5, barrelZ: 28.4, barrelWidth: 0.34 },
    // The 5.5-inch guns, eight a side in casemates under the forecastle deck's edge, their shields where the tracer
    // found them round: the after three train aft along her side, the forward five ahead.
    casemate(50.8, 5.45, 184, 3.3),
    casemate(53.45, 6.3, 184, 3.4),
    casemate(57.35, 6.3, 184, 3.3),
    casemate(61.2, 6.2, 356, 2.7),
    casemate(65.05, 5.85, 355, 2.8),
    casemate(69.1, 5.45, 354, 2.8),
    casemate(72.85, 5.0, 354, 2.6),
    casemate(76.1, 4.6, 353, 2.9),
    // The after superstructure: the house on the quarterdeck under the after tower, 22.5 feet up; the tower to 45
    // feet; the platform round it at 50 and the platform on its after side at 57.5; the four round towers on it, the
    // searchlights' and the high-angle directors', to 63; and the mainmast, a pole with a strut aft, its top at 130
    // and its yard across her at 103.
    { kind: 'block', id: 'afterHouse', half: [[23.7, 0], [23.7, 1.7], [25.1, 3.35], [28.9, 3.35], [30.3, 1.7], [30.3, 0]], z0: 13, z: 22.5, colour: 'steel', receives: true },
    { kind: 'block', rect: [24.6, 28.8, -1.7, 1.7], z0: 22.5, z: 45, colour: 'upper', receives: true },
    { kind: 'block', half: [[24.2, 0], [24.2, 2.0], [28.9, 2.0], [28.9, 0]], z0: 45, z: 50, colour: 'steel', receives: true },
    { kind: 'block', half: [[27.6, 0], [27.6, 1.75], [29.0, 1.75], [29.5, 1.2], [29.5, 0]], z0: 50, z: 57.5, colour: 'steel', receives: true },
    { kind: 'block', circle: [26.1, -1.42, 0.45], z0: 50, z: 63, colour: 'upperLight' },
    { kind: 'block', circle: [26.4, 1.3, 0.45], z0: 50, z: 63, colour: 'upperLight' },
    { kind: 'block', circle: [25.35, 0, 0.45], z0: 50, z: 61, colour: 'upperLight' },
    { kind: 'block', circle: [26.6, 0, 0.42], z0: 50, z: 61, colour: 'upperLight' },
    { kind: 'mast', x: 27.4, y: 0, legs: [[29.6, 0]], z: 130, platform: 0.45, platformZ: 103 },
    { kind: 'jib', from: [27.5, -4.3], to: [27.5, 4.3], z: 103, width: 0.12, light: true },
    // Amidships: the funnel's house, 40 feet up, sloping down forward to the shelter deck; the funnel, one casing
    // over two uptakes, as the plan draws its two gratings, its cap 84 feet up; the searchlights on their platforms
    // either side of it, at 64 and 63 feet; and the boat crane forward of it, its jib along the centre line.
    { kind: 'block', id: 'funnelHouse', half: [[47.4, 0], [47.4, 2.0], [53.0, 2.0], [54.8, 1.2], [54.8, 0]], z0: 24, z: 40, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [48.0, 50.9, -1.2, 1.2], z: 84, grating: true, uptakes: 2 },
    { kind: 'searchlight', x: 46.5, y: 2.2, r: 0.38, z: 64, mirror: true },
    { kind: 'searchlight', x: 51.0, y: 1.6, r: 0.45, z: 63, mirror: true },
    { kind: 'block', circle: [51.9, 0, 0.35], z0: 40, z: 76, colour: 'upper' },
    { kind: 'jib', from: [51.9, 0], to: [60.7, 0], z: 62, width: 0.22 },
    // The shelter deck, 30 feet up, from the funnel to the pagoda, widening forward of the funnel to the full
    // breadth the plan draws inboard of the casemates.
    { kind: 'block', id: 'shelter', half: [[47.9, 0], [47.9, 2.0], [52.9, 3.8], [59.5, 3.8], [60.3, 3.2], [60.3, 0]], z0: 24, z: 30, colour: 'steel', receives: true },
    // The pagoda, tier by tier as the side view gives them: its foot to 30 feet, the levels above to 40, 50 and
    // 57.5, the tower to 74, the compass bridge's railed platform at 89, the enclosed levels over it to 99 and 109,
    // the top to 117 and the rangefinder, trained fore and aft, at 123.5.
    { kind: 'block', id: 'pagoda0', half: [[57.1, 0], [57.1, 3.0], [60.3, 3.2], [65.8, 3.2], [67.1, 1.6], [67.1, 0]], z0: 24, z: 30, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda1', half: [[58.7, 0], [58.7, 2.8], [60.3, 3.2], [65.0, 3.2], [65.6, 2.4], [65.6, 0]], z0: 30, z: 40, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda2', half: [[59.7, 0], [59.7, 2.6], [60.8, 3.0], [64.6, 3.0], [65.4, 2.2], [65.4, 0]], z0: 40, z: 50, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda3', half: [[60.1, 0], [60.1, 2.3], [61.1, 2.6], [64.4, 2.6], [65.0, 2.0], [65.0, 0]], z0: 50, z: 57.5, colour: 'steel', receives: true },
    { kind: 'block', id: 'pagoda4', half: [[60.8, 0], [60.8, 2.0], [61.4, 2.3], [64.0, 2.3], [64.4, 1.8], [64.4, 0]], z0: 57.5, z: 74, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda5', half: [[60.7, 0], [60.7, 2.2], [61.3, 2.45], [64.6, 2.45], [65.2, 1.9], [65.2, 0]], z0: 86, z: 89, colour: 'steel', receives: true },
    { kind: 'block', id: 'pagoda6', half: [[61.6, 0], [61.6, 1.9], [62.0, 2.1], [64.4, 2.1], [65.0, 1.6], [65.0, 0]], z0: 89, z: 99, colour: 'upper', receives: true },
    { kind: 'block', id: 'pagoda7', half: [[61.8, 0], [61.8, 1.6], [64.0, 1.6], [64.7, 1.1], [64.7, 0]], z0: 99, z: 109, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [62.7, 0, 0.9], z0: 109, z: 117, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [61.0, 63.6, -0.18, 0.18], z0: 120, z: 123.5, colour: 'upper' },
    { kind: 'block', rect: [61.6, 62.1, -0.5, 0.5], z0: 74, z: 86, colour: 'upper' },
    // The small fittings about the pagoda's foot, the light guns' tubs and searchlights, read round off the plan.
    { kind: 'searchlight', x: 60.9, y: 2.8, r: 0.38, z: 52, mirror: true },
    { kind: 'searchlight', x: 65.0, y: 1.6, r: 0.38, z: 52, mirror: true },
    // Two of her four twin 5-inch high-angle mounts, on round platforms either side of the pagoda's foot, trained
    // out on the beam.
    { kind: 'tub', x: 58.8, y: 5.45, r: 1.25, z0: 24, z: 40, mirror: true },
    { kind: 'mount', rect: [58.35, 59.3, 4.9, 6.1], dir: 90, barrels: [[58.6, 6.1], [59.05, 6.1]], length: 1.3, z: 44, mirror: true },
  ],
  leftOut: [
    { what: 'the dark strip on the centre line between the after turret\'s barrels', at: [8.0, 13.8, -0.4, 0.4], source: 'read as their shadow on the deck, the sheet being lit from starboard' },
    { what: 'the boats, ventilators, bollards and small fittings about her decks, and the rigging and aerials in the side view', at: [0, 100, -7.6, 7.6], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the other two twin 5-inch mounts, and the light guns about the funnel and the after tower, which the plan prints too small and under its shadows to place', at: [44, 60, -7, 7], source: 'ONI 41-42 lists eight 5-inch guns in four twin mounts; the plan shows two clearly' },
  ],
}
