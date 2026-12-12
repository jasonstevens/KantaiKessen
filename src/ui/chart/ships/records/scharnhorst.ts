import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Scharnhorst and Gneisenau as they left Brest for the Channel Dash on 11 February 1942, from Alexpl's drawing of
 * Scharnhorst on Wikimedia Commons ("Scharnhorst1943.png", CC BY 2.5; `art/plans/README.md`), a shaded plan, side
 * view and bow view of her as in September to December 1943, at 15.05 pixels to the metre. Every outline and station
 * here is measured off its pixels, which `scripts/tracePlan.ts` fits to the record's hundred units (her length as
 * drawn, 3,538 pixels: her 234.9 metres over all); heights from its side view, at 4.6 pixels to the foot above the
 * foot of her boot-topping. Her Atlantic bow, raked funnel cap and mainmast stepped abaft the hangar are all of
 * 1939, so stand as drawn.
 *
 * Brought back to February 1942 from the drawing's own notes on the file's page: the five quadruple 2 cm (2-cm Flak 38
 * Vierling) on the after superstructure, the hangar and the forward 15 cm turrets, and the platforms on the turrets
 * that carry them, are left out (`leftOut`), the class having ten single 2 cm then and Alexpl's drawing of Gneisenau
 * as of February 1942 drawing none; and Anton's 10.5-metre rangefinder, which the notes say was taken off in 1942, is
 * put back, drawn as Bruno's (`offPlan`). Her radar of February 1942 (a FuMO 27 on the foretop's rangefinder and
 * another on the after one) is the drawing's; its FuMB 4 aerials are too fine to draw.
 *
 * Gneisenau differs (Alexpl's drawing of her as of February 1942, "Gneisenau1942.png", CC BY-SA 3.0, read beside
 * this one): her mainmast stands close abaft the funnel rather than abaft the hangar, her hangar is the shorter
 * one of 1938 with its roof catapult landed in 1941, and her bow and funnel cap are a little different; the class
 * has one record, so she is drawn as Scharnhorst. What the drawing shows that the record leaves out is listed.
 */

/** A main turret's house as the drawing draws Cäsar's, from its front (where the barrels leave it): half its breadth at each distance back. */
const HOUSE: [number, number][] = [[0, 1.75], [0.8, 1.9], [1.6, 2.03], [2.5, 2.05], [4.1, 2.05], [4.55, 1.9], [4.8, 1.35], [4.95, 0.65], [5.0, 0]]
/** Anton's house, shorter, its back rounded (she had no rangefinder hood there in 1943). */
const HOUSE_A: [number, number][] = [[0, 1.72], [0.6, 1.85], [1.5, 1.98], [3.4, 1.98], [3.9, 1.85], [4.3, 1.45], [4.6, 0.8], [4.75, 0]]

/** A 28 cm triple turret, its front at x, trained `dir`. */
function turret(front: number, dir: 0 | 180, house: [number, number][], muzzle: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const back = dir === 180 ? 1 : -1
  const half: Point[] = [[front, 0], ...house.map(([d, y]): Point => [Math.round((front + back * d) * 100) / 100, y])]
  if (dir === 0) half.reverse()
  return {
    kind: 'turret',
    dir,
    half,
    barbette: [Math.round((front + back * 2.2) * 100) / 100, 2.3],
    barrels: [-1.16, 0, 1.16],
    muzzle,
    z0,
    barbetteZ,
    z,
    barrelZ,
    barrelWidth: 0.2,
  }
}

/** The hoods of a turret's 10.5-metre rangefinder, out either side of its house. */
function hoods(x0: number, x1: number, z: number, offPlan?: Part['offPlan']): Part {
  return { kind: 'block', rect: [x0, x1, 2.0, 2.42], z0: z - 3, z, colour: 'upper', mirror: true, ...(offPlan ? { offPlan } : {}) }
}

/** A twin mount: its shield from x to x and y to y, its two barrels trained `dir` from its face. */
function twin(x0: number, x1: number, y0: number, y1: number, dir: 0 | 180, barrelY: [number, number], muzzle: number, z: number, mirror = true): Part {
  const face = dir === 0 ? x1 : x0
  return { kind: 'mount', rect: [x0, x1, y0, y1], dir, barrels: [[face, barrelY[0]], [face, barrelY[1]]], length: Math.round(Math.abs(muzzle - face) * 100) / 100, z, mirror }
}

