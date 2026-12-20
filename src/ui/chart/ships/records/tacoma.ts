import type { Part, ShipRecord } from '../record.ts'

/**
 * The Tacoma class of patrol frigate, from Pocatello's (PF-9) booklet of general plans (Bureau of Ships plan
 * PF9-S0107-85006, Kaiser's Richmond yard, 1944; `art/plans/README.md`), its blueprints at 1/8 inch to the foot: the
 * forecastle deck plate (6) for her plan forward of the 40 mm sponsons and over the after deckhouse, the upper deck
 * plate (7) for her quarterdeck aft, the superstructure and bridge deck plate (5) for the levels above, and the
 * outboard profile (3) for her heights, the waterline her designed mean draught of 12 feet 6 inches, checked against
 * the booklet's table of heights above the designed waterline (plate 2).
 *
 * A first tracing: her hull is the plan's own outline by `scripts/tracePlan.ts`, the few stations where the tracer's
 * line broke on a leader line or a faint stretch of the blueprint dropped, the rest smoothed. Her houses, bridge,
 * funnel, guns, tubs and boat are read off the plates over a grid of hundredths of her length, as simple shapes:
 * plate 5 is drawn apart from the hull and was laid on it by the mast and the superfiring gun (which the profile
 * places), so the bridge's levels may sit up to a hundredth of her length out. Three 3-inch/50 open mounts (one in
 * the bulwark on the forecastle behind its breakwater, one superfiring in its bulwark on the superstructure deck,
 * one aft on the after deckhouse), the twin 40 mm in their sponsons at the break of the forecastle with their
 * director, the 20 mm tubs abreast the funnel, on the superstructure deck and on the bridge wings, and the 20 mm
 * bandstand on the quarterdeck. The Hedgehog, K-guns and their racks, depth charge racks, life rafts, floater nets,
 * ventilators, lockers, the 20 mm guns themselves and the 26-foot whaleboat's davits are left out but for the
 * Hedgehog's bed, the racks and the boat.
 */

/** A 3-inch/50 open mount, trained as drawn. */
function threeInch(x: number, dir: 0 | 180, z: number): Part {
  return { kind: 'gun', x, y: 0, r: 0.8, dir, length: 3.9, z }
}

