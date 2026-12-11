import type { Part, ShipRecord } from '../record.ts'

/**
 * Mogami as an aircraft cruiser, after her rebuild of 1942-43 at Sasebo, in which her two after turrets were taken
 * off and an aircraft deck built over her quarterdeck. No drawing of her as rebuilt was found under a free licence,
 * so the record is drawn from Alexpl's drawing of her sister Suzuya in 1944 on Wikimedia Commons (CC BY-SA 3.0;
 * `art/plans/README.md`), a plan and side view in shaded colour at about four pixels to the metre, enlarged fourfold:
 * her hull, and everything from her catapults forward, which the rebuild left as it was. Every outline and station
 * here is measured off its pixels, which `scripts/tracePlan.ts` fits to the record's hundred units; heights from its
 * side view, at 4.8 pixels to the foot. Abaft the catapults the drawing's two turrets, the structure under them and
 * the triple 25 mm mounts on the quarterdeck are Suzuya's, and are left out (`leftOut`); the aircraft deck that took
 * their place, and its rails, are from the written record and a photograph of the deck, and are marked `offPlan`.
 * The light guns are Suzuya's as in 1944; Mogami's own, more of them added through 1943-44, were not placed alike.
 * The drawing's bollards and fairleads are too small to draw. A first-class tracing of what the drawing shows
 * forward of the catapults; the aircraft deck is drawn from the record, so the whole is short of a full tracing.
 */

const SISTER = "Suzuya as in 1944 (Alexpl's drawing): Mogami's light guns, added in 1943-44, were not placed alike"

/** A triple 25 mm mount as the drawing draws one: a dark body with three barrels, trained `dir`, its middle at x, y. */
function triple(x: number, y: number, dir: 0 | 90 | -90 | 180, z: number): Part {
  const out = dir === 90 || dir === 0 ? 1 : -1
  if (dir === 90 || dir === -90) {
    const edge = y + out * 0.22
    return { kind: 'mount', rect: [x - 0.32, x + 0.32, y - 0.22, y + 0.22], dir, barrels: [[x - 0.12, edge], [x, edge], [x + 0.12, edge]], length: 0.45, z, offPlan: { plan: 'differs', drawn: "Suzuya's mount, drawn as the plan draws it", source: SISTER } }
  }
  const edge = x + out * 0.22
  return { kind: 'mount', rect: [x - 0.22, x + 0.22, y - 0.32, y + 0.32], dir, barrels: [[edge, y - 0.12], [edge, y], [edge, y + 0.12]], length: 0.45, z, offPlan: { plan: 'differs', drawn: "Suzuya's mount, drawn as the plan draws it", source: SISTER } }
}

const REBUILD = "her rebuild of 1942-43 (her written record: Lacroix and Wells, Japanese Cruisers of the Pacific War, as cited by the Wikipedia articles on her)"

