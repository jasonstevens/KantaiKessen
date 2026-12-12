import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Prinz Eugen as she left Brest for the Channel Dash on 11 February 1942, from her sheet in ONI 204, "German Naval
 * Vessels" (Division of Naval Intelligence, August 1942; Wikimedia Commons' scan, public domain;
 * `art/plans/README.md`): a shaded plan, lit from above so that her starboard side lies in shadow, and a shaded side
 * view at the plan's scale with its heights ruled every 15 feet. The sheet draws her as built, before the torpedo hit
 * of 23 February 1942 that took her stern off, and has no later fit; it is her as she was at Brest.
 *
 * A first tracing: the hull is the tracer's outline of the plan, narrowed to her recorded beam where the 10.5 cm
 * sponsons and the boats stand out over her side; the turrets, funnel, superstructure, hangar, directors and the
 * fittings at the deck's edge are read off the plan over a grid of hundredths of her length, as simple shapes, from
 * its lit port side and mirrored, with heights from its side view (4.77 pixels to the foot by its ruled lines). The
 * sheet is a halftone of about 2.5 pixels to the foot, so its light guns, and which of the deck's-edge fittings are
 * torpedo tubes and which boats, cannot be told on it: the tubes are put where her written record has them (four
 * triple mounts on the upper deck amidships, two a side), the others are drawn as her boats.
 */

/** An 20.3 cm turret's house from its front, where the barrels leave it: half its breadth at each distance back. */
const HOUSE: [number, number][] = [[0, 1.2], [0.3, 1.45], [2.8, 1.5], [3.5, 1.4], [3.8, 0.9], [3.9, 0]]

function turret(front: number, dir: 0 | 180, muzzle: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const back = dir === 180 ? 1 : -1
  const half: Point[] = [[front, 0], ...HOUSE.map(([d, y]): Point => [Math.round((front + back * d) * 100) / 100, y])]
  if (dir === 0) half.reverse()
  return {
    kind: 'turret',
    dir,
    half,
    barbette: [Math.round((front + back * 1.9) * 100) / 100, 1.7],
    barrels: [-0.62, 0.62],
    muzzle,
    z0: 17,
    barbetteZ,
    z,
    barrelZ,
    barrelWidth: 0.2,
  }
}

/** A 10.5 cm twin mount on its sponson, trained aft. */
function twin(x0: number, x1: number, z: number): Part {
  return { kind: 'mount', rect: [x0, x1, -4.7, -3.6], dir: 180, barrels: [[x0, -4.35], [x0, -3.95]], length: 0.9, z, mirror: true }
}

