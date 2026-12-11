import type { ShipRecord } from '../record.ts'

/**
 * Mogami, Mikuma, Suzuya and Kumano as heavy cruisers with ten 8-inch guns, before Mogami's rebuilding as an
 * aircraft cruiser in 1943, traced from the shaded plan in ONI 41-42 of October 1942 (`art/plans/README.md`) by the
 * method in its "Writing a full tracing". No free drawing of the class as of 1941-42 was found, and the manual's
 * 600 dpi plan is the best there is. Her hull, her decks' edges and the round fittings are the outlines
 * `scripts/tracePlan.ts` traced from the plan's own pixels (its faces, `planOutline.ts --edge` from the starboard
 * side, which the sheet's printed shadows leave clean; the port side is crossed by them); her turrets, mounts,
 * funnel, bridge levels and the smaller fittings are read edge by edge off the plan at its full size
 * (`planPatches.ts`), each turret as the plan draws it, and her heights from the sheet's side view against its
 * ruled lines. Which decks are linoleum and which steel the manual doesn't show: they follow Alexpl's drawing of
 * her sister Suzuya (`mogami-aircraft-cruiser.ts`), brown linoleum from end to end but for bare steel round the
 * anchor gear and over her last few feet aft, and are marked `offPlan`. A full tracing.
 */
const SUZUYA = "Alexpl's drawing of her sister Suzuya in 1944 (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`), which rules her decks brown linoleum from 4.2 to 88.4 hundredths of her length and draws them bare steel aft of that and forward of it"

