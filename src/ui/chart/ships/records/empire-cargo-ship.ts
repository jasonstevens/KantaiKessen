import type { Part, Point, ShipRecord } from '../record.ts'
import { mooringBitts, derricks, cargoHatch, mast, posts, rafts, skylight, vents, winches, windlass } from './cargo.ts'
import { curve } from './curve.ts'
import { coveredBoat } from './fittings.ts'

/** The shelter deck, the boat deck and the top of the wheelhouse, in feet above the waterline. */
const [DECK, BOATS, TOP] = [14, 19, 34]

/** The engine room's cowl ventilators on the boat deck, which have no fellows across from them. */
const COWLS: Point[] = [[42.15, -1.95], [40.85, 1.95], [45.85, 1.95]]

/** A mast house, its cargo mast, the winches at its ends, and the pair of derricks each way lowered to their crutches. */
function mastHouse(x0: number, x1: number, top: number, aft: Part[], fore: Part[]): Part[] {
  const x = (x0 + x1) / 2
  return [
    { kind: 'block', rect: [x0, x1, -2.48, 2.48], z0: DECK, z: 23.5, colour: 'upper', receives: true },
    ...winches(x0 - 1.25, [1.95], DECK),
    ...winches(x1 + 1.45, [1.95], DECK),
    ...aft,
    ...fore,
    mast(x, top, 50),
  ]
}

/**
 * The British war-built freighter of the Empire type, from her builder's general arrangement of Empire City (William
 * Doxford & Sons, Pallion, ship 708, December 1942; `art/plans/README.md`): 420 feet between perpendiculars and 56 and
 * a half broad, a ship of the open shelter deck type with her engines amidships, five hatches, two mast houses and a
 * bridge standing apart from the funnel. The sheet draws the shelter deck, the boat deck, the three tiers of the
 * bridge and the docking bridge aft, each laid at its frames for the plan her picture is traced from; heights are its
 * side view's, 9.33 pixels to the foot.
 *
 * Her guns are where the sheet marks a "gun position": one gun on the platform over the stern, whose sweep it draws,
 * and lighter ones on the after deckhouse, the wheelhouse top and the bridge wings. It does not say what they are; they
 * are drawn as a 4-inch and 20 mm, the usual arms, a judgement. The sheer of the deck is left out (flat here), and so
 * are the paravane davit at the stem, the accommodation ladder over her side, davits, rails and rigging.
 */