export const prinzEugen: ShipRecord = {
  name: 'Prinz Eugen',
  asOf: 'February 1942',
  planLengthFt: 697,
  // The plan's outline, the mean of her two sides, held to her recorded beam (21.7 metres) amidships.
  hull: [
    [0, 0], [1, 0.3], [2, 0.95], [4, 1.6], [6, 2.1], [8, 2.55], [10, 2.95], [14, 3.6], [18, 4.12], [22, 4.46], [26, 4.8], [30, 5.0],
    [34, 5.1], [62, 5.1], [64, 5.05], [68, 4.95], [72, 4.8], [75, 4.55], [78, 4.3], [80, 4.0], [84, 3.43], [88, 2.9], [92, 2.1], [95, 1.75],
    [97, 1.16], [99, 0.7], [100, 0.1],
  ],
  hullZ: 17,
  parts: [
    // Her upper deck, flush from end to end, planked, 17 feet up (rising to 22 at the stem, not drawn as a step).
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 14, z: 17, hull: { from: 0, to: 100, inset: 0.06 } },
    // Dora on the quarterdeck and Caesar superfiring over her, both trained aft; Caesar's rangefinder's hoods.
    turret(19.14, 180, 15.2, 20, 27.7, 24),
    turret(24.07, 180, 20.1, 30, 37, 32.6),
    { kind: 'block', rect: [27.0, 27.8, 1.5, 1.9], z0: 34, z: 37, colour: 'upper', mirror: true },
    // The after superstructure, its roof 34 feet up: the after director's drum, and the after control tower with its
    // rangefinder's arms to 55 feet.
    { kind: 'block', id: 'afterHouse', half: [[28.6, 0], [28.6, 1.6], [29.5, 2.4], [35.0, 2.4], [35.0, 0]], z0: 17, z: 34, colour: 'steel', receives: true },
    { kind: 'block', circle: [30.0, 0, 0.75], z0: 34, z: 42, colour: 'upper' },
    { kind: 'block', rect: [32.5, 35.0, -1.0, 1.0], z0: 34, z: 52, colour: 'upper', receives: true },
    { kind: 'block', rect: [33.4, 33.7, -1.6, 1.6], z0: 52, z: 55, colour: 'upper' },
    // The mainmast's house, the after directors for the 10.5 cm on it either side, and the tripod mainmast to 140 feet.
    { kind: 'block', id: 'mainmastHouse', rect: [35.05, 37.4, -2.6, 2.6], z0: 17, z: 38, colour: 'steel', receives: true },
    { kind: 'block', rect: [37.4, 41.3, -1.5, 1.5], z0: 17, z: 38, colour: 'steel', receives: true },
    { kind: 'block', circle: [39.52, -2.57, 0.9], z0: 38, z: 50, colour: 'upperLight', mirror: true },
    { kind: 'mast', x: 41.0, y: 0, legs: [[39.6, -1.2], [39.6, 1.2]], z: 140, platform: 1.0, platformZ: 60 },
    // The hangar, 33.5 feet up, and the catapult forward of it on the deck to the funnel.
    { kind: 'block', id: 'hangar', rect: [41.5, 47.6, -2.45, 2.45], z0: 17, z: 33.5, colour: 'upper', receives: true },
    { kind: 'catapult', x0: 45.0, x1: 50.3, y: 0, width: 0.35, z: 36 },
    // The 10.5 cm twin mounts on their sponsons, three a side.
    { kind: 'block', poly: [[34.1, 4.9], [34.6, 5.5], [35.6, 5.74], [36.6, 5.5], [37.1, 4.9]], z0: 14, z: 17, colour: 'steel', mirror: true },
    { kind: 'block', poly: [[42.2, 4.9], [42.7, 5.5], [43.6, 5.74], [44.5, 5.5], [45.0, 4.9]], z0: 14, z: 17, colour: 'steel', mirror: true },
    { kind: 'block', poly: [[61.6, 4.9], [62.1, 5.45], [63.1, 5.65], [64.1, 5.45], [64.6, 4.9]], z0: 14, z: 17, colour: 'steel', mirror: true },
    twin(34.4, 36.5, 24),
    twin(42.4, 44.5, 24),
    twin(61.8, 63.9, 24),
    // The triple torpedo tubes, two a side on the upper deck amidships, and her boats abreast the funnel and the
    // bridge, the boat crane's jib lowered aft beside the funnel.
    { kind: 'block', rect: [37.6, 41.4, -4.85, -3.95], z0: 17, z: 20.5, colour: 'upper', mirror: true },
    { kind: 'block', rect: [48.0, 51.5, -4.75, -3.75], z0: 17, z: 20.5, colour: 'upper', mirror: true },
    { kind: 'block', oval: [54.8, 57.6, -4.9, -3.6], z0: 17, z: 22, colour: 'boat', mirror: true },
    { kind: 'block', oval: [58.0, 60.9, -4.9, -3.6], z0: 17, z: 22, colour: 'boat', mirror: true },
    { kind: 'jib', from: [50.8, -4.15], to: [44.5, -2.63], z: 30, width: 0.2 },
    { kind: 'jib', from: [50.8, 4.15], to: [44.5, 2.63], z: 30, width: 0.2 },
    // The funnel's house, the funnel with its raked cap 73 feet up, and the searchlights on their platforms either
    // side of it.
    { kind: 'block', rect: [50.27, 55.1, -1.5, 1.5], z0: 17, z: 40, colour: 'steel', receives: true },
    { kind: 'funnel', oval: [51.1, 55.13, -0.96, 0.96], z: 73, grating: true },
    { kind: 'block', circle: [52.7, -1.94, 0.75], z0: 40, z: 50, colour: 'steel', mirror: true },
    { kind: 'searchlight', x: 52.7, y: -1.94, r: 0.5, z: 55, mirror: true },
    // The forward superstructure, 34 feet up, stepping in towards Bruno, and the raised house forward on it.
    {
      kind: 'block',
      id: 'fwdShelter',
      half: [[56.0, 0], [56.0, 2.6], [59.6, 2.9], [62.0, 2.9], [63.6, 2.3], [66.2, 2.3], [68.6, 1.8], [69.0, 1.2], [69.0, 0]],
      z0: 17,
      z: 34,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', rect: [62.4, 68.6, -1.3, 1.3], z0: 34, z: 40, colour: 'upper', receives: true },
    // The conning tower forward of the tower.
    { kind: 'block', circle: [60.9, 0, 0.8], z0: 34, z: 45, colour: 'upper', receives: true },
    // The tower: its body to the foretop's platform at 80 feet, the rangefinder house to 90, its arms across it.
    { kind: 'block', rect: [57.3, 60.1, -2.0, 2.0], z0: 34, z: 66, colour: 'upper', receives: true },
    { kind: 'block', rect: [57.0, 60.6, -1.5, 1.5], z0: 66, z: 80, colour: 'steel', receives: true },
    { kind: 'block', rect: [58.0, 59.8, -1.2, 1.2], z0: 80, z: 90.5, colour: 'upper' },
    { kind: 'block', rect: [58.6, 58.9, -1.9, 1.9], z0: 86, z: 89, colour: 'upper' },
    // Bruno, superfiring, with its rangefinder's hoods, and Anton on the forecastle.
    turret(73.3, 0, 76.3, 28, 35.4, 30),
    { kind: 'block', rect: [70.05, 70.9, 1.5, 1.93], z0: 32, z: 35.4, colour: 'upper', mirror: true },
    turret(78.3, 0, 81.0, 20, 25.6, 21.4),
    // The breakwater, the capstans and the cables to the hawse pipes.
    { kind: 'block', poly: [[79.0, -3.9], [79.2, -3.9], [81.04, -0.05], [81.04, 0.05], [80.85, 0.05], [79.0, -3.8]], z0: 17, z: 19.5, colour: 'steel' },
    { kind: 'block', poly: [[79.0, 3.9], [79.2, 3.9], [81.04, 0.05], [81.04, -0.05], [80.85, -0.05], [79.0, 3.8]], z0: 17, z: 19.5, colour: 'steel' },
    { kind: 'block', circle: [82.2, -1.1, 0.35], z0: 17, z: 19, colour: 'steel', mirror: true },
    { kind: 'chain', on: 'upper', points: [[82.5, -1.1], [92, -1.1]] },
    { kind: 'chain', on: 'upper', points: [[82.5, 1.1], [92, 1.1]] },
  ],
  leftOut: [
    { what: 'her 3.7 cm and 2 cm guns, which the sheet prints too small and blurred to place', at: [25, 70, -5, 5], source: 'the halftone of ONI 204 as scanned, about 2.5 pixels to the foot' },
    { what: 'the ventilators, hatches and small fittings about her decks, and the rigging drawn in the side view', at: [0, 100, -5.1, 5.1], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the aircraft drawn on the catapult in the side view', at: [44, 51, -1, 1], source: 'carried as the class data says, not drawn on deck' },
  ],
}