export const mogami: ShipRecord = {
  name: 'Mogami class',
  asOf: 'as in the manual of October 1942, with ten 8-inch guns',
  planLengthFt: 661,
  // Her outline in the plan: half her breadth at each station, from the tracer's hull, without the catapults and
  // the 5-inch sponsons the plan draws out over her side amidships.
  hull: [
    [0, 0], [0.25, 0.77], [0.5, 1], [0.75, 1.16], [3, 1.53], [6, 1.98], [9, 2.4], [12, 2.82], [17, 3.45], [22, 3.95], [27, 4.43],
    [32, 4.88], [36, 4.95], [40, 5.03], [44, 5.1], [48, 5.12], [53, 5.1], [56, 5.01], [60, 4.93], [63, 4.82], [66, 4.66], [69, 4.48],
    [72, 4.22], [75, 3.82], [79, 3.5], [83, 3.19], [86, 2.9], [89, 2.56], [94, 1.85], [97, 1.33], [99.25, 0.87], [99.5, 0.7],
    [99.75, 0.46], [100, 0],
  ],
  hullZ: 15,
  parts: [
    // The upper deck, 15 feet up: the quarterdeck, and the forecastle forward of the shelter deck, linoleum from her
    // stern's steel end to the capstans as in Suzuya's drawing; the forecastle's sheer carries it up to 24 feet at the
    // stem, where the anchor gear stands on bare steel.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 13, z: 15, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: SUZUYA } },
    { kind: 'deck', id: 'stern', surface: 'steel', z0: 13, z: 15.05, hull: { from: 0, to: 4.2, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: SUZUYA } },
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'linoleum',
      offPlan: { plan: 'added', what: 'its linoleum', source: SUZUYA },
      z0: 13,
      z: 15.2,
      half: [[66, 0], [66, 4.55], [69, 4.38], [72, 4.12], [75, 3.72], [79, 3.4], [83, 3.09], [86, 2.8], [88.4, 2.5], [88.4, 0]],
    },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 13, z: 18, hull: { from: 88.4, to: 100, inset: 0.05 } },
    // The bollards in pairs along her sides, and on the steel forecastle the capstans on their plate, the cables
    // running forward to the hawse pipes, and the fittings on the centre line.
    { kind: 'dots', on: 'upper', at: [[8.25, -2.15], [8.6, -2.15], [8.25, 2.15], [8.6, 2.15], [15.95, -3.1], [16.3, -3.1], [15.95, 3.1], [16.3, 3.1]], r: 0.16 },
    { kind: 'dots', on: 'stern', at: [[2.05, 0]], r: 0.16 },
    { kind: 'dots', on: 'forecastle', at: [[78.45, -3.25], [78.8, -3.25], [78.45, 3.25], [78.8, 3.25]], r: 0.16 },
    { kind: 'hatch', on: 'bow', rect: [89.15, 90.8, -1.35, 1.35] },
    { kind: 'block', circle: [89.75, -0.45, 0.3], z0: 18, z: 19.5, colour: 'steel' },
    { kind: 'block', circle: [89.8, 0.82, 0.3], z0: 18, z: 19.5, colour: 'steel' },
    { kind: 'chain', on: 'bow', points: [[90.8, -0.62], [94.85, -0.8]] },
    { kind: 'chain', on: 'bow', points: [[90.8, 0.62], [94.85, 0.8]] },
    { kind: 'dots', on: 'bow', at: [[90.3, -1.95], [90.65, -1.95], [90.3, 1.95], [90.65, 1.95], [91.5, -1.05], [91.5, 1.05], [92.75, 0], [94.85, -0.8], [94.85, 0.8], [97.1, 0]], r: 0.16 },
    // The shelter deck, 24 feet up, over the middle of her from abaft the fifth turret to the third: its after end a
    // point on the centre line, its sides running diagonally out to her side, its forward end cut diagonally in to
    // the third turret's barbette. Its edge is the plan's, from the starboard side.
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'linoleum',
      offPlan: { plan: 'added', what: 'its linoleum', source: SUZUYA },
      z0: 15,
      z: 24,
      half: [
        [26.4, 0], [26.4, 1.95], [27.5, 2.71], [30, 4.4], [30.5, 4.6], [32.5, 4.84], [46, 4.84], [52, 4.82], [56, 4.7], [60.5, 4.59],
        [62.5, 4.49], [64, 4.36], [67.5, 4.36], [68, 4.24], [68.5, 3.48], [70.5, 2.07], [70.6, 0],
      ],
    },
    // The main battery, each gun house as the plan draws it, with its barrels as long as drawn. Aft, the fourth
    // turret on the quarterdeck and the fifth on the shelter deck firing over it, with its rangefinder across its back
    // and an A-frame on its roof; both train aft.
    { kind: 'turret', dir: 180, half: [[19.1, 0], [19.1, 1.25], [19.4, 1.5], [22.2, 1.5], [22.7, 1], [22.75, 0]], barbette: [20.9, 1.4], barrels: [-0.42, 0.42], muzzle: 15.45, z0: 15, barbetteZ: 19, z: 27, barrelZ: 24, barrelWidth: 0.2 },
    { kind: 'turret', dir: 180, half: [[23.7, 0], [23.7, 1.35], [23.95, 1.55], [26.1, 1.55], [26.1, 0]], barbette: [25.5, 1.5], barrels: [-0.42, 0.42], muzzle: 20.05, z0: 24, barbetteZ: 29, z: 37, barrelZ: 31.6, barrelWidth: 0.2 },
    { kind: 'block', rect: [26.1, 26.7, -1.8, 1.8], z0: 31, z: 37, colour: 'upper' },
    { kind: 'mast', x: 25, y: 0, legs: [[24.5, 0], [25.6, 0]], z: 52.5, platform: 0.12, platformZ: 52.5 },
    // Forward, the first and second turrets on the forecastle, and the third on its barbette firing over them, with
    // its rangefinder's arms out either side and an A-frame on its roof.
    { kind: 'turret', dir: 0, half: [[69.9, 0], [69.9, 1.35], [70.2, 1.65], [73.4, 1.65], [73.4, 0]], barbette: [71.6, 1.55], barrels: [-0.43, 0.43], muzzle: 77.1, z0: 15, barbetteZ: 26, z: 33.8, barrelZ: 29.3, barrelWidth: 0.2 },
    { kind: 'block', rect: [70.9, 71.5, -1.95, 1.95], z0: 29, z: 33.8, colour: 'upper' },
    { kind: 'mast', x: 72.3, y: 0, legs: [[71.8, 0], [72.8, 0]], z: 51, platform: 0.12, platformZ: 51 },
    { kind: 'turret', dir: 0, half: [[73.55, 0], [73.55, 1], [73.95, 1.6], [77.3, 1.6], [77.5, 1.3], [77.5, 0]], barbette: [75.4, 1.45], barrels: [-0.43, 0.43], muzzle: 80.85, z0: 15, barbetteZ: 17, z: 25, barrelZ: 20, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[80.6, 0], [80.6, 1], [81, 1.6], [84.75, 1.6], [84.95, 1.3], [84.95, 0]], barbette: [82.7, 1.45], barrels: [-0.43, 0.43], muzzle: 88.3, z0: 15, barbetteZ: 17, z: 24.8, barrelZ: 20, barrelWidth: 0.2 },
    // The small house on the shelter deck abaft the catapults.
    { kind: 'block', rect: [28.7, 29.85, -0.95, 0.95], z0: 24, z: 33.5, colour: 'upper', receives: true },
    // The two catapults at the shelter deck's edges, out over her side, each on a round platform; the plan draws the
    // starboard one's shadow on the deck inboard of it.
    { kind: 'block', circle: [36.45, -5.7, 0.7], z0: 18, z: 24.5, colour: 'steel', receives: true },
    { kind: 'block', circle: [36.45, 5.7, 0.7], z0: 18, z: 24.5, colour: 'steel', receives: true },
    { kind: 'catapult', x0: 32.7, x1: 42.7, y: -5.15, width: 0.6, z: 30 },
    { kind: 'catapult', x0: 32.7, x1: 42.7, y: 5.15, width: 0.6, z: 30 },
    // The after superstructure: its house, the railed platform at its after end, and the director on it; the
    // mainmast, a tripod with its legs aft, the aircraft crane's jib lying aft along the centre line from its foot,
    // and the boat derrick trained out to port.
    { kind: 'block', id: 'afterHouse', half: [[39.4, 0], [39.4, 0.6], [39.8, 0.95], [43.4, 0.95], [43.4, 0]], z0: 24, z: 40, colour: 'upper', receives: true },
    { kind: 'block', rect: [38.9, 39.6, -1, 1], z0: 37, z: 38, colour: 'steel', receives: true },
    { kind: 'block', circle: [41.5, 0, 0.65], z0: 40, z: 50, colour: 'upperLight' },
    { kind: 'mast', x: 43.3, y: 0, legs: [[45, -2], [45, 2]], z: 110, platform: 0.4, platformZ: 84.5 },
    { kind: 'jib', from: [43.3, 0], to: [33.2, 0], z: 56, width: 0.3 },
    { kind: 'jib', from: [44.9, -1.6], to: [38.5, -4.7], z: 40, width: 0.3 },
    // The after control position abaft the funnel, its forward corners cut off, with the searchlight on it.
    { kind: 'block', id: 'afterControl', half: [[46.2, 0], [46.2, 1.6], [48.2, 1.6], [48.6, 1.1], [48.6, 0]], z0: 24, z: 36.7, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 47.25, y: -0.1, r: 0.5, z: 46 },
    // The four twin 5-inch high-angle mounts, each on a round sponson overhanging the shelter deck's edge, trained
    // abeam, the plan drawing their barrels out over the side.
    { kind: 'tub', x: 47.6, y: 4.25, r: 1.55, z0: 19, z: 26, mirror: true },
    { kind: 'mount', rect: [46.8, 48.4, 3.3, 5.1], dir: 90, barrels: [[47.35, 5.1], [47.75, 5.1]], length: 1.5, z: 36, mirror: true },
    { kind: 'tub', x: 54.2, y: 4.2, r: 1.55, z0: 19, z: 26, mirror: true },
    { kind: 'mount', rect: [53.4, 55, 3.3, 5.1], dir: 90, barrels: [[53.95, 5.1], [54.35, 5.1]], length: 1.5, z: 36, mirror: true },
    // The funnel, its two uptakes trunked into one casing raked aft, each with its grating in its oval mouth as the
    // plan prints them, and its sloping front running forward to the bridge.
    { kind: 'block', id: 'trunk', poly: [[53.6, -1.05], [58, -0.75], [58, 0.75], [53.6, 1.05]], z0: 24, z: 50, colour: 'upper', receives: true },
    {
      kind: 'funnel',
      oval: [49.55, 54, -1.15, 1.2],
      z: 66,
      uptakes: 2,
      grating: {
        mouth: [49.75, 53.85, -1, 1.1],
        columns: [[49.95, 50.3], [50.4, 50.8], [50.9, 51.25], [51.35, 51.6], [51.9, 52.3], [52.4, 52.75], [52.85, 53.2], [53.3, 53.65]],
        rows: [[-0.85, -0.45], [-0.35, 0.05], [0.15, 0.5], [0.6, 1]],
      },
    },
    // The searchlights a side abreast the trunk and abaft the bridge, each on its round platform.
    { kind: 'tub', x: 55.65, y: 2.05, r: 0.62, z0: 24, z: 45, mirror: true },
    { kind: 'searchlight', x: 55.65, y: 2.05, r: 0.42, z: 48, mirror: true },
    { kind: 'tub', x: 58.3, y: 2.35, r: 0.55, z0: 24, z: 47, mirror: true },
    { kind: 'searchlight', x: 58.3, y: 2.35, r: 0.4, z: 49, mirror: true },
    // The foremast, a lattice tower abaft the bridge with its legs forward.
    { kind: 'mast', x: 59.4, y: 0, legs: [[61, -1], [61, 1]], z: 99, platform: 0.5, platformZ: 84 },
    // The bridge, level on level, its outlines from the plan's starboard side and its heights from the side view:
    // its base on the shelter deck, rounded aft; the levels at 40 and 48 feet; the compass bridge's octagonal roof
    // at 54 feet, with its wings aft; the house on that, and the director on top. Round tubs for her light guns at
    // the base's forward corners and out at the shelter deck's edges abreast it.
    { kind: 'block', id: 'bridgeBase', half: [[61.2, 0], [61.2, 1.9], [61.6, 2.4], [62.4, 2.6], [65.9, 2.5], [65.9, 0]], z0: 24, z: 40, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge48', half: [[61.6, 0], [61.6, 1.4], [62.4, 2], [64.4, 2], [65.4, 1.1], [65.4, 0]], z0: 40, z: 48, colour: 'upper', receives: true },
    { kind: 'block', id: 'compassBridge', half: [[61.55, 0], [61.55, 1.4], [62.4, 1.95], [64.35, 1.95], [65.25, 1], [65.25, 0]], z0: 48, z: 54.5, colour: 'upper', receives: true },
    { kind: 'tub', x: 61.3, y: 1.75, r: 0.35, z0: 50, z: 54.5, mirror: true },
    { kind: 'block', id: 'bridgeTop', half: [[62.5, 0], [62.5, 1.2], [64.4, 1.2], [64.4, 0]], z0: 54.5, z: 62, colour: 'upper', receives: true },
    { kind: 'block', circle: [63.15, 0.05, 0.6], z0: 62, z: 74, colour: 'upperLight' },
    { kind: 'tub', x: 64.5, y: 2.45, r: 0.45, z0: 36, z: 40, mirror: true },
    { kind: 'tub', x: 61.3, y: 3.52, r: 0.55, z0: 24, z: 32, mirror: true },
    { kind: 'tub', x: 60.25, y: 2.73, r: 0.45, z0: 24, z: 28 },
  ],
}
