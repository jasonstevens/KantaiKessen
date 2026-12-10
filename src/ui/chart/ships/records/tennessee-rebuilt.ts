import type { Part, ShipRecord } from '../record.ts'

/**
 * Tennessee and California as rebuilt in 1942-44, from ONI 54-B's Tennessee class card of November 1943 (Office of
 * Naval Intelligence, on Wikimedia Commons, public domain; `art/plans/README.md`): a small line plan and a shaded
 * side view of the rebuilt ship, the tower foremast faired into its capped stack. A first tracing: the hull is the
 * tracer's outline of the plan, enlarged sixfold, and the turrets, superstructure levels, towers, 5-inch and 40 mm
 * mounts, catapult and crane are read off the plan over a grid of hundredths of her length, as simple shapes. Heights
 * are from the side view, about 3.6 pixels to the foot, and the card's own figures (bow 27 feet, stern 17, bridge 65,
 * stack 93, mast 123). The plan is too small to show her 20 mm guns, which are left out with her boats.
 */

/** A twin 5-inch/38 mount, as the plan draws one: a round house with its two barrels trained outboard. */
function fiveInch(x: number, y: number, z: number): Part {
  const s = Math.sign(y)
  const edge = y + s * 0.9
  return { kind: 'mount', rect: [x - 1.05, x + 1.05, y - 0.9, y + 0.9], dir: s * 90, barrels: [[x - 0.35, edge], [x + 0.35, edge]], length: 2.2, z }
}

/** A quadruple 40 mm mount, which the plan prints solid black, on its tub at the deck's edge. */
function bofors(x: number, y: number): Part[] {
  const s = Math.sign(y)
  const edge = y + s * 0.95
  return [
    { kind: 'tub', x, y, r: 1.3, z0: 21, z: 30 },
    { kind: 'mount', rect: [x - 1.1, x + 1.1, y - 0.95, y + 0.95], dir: s * 90, barrels: [[x - 0.6, edge], [x - 0.2, edge], [x + 0.2, edge], [x + 0.6, edge]], length: 1.4, z: 32 },
  ]
}

