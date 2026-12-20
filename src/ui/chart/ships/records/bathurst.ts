import type { Part, ShipRecord } from '../record.ts'

/**
 * The Bathurst class of corvette (Australian minesweeper), from HMAS Goulburn's general arrangement as fitted
 * (Poole & Steel's set, stamped 21 April 1941, with her anti-aircraft fit of April 1944 added in red), National
 * Archives of Australia MP551/1, 157/D1 and 157/D2, public domain, from the Internet Archive's copy
 * (`art/plans/README.md`): the upper deck plan (157/D2) for her hull, with the forecastle deck plan (157/D1, and the
 * after house that carries it aft) laid over it inside her deck edge, the two in register by her bow and the boiler
 * uptake at frame 45, which both sheets draw (157/D1 is scanned 8 per cent larger); the bridge's own plan (on 157/D1)
 * read beside them by the foremast; the profile on 157/D1 at the plan's scale, on her designed waterline.
 *
 * A first tracing: her hull is the tracer's outline of her deck edge, which was measured off the upper deck plan
 * station by station and drawn over (its line is crossed by the frames and fittings drawn to it). The forecastle,
 * the after house, the bridge's levels, the funnel, the 4-inch gun, the 20 mm guns, the searchlight, the boats and
 * the minesweeping winch and floats are read off the plans over a grid of hundredths of her length, as simple shapes,
 * their heights off the profile by hand (about 12.8 pixels to the foot). Her fit is the sheet's of 1944: the single
 * 4-inch on the forecastle, a 20 mm on each wing of the bridge (where the sheet first drew .303 Lewis guns) and one on
 * the after house's gun ring (built for a 2-pounder). The class was built to three bridge designs; Goulburn's, the
 * first, is drawn for all of them.
 */

/** A single 20 mm gun in its tub, trained as drawn. */
function oerlikon(x: number, y: number, deck: number, dir: number, mirror: boolean): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.9, z0: deck, z: deck + 3.5, mirror },
    { kind: 'gun', x, y, r: 0.2, dir, length: 1.5, z: deck + 4.5, mirror },
  ]
}

/** Her upper deck aft, the forecastle deck amidships and at the bow, and the after house's top, feet above the waterline. */
const UPPER = 9
const FORECASTLE = 14
const BOW = 16
const HOUSE = 16.5
/** The top of the house under the bridge, and the bridge platform. */
const LOWER_BRIDGE = 20
const BRIDGE = 25.5

