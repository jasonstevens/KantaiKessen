import type { Part, ShipRecord } from '../record.ts'

/**
 * The Buckley class of destroyer escort (the long hull, 306 feet), from the Bureau of Ships' camouflage design
 * Measure 32 Design 19D for the "DE-51 class", port sheet (US Navy photo 80-G-150623, public domain;
 * `art/plans/README.md`): a line plan of her decks and a side view under the dazzle's patches, the plan about 1,150
 * pixels long on the sheet, enlarged fourfold. A first tracing: her hull is the plan's own outline by
 * `scripts/tracePlan.ts`; her houses, bridge, funnel, guns, torpedo tubes and gun tubs are read off the plan over a
 * grid of hundredths of her length, as simple shapes, and their heights off the side view (about 3.8 pixels to the
 * foot on the sheet). Three 3-inch/50 open mounts (two forward, one aft), the triple 21-inch torpedo tube mount on
 * the after deckhouse, the 40 mm (at first 1.1-inch) tub at the after end of the house with its director forward of
 * it, the turbo-electric plant's single tall stack, and the 20 mm tubs abreast the house and the bridge. The 20 mm
 * guns themselves, the boat's davits, the rails and pipes along the house's centre line and the depth charge
 * throwers are left out. Cannon and Edsall, of the same hull with diesel plants and a lower stack and bridge, are
 * drawn from this record (`records/index.ts`).
 */

/** A 3-inch/50 open mount, its shield round its trunnions, trained as drawn. */
function threeInch(x: number, dir: 0 | 180, z: number, length = 3.7): Part {
  return { kind: 'gun', x, y: 0, r: 0.75, dir, length, z }
}

export const buckley: ShipRecord = {
  name: 'Buckley class',
  asOf: 'as in the camouflage design of 1944',
  planLengthFt: 306,
  hull: [[0, 0], [0.25, 1.62], [0.5, 2.7], [0.75, 2.81], [1.25, 3.36], [1.75, 3.66], [2.25, 3.8], [4.75, 4.26], [6.5, 4.52], [9.25, 4.81], [12, 5.08], [16, 5.39], [18.5, 5.55], [21.25, 5.65], [23.75, 5.75], [26, 5.88], [28.75, 5.9], [30.75, 5.98], [35, 5.99], [37.25, 6.02], [45.75, 6.02], [49.75, 5.93], [56.75, 5.85], [58.75, 5.79], [62, 5.7], [63.5, 5.65], [67.75, 5.47], [70.5, 5.32], [71.75, 5.24], [74.75, 5], [76.75, 4.87], [81, 4.49], [87.75, 3.78], [89.75, 3.51], [93.5, 2.89], [95, 2.57], [96.75, 2.1], [97.5, 1.85], [98.5, 1.41], [99, 1.11], [99.25, 0.91], [99.75, 0.43], [100, 0]],
  hullZ: 5,
  parts: [
    // Her main deck, flush from end to end, rising with her sheer to about 16 feet at the bow.
    { kind: 'deck', id: 'main', surface: 'steel', z0: 5, z: 10.5, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 10.5, z: 16, hull: { from: 82, to: 100, inset: 0.1 } },
    // The depth charge racks over the stern, P and S.
    { kind: 'block', rect: [0.35, 4.6, 2.0, 2.6], z0: 10.5, z: 13, colour: 'steel', mirror: true },
    // The after 3-inch gun on its platform on the quarterdeck, trained aft.
    { kind: 'block', half: [[16.1, 0], [16.1, 1.8], [17, 2.4], [20, 2.4], [22.85, 1.2], [22.85, 0]], z0: 10.5, z: 12, colour: 'steel', id: 'gun3Platform', receives: true },
    threeInch(18.2, 180, 17.5),
    // The after deckhouse, from its rounded after end, which carries the 40 mm tub, forward to the bridge.
    { kind: 'block', half: [[25.3, 0], [25.3, 1.2], [25.9, 2.1], [26.8, 2.6], [61.8, 2.6], [61.8, 0]], z0: 10.5, z: 17.7, colour: 'upper', id: 'house', receives: true },
    { kind: 'tub', x: 27.4, y: 0, r: 2.05, z0: 17.7, z: 21.9 },
    { kind: 'mount', rect: [26.8, 28.0, -0.8, 0.8], dir: 180, barrels: [[26.8, -0.3], [26.8, 0.3]], length: 1.8, z: 23 },
    // The 40 mm director's round house forward of it.
    { kind: 'tub', x: 34.2, y: 0, r: 1.45, z0: 17.7, z: 24.6 },
    // The triple 21-inch torpedo tube mount on the house top, its tubes trained aft.
    { kind: 'block', rect: [38.5, 46.6, -1.0, 0.9], z0: 17.7, z: 20.5, colour: 'steel' },
    // The 20 mm tubs abreast the house, P and S.
    { kind: 'tub', x: 47.9, y: 3.6, r: 1.3, z0: 15.5, z: 19.5, mirror: true },
    // The stack: the turbo-electric plant's single tall funnel.
    { kind: 'funnel', capsule: [52.6, 55.3, -0.75, 0.75], z: 40 },
    // The motor whaleboat, on the port side abreast the stack.
    { kind: 'block', oval: [54.5, 62.2, -5.5, -2.8], z0: 17, z: 22, colour: 'boat' },
    // The bridge: the 01 level carrying the second gun forward, the navigating bridge with its wings, the pilot house
    // and the flying bridge over it.
    { kind: 'block', half: [[61.8, 0], [61.8, 2.7], [63.5, 2.7], [63.5, 3.6], [78.6, 3.6], [82.6, 0.8], [82.6, 0]], z0: 10.5, z: 18.5, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', half: [[63.5, 0], [63.5, 5.3], [64.7, 5.3], [65.8, 4.0], [71.8, 4.0], [74, 2.1], [77.3, 2.1], [77.3, 0]], z0: 18.5, z: 25, colour: 'upper', id: 'bridge2', receives: true },
    { kind: 'block', rect: [64.8, 70.5, -2.5, 2.5], z0: 25, z: 32, colour: 'upper', id: 'pilotHouse', receives: true },
    { kind: 'block', rect: [65, 72.4, -1.8, 1.8], z0: 32, z: 39.5, colour: 'upperLight' },
    { kind: 'tub', x: 69.6, y: 4.6, r: 1.0, z0: 18.5, z: 26, mirror: true },
    threeInch(80.3, 0, 25),
    // The first gun on the forecastle, in its splinter shield open aft.
    { kind: 'block', poly: [[85.5, -2.5], [88.6, -2.5], [89.5, -1.8], [89.8, -0.6], [89.8, 0.6], [89.5, 1.8], [88.6, 2.5], [85.5, 2.5], [85.5, 2.1], [88.4, 2.1], [89.4, 0.6], [89.4, -0.6], [88.4, -2.1], [85.5, -2.1]], z0: 16, z: 20.4, colour: 'steel' },
    threeInch(87, 0, 20.4),
    // The pole foremast, raked, with its yard.
    { kind: 'mast', x: 61, y: 0, legs: [], z: 85, platform: 0.3, platformZ: 33 },
  ],
}