export const tennesseeRebuilt: ShipRecord = {
  name: 'Tennessee class, as rebuilt',
  asOf: 'as rebuilt, on the card of November 1943',
  planLengthFt: 624,
  // The plan's outline, bulged to her rebuilt beam of 114 feet.
  hull: [
    [0, 0], [0.5, 0.7], [2, 1.9], [3, 2.5], [5, 3.0], [7.5, 3.95], [10, 4.72], [12.75, 5.6], [15, 6.54], [17.5, 7.32], [20, 7.88], [23.75, 8.49], [28, 8.81], [32, 9.2],
    [37.5, 9.45], [47, 9.5], [52, 9.39], [57.75, 9.29], [61.5, 8.95], [65, 8.54], [68, 8.07], [71, 7.57], [74, 6.75], [77.5, 5.92], [80, 5.51], [84, 4.86], [88, 4.08],
    [90.5, 3.37], [93, 2.73], [96, 1.8], [98.75, 0.86], [100, 0],
  ],
  hullZ: 17,
  parts: [
    { kind: 'deck', id: 'main', surface: 'planking', z0: 13, z: 19, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 19, z: 24, hull: { from: 33, to: 100, inset: 0.15 } },
    // Astern, the catapult on her centre line and the crane at her stern.
    { kind: 'block', circle: [2.9, 0, 1.1], z0: 19, z: 23, colour: 'steel' },
    { kind: 'catapult', x0: 2.2, x1: 9.8, y: 0.3, width: 0.55, z: 22 },
    { kind: 'jib', from: [2.9, 0], to: [8, 0.3], z: 45, width: 0.3 },
    // The main battery: four triple 14-inch turrets, the inner pair firing over the outer.
    { kind: 'turret', dir: 180, half: [[18.4, 1.6], [19.2, 2.8], [23.6, 2.85], [24.6, 2.0], [24.6, 0]], barbette: [21.9, 2.4], barrels: [-0.85, 0, 0.85], muzzle: 12.7, z0: 19, barbetteZ: 24, z: 32, barrelZ: 28 },
    { kind: 'turret', dir: 180, half: [[25.2, 1.6], [26.0, 2.85], [31.2, 2.85], [32.2, 2.0], [32.2, 0]], barbette: [29.2, 2.4], barrels: [-0.85, 0, 0.85], muzzle: 19.7, z0: 24, barbetteZ: 36, z: 45, barrelZ: 40 },
    { kind: 'turret', dir: 0, half: [[62.8, 0], [62.8, 2.0], [63.8, 2.9], [68.8, 2.9], [69.7, 1.6]], barbette: [65.8, 2.4], barrels: [-0.85, 0, 0.85], muzzle: 75.3, z0: 24, barbetteZ: 37, z: 47, barrelZ: 42 },
    { kind: 'turret', dir: 0, half: [[69.8, 0], [69.8, 2.0], [70.6, 2.6], [75.4, 2.6], [76.3, 1.6]], barbette: [72.8, 2.3], barrels: [-0.85, 0, 0.85], muzzle: 82.3, z0: 24, barbetteZ: 26, z: 35, barrelZ: 31 },
    // The superstructure in its levels: the deck over the main deck from the after turrets to the forward, a level
    // over that, the block round the tower's foot, and the bridge.
    { kind: 'block', id: 'shelter', half: [[33, 0], [33, 3.3], [35.5, 5.2], [37.5, 6.3], [60, 6.3], [64.5, 3.5], [64.5, 0]], z0: 24, z: 33, colour: 'steel', receives: true },
    { kind: 'block', half: [[36, 0], [36, 3.5], [38, 4.5], [62, 4.5], [64, 3.0], [64, 0]], z0: 33, z: 41, colour: 'steel', receives: true },
    { kind: 'block', rect: [43.5, 58.5, -3, 3], z0: 41, z: 50, colour: 'upper', receives: true },
    { kind: 'block', rect: [45, 55.5, -2, 2], z0: 50, z: 65, colour: 'upperLight', receives: true },
    // The capped stack, faired into the tower foremast forward of it, with the director on the tower's top.
    { kind: 'funnel', oval: [45.3, 49.6, -1.1, 1.1], z: 93, blackTop: true },
    { kind: 'block', rect: [49.8, 54.5, -1.4, 1.4], z0: 65, z: 100, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [52.2, 0, 0.9], z0: 100, z: 110, colour: 'upperLight' },
    { kind: 'mast', x: 50.7, y: 0, legs: [], z: 123, platform: 0.4, platformZ: 112 },
    // Aft: the tower mainmast with its stepped pole, and the after director; forward, the director before the bridge.
    { kind: 'block', rect: [40, 42.3, -1, 1], z0: 41, z: 80, colour: 'upper', receives: true },
    { kind: 'mast', x: 41.6, y: 0, legs: [], z: 95, platform: 0.3, platformZ: 82 },
    { kind: 'block', circle: [37.2, 0, 0.9], z0: 41, z: 62, colour: 'upperLight' },
    { kind: 'block', circle: [57.5, 0, 0.9], z0: 50, z: 75, colour: 'upperLight' },
    // The 5-inch twin mounts, four a side: the aftermost on the main deck abreast the superfiring turret, the rest on
    // the superstructure.
    fiveInch(31.4, -7.3, 28),
    fiveInch(31.4, 7.3, 28),
    fiveInch(45.3, -4.9, 44),
    fiveInch(45.3, 4.9, 44),
    fiveInch(55.6, -4.9, 44),
    fiveInch(55.6, 4.9, 44),
    fiveInch(59.4, -5.0, 38),
    fiveInch(59.4, 5.0, 38),
    // The quadruple 40 mm mounts the plan prints black, four a side at the deck's edge.
    ...[41.05, 45.95, 51.85, 56.9].flatMap((x): Part[] => [...bofors(x, -7.8), ...bofors(x, 7.8)]),
    // On the forecastle, the gear the plan draws before the forward turret.
    { kind: 'block', rect: [85, 86.7, -2.2, 2.2], z0: 24, z: 27, colour: 'steel' },
    { kind: 'block', circle: [88.2, 0, 0.6], z0: 24, z: 27, colour: 'steel' },
  ],
}
