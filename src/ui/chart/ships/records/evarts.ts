import type { Part, ShipRecord } from '../record.ts'

/**
 * The Evarts class of destroyer escort (the short hull, 289 feet), from the Bureau of Ships' camouflage design
 * Measure 3- Design 22D for the "DE 5-50 class", port sheet (US Navy photo 80-G-105508, public domain;
 * `art/plans/README.md`): a line plan of her decks with its centre line, and a side view under the dazzle's patches
 * ruled in feet along her waterline, the plan about 1,090 pixels long on the sheet, enlarged fourfold. A first
 * tracing: her hull is the plan's outline measured station by station off the plan (its starboard bow is printed too
 * faint for the tracer to close it), the mean of her two sides; her houses, bridge, funnel, guns and gun tubs are read
 * off the plan over a grid of hundredths of her length, as simple shapes, and their heights off the side view (about
 * 3.8 pixels to the foot on the sheet). Three 3-inch/50 open mounts (two forward, one aft), no torpedo tubes, the
 * 40 mm (at first 1.1-inch) tub superfiring over the after gun, the searchlight platform with its 20 mm tubs, the
 * diesel plant's short stack, and the low bridge. The 20 mm guns themselves, the boats, the depth charge racks and
 * throwers and the rails along the centre line are left out.
 */

/** A 3-inch/50 open mount, its shield round its trunnions, trained as drawn. */
function threeInch(x: number, dir: 0 | 180, z: number): Part {
  return { kind: 'gun', x, y: 0, r: 0.8, dir, length: 3.9, z }
}

export const evarts: ShipRecord = {
  name: 'Evarts class',
  asOf: 'as in the camouflage design of 1943',
  planLengthFt: 289,
  hull: [[0, 0], [0.25, 1.7], [0.6, 2.5], [1, 2.96], [2, 3.7], [3, 4.02], [5, 4.43], [7, 4.75], [10, 5.12], [14, 5.44], [18, 5.71], [22, 5.85], [26, 6.03], [30, 6.21], [34, 6.31], [40, 6.36], [46, 6.36], [52, 6.27], [56, 6.22], [60, 6.03], [64, 5.89], [68, 5.67], [72, 5.53], [76, 5.21], [80, 4.79], [84, 4.43], [88, 3.83], [91, 3.38], [94, 2.83], [96, 2.33], [98, 1.73], [99, 1.14], [100, 0]],
  hullZ: 5,
  parts: [
    // Her main deck, flush from end to end, rising with her sheer to about 19 feet at the stem.
    { kind: 'deck', id: 'main', surface: 'steel', z0: 5, z: 10.5, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 10.5, z: 15, hull: { from: 80, to: 100, inset: 0.1 } },
    // The after deckhouse, with the after 3-inch gun on it trained aft and the 40 mm tub superfiring over it.
    { kind: 'block', rect: [17.4, 33.3, -2.7, 2.7], z0: 10.5, z: 17, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'tub', x: 20.8, y: 0, r: 2.2, z0: 17, z: 18.5 },
    threeInch(20.8, 180, 21),
    { kind: 'tub', x: 32.05, y: 0, r: 2.9, z0: 17, z: 25.7 },
    { kind: 'mount', rect: [31.4, 32.7, -0.8, 0.8], dir: 180, barrels: [[31.4, -0.3], [31.4, 0.3]], length: 1.8, z: 27 },
    // The searchlight platform athwart her, its 20 mm tubs at either end, P and S.
    { kind: 'block', rect: [38.6, 40.6, -1.2, 1.2], z0: 10.5, z: 24, colour: 'upper' },
    { kind: 'searchlight', x: 39.9, y: 0, r: 0.7, z: 27 },
    { kind: 'tub', x: 39.6, y: 3.8, r: 1.5, z0: 17, z: 21, mirror: true },
    // The midship deckhouse, its 20 mm tubs abreast it, P and S, and the stack.
    { kind: 'block', rect: [45, 62.8, -3.6, 3.6], z0: 10.5, z: 19, colour: 'upper', id: 'house', receives: true },
    { kind: 'tub', x: 47, y: 3.7, r: 1.6, z0: 15, z: 21, mirror: true },
    { kind: 'funnel', capsule: [51.4, 54.8, -1.1, 1.1], z: 37 },
    // The pole foremast with its yard.
    { kind: 'mast', x: 59, y: 0, legs: [], z: 90, platform: 0.3, platformZ: 44 },
    // The bridge: the 01 level with its round front, the navigating bridge with its wings, the pilot house and the
    // flying bridge over it.
    { kind: 'block', half: [[62.8, 0], [62.8, 4.3], [69.5, 4.3], [71.6, 2.1], [73, 1.7], [74.2, 0]], z0: 10.5, z: 24, colour: 'upper', id: 'bridge1', receives: true },
    { kind: 'block', half: [[61.7, 0], [61.7, 5.9], [62.8, 5.9], [62.8, 4.3], [69.5, 4.3], [70.5, 3.0], [70.5, 0]], z0: 24, z: 31, colour: 'upper', id: 'bridge2', receives: true },
    { kind: 'block', rect: [63.4, 69, -2.6, 2.6], z0: 31, z: 37, colour: 'upper', id: 'pilotHouse', receives: true },
    { kind: 'block', rect: [66, 70.5, -1.8, 1.8], z0: 37, z: 41, colour: 'upperLight' },
    // The second gun on its raised platform forward of the bridge.
    { kind: 'block', half: [[75, 0], [75, 3.6], [76.5, 3.6], [81.3, 0.9], [81.3, 0]], z0: 10.5, z: 22.5, colour: 'upper', id: 'gun2Platform', receives: true },
    threeInch(78, 0, 24),
    // The first gun on the forecastle, in its splinter shield open aft.
    { kind: 'block', poly: [[81.5, -2.9], [86.6, -2.9], [88.6, -1.8], [89.3, 0], [88.6, 1.8], [86.6, 2.9], [81.5, 2.9], [81.5, 2.6], [86.4, 2.6], [88.3, 1.6], [88.9, 0], [88.3, -1.6], [86.4, -2.6], [81.5, -2.6]], z0: 15.5, z: 19, colour: 'steel' },
    threeInch(85.5, 0, 19.5),
  ],
}
