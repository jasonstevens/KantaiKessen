import type { Part, ShipRecord } from '../record.ts'

/** A 20 mm Oerlikon in its tub, on whatever deck or house top is at `z0`, its port twin drawn too. */
function oerlikon(x: number, y: number, z0: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.5, z0, z: z0 + 3, mirror: true },
    { kind: 'gun', x, y, r: 0.22, dir: y > 0 ? 90 : 270, length: 1.2, z: z0 + 4, mirror: true },
  ]
}

/**
 * A cargo boom stowed, lowered from her mast's heel to its crutch over the hatch it works: one on the centre line, or
 * a pair either side of it.
 */
function boom(from: number, to: number, y: number): Part[] {
  const one = (side: number): Part => ({ kind: 'jib', from: [from, side * y * 0.75], to: [to, side * y], z: 20, width: 0.25 })
  return y === 0 ? [one(0)] : [one(1), one(-1)]
}

/**
 * The Liberty ship, the Maritime Commission's EC2-S-C1 design, from its capacity plan (David F. Barry, Oregon
 * Shipbuilding, 1941; `art/plans/README.md`). Her hull is the upper deck plan's own outline by `scripts/tracePlan.ts`;
 * her five hatches, three mast houses and masts, and the midships house's length and first tier's breadth are read off
 * the plan over a grid of hundredths of her length, and the house's upper tiers and funnel from the sheet's inboard
 * profile, which gives their heights too (14.25 pixels of its scan to the foot, by her 427 feet on the waterline). The
 * plan draws neither the upper tiers' breadths nor the boats, which are judged (the boats at the frames the sheet's
 * table gives them).
 *
 * Her guns are the battery the same sheet's table lists, which the plan does not draw: a 5-inch aft, a 3-inch forward
 * and eight 20 mm in tubs, in pairs at frames 40, 83, 101 and 162, as the class carried them in 1943-44. Their
 * platforms and the after deckhouse they stand on are judged from Kallgan's drawing on Wikimedia Commons. Her derricks
 * are drawn stowed, at the lengths the profile writes on them. A first tracing: her winches, ventilators and the
 * sheer of her deck (flat here) are left out.
 */
export const libertyShip: ShipRecord = {
  name: 'Liberty ship',
  asOf: 'as in 1943-44, with the battery her 1941 plan lists',
  planLengthFt: 441.5,
  hull: [[0, 0], [0.5, 0.55], [1, 0.9], [1.5, 1.5], [2, 1.98], [3, 2.56], [4, 3.03], [5, 3.46], [7, 4.14], [10, 4.87], [14, 5.63], [18, 5.97], [23, 6.21], [28, 6.25], [40, 6.24], [50, 6.25], [60, 6.22], [72, 6.22], [80, 6.2], [84, 5.98], [87, 5.71], [90, 5.3], [92.5, 4.8], [95, 3.95], [97, 3.03], [98.5, 2.04], [99.5, 1.08], [100, 0]],
  hullZ: 7,
  parts: [
    // The upper deck, flush from end to end.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 7, z: 10, hull: { from: 0, to: 100, inset: 0.1 } },
    // The five hatches, tarpaulined.
    { kind: 'block', rect: [13.69, 21.3, -2.15, 2.15], z0: 10, z: 13.5, colour: 'deck' },
    { kind: 'block', rect: [28.15, 35.72, -2.15, 2.15], z0: 10, z: 13.5, colour: 'deck' },
    { kind: 'block', rect: [54.4, 59.33, -2.15, 2.15], z0: 10, z: 13.5, colour: 'deck' },
    { kind: 'block', rect: [67.09, 74.7, -2.15, 2.15], z0: 10, z: 13.5, colour: 'deck' },
    { kind: 'block', rect: [83.01, 89.95, -2.15, 2.15], z0: 10, z: 13.5, colour: 'deck' },
    // The three mast houses, their masts, and the derricks stowed over the hatches they work.
    { kind: 'block', rect: [24.08, 25.38, -2.66, 2.66], z0: 10, z: 18, colour: 'upper', receives: true },
    { kind: 'block', rect: [62.18, 63.48, -2.66, 2.66], z0: 10, z: 18, colour: 'upper', receives: true },
    { kind: 'block', rect: [78.66, 79.96, -2.66, 2.66], z0: 10, z: 18, colour: 'upper', receives: true },
    { kind: 'mast', x: 24.73, y: 0, legs: [], z: 80, platform: 0.5, platformZ: 52 },
    { kind: 'mast', x: 62.83, y: 0, legs: [], z: 80, platform: 0.5, platformZ: 52 },
    { kind: 'mast', x: 79.31, y: 0, legs: [], z: 78, platform: 0.5, platformZ: 50 },
    ...boom(24.0, 11.8, 1.3),
    ...boom(25.4, 37.0, 1.3),
    ...boom(25.4, 36.9, 0),
    ...boom(62.2, 54.3, 1.3),
    ...boom(78.7, 66.5, 1.3),
    ...boom(78.7, 67.2, 0),
    ...boom(79.9, 91.5, 1.3),
    // The midships house: its first tier the plan's outline, the boat deck and bridge deck above it from the profile,
    // the funnel over the boiler casing, and the four boats.
    { kind: 'block', rect: [36.55, 53.73, -5.04, 5.04], z0: 10, z: 16, colour: 'upper', id: 'house1', receives: true },
    { kind: 'block', rect: [42.74, 53.73, -3.4, 3.4], z0: 16, z: 22.8, colour: 'upper', id: 'house2', receives: true },
    { kind: 'block', rect: [44.55, 53.73, -3.0, 3.0], z0: 22.8, z: 30, colour: 'upperLight', id: 'bridge', receives: true },
    { kind: 'funnel', capsule: [47.35, 50.07, -1.0, 1.0], z: 48.6 },
    { kind: 'block', capsule: [47.0, 52.4, 3.65, 5.35], z0: 16, z: 20, colour: 'boat', mirror: true },
    { kind: 'block', capsule: [37.9, 43.3, 3.65, 5.35], z0: 16, z: 20, colour: 'boat', mirror: true },
    // The after deckhouse, and the 5-inch gun's platform abaft it.
    { kind: 'block', rect: [7.5, 11.5, -3.0, 3.0], z0: 10, z: 18.5, colour: 'upper', receives: true },
    { kind: 'block', half: [[1.5, 0], [1.5, 1.2], [3, 2.2], [7.5, 2.6], [7.5, 0]], z0: 10, z: 19, colour: 'upper', receives: true },
    { kind: 'gun', x: 4.6, y: 0, r: 1.0, dir: 180, length: 4.6, z: 23 },
    // The 3-inch gun's platform on the bow.
    { kind: 'block', half: [[93.5, 0], [93.5, 2.6], [96, 2.0], [97.5, 1.1], [97.5, 0]], z0: 10, z: 20, colour: 'upper', receives: true },
    { kind: 'gun', x: 95.5, y: 0, r: 0.8, dir: 0, length: 2.8, z: 23 },
    // The 20 mm: on the after deckhouse, the boat deck, the bridge's wings and the foremast's house.
    ...oerlikon(9.3, 2.2, 18.5),
    ...oerlikon(43.4, 2.9, 22.8),
    ...oerlikon(53.0, 2.6, 30),
    ...oerlikon(79.3, 2.0, 18),
  ],
}
