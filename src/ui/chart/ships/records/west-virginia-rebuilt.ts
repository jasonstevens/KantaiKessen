import type { OffPlan, Part, ShipRecord } from '../record.ts'

/**
 * West Virginia as rebuilt in 1942-44, from the Bureau of Ships' camouflage design for her, Measure 32 Design 7D for
 * the "BB-45 class" (approved 1944; Naval History and Heritage Command photo 80-G-109734, on Wikimedia Commons,
 * public domain; `art/plans/README.md`): a line plan and side view of the rebuilt ship under the dazzle's patches,
 * the plan about 1,070 pixels long on the sheet, enlarged fourfold. A first tracing: the patches are paint, and her
 * light patches are as pale as the paper, so the hull is her outline measured column by column off the sheet (the
 * paper round it painted out for the tracer), and the turrets, superstructure, towers, 5-inch and 40 mm mounts and
 * the forecastle's fittings are read off the plan over a grid of hundredths of her length, as simple shapes. She was
 * rebuilt to the same plan as Tennessee and California (`tennessee-rebuilt.ts`), and the superstructure's levels,
 * which the dazzle hides on this sheet, are laid out as theirs; the stations are this plan's. Heights are from the
 * sheet's side view, about 1.71 pixels to the foot on the sheet. What the plan draws too small, or too crossed by the
 * paint, to place is listed (`leftOut`).
 */

/** The superstructure's levels, which the dazzle hides on this sheet, laid out as her rebuilt sister's. */
const SISTER: OffPlan = {
  plan: 'added',
  source: "Tennessee's rebuilt superstructure (tennessee-rebuilt.ts, from ONI 54-B), to which West Virginia was rebuilt; set at this plan's stations",
  what: 'a superstructure level',
}

/** A twin 5-inch/38 mount, as the plan draws one: a round house with its two barrels trained outboard. */
function fiveInch(x: number, y: number, z: number): Part {
  const s = Math.sign(y)
  const edge = y + s * 0.9
  return { kind: 'mount', rect: [x - 1.05, x + 1.05, y - 0.9, y + 0.9], dir: s * 90, barrels: [[x - 0.35, edge], [x + 0.35, edge]], length: 2.2, z }
}

/** A quadruple 40 mm mount on its tub, its barrels trained outboard. */
function bofors(x: number, y: number, z0 = 21, z = 30): Part[] {
  const s = Math.sign(y)
  const edge = y + s * 0.95
  return [
    { kind: 'tub', x, y, r: 1.3, z0, z },
    { kind: 'mount', rect: [x - 1.1, x + 1.1, y - 0.95, y + 0.95], dir: s * 90, barrels: [[x - 0.6, edge], [x - 0.2, edge], [x + 0.2, edge], [x + 0.6, edge]], length: 1.4, z: z + 2 },
  ]
}