/** A single 2 cm gun on its pedestal, trained out over the side. */
function single(x: number, y: number, z0: number): Part[] {
  return [
    { kind: 'block', circle: [x, y, 0.13], z0, z: z0 + 2.5, colour: 'steel', mirror: true },
    { kind: 'gun', x, y, r: 0.08, dir: -90, length: 0.4, z: z0 + 3.5, mirror: true },
  ]
}

/** A boat in her crutches: from x to x, from y to y. */
function boat(x0: number, x1: number, y0: number, y1: number, z0: number, z: number, mirror = true): Part {
  return { kind: 'block', oval: [x0, x1, y0, y1], z0, z, colour: 'boat', mirror }
}

const ANTON_RANGEFINDER = {
  plan: 'added' as const,
  source:
    "the drawing's own note on Anton (Wikimedia Commons, \"Scharnhorst1943.png\"): its 10.5-metre rangefinder was removed in 1942, seawater having come in through its openings; drawn as Bruno's, at the same distance behind the house's front, as Alexpl's Gneisenau of February 1942 draws Anton's",
  what: "Anton's rangefinder hoods",
}

export const scharnhorst: ShipRecord = {
  name: 'Scharnhorst class',
  asOf: 'February 1942',
  planLengthFt: 770.7,
  // Her outline as the drawing's, the mean of her two sides; the knuckles of the sponsons amidships left off.
  hull: [
    [0, 0.25], [1, 1.37], [2, 1.8], [4, 2.41], [5, 2.64], [7, 3.02], [11, 3.71], [13, 4], [20, 4.9], [22, 5.1], [30, 5.64], [33, 5.84],
    [40, 6.22], [45, 6.43], [47, 6.49], [53, 6.49], [58, 6.28], [64, 5.91], [71, 5.3], [75, 4.9], [79, 4.47], [86, 3.44], [87, 3.28],
    [94, 1.92], [97, 1.26], [98, 0.8], [99, 0.5], [100, 0.11],
  ],
  hullZ: 22,
  parts: [
    // Her upper deck, planked from end to end, flush, 22 feet up (forward of the breakwater it rises with the
    // Atlantic bow's sheer to 29 feet at the stem, which is not drawn as a step).
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 19, z: 22, hull: { from: 0, to: 100, inset: 0.06 } },

    // Cäsar, trained aft on the quarterdeck: its house's front at 19.45, its roof 36 feet up; its rangefinder's hoods.
    turret(19.45, 180, HOUSE, 15.47, 22, 25.5, 36, 29.6),
    hoods(22.4, 23.3, 36),
    // Single 2 cm on the quarterdeck, a pair abreast Cäsar and a pair abaft the after superstructure.
    ...single(18.3, -3.33, 22),
    ...single(28.4, -4.33, 22),

    // The after superstructure's raised deck, planked, 30 feet up, pointed aft, with the twin 10.5 cm on its centre
    // line superfiring over Cäsar and two twin 3.7 cm a side.
    { kind: 'deck', id: 'afterDeck', surface: 'planking', z0: 22, z: 30.3, half: [[24.9, 0], [24.9, 0.35], [27.15, 2.9], [31.75, 2.9], [32.05, 2.6], [32.05, 0]] },
    twin(25.74, 27.44, -0.64, 0.71, 180, [-0.14, 0.21], 24.75, 37, false),
    twin(30.55, 31.15, -2.5, -2.0, 0, [-2.35, -2.15], 31.75, 32.5),
    twin(31.8, 32.4, -1.45, -0.95, 0, [-1.3, -1.1], 33.0, 32.5),
    // The after control position: its deckhouse to 41 feet, the tower with its 10.5-metre rangefinder and FuMO 27 to
    // 60, the rangefinder's arms across it.
    { kind: 'block', half: [[28.64, 0], [28.64, 1.2], [29.2, 1.77], [31.96, 1.77], [31.96, 0]], z0: 30.3, z: 41, colour: 'steel', receives: true },
    { kind: 'block', circle: [31.05, 0, 0.65], z0: 41, z: 60.4, colour: 'upper', receives: true },
    { kind: 'block', rect: [30.05, 30.32, -1.05, 1.05], z0: 55, z: 58.5, colour: 'upper' },

    // The shelter deck, steel, 29 feet up, from the mainmast's foot to the bridge: narrow about the hangar, out round
    // the 10.5 cm mounts and the sponsons amidships.
    {
      kind: 'block',
      id: 'shelter',
      half: [
        [32.05, 0], [34.66, 2.47], [36.2, 2.47], [37.0, 3.15], [38.5, 3.15], [38.8, 2.5], [42.3, 2.5], [43.2, 3.55], [45.4, 3.9], [46.6, 4.5],
        [47.7, 4.7], [48.0, 6.2], [49.0, 6.75], [50.3, 6.2], [50.6, 4.7], [51.8, 4.5], [52.7, 3.56], [52.7, 0],
      ],
      z0: 22,
      z: 29,
      colour: 'steel',
      receives: true,
    },
    // The 15 cm twin turrets abaft the hangar, trained aft.
    twin(33.5, 36.29, -4.59, -2.61, 180, [-4.0, -3.21], 31.63, 36.5),
    // The torpedo reloads' containers at the deck's edge, and the triple torpedo tubes a side forward of them.
    { kind: 'block', rect: [33.46, 36.43, -5.9, -5.3], z0: 22, z: 25, colour: 'steel', mirror: true },
    { kind: 'block', rect: [39.6, 43.0, -6.0, -4.95], z0: 22, z: 25.5, colour: 'upper', mirror: true },
    // The mainmast, stepped abaft the hangar in 1939: its pole to 173 feet with platforms at 66 and 78, its struts
    // raked forward to the hangar's roof.
    { kind: 'mast', x: 33.85, y: 0, legs: [[35.9, -1.9], [35.9, 1.9]], z: 173, platform: 1.0, platformZ: 78 },
    { kind: 'block', poly: [[32.8, -1.0], [35.0, -1.0], [35.0, 1.0], [32.8, 1.0]], z0: 58, z: 66, colour: 'upper' },
    // The hangar, its roof 49 feet up, the catapult on it with its carriage; the boats either side of it; the two
    // cranes' jibs lowered aft along the deck from their posts abreast the funnel.
    { kind: 'block', id: 'hangar', rect: [35.9, 45.0, -1.63, 1.63], z0: 29, z: 49, colour: 'upper', receives: true },
    { kind: 'catapult', x0: 34.9, x1: 40.7, y: 0, width: 0.3, z: 53 },
    { kind: 'block', rect: [36.8, 38.6, -0.85, 0.85], z0: 49, z: 53, colour: 'upper' },
    boat(39.2, 42.8, -2.47, -1.63, 29, 33),
    { kind: 'jib', from: [46.0, -2.0], to: [37.6, -5.1], z: 47, width: 0.25 },
    { kind: 'jib', from: [46.0, 2.0], to: [37.6, 5.1], z: 47, width: 0.25 },
    // The 10.5 cm twin mounts amidships, three a side: abreast the hangar's forward end trained aft, on the sponson,
    // and abreast the bridge.
    twin(43.36, 45.05, -4.95, -3.67, 180, [-4.45, -4.1], 42.44, 37),
    twin(48.0, 49.7, -6.29, -5.02, 0, [-5.84, -5.49], 50.7, 37),
    twin(52.48, 54.25, -4.95, -3.67, 0, [-4.45, -4.1], 55.3, 37),
    // The single 15 cm in their shields at the deck's edge, either side of the sponson.
    { kind: 'mount', rect: [45.77, 47.3, -6.29, -5.3], dir: 180, barrels: [[45.77, -5.8]], length: 1.77, z: 31, mirror: true },
    { kind: 'mount', rect: [50.36, 51.84, -6.29, -5.3], dir: 0, barrels: [[51.84, -5.8]], length: 2.06, z: 31, mirror: true },
    // The after directors for the 10.5 cm (SL6, "Wackeltopf"), on their pedestals either side of the funnel.
    { kind: 'block', circle: [46.4, -3.25, 0.85], z0: 29, z: 49, colour: 'upper', mirror: true },
    { kind: 'block', circle: [46.4, -3.25, 0.75], z0: 49, z: 57, colour: 'upperLight', mirror: true },
    // The funnel, its raked cap 80 feet up, and the searchlight platform round it at 66 feet with its searchlights.
    { kind: 'block', half: [[44.64, 0], [46.2, 2.3], [47.2, 2.76], [48.5, 2.76], [49.5, 2.2], [49.94, 1.5], [49.94, 0]], z0: 63, z: 66.5, colour: 'steel', receives: true },
    { kind: 'funnel', oval: [45.6, 49.9, -1.5, 1.5], z: 80, grating: true },
    { kind: 'searchlight', x: 47.75, y: -2.12, r: 0.3, z: 70, mirror: true },
    ...single(46.5, -1.6, 66.5),
    // The boats on the shelter deck abreast the funnel and athwart abaft the bridge.
    boat(47.7, 52.5, -3.82, -2.69, 36, 43),
    boat(51.42, 52.55, -2.19, 2.47, 45, 50.5, false),

    // The forward superstructure, its roof planked 50 feet up; the forward 15 cm turrets at its sides, trained ahead.
    {
      kind: 'deck',
      id: 'bridgeDeck',
      surface: 'planking',
      z0: 22,
      z: 50,
      half: [[52.7, 0], [52.7, 3.56], [55.8, 3.56], [55.8, 3.17], [58.6, 3.17], [58.6, 2.6], [61.6, 2.6], [61.6, 0]],
    },
    twin(55.77, 58.6, -4.8, -3.17, 0, [-4.24, -3.41], 60.51, 36.5),
    // The forward directors for the 10.5 cm, either side of the tower.
    { kind: 'block', circle: [54.9, -2.75, 0.75], z0: 50, z: 58, colour: 'upper', mirror: true },
    { kind: 'block', circle: [54.9, -2.75, 0.8], z0: 58, z: 67.4, colour: 'upperLight', mirror: true },
    // Twin 3.7 cm on the bridge deck either side, in their railed enclosure.
    twin(56.8, 57.4, -2.2, -1.75, 0, [-2.05, -1.9], 58.0, 51.5),
    // The tower: its foot to the admiral's bridge at 75.5 feet (planked, as the drawing draws it, rounded aft), the
    // conning bridge's house forward on it, the tower on to the foretop at 95 feet, and the foretop's rangefinder
    // house, with its FuMO 27, to 117 feet, its 10.5-metre rangefinder's arms across it.
    {
      kind: 'deck',
      id: 'admiralBridge',
      surface: 'planking',
      z0: 50,
      z: 75.5,
      half: [[53.56, 0], [53.56, 1.64], [53.8, 1.92], [57.0, 1.92], [57.46, 1.13], [57.46, 0]],
    },
    { kind: 'block', rect: [56.0, 57.4, -1.1, 1.1], z0: 75.5, z: 79.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [54.4, 56.6, -1.0, 1.0], z0: 75.5, z: 88, colour: 'upper', receives: true },
    { kind: 'block', half: [[54.4, 0], [54.4, 1.13], [56.3, 1.13], [56.95, 0.5], [56.95, 0]], z0: 88, z: 95, colour: 'steel', receives: true },
    { kind: 'block', rect: [54.47, 55.94, -0.7, 0.73], z0: 95, z: 117, colour: 'upper' },
    { kind: 'block', rect: [55.15, 55.45, -1.98, 1.98], z0: 103, z: 107, colour: 'upper' },
    // The foremast, a pole abaft the tower.
    { kind: 'mast', x: 52.25, y: 0, legs: [], z: 136, platform: 0.2, platformZ: 90 },
    // The searchlight platform's house forward of the tower.
    { kind: 'block', half: [[57.46, 0], [57.46, 0.68], [58.5, 0.68], [58.82, 0.35], [58.82, 0]], z0: 50, z: 70, colour: 'upper', receives: true },
    // The armoured command centre: its oval house to 57 feet, its 6-metre rangefinder's drum on it to 66, on the
    // forward superstructure's steel roof, pointed ahead, at 54 feet.
    { kind: 'block', half: [[61.4, 0], [61.4, 2.6], [64.0, 2.6], [64.97, 1.0], [64.97, 0]], z0: 22, z: 54, colour: 'steel', receives: true },
    { kind: 'block', oval: [59.4, 64.3, -1.34, 1.34], z0: 50, z: 57, colour: 'upper', receives: true },
    { kind: 'block', circle: [60.1, 0, 0.55], z0: 57, z: 65.9, colour: 'upperLight' },
    // The cutters in their davits abreast the bridge.
    { kind: 'block', poly: [[61.3, -4.1], [61.5, -4.55], [64.4, -5.75], [64.55, -5.35]], z0: 26, z: 30, colour: 'boat', mirror: true },
    // Twin 3.7 cm a side abreast Bruno, and single 2 cm forward of them.
    twin(65.0, 65.6, -3.75, -3.25, 0, [-3.6, -3.4], 66.2, 25),
    ...single(66.5, -2.7, 22),

    // Bruno, superfiring, its roof 48 feet up, with its rangefinder's hoods; Anton on the forecastle, its roof 37
    // feet up, with the hoods it had until later in 1942.
    turret(70.75, 0, HOUSE, 74.64, 22.5, 37, 47.9, 41.3),
    hoods(66.8, 67.7, 47.9),
    turret(78.0, 0, HOUSE_A, 81.95, 22.5, 26, 37.2, 30.6),
    hoods(74.0, 74.9, 37.2, ANTON_RANGEFINDER),

    // On the forecastle: the breakwater, the capstans and the cables from them to the hawse pipes.
    { kind: 'block', poly: [[82.4, -4.0], [82.6, -4.0], [84.4, -0.05], [84.4, 0.05], [84.2, 0.05], [82.4, -3.9]], z0: 22, z: 25, colour: 'steel' },
    { kind: 'block', poly: [[82.4, 4.0], [82.6, 4.0], [84.4, 0.05], [84.4, -0.05], [84.2, -0.05], [82.4, 3.9]], z0: 22, z: 25, colour: 'steel' },
    { kind: 'block', circle: [84.65, -1.2, 0.5], z0: 22, z: 24, colour: 'steel', mirror: true },
    { kind: 'chain', on: 'upper', points: [[91, -1.35], [94.4, -1.47]] },
    { kind: 'chain', on: 'upper', points: [[91, 1.38], [94.4, 1.5]] },
    { kind: 'chain', on: 'upper', points: [[85.2, -1.22], [91, -1.35]] },
    { kind: 'chain', on: 'upper', points: [[85.2, 1.25], [91, 1.38]] },
  ],
  leftOut: [
    {
      what: "the five quadruple 2 cm (2-cm Flak 38 Vierling) the drawing's notes name: two on the after superstructure's tubs abreast the hangar, one on the hangar's forward end, and one on each forward 15 cm turret, with the round platforms on the turrets' roofs",
      at: [37, 60, -5, 5],
      source:
        'fitted after February 1942: the class had ten single 2 cm then (Wikipedia, "German battleship Scharnhorst", "initially ten 2 cm"; the class\'s data), and Alexpl\'s Gneisenau as of February 1942 (Wikimedia Commons, "Gneisenau1942.png") draws none there',
    },
    { what: 'the round ventilators, bollards, fairleads, hatches and skylights about her decks, and the stern capstan', at: [0, 100, -6.5, 6.5], source: 'too small to draw at any scale the chart shows her' },
    { what: "the target sights and small gear on the bridge's platforms, the ladders, and the booms and davits at the deck's edge", at: [50, 66, -6, 6], source: 'too small to draw at any scale the chart shows her' },
    { what: 'her rigging and aerials, and the FuMB 4 aerials on the rangefinders, drawn in the side view', at: [30, 60, -1, 1], source: 'too fine to draw at any scale the chart shows her' },
    { what: 'the life rafts along the hangar, drawn in the side view', at: [36, 45, -1.7, 1.7], source: 'too small to draw at any scale the chart shows her' },
  ],
}