export const bathurst: ShipRecord = {
  name: 'Bathurst class',
  asOf: 'Goulburn as fitted, with her anti-aircraft fit of April 1944',
  planLengthFt: 186,
  // Her deck edge, the starboard side, from the tracer's outline: the transom, the bow.
  hull: [
    [0, 2.32], [0.25, 3.5], [1, 4.12], [3, 4.99], [5.75, 5.84], [7.75, 6.37], [10, 6.88], [12.5, 7.34], [16, 7.81],
    [19.75, 8.09], [22, 8.27], [25.5, 8.39], [31.5, 8.47], [40, 8.52], [50, 8.52], [61.75, 8.54], [63.75, 8.45],
    [68.25, 8.37], [70.75, 8.16], [73, 7.89], [75, 7.72], [77.5, 7.36], [79, 7.13], [81.75, 6.5], [83.25, 6.19],
    [85.75, 5.47], [87.5, 4.99], [91.5, 3.64], [93.5, 2.86], [96, 1.82], [97.75, 1.23], [99.25, 0.64], [100, 0],
  ],
  hullZ: 8,
  parts: [
    // The upper deck aft, and the forecastle deck from frame 52 to the stem, rising to the bow.
    { kind: 'deck', id: 'quarterdeck', surface: 'steel', z0: 7, z: UPPER, hull: { from: 0.1, to: 42.6, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 7, z: FORECASTLE, hull: { from: 42.5, to: 80, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 7, z: BOW, hull: { from: 79.9, to: 99.9, inset: 0.1 } },
    // The minesweeping gear on the quarterdeck: the Oropesa floats, P and S, and the winch.
    { kind: 'block', oval: [5.0, 12.8, 3.8, 5.6], z0: UPPER, z: UPPER + 2.5, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [17.3, 20.6, -2.9, 2.9], z0: UPPER, z: UPPER + 4, colour: 'steel' },
    // The after house, carrying the forecastle deck's level aft over the engine room, its 20 mm on the gun ring
    // built for a 2-pounder, trained aft.
    { kind: 'block', rect: [23.4, 42.6, -3.4, 3.4], z0: UPPER, z: HOUSE, colour: 'upper', id: 'afterHouse', receives: true },
    ...oerlikon(28.2, 0, HOUSE, 180, false),
    // The mainmast, a pole on the after house.
    { kind: 'mast', x: 33.3, y: 0, legs: [], z: 38.5, platform: 0.2, platformZ: 30 },
    // The searchlight platform at the forecastle's after end.
    { kind: 'block', rect: [42.4, 44.4, -1.6, 1.6], z0: FORECASTLE, z: 19.6, colour: 'upper' },
    { kind: 'searchlight', x: 43.4, y: 0, r: 0.7, z: 22.5 },
    // The 17-foot 6-inch motor dinghy to port and the 27-foot whaler to starboard, on the forecastle deck.
    { kind: 'block', oval: [45.2, 54.4, -7.6, -4.6], z0: FORECASTLE + 1, z: FORECASTLE + 4.5, colour: 'boat' },
    { kind: 'block', oval: [47.4, 59.0, 4.8, 7.6], z0: FORECASTLE + 1, z: FORECASTLE + 4.5, colour: 'boat' },
    // The funnel.
    { kind: 'funnel', circle: [52.0, 0, 1.9], z: 36 },
    // The bridge: the house on the forecastle under it, the wheelhouse, and the open bridge over them with its
    // platforms abreast the foremast, a 20 mm on each.
    { kind: 'block', rect: [58.4, 66.2, -4.0, 4.0], z0: FORECASTLE, z: LOWER_BRIDGE, colour: 'upper', id: 'bridgeHouse', receives: true },
    { kind: 'block', rect: [59.0, 65.4, -3.4, 3.4], z0: LOWER_BRIDGE, z: BRIDGE - 0.5, colour: 'upper', id: 'wheelhouse', receives: true },
    { kind: 'deck', id: 'bridge', surface: 'steel', z0: BRIDGE - 1, z: BRIDGE, half: [[58.2, 0], [58.2, 8.0], [62.3, 8.0], [62.3, 6.5], [65.4, 6.5], [65.4, 0]] },
    ...oerlikon(60.0, 6.6, BRIDGE, 90, true),
    // The foremast, its crow's nest.
    { kind: 'mast', x: 58.3, y: 0, legs: [], z: 55, platform: 0.5, platformZ: 44 },
    // The 4-inch gun on its raised support on the forecastle, its loading tray aft of it.
    { kind: 'tub', x: 77.8, y: 0, r: 1.4, z0: FORECASTLE + 1, z: 17 },
    { kind: 'block', rect: [74.2, 76.3, -0.4, 0.4], z0: 17, z: 19, colour: 'steel' },
    { kind: 'gun', x: 77.8, y: 0, r: 0.9, dir: 0, length: 5.5, z: 19.5 },
    // The anchor cables from the windlass to the hawse pipes.
    { kind: 'chain', on: 'bow', points: [[88.5, -0.6], [94.5, -0.9]] },
    { kind: 'chain', on: 'bow', points: [[88.5, 0.6], [94.5, 0.9]] },
  ],
  leftOut: [
    {
      what: 'the depth charge chutes and throwers, the minesweeping gallows and davits, derricks, skylights, ventilators, bollards and lockers',
      at: [0, 60, -8.5, 8.5],
      source: 'too small to draw at the chart\'s size; the plans draw them',
    },
    {
      what: 'the windlass, the breakwater and the forecastle\'s small fittings',
      at: [80, 98, -6.5, 6.5],
      source: 'too small to draw at the chart\'s size; the plans draw them',
    },
  ],
}