export const mogamiAircraftCruiser: ShipRecord = {
  name: 'Mogami (aircraft cruiser)',
  asOf: '1944, as rebuilt with an aircraft deck aft; drawn from her sister Suzuya forward of the catapults',
  planLengthFt: 658,
  // Her hull at the waterline: the outer edge of the bulge the drawing paints red outboard of the deck's edge.
  hull: [[0, 0], [0.25, 0.42], [0.75, 0.8], [2, 1.42], [3, 1.76], [4, 2.12], [6, 2.62], [8, 2.89], [10, 3.24], [12, 3.39], [14, 3.61], [16, 3.72], [18, 3.8], [20, 4.05], [22, 4.22], [24, 4.4], [26, 4.58], [28, 4.75], [30, 4.88], [32, 5.0], [34, 5.15], [59.5, 5.15], [62.5, 5.03], [65, 4.89], [67.5, 4.68], [70, 4.5], [72, 4.35], [74, 4.15], [76, 3.92], [78, 3.66], [80, 3.4], [82, 3.18], [84, 2.98], [86, 2.8], [88, 2.7], [90, 2.5], [92, 2.28], [94, 2.03], [96, 1.7], [97.5, 1.4], [98.5, 1.08], [99.75, 0.45], [100, 0]],
  hullZ: 15,
  parts: [
    // The upper deck: brown linoleum, as the drawing rules it, from the shelter deck's forward end to the steel
    // forecastle round the anchor gear, whose edge is the hull's.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 13, z: 15, hull: { from: 0, to: 100, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'linoleum',
      z0: 13,
      z: 15.2,
      half: [[66, 0], [66, 3.9], [68, 3.76], [70, 3.6], [72, 3.52], [75, 3.43], [78, 3.3], [80, 3.16], [82, 2.97], [84, 2.85], [86, 2.69], [88.4, 2.56], [88.4, 0]],
    },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 13, z: 15.5, hull: { from: 88.4, to: 100, inset: 0.05 } },
    // Her anchor cables from the capstans to the hawse pipes, on the steel forecastle.
    { kind: 'chain', on: 'bow', points: [[89.6, -0.36], [96.7, -0.62]] },
    { kind: 'chain', on: 'bow', points: [[89.6, 0.36], [96.7, 0.62]] },
    // The shelter deck amidships, linoleum as the drawing rules it, 23 feet up, from the aircraft deck to the third
    // turret, round whose barbette its forward end narrows.
    {
      kind: 'deck',
      id: 'shelter',
      surface: 'linoleum',
      z0: 15,
      z: 23,
      half: [[29.9, 0], [29.9, 4.2], [32, 4.35], [34, 4.5], [46, 4.5], [48, 4.3], [60, 4.15], [62, 4.07], [64, 4.0], [66.3, 3.95], [70.8, 1.6], [71.3, 0]],
    },
    // The aircraft deck of her rebuild, over the quarterdeck where her after turrets had stood, level with the
    // shelter deck, with the rails her floatplanes were moved along to the catapults.
    {
      kind: 'deck',
      id: 'aircraft',
      surface: 'steel',
      z0: 15,
      z: 23,
      half: [[1.6, 0], [1.6, 1.3], [3, 1.62], [6, 2.45], [10, 3.08], [14, 3.45], [18, 3.65], [22, 3.98], [26, 4.08], [29.9, 4.2], [29.9, 0]],
      offPlan: { plan: 'differs', drawn: "Suzuya's two after turrets on her quarterdeck", source: `${REBUILD}; the photograph "Mogami 1943 aircraft deck view" (Wikimedia Commons, public domain), a flat deck with rails running aft to her stern; its height and outline are estimated` },
    },
    ...[-2.65, 0, 2.65].map((y): Part => ({ kind: 'track', on: 'aircraft', from: 3, to: 29.9, y, offPlan: { plan: 'added', source: 'the photograph "Mogami 1943 aircraft deck view" (Wikimedia Commons, public domain); their number and spacing are estimated' } })),
    // On the shelter deck abaft the catapults, the drawing's rails for her floatplanes: a frame with its diagonals,
    // and a rail a side running forward to each catapult.
    { kind: 'line', on: 'shelter', points: [[30.75, -2.75], [36.33, -2.75]] },
    { kind: 'line', on: 'shelter', points: [[30.75, 2.75], [36.33, 2.75]] },
    { kind: 'line', on: 'shelter', points: [[30.75, -2.75], [30.75, 2.75]] },
    { kind: 'line', on: 'shelter', points: [[36.33, -2.75], [36.33, 2.75]] },
    { kind: 'line', on: 'shelter', points: [[30.75, -2.75], [36.33, 2.75]] },
    { kind: 'line', on: 'shelter', points: [[30.75, 2.75], [36.33, -2.75]] },
    { kind: 'line', on: 'shelter', points: [[29.9, -3.05], [39.8, -3.05]] },
    { kind: 'line', on: 'shelter', points: [[29.9, 3.05], [39.8, 3.05]] },
    // The two catapults at the shelter deck's edges, each on its pivot.
    { kind: 'block', oval: [35.7, 37.0, 3.5, 5.0], z0: 15, z: 25, colour: 'steel', receives: true, mirror: true },
    { kind: 'catapult', x0: 33.04, x1: 42.24, y: -4.15, width: 0.55, z: 27 },
    { kind: 'catapult', x0: 33.04, x1: 42.24, y: 4.15, width: 0.55, z: 27 },
    // The after superstructure: its house, the platform over it with a triple 25 mm mount a side aft, a boat a side
    // in davits, and the searchlight tower on the centre line abaft the mainmast.
    { kind: 'block', id: 'afterHouse', half: [[39.4, 0], [39.4, 1.6], [39.9, 2.0], [41.6, 2.0], [41.6, 1.1], [46.2, 1.1], [46.2, 0]], z0: 23, z: 35, colour: 'upper', receives: true },
    { kind: 'block', half: [[39.4, 0], [39.4, 1.9], [39.9, 2.1], [41.5, 2.1], [41.5, 1.6], [45.8, 1.6], [46.2, 1.2], [46.2, 0]], z0: 33.5, z: 35, colour: 'steel', receives: true },
    triple(40.85, -1.4, 180, 37.5),
    triple(40.85, 1.4, 180, 37.5),
    { kind: 'block', oval: [40.4, 43.8, -2.97, -1.8], z0: 27, z: 31, colour: 'boat' },
    { kind: 'block', oval: [40.4, 43.8, 1.8, 2.97], z0: 27, z: 31, colour: 'boat' },
    { kind: 'mast', x: 42.9, y: 0, legs: [[44.2, -0.9], [44.2, 0.9]], z: 114, platform: 0.35, platformZ: 82 },
    { kind: 'jib', from: [42.9, 0], to: [33.6, 0], z: 55 },
    { kind: 'block', circle: [46.8, 0, 0.55], z0: 35, z: 41, colour: 'upperLight' },
    { kind: 'searchlight', x: 46.8, y: 0, r: 0.4, z: 43 },
    // About the funnel's foot, the platform carrying the after 25 mm mounts and searchlights: a triple mount a side
    // at its after corners trained aft and another abreast the funnel trained ahead, with round tubs between.
    { kind: 'block', half: [[46.2, 0], [46.2, 2.3], [48.2, 2.3], [49.6, 1.6], [50.7, 2.45], [52.4, 2.45], [53.2, 1.4], [54.5, 1.2], [54.5, 0]], z0: 23, z: 35, colour: 'steel', receives: true },
    triple(47.39, -1.89, 180, 37.5),
    triple(47.39, 1.89, 180, 37.5),
    triple(51.55, -1.9, 0, 37.5),
    triple(51.55, 1.9, 0, 37.5),
    { kind: 'tub', x: 48.37, y: -1.4, r: 0.5, z0: 33, z: 36, mirror: true },
    { kind: 'tub', x: 49.2, y: -2.03, r: 0.42, z0: 30, z: 35, mirror: true },
    // The four twin 5-inch mounts on round sponsons overhanging her sides, trained abeam.
    { kind: 'tub', x: 47.0, y: 4.35, r: 1.42, z0: 18, z: 29, mirror: true },
    { kind: 'mount', rect: [46.3, 47.8, 3.36, 4.15], dir: 90, barrels: [[46.8, 4.15], [47.2, 4.15]], length: 1.5, z: 40, mirror: true },
    { kind: 'tub', x: 54.05, y: 4.1, r: 1.4, z0: 18, z: 29, mirror: true },
    { kind: 'mount', rect: [53.35, 54.85, 3.36, 4.15], dir: 90, barrels: [[53.85, 4.15], [54.25, 4.15]], length: 1.5, z: 40, mirror: true },
    // The funnel, its two uptakes trunked into one casing raked aft, and the trunk running forward from it.
    { kind: 'block', id: 'trunk', poly: [[53.6, -0.85], [58.5, -0.7], [58.5, 0.7], [53.6, 0.85]], z0: 23, z: 48, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [48.83, 54.36, -0.97, 0.97], z: 58.5, grating: true, uptakes: 2 },
    // Searchlights a side abreast the trunk, on round platforms, and round tubs forward of them.
    { kind: 'tub', x: 54.9, y: 2.26, r: 0.6, z0: 23, z: 40, mirror: true },
    { kind: 'searchlight', x: 54.9, y: 2.26, r: 0.4, z: 42, mirror: true },
    { kind: 'tub', x: 57.6, y: 2.34, r: 0.45, z0: 23, z: 33, mirror: true },
    // The foremast, a lattice tripod abaft the bridge, with her radar at its head.
    { kind: 'mast', x: 59.0, y: 0, legs: [[60.2, -0.5], [60.2, 0.5]], z: 84, platform: 0.45, platformZ: 80 },
    // The bridge, built up level by level to the director: the levels the side view shows at 35, 42, 54 and 61 feet,
    // each a step in from the one below, its round wings with searchlights, and the rangefinder across its top.
    { kind: 'block', id: 'bridge1', half: [[59.3, 0], [59.3, 1.2], [60.0, 1.9], [64.4, 1.9], [65.6, 1.0], [65.6, 0]], z0: 23, z: 35, colour: 'upper', receives: true },
    { kind: 'block', circle: [60.9, -2.9, 0.5], z0: 35, z: 37, colour: 'steel', receives: true },
    { kind: 'block', circle: [60.9, 2.9, 0.5], z0: 35, z: 37, colour: 'steel', receives: true },
    { kind: 'block', rect: [60.6, 61.2, -2.6, 2.6], z0: 35, z: 36.5, colour: 'steel', receives: true },
    { kind: 'searchlight', x: 60.9, y: 2.9, r: 0.38, z: 39, mirror: true },
    { kind: 'block', id: 'bridge2', half: [[60.0, 0], [60.0, 1.6], [60.4, 1.75], [64.4, 1.75], [65.2, 0.95], [65.2, 0]], z0: 35, z: 42.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[60.4, 0], [60.4, 1.5], [64.2, 1.5], [64.9, 0.85], [64.9, 0]], z0: 42.5, z: 54, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge4', half: [[61.0, 0], [61.0, 1.4], [64.4, 1.4], [64.4, 0]], z0: 54, z: 61, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [62.5, 0, 0.72], z0: 61, z: 71.5, colour: 'upperLight' },
    { kind: 'block', rect: [61.6, 61.85, -1.95, 1.95], z0: 61, z: 66, colour: 'upperLight' },
    // A triple 25 mm mount a side on a round tub forward of the bridge.
    { kind: 'tub', x: 65.77, y: 2.78, r: 0.9, z0: 23, z: 27, mirror: true },
    triple(65.77, -2.78, 0, 29),
    triple(65.77, 2.78, 0, 29),
    // Ventilators, two a side, on the forecastle abreast the third turret.
    { kind: 'block', rect: [68.1, 68.9, 2.98, 3.2], z0: 15, z: 18, colour: 'steel', mirror: true },
    { kind: 'block', rect: [69.6, 70.45, 2.3, 2.7], z0: 15, z: 18, colour: 'steel', mirror: true },
    // Her three twin 8-inch turrets forward: the third firing over the second, which stands on the forecastle with the
    // first. Each gunhouse's outline and barrels as the drawing draws them; the third's rangefinder across its back.
    { kind: 'turret', dir: 0, half: [[68.94, 0], [68.94, 1.25], [70.6, 1.25], [71.45, 0.9], [71.5, 0]], barbette: [69.9, 1.35], barrels: [-0.36, 0.36], muzzle: 74.97, z0: 23, barbetteZ: 28, z: 36.3, barrelZ: 32.5, barrelWidth: 0.2 },
    { kind: 'block', rect: [68.06, 68.94, -1.92, 1.92], z0: 30, z: 36.3, colour: 'upper' },
    { kind: 'turret', dir: 0, half: [[72.33, 0], [72.33, 0.95], [73.05, 1.43], [75.3, 1.43], [75.95, 0.9], [76.1, 0]], barbette: [74.0, 1.35], barrels: [-0.36, 0.36], muzzle: 79.87, z0: 15, barbetteZ: 18, z: 26.5, barrelZ: 22.5, barrelWidth: 0.2 },
    { kind: 'turret', dir: 0, half: [[79.87, 0], [79.87, 0.95], [80.6, 1.43], [82.95, 1.43], [83.55, 0.9], [83.64, 0]], barbette: [81.6, 1.35], barrels: [-0.36, 0.36], muzzle: 86.53, z0: 15, barbetteZ: 18, z: 26.5, barrelZ: 22.5, barrelWidth: 0.2 },
  ],
  leftOut: [
    { what: "Suzuya's two twin 8-inch turrets aft, the fourth and the superfiring fifth, and the structure under the fifth", at: [17.5, 29.9, -2.3, 2.3], source: `${REBUILD}: both taken off for the aircraft deck` },
    { what: "Suzuya's triple 25 mm mounts on her quarterdeck, a side", at: [7.5, 9.6, -3.2, 3.2], source: `${REBUILD}: her quarterdeck was built over by the aircraft deck` },
    { what: 'the bollards and fairleads along her decks', at: [2, 90, -4.2, 4.2], source: 'too small to draw at any scale the chart shows her' },
  ],
}