export const tacoma: ShipRecord = {
  name: 'Tacoma class',
  asOf: 'as in the booklet of general plans of 1944 (Pocatello)',
  planLengthFt: 304,
  hull: [[0, 0], [0.15, 2.4], [0.6, 3.7], [1.5, 4.0], [2.25, 4.15], [3, 4.46], [3.25, 4.57], [5, 4.79], [9, 5.17], [11.25, 5.3], [14.5, 5.55], [15.75, 5.62], [17.25, 5.7], [20, 5.82], [21, 5.83], [22.25, 5.91], [23.75, 5.96], [25.75, 6.02], [26.75, 6.06], [28, 6.16], [29.25, 6.27], [31, 6.27], [34.5, 6.27], [36.5, 6.3], [39.5, 6.32], [41.5, 6.3], [43.5, 6.34], [44.5, 6.32], [46, 6.32], [47, 6.32], [51.25, 6.32], [52.5, 6.34], [54, 6.29], [55, 6.32], [57, 6.3], [58, 6.3], [59.25, 6.3], [63.25, 6.25], [64.75, 6.25], [65.75, 6.25], [67, 6.26], [68.25, 6.25], [70, 6.11], [72.25, 6.04], [73.25, 6.04], [75.5, 6], [77.25, 5.91], [78.5, 5.79], [81.75, 5.62], [84.5, 5.46], [87.5, 5.09], [89.25, 4.8], [91.5, 4.37], [93, 3.94], [94.5, 3.45], [95, 3.25], [96.5, 2.57], [97, 2.28], [98, 1.74], [99.5, 0.59], [100, 0]],
  hullZ: 5,
  parts: [
    // The quarterdeck (her upper deck aft of the forecastle), about 8 feet above the water, and the long forecastle
    // deck from the break at the 40 mm sponsons to the stem, rising with her sheer to about 17 feet at the bow.
    { kind: 'deck', id: 'quarterdeck', surface: 'steel', z0: 5, z: 8.5, hull: { from: 0, to: 33, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8.5, z: 15, hull: { from: 32.6, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 15, z: 17, hull: { from: 90, to: 100, inset: 0.1 } },
    // The depth charge racks over the stern, P and S.
    { kind: 'block', rect: [0.3, 6.4, 1.0, 1.9], z0: 8.5, z: 11, colour: 'steel', mirror: true },
    // The 20 mm bandstand on the quarterdeck, round aft.
    { kind: 'block', id: 'bandstand', half: [[10.9, 0], [11.3, 1.2], [12.5, 1.7], [14, 2.3], [15.5, 2.95], [16.7, 3.0], [17.8, 2.4], [18.3, 2.2], [18.3, 0]], z0: 8.5, z: 15.5, colour: 'upper', receives: true },
    // The after deckhouse at the forecastle deck's height, round aft, with the after 3-inch gun on its platform,
    // trained aft.
    { kind: 'block', id: 'afterHouse', half: [[18.3, 0], [18.3, 2.2], [21.4, 2.45], [22.2, 3.1], [23.3, 3.75], [24.5, 3.9], [32.6, 3.9], [32.6, 0]], z0: 8.5, z: 16, colour: 'upper', receives: true },
    { kind: 'block', id: 'gun3Platform', half: [[21.8, 0], [21.9, 1.0], [22.4, 2.0], [23.2, 2.65], [24.75, 2.95], [26.2, 2.65], [26.6, 2.2], [28.2, 2.2], [28.2, 0]], z0: 16, z: 20, colour: 'steel', receives: true },
    threeInch(24.75, 180, 21.5),
    // The twin 40 mm in their sponsons at the break of the forecastle, P and S, trained aft, and their director.
    { kind: 'tub', x: 35.2, y: 3.6, r: 2.5, z0: 15, z: 19.5, mirror: true },
    { kind: 'mount', rect: [34.6, 35.8, 2.95, 4.25], dir: 180, barrels: [[34.6, 3.3], [34.6, 3.9]], length: 1.8, z: 20.5, mirror: true },
    { kind: 'tub', x: 39.1, y: 2.75, r: 0.85, z0: 15, z: 21 },
    // The 20 mm tubs abreast the funnel, P and S, on their platform.
    { kind: 'tub', x: 44.7, y: -4.4, r: 1.6, z0: 15, z: 18.3 },
    { kind: 'tub', x: 44.1, y: 5.1, r: 1.5, z0: 15, z: 18.3 },
    // The funnel, round, and the motor whaleboat on the starboard side abreast it.
    { kind: 'funnel', oval: [50.67, 53.57, -1.45, 1.45], z: 37 },
    { kind: 'block', oval: [46, 54.3, 3.6, 6], z0: 15.5, z: 19, colour: 'boat' },
    // The forecastle deckhouse, its after corners cut, its top the superstructure deck; the superstructure deck's
    // wings abreast the pilot house, its 20 mm tubs, P and S, and its nose over the forecastle.
    { kind: 'block', id: 'house', half: [[54.1, 0], [54.1, 2.0], [56.1, 3.25], [81.4, 3.25], [81.4, 0]], z0: 15, z: 21.7, colour: 'upper', receives: true },
    { kind: 'block', half: [[63.3, 0], [63.3, 4.1], [70.5, 4.1], [70.5, 0]], z0: 20.7, z: 21.7, colour: 'steel', receives: true },
    { kind: 'tub', x: 66.85, y: 4.1, r: 1.65, z0: 21.7, z: 25, mirror: true },
    { kind: 'block', half: [[80.4, 0], [80.4, 3.3], [83.3, 0.95], [83.3, 0]], z0: 20.7, z: 21.7, colour: 'steel', receives: true },
    // The superfiring 3-inch gun in its bulwark on the superstructure deck.
    { kind: 'tub', x: 76.9, y: 0, r: 2.6, z0: 21.7, z: 25.7 },
    threeInch(76.9, 0, 26.5),
    // The flag commander's quarters at the after end of the superstructure deck, its top at the bridge deck's height.
    { kind: 'block', id: 'flagQuarters', half: [[54.1, 0], [54.1, 2.1], [55.9, 3.3], [57.6, 3.3], [57.6, 0]], z0: 21.7, z: 28, colour: 'upper', receives: true },
    // The pilot house, chart room and clipping room, the bridge deck over them, its 20 mm tubs on the wings, P and S.
    { kind: 'block', id: 'pilotHouse', half: [[59.6, 0], [59.6, 2.1], [71.6, 2.1], [72.65, 0.7], [72.65, 0]], z0: 21.7, z: 27, colour: 'upper', receives: true },
    { kind: 'tub', x: 62, y: 4.2, r: 1.8, z0: 26, z: 31, mirror: true },
    // On the bridge deck, the radar room and Asdic hut, and on their roof the Mark 52 director's platform with the
    // director and the 24-inch searchlight over it.
    { kind: 'block', id: 'radarRoom', rect: [60.7, 65.2, -1.5, 1.5], z0: 27, z: 35.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [60.7, 62.6, -1.5, 1.5], z0: 35.5, z: 37.5, colour: 'steel', receives: true },
    { kind: 'tub', x: 61.3, y: 0, r: 1, z0: 37.5, z: 41 },
    { kind: 'searchlight', x: 61.3, y: 0, r: 0.5, z: 44 },
    // The pole foremast with the SA radar at its head.
    { kind: 'mast', x: 59.3, y: 0, legs: [], z: 88, platform: 0.3, platformZ: 66.7 },
    // The Hedgehog's bed, the forward 3-inch gun on the forecastle behind its breakwater, and the windlass.
    { kind: 'block', rect: [82, 84.6, -1.05, 1.05], z0: 15, z: 16.5, colour: 'steel' },
    { kind: 'block', poly: [[83.3, -3.3], [86.3, -3.05], [88.65, -2.3], [89.6, -1.15], [89.95, 0], [89.6, 1.15], [88.65, 2.3], [86.3, 3.05], [83.3, 3.3], [83.3, 3.0], [86.2, 2.75], [88.4, 2.1], [89.3, 1.05], [89.65, 0], [89.3, -1.05], [88.4, -2.1], [86.2, -2.75], [83.3, -3.0]], z0: 15, z: 19, colour: 'steel' },
    threeInch(87.3, 0, 19),
    { kind: 'block', rect: [90.4, 92.2, -1.3, 1.3], z0: 15.5, z: 17.5, colour: 'steel' },
  ],
}
