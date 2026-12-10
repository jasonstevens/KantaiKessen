import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Tachibana class as of January 1945, from SnowCloudInSummer's drawing of Tachibana on Wikimedia Commons
 * (CC BY-SA 3.0; `art/plans/README.md`), a plan and side view in flat colours outlined in black, at four pixels to the
 * metre, drawn as his drawing of her sister Take (`matsu.ts`) is. Her layout is the Matsu class's, and every station
 * of this record was read off this drawing's own pixels, which `scripts/tracePlan.ts` fits to the record's hundred
 * units (her centre line midway between her sides): her simpler hull with its straight-lined stern, twelve single
 * 25 mm guns where Take had eight, and the radars on both masts. Heights from its side view, at 9.7 pixels to the
 * foot of its eightfold enlargement above the waterline it draws. Her brown linoleum decks are drawn as planking.
 * What it shows that the record leaves out is listed (`leftOut`).
 */

/** A triple 25 mm mount: a dark body with its three barrels side by side, trained `dir` (0 ahead, 180 astern). */
function triple(x: number, y: number, dir: 0 | 180, z: number): Part {
  const edge = x + (dir === 0 ? 0.45 : -0.45)
  return { kind: 'mount', rect: [x - 0.45, x + 0.45, y - 0.5, y + 0.5], dir, barrels: [[edge, y - 0.25], [edge, y], [edge, y + 0.25]], length: 0.8, z }
}

/** A single 25 mm gun at the deck's edge, trained out over the side. */
function single(x: number, y: number, z: number): Part {
  return { kind: 'gun', x, y, r: 0.25, dir: Math.sign(y) * 90, length: 0.6, z }
}

/** An octagon from x to x and y to y, its corners cut by `c`. */
function octagon(x0: number, x1: number, y0: number, y1: number, c: number): Point[] {
  return [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]]
}