export const empireCargoShip: ShipRecord = {
  name: 'British freighter',
  asOf: 'Empire City, as arranged in December 1942',
  planLengthFt: 441.5,
  hull: [[0, 0], [0.1, 0.95], [0.3, 1.66], [0.6, 2.26], [1, 2.78], [1.5, 3.22], [2, 3.52], [3, 3.95], [4, 4.3], [5.5, 4.72], [7.5, 5.02], [9, 5.22], [11, 5.46], [13, 5.66], [16, 5.87], [20, 6.03], [25, 6.11], [32, 6.13], [45, 6.1], [56, 6.06], [69, 6.03], [76, 6.01], [82, 5.99], [84, 5.95], [86, 5.88], [88, 5.75], [90, 5.54], [91.5, 5.29], [93, 4.95], [94, 4.66], [95, 4.27], [96, 3.81], [97, 3.25], [98, 2.54], [99, 1.65], [99.5, 1.12], [99.85, 0.6], [100, 0]],
  hullZ: 13,
  parts: [
    { kind: 'deck', id: 'shelter', surface: 'steel', z0: 13, z: DECK, hull: { from: 0, to: 100, inset: 0.22 } },
    // The five hatches.
    ...cargoHatch(14.35, 21.7, 2.5, DECK),
    ...cargoHatch(28.85, 36.1, 2.5, DECK),
    ...cargoHatch(53.35, 60.45, 2.5, DECK),
    ...cargoHatch(68.7, 75.8, 2.5, DECK),
    ...cargoHatch(82.85, 90, 2.5, DECK),
    // The after deckhouse, the gun's platform over it, the docking bridge across her, and the light gun's stand.
    { kind: 'block', half: [[2.55, 0], [2.55, 1.6], [3, 2.05], [9.7, 2.12], [9.7, 0]], z0: DECK, z: 21.5, colour: 'upper', receives: true },
    { kind: 'block', rect: [0.35, 2.6, -0.48, 0.48], z0: 21.5, z: 22.5, colour: 'upper' },
    { kind: 'block', rect: [4.2, 5.2, 2, 4.35], z0: 21.5, z: 22.5, colour: 'upper', mirror: true },
    { kind: 'block', half: [...curve([[1.58, 0], [1.95, 1.4], [2.95, 2.35], [4.15, 2.6]]), [5.2, 2.2], [9.7, 2.15], [9.7, 0]], z0: 21.5, z: 25, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'gun', x: 4.1, y: 0, r: 0.75, dir: 180, length: 3.1, z: 28.5 },
    { kind: 'block', half: [[9.6, 0], [9.6, 1.45], [11, 0.95], [11, 0]], z0: DECK, z: 30, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'gun', x: 10.2, y: 0, r: 0.26, dir: 180, length: 1.2, z: 31.5 },
    // The warping winch, skylights and ventilators between the house and number five hatch.
    { kind: 'block', rect: [12.1, 12.85, -0.45, 0.45], z0: DECK, z: DECK + 4, colour: 'upper' },
    { kind: 'block', rect: [12.4, 12.55, -3, 3], z0: DECK + 1.6, z: DECK + 2.4, colour: 'upperLight' },
    { kind: 'block', rect: [12.75, 13.65, 0.7, 1.25], z0: DECK, z: DECK + 2, colour: 'upperLight', mirror: true },
    ...vents([[11.75, 2], [13.85, 1.85]], DECK, 9),
    ...rafts(12.75, 14.5, 3.95, 5.35, DECK),
    ...mooringBitts([[9.3, 4.05], [34.45, 5.3]], DECK),
    ...mastHouse(24.25, 25.95, 56, derricks(24.1, 14.3, 1.8, 0.45, 23), derricks(26.1, 36.3, 1.95, 1.95, 23)),
    ...vents([[35.65, 4.05]], DECK, 9),
    // The accommodation round the engine casing, the boat deck over it, the skylight, the funnel and the ventilators.
    { kind: 'block', half: [[37.2, 0], [37.2, 5.85], [51.7, 5.85], ...curve([[51.8, 5.7], [52.1, 3], [52.2, 0]])], z0: DECK, z: BOATS, colour: 'steel', receives: true },
    { kind: 'block', rect: [37.3, 51.95, -2.32, 2.32], z0: BOATS, z: BOATS + 1.2, colour: 'upper', receives: true },
    ...skylight(41.9, 45.4, 1.24, BOATS + 1.2),
    { kind: 'block', rect: [41.1, 41.7, -0.76, 0.76], z0: BOATS + 1.2, z: 23.5, colour: 'upperLight' },
    { kind: 'block', rect: [38.4, 39.05, -0.6, 0.6], z0: BOATS + 1.2, z: 22, colour: 'upperLight' },
    { kind: 'funnel', circle: [48.3, 0, 1.37], z: 47, blackTop: true },
    ...posts([[49.75, 2]], BOATS, 32, 0.42),
    ...COWLS.map(([x, y]): Part => ({ kind: 'block', circle: [x, y, 0.42], z0: BOATS, z: 32, colour: 'upperLight' })),
    coveredBoat(38.35, 43.75, 4.95, 1.68, 21, 25.5, { sharp: true, mirror: true }),
    coveredBoat(45.15, 50.5, 4.95, 1.68, 21, 25.5, { sharp: true, mirror: true }),
    // Number three hatch's derrick posts, their winches and derricks.
    ...posts([[52.55, 4.15]], DECK, 47, 0.3),
    ...winches(53.85, [4.2], DECK),
    ...derricks(52.8, 60.6, 4.1, 2.3, 22.5),
    ...vents([[60, 4.5], [56.3, 4.12]], DECK, 8),
    // The bridge, tier on tier, with the gun positions at the ends of its top and abaft the wheelhouse.
    { kind: 'block', half: [[61, 0], [61, 5.85], [67.45, 5.85], ...curve([[67.5, 5.7], [67.85, 3], [68, 0]])], z0: DECK, z: 19.5, colour: 'steel', receives: true },
    { kind: 'block', half: [[61.65, 0], [61.65, 3.1], [67, 3.1], [67.15, 2.9], [67.15, 0]], z0: 19.5, z: 26.5, colour: 'upper', receives: true },
    { kind: 'block', half: [[60.95, 0], [60.95, 3.2], [66.3, 3.2], [66.3, 5.95], [67.45, 5.95], ...curve([[67.5, 5.85], [67.8, 3], [67.95, 0]])], z0: 26.5, z: 29.5, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', half: [[61.6, 0], [61.6, 1.38], [65.6, 1.38], [65.6, 1.82], [67.6, 1.82], [67.7, 0]], z0: 27, z: TOP, colour: 'upper', receives: true },
    { kind: 'block', half: [[61.5, 0], [61.5, 1.87], [66, 1.87], [66, 3.9], [67.65, 3.9], ...curve([[67.65, 3.85], [67.85, 2], [67.9, 0]])], z0: TOP - 1, z: TOP + 2.5, colour: 'upperLight', wall: 0.14, receives: true },
    { kind: 'block', poly: [[65.95, 3.75], [66.5, 3.45], [67.5, 3.4], [68.05, 3.95], [68.05, 5.4], [67.65, 5.75], [66.05, 5.75], [65.65, 5.35], [65.65, 4.05]], z0: TOP - 1, z: TOP + 3.5, colour: 'upperLight', wall: 0.16, receives: true, mirror: true },
    { kind: 'gun', x: 66.85, y: 4.65, r: 0.26, dir: 90, length: 1.2, z: 39, mirror: true },
    { kind: 'gun', x: 62.4, y: 0, r: 0.26, dir: 180, length: 1.2, z: 38.5 },
    { kind: 'block', rect: [63.1, 63.9, 0.8, 1.72], z0: TOP + 2.5, z: TOP + 4.6, colour: 'upper', mirror: true },
    { kind: 'block', circle: [66.45, 0, 0.3], z0: TOP + 2.5, z: TOP + 6.5, colour: 'upper' },
    { kind: 'mast', x: 61.45, y: 0, legs: [], z: 72, platform: 0.3, platformZ: 68 },
    ...rafts(68.65, 70.5, 3.95, 5.5, DECK),
    ...mastHouse(78.4, 79.9, 57, derricks(78.25, 68.1, 1.95, 1.95, 24), derricks(80.05, 90.2, 1.95, 1.95, 24)),
    // The forecastle's breakwater, windlass, ventilators and bollards.
    { kind: 'block', half: [[92, 0], [90.1, 4.85], [90.28, 4.85], [92.2, 0]], z0: DECK, z: DECK + 3.5, colour: 'upperLight' },
    ...vents([[90.75, 1.55]], DECK, 9),
    ...windlass(94.35, 'shelter', DECK, [97.6, 1.1]),
    { kind: 'block', rect: [97.85, 98.55, -0.38, 0.38], z0: DECK, z: DECK + 2, colour: 'upper' },
    ...vents([[97.35, 0.5]], DECK, 5),
    ...mooringBitts([[91.35, 4.2], [94.2, 2.55]], DECK),
  ],
}