export const westVirginiaRebuilt: ShipRecord = {
  name: 'West Virginia, as rebuilt',
  asOf: 'as rebuilt, on the camouflage design of 1944',
  planLengthFt: 624,
  // Her outline off the sheet, half her breadth column by column: 114 feet over the bulges.
  hull: [
    [0, 0], [1.1, 0.75], [2.1, 1.21], [3, 1.68], [3.9, 2.24], [5.8, 3.26], [8.6, 4.38], [13.3, 5.68], [18, 6.89], [22.7, 7.92], [27.3, 8.57],
    [32, 8.94], [36.7, 9.08], [41.4, 9.18], [58.2, 9.18], [60.1, 8.76], [64.8, 8.2], [69.5, 7.27], [74.2, 6.34], [78.8, 5.5], [82.6, 4.66],
    [84.5, 4.29], [88.2, 3.54], [92, 2.7], [93.8, 2.24], [95.7, 1.86], [97.6, 1.49], [98.5, 1.21], [99.4, 0.56], [100, 0],
  ],
  hullZ: 20,
  parts: [
    // The quarterdeck, about 21 feet up at her stern in the side view, and the forecastle deck, 28 at the stem.
    { kind: 'deck', id: 'main', surface: 'planking', z0: 14, z: 21, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 21, z: 26, hull: { from: 33, to: 100, inset: 0.15 } },
    // Astern, the crane at her stern (the side view's) and the catapult along her centre line.
    { kind: 'block', circle: [3.2, 0, 1.0], z0: 21, z: 25, colour: 'steel' },
    { kind: 'catapult', x0: 2.6, x1: 10.2, y: 0.3, width: 0.55, z: 24 },
    { kind: 'jib', from: [3.2, 0], to: [8.2, 0.3], z: 45, width: 0.3 },
    // The two quadruple 40 mm mounts on sponsons at her stern quarters, drawn as round lobes outside her outline.
    ...bofors(2.5, -2.4, 18, 25),
    ...bofors(2.5, 2.4, 18, 25),
    // The main battery: four twin 16-inch turrets, the inner pair firing over the outer; each house is the plan's
    // six-sided outline, the barrels as long as the plan draws them.
    { kind: 'turret', dir: 180, half: [[18.0, 1.4], [18.8, 2.6], [23.4, 2.7], [24.6, 1.8], [24.6, 0]], barbette: [21.7, 2.3], barrels: [-0.65, 0.65], muzzle: 12.6, z0: 21, barbetteZ: 26, z: 34, barrelZ: 30 },
    { kind: 'turret', dir: 180, half: [[26.6, 1.5], [27.4, 2.8], [31.0, 2.9], [32.0, 2.0], [32.0, 0]], barbette: [29.5, 2.4], barrels: [-0.65, 0.65], muzzle: 20.0, z0: 26, barbetteZ: 37, z: 46, barrelZ: 41 },
    { kind: 'turret', dir: 0, half: [[62.6, 0], [62.6, 1.6], [63.4, 2.4], [67.4, 2.4], [68.3, 1.4]], barbette: [65.3, 2.3], barrels: [-0.65, 0.65], muzzle: 78.0, z0: 26, barbetteZ: 38, z: 47, barrelZ: 42 },
    { kind: 'turret', dir: 0, half: [[69.8, 0], [69.8, 2.0], [70.6, 2.6], [74.0, 2.6], [74.8, 1.4]], barbette: [72.3, 2.3], barrels: [-0.65, 0.65], muzzle: 82.0, z0: 26, barbetteZ: 28, z: 36, barrelZ: 32 },
    // The superstructure in its levels, as Tennessee's: the deck over the main deck from the after turrets to the
    // forward, a level over that, the block round the tower's foot, and the bridge.
    { kind: 'block', id: 'shelter', half: [[33, 0], [33, 3.3], [35.5, 5.2], [37.5, 6.3], [59.5, 6.3], [62.5, 3.5], [62.5, 0]], z0: 26, z: 35, colour: 'steel', receives: true, offPlan: SISTER },
    { kind: 'block', half: [[36, 0], [36, 3.5], [38, 4.5], [59, 4.5], [61, 3.0], [61, 0]], z0: 35, z: 43, colour: 'steel', receives: true, offPlan: SISTER },
    { kind: 'block', rect: [43.5, 56.5, -3, 3], z0: 43, z: 52, colour: 'upper', receives: true, offPlan: SISTER },
    { kind: 'block', rect: [45, 55.2, -2, 2], z0: 52, z: 66, colour: 'upperLight', receives: true, offPlan: SISTER },
    // The capped stack, faired into the tower foremast forward of it (the plan's six-sided outline at 49 to 55),
    // with the director on the tower's top.
    { kind: 'funnel', oval: [44.8, 48.8, -1.2, 1.2], z: 80, blackTop: true },
    { kind: 'block', half: [[49.2, 0], [49.2, 1.3], [50.2, 2.0], [54.0, 2.0], [55.0, 1.0], [55.0, 0]], z0: 66, z: 96, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [52.2, 0, 1.0], z0: 96, z: 106, colour: 'upperLight' },
    { kind: 'mast', x: 50.8, y: 0, legs: [], z: 118, platform: 0.4, platformZ: 108 },
    // Aft, the after director on its round tower and the stepped pole of the mainmast before it; forward of the
    // bridge, the forward director, both round in the plan.
    { kind: 'block', rect: [39.4, 41.6, -1, 1], z0: 43, z: 78, colour: 'upper', receives: true },
    { kind: 'mast', x: 40.5, y: 0, legs: [], z: 92, platform: 0.3, platformZ: 80 },
    { kind: 'block', circle: [35.8, 0, 1.6], z0: 35, z: 62, colour: 'upperLight' },
    { kind: 'block', circle: [58.2, 0, 1.4], z0: 52, z: 74, colour: 'upperLight' },
    // The 5-inch twin mounts, four a side: the aftermost on the main deck abreast the superfiring turret, the rest on
    // the superstructure, as the plan's round houses with their barrels outboard.
    fiveInch(31.0, -6.9, 30),
    fiveInch(31.0, 6.9, 30),
    fiveInch(40.6, -5.4, 46),
    fiveInch(40.6, 5.4, 46),
    fiveInch(55.4, -4.9, 46),
    fiveInch(55.4, 4.9, 46),
    fiveInch(59.4, -5.0, 40),
    fiveInch(59.4, 5.0, 40),
    // The quadruple 40 mm mounts along the deck's edge, four a side, where the plan draws their barrels.
    ...[41.2, 45.4, 52.7, 57.0].flatMap((x): Part[] => [...bofors(x, -7.9, 23, 32), ...bofors(x, 7.9, 23, 32)]),
    // On the forecastle, the D-shaped platform the plan draws on her centre line and the round gear before it.
    { kind: 'block', poly: [[83.8, -1.5], [85.4, -1.5], [86.0, -0.8], [86.0, 0.8], [85.4, 1.5], [83.8, 1.5]], z0: 26, z: 29, colour: 'steel' },
    { kind: 'block', circle: [87.2, 0, 0.7], z0: 26, z: 29, colour: 'steel' },
  ],  leftOut: [
    { what: 'the 20 mm guns, drawn as small round tubs along the decks and the superstructure', at: [10, 75, -9.2, 9.2], source: 'too small on this sheet (each tub a few pixels across), and crossed by the camouflage patches, to place one by one' },
    { what: 'the boats and their cradles amidships', at: [37, 50, -6, 6], source: 'hidden under the camouflage patches on this sheet, which leave their outlines too faint to read' },
    { what: 'the 40 mm sponsons\' outer edges round the stern quarters, outside the hull line', at: [0, 4, -2.9, 2.9], source: 'painted out with the paper round her outline when the plan was cut for the tracer; the mounts on them are drawn' },
    { what: 'the rigging, radar aerials and small fittings on the bridge and the tower', at: [44, 56, -2, 2], source: 'too fine to read at this sheet\'s size' },
  ],
}