export const tachibana: ShipRecord = {
  name: 'Tachibana class',
  asOf: 'January 1945',
  planLengthFt: 328,
  // Her hull as the drawing draws it: built of straight runs, its stern square and her beam of 30.5 feet amidships.
  hull: [[0, 0], [0.05, 1.6], [0.5, 2.2], [1, 2.38], [2, 2.64], [4, 2.89], [7, 3.39], [10, 3.64], [14, 3.89], [20, 4.14], [26, 4.64], [60, 4.64], [64, 4.39], [68, 4.14], [72, 4.14], [76, 3.89], [80, 3.89], [84, 3.39], [88, 2.89], [92, 2.64], [95, 2.13], [97, 1.88], [99, 1.38], [99.7, 1.13], [100, 0]],
  hullZ: 7.4,
  parts: [
    // The upper deck from the stern to the forecastle's break, and the brown linoleum on it from the depth charge
    // racks to the after deckhouse's end.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 4, z: 7.4, hull: { from: 0, to: 69, inset: 0.05 } },
    { kind: 'deck', id: 'lino', surface: 'planking', z0: 4, z: 7.45, hull: { from: 8.3, to: 29.5, inset: 0.35 } },
    // The forecastle, a deck higher, and its linoleum between the bridge and the forward gun.
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 7.4, z: 13.1, hull: { from: 68.8, to: 100, inset: 0.05 } },
    { kind: 'deck', id: 'forecastleLino', surface: 'planking', z0: 7.4, z: 13.15, hull: { from: 73.3, to: 80.6, inset: 0.4 } },
    // The depth charge rails along her quarterdeck, and the racks and throwers at their forward ends.
    { kind: 'track', on: 'upper', from: 1.5, to: 12.8, y: -2.65 },
    { kind: 'track', on: 'upper', from: 1.5, to: 12.8, y: 2.65 },
    { kind: 'block', rect: [8.5, 9.7, -1.3, 1.4], z0: 7.4, z: 11, colour: 'upper', receives: true },
    { kind: 'block', rect: [11.3, 12.5, -1.3, 1.4], z0: 7.4, z: 11, colour: 'upper', receives: true },
    { kind: 'block', rect: [7.5, 8.1, -0.8, 0.8], z0: 7.4, z: 9.5, colour: 'upper' },
    { kind: 'block', rect: [10.4, 11.0, -0.8, 0.8], z0: 7.4, z: 9.5, colour: 'upper' },
    { kind: 'hatch', on: 'upper', rect: [5.6, 6.4, -0.4, 0.4] },
    // The after 12.7 cm twin mount on its light octagonal platform, trained astern.
    { kind: 'block', poly: octagon(15.0, 20.0, -2.4, 2.4, 0.75), z0: 7.4, z: 10.7, colour: 'upperLight', receives: true },
    { kind: 'block', oval: [16.2, 19.0, -1.3, 1.3], z0: 10.7, z: 17.3, colour: 'upper', receives: true },
    { kind: 'mount', rect: [16.2, 17.0, -0.8, 0.8], dir: 180, barrels: [[16.2, -0.3], [16.2, 0.3]], length: 2.4, z: 14 },
    // Two small round fittings abaft and forward of it.
    { kind: 'block', circle: [21.8, 0, 0.7], z0: 7.4, z: 10.7, colour: 'steel', receives: true },
    { kind: 'block', circle: [14.4, 2.3, 0.35], z0: 7.4, z: 9.5, colour: 'steel' },
    // The after deckhouse, with a triple 25 mm mount on its octagonal platform trained astern, and the after mast.
    { kind: 'block', rect: [23.3, 33.5, -1.9, 1.9], z0: 7.4, z: 12.3, colour: 'upper', receives: true },
    { kind: 'block', poly: octagon(25.7, 30.8, -1.85, 1.85, 0.6), z0: 12.3, z: 14.8, colour: 'steel', receives: true },
    triple(27.7, 0, 180, 17),
    { kind: 'block', circle: [32.8, 0, 0.45], z0: 12.3, z: 14.5, colour: 'upperLight' },
    { kind: 'mast', x: 32.2, y: 0, legs: [], z: 39.4, platform: 0.2, platformZ: 30 },
    // The Type 13 radar's ladder aerial on the after mast.
    { kind: 'block', rect: [32.6, 33.9, -0.15, 0.15], z0: 24, z: 37, colour: 'upper' },
    single(30.5, -3.9, 10),
    single(30.3, 3.6, 10),
    // Her boats either side of the after funnel.
    { kind: 'block', oval: [33.2, 42.0, -4.1, -2.3], z0: 8, z: 11, colour: 'boat' },
    { kind: 'block', oval: [33.2, 42.0, 2.1, 3.9], z0: 8, z: 11, colour: 'boat' },
    // The after funnel on its casing, its cap black.
    { kind: 'block', rect: [35.5, 42.5, -1.3, 1.3], z0: 7.4, z: 11.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [36.3, 38.6, -0.95, 0.6], z0: 11.5, z: 13, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [38.8, 41.0, -1.0, 1.0], z: 27.1, blackTop: true },
    // A platform across her abaft the torpedo tubes, with a triple 25 mm mount a side; singles at the deck's edge.
    { kind: 'block', poly: octagon(43.0, 47.8, -4.2, 4.2, 0.8), z0: 7.4, z: 14.8, colour: 'steel', receives: true },
    triple(45.5, -3.15, 0, 17),
    triple(45.5, 3.15, 0, 17),
    single(48.3, -3.9, 10),
    single(48.3, 3.6, 10),
    // The quadruple 61 cm torpedo tubes on their round base, trained ahead.
    { kind: 'block', circle: [50.9, 0, 2.15], z0: 7.4, z: 9, colour: 'steel', receives: true },
    { kind: 'mount', rect: [49.2, 53.1, -1.3, 1.3], dir: 0, barrels: [[53.1, -0.9], [53.1, -0.3], [53.1, 0.3], [53.1, 0.9]], length: 2.6, z: 15 },
    // Floats a side abreast the forward funnel.
    { kind: 'block', oval: [56.4, 59.6, -4.4, -3.1], z0: 8, z: 10, colour: 'boat' },
    { kind: 'block', oval: [56.4, 59.6, 3.1, 4.4], z0: 8, z: 10, colour: 'boat' },
    // The forward funnel on its casing, its cap black.
    { kind: 'block', rect: [55.8, 60.6, -1.3, 1.3], z0: 7.4, z: 9.9, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [57.2, 59.3, -1.0, 1.0], z: 28.8, blackTop: true },
    // The bridge: its house on the upper deck abaft the forecastle's break, the platform with a single a side, the
    // tiers above, the compass platform on top, and the tripod mast at its after end.
    { kind: 'block', rect: [61.2, 66.0, -2.4, 2.4], z0: 7.4, z: 13.1, colour: 'upper', receives: true },
    { kind: 'block', rect: [63.0, 72.5, -3.1, 3.1], z0: 13.1, z: 21.4, colour: 'upper', receives: true },
    single(64.7, -3.4, 23),
    single(64.8, 3.4, 23),
    single(70.2, -3.4, 23),
    single(70.4, 3.3, 23),
    { kind: 'block', rect: [66.0, 72.0, -2.2, 2.2], z0: 21.4, z: 27, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [67.0, 71.5, -1.7, 1.7], z0: 27, z: 31, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [68.5, 0, 0.6], z0: 31, z: 35, colour: 'upperLight' },
    { kind: 'mast', x: 63.4, y: 0, legs: [[62.2, -0.9], [62.2, 0.9]], z: 58.3, platform: 0.4, platformZ: 47 },
    // The Type 22 radar's horns on the foremast's platform.
    { kind: 'block', rect: [63.6, 64.4, -0.5, 0.5], z0: 34.5, z: 41, colour: 'upper' },
    // Before the bridge, a triple 25 mm mount on its own octagonal platform.
    { kind: 'block', poly: octagon(72.7, 76.3, -1.6, 1.6, 0.5), z0: 13.1, z: 20.5, colour: 'steel', receives: true },
    triple(74.6, 0, 0, 22),
    // Two more singles at the forecastle's edge abaft the forward gun, and two on the quarterdeck.
    single(79.3, -2.2, 15),
    single(79.3, 2.2, 15),
    { kind: 'gun', x: 6.1, y: -0.45, r: 0.25, dir: 180, length: 0.6, z: 10 },
    single(9.4, 2.4, 10),
    // The forward 12.7 cm gun, single and shielded, in the light ring of its bulwark, trained ahead.
    { kind: 'block', poly: octagon(80.1, 87.3, -3.3, 3.2, 1.1), z0: 13.1, z: 15.6, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [81.0, 84.8, -1.8, 1.8], z0: 15.6, z: 26.3, colour: 'upper', receives: true },
    { kind: 'gun', x: 84.8, y: 0, r: 0.15, dir: 0, length: 3.3, z: 21.6 },
    // The anchor gear on the forecastle.
    { kind: 'block', rect: [88.6, 91.8, -0.6, 0.6], z0: 13.1, z: 15, colour: 'upper' },
    { kind: 'block', rect: [93.8, 95.2, -0.7, 0.7], z0: 13.1, z: 15, colour: 'upper' },
  ],
  leftOut: [
    { what: 'the wireless aerials between her masts', at: [31, 64, -0.5, 0.5], source: 'too fine to draw at any scale the chart shows her' },
  ],
}
