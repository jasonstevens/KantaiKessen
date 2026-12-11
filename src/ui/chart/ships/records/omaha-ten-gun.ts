import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Omaha class with ten 6-inch guns, from USS Omaha's (CL-4) booklet of general plans (Navy Yard Puget Sound, C&R
 * No. 117604, as corrected to the ship at the New York Navy Yard in July 1941 and February 1943), public domain, on
 * the Internet Archive (`art/plans/README.md`): its upper deck plan, with its main deck plan's quarterdeck abaft the
 * upper deck's after end, the two in register by her bows and her four stacks; its outboard profile in register with
 * them by the stacks, the masts and the torpedo tubes; and the sheets' plans of the bridge and the after
 * superstructure (lower and upper gun platforms, bridge deck, radar plot, pilot house and navigating bridge, sky
 * control, fire control station and machine gun platform aft), read by eye. The booklet draws Omaha as she was in
 * 1943: her lower after 6-inch pair long landed and their ports plated (the main deck abaft the stacks is crew's
 * space), two twin 6-inch gunhouses and six casemate guns, numbered 1 to 10 forward to aft; three twin 40 mm mounts,
 * six 3-inch/50 and the 20 mm guns; the SG radar on the foremast and the SC on the main.
 *
 * Her outline is the upper deck plan's edge, smoothed, and the main deck's edge abaft it; frames are 4 feet, frame 0
 * at the forward perpendicular, and fall at 99.08 less 0.72 a frame along her within a quarter of a hundredth. The
 * turrets, casemates, stacks, deckhouses, 3-inch and 20 mm guns, catapults, torpedo tubes, boats and anchor gear on the
 * upper deck are measured off the composite over a grid of hundredths of her length. The bridge's levels and the
 * after superstructure above the upper deck are from the profile's lengths and heights, their breadths from the level
 * plans by eye, so they are rougher than the rest. Heights are from the profile, by hand, above its designed
 * waterline (13 feet 4 3/8 inches above the base line, about 8.5 pixels to the foot), and from the heights the
 * booklet writes beside it (navigating bridge 50 feet, sky control platform 58, forward fire control station 88 1/2,
 * the SG radar's top 111 1/4). The upper deck has a sheer of about 8 feet to the stem, drawn as three steps.
 */

/** The ship's upper deck at each part of her length, stepped up its sheer. */
const UPPER = 21
const FORWARD = 23
const FORECASTLE = 27
const QUARTERDECK = 14.5

/** A twin 6-inch gunhouse as the plan draws both: half its breadth at each distance back from its face. */
const HOUSE: Point[] = [[0, 0], [0, 0.93], [2.85, 0.93], [3.14, 0.7], [3.14, 0]]

/** A twin 6-inch turret whose pivot is `pivot`, facing ahead (0) or astern (180). */
function turret(pivot: number, dir: 0 | 180, deck: number, z: number, barrelZ: number): Part {
  const sign = dir === 0 ? 1 : -1
  const face = pivot + sign * 1.07
  const half = HOUSE.map(([d, y]): Point => [Math.round((face - sign * d) * 100) / 100, y])
  if (dir === 0) half.reverse()
  return {
    kind: 'turret',
    dir,
    half,
    barbette: [pivot, 1.2],
    barrels: [-0.3, 0.3],
    muzzle: Math.round((face + sign * 2.95) * 100) / 100,
    z0: deck,
    barbetteZ: deck,
    z,
    barrelZ,
    barrelWidth: 0.16,
  }
}

/** A twin 40 mm mount on the centre line in its round tub, trained as drawn. */
function twin40(x: number, r: number, deck: number, dir: 0 | 180): Part[] {
  const face = dir === 0 ? x + 0.35 : x - 0.35
  return [
    { kind: 'tub', x, y: 0, r, z0: deck, z: deck + 3 },
    { kind: 'mount', rect: [x - 0.35, x + 0.35, -0.45, 0.45], dir, barrels: [[face, -0.22], [face, 0.22]], length: 1.1, z: deck + 4.5 },
  ]
}

/** A single 20 mm gun in its round tub, trained outboard. */
function oerlikon(x: number, y: number, deck: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.4, z0: deck, z: deck + 3.5, mirror: true },
    { kind: 'gun', x, y, r: 0.12, dir: 90, length: 0.5, z: deck + 4.5, mirror: true },
  ]
}

export const omahaTenGun: ShipRecord = {
  name: 'Omaha class (ten 6 in guns)',
  asOf: "1943, Omaha's booklet of general plans as corrected to February 1943",
  planLengthFt: 556,
  hull: [
    [0, 0], [0.25, 0.6], [1, 1.0], [3, 1.55], [5, 2.0], [8, 2.4], [10, 2.62], [12.5, 2.85], [15, 3.08], [18, 3.42], [21, 3.68],
    [24, 3.95], [28, 4.2], [32, 4.4], [36, 4.55], [40, 4.65], [44, 4.69], [48, 4.7], [52, 4.7], [56, 4.6], [60, 4.48],
    [63, 4.38], [66, 4.22], [69, 4.06], [72, 3.85], [75, 3.65], [78, 3.42], [81, 3.18], [84, 2.9], [87, 2.62], [90, 2.38],
    [93, 2.07], [95.75, 1.71], [97, 1.44], [98, 1.15], [99.25, 0.6], [100, 0],
  ],
  hullZ: UPPER,
  parts: [
    // The quarterdeck, the main deck abaft the upper deck's after end, and the upper deck from there to the stem, its
    // sheer in three steps; bare steel round the anchor gear at the bow. Abaft the after gun platform the upper deck
    // narrows to a house half as wide as she is, the main deck running on outboard of it.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 12, z: QUARTERDECK, hull: { from: 0, to: 19.6, inset: 0.05 } },
    { kind: 'deck', id: 'afterHouse', surface: 'steel', z0: QUARTERDECK, z: UPPER, half: [[12.4, 0], [12.4, 2.07], [19.6, 2.07], [19.6, 0]] },
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 14, z: UPPER, hull: { from: 19.6, to: 66, inset: 0.05 } },
    { kind: 'deck', id: 'forward', surface: 'planking', z0: 14, z: FORWARD, hull: { from: 66, to: 80.8, inset: 0.05 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 14, z: FORECASTLE, hull: { from: 80.8, to: 92, inset: 0.05 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 14, z: FORECASTLE + 1.5, hull: { from: 92, to: 100, inset: 0.05 } },
    // The anchor windlass, its cables running forward to the hawse pipes.
    { kind: 'block', rect: [88.7, 90.65, -0.85, 0.85], z0: FORECASTLE, z: FORECASTLE + 3, colour: 'steel' },
    { kind: 'chain', on: 'bow', points: [[92.1, 0.4], [95.5, 0.55]] },
    { kind: 'chain', on: 'bow', points: [[92.1, -0.4], [95.5, -0.55]] },
    { kind: 'dots', on: 'bow', at: [[95.7, 0.55], [95.7, -0.55], [97.6, 0]], r: 0.18 },
    // The main battery: two twin 6-inch gunhouses on the centre line, the forward on the forecastle, the after on the
    // quarterdeck, their barrels as long as the plans draw them.
    turret(85.85, 0, FORECASTLE, 34.5, 31.5),
    turret(9.4, 180, QUARTERDECK, 22, 18),
    // The six casemate guns: the lower forward pair (Nos. 5 and 6) on the lower gun platform's sponsons at the bridge's
    // fore corners, the upper pair (Nos. 3 and 4) on the upper gun platform over them, and the after pair (Nos. 7 and 8)
    // at the after gun platform's corners, trained astern.
    { kind: 'block', oval: [77.6, 80.6, 2.9, 4.3], z0: 25, z: 30, colour: 'upper', mirror: true },
    { kind: 'casemate', x: 79.1, y: 3.95, dir: 0, length: 3, r: 0.8, z0: 26, z: 33, mirror: true },
    { kind: 'block', oval: [77.8, 80.4, 2.7, 4.0], z0: 36, z: 40, colour: 'upper', mirror: true },
    { kind: 'casemate', x: 79.1, y: 3.6, dir: 0, length: 3, r: 0.8, z0: 37, z: 43, mirror: true },
    { kind: 'block', circle: [22.2, 2.78, 1.03], z0: UPPER, z: UPPER + 1, colour: 'upper', mirror: true },
    { kind: 'casemate', x: 22.2, y: 2.78, dir: 180, length: 3.25, r: 0.8, z0: UPPER, z: 28, mirror: true },
    // The after superstructure: the house abaft the after gun platform with the third 40 mm mount on its roof, the
    // fire control work shop and radar transmitter room, and over them the after fire control station and machine gun
    // platform (the second 40 mm mount, its director and range finder, the after sky lookouts and the fire control
    // radar's antenna).
    ...twin40(15.2, 1.3, UPPER, 180),
    { kind: 'block', rect: [16.6, 19.6, -1.35, 1.35], z0: UPPER, z: 31, colour: 'upper' },
    { kind: 'block', rect: [17.5, 24.3, -2.2, 2.2], z0: UPPER, z: 33, colour: 'upper' },
    ...twin40(19.6, 1.05, 33, 180),
    ...oerlikon(18.3, 2.75, 33),
    { kind: 'block', rect: [22.6, 24.2, -1.0, 1.0], z0: 33, z: 42, colour: 'upper' },
    { kind: 'block', rect: [24.4, 25.6, -0.6, 0.6], z0: 42, z: 45, colour: 'upper' },
    { kind: 'block', rect: [24.7, 25.3, -0.9, 0.9], z0: 46, z: 50, colour: 'steel' },
    // The two triple 21-inch torpedo tubes on the upper deck, either side of the mainmast's foot.
    { kind: 'block', rect: [25.2, 28.3, 2.85, 3.9], z0: UPPER, z: 24, colour: 'steel', mirror: true },
    // The mainmast, its torpedo director's platform, and the radar platform with the SC radar near its head.
    { kind: 'block', rect: [28.8, 30.6, -1.1, 1.1], z0: 48, z: 51, colour: 'upper' },
    { kind: 'mast', x: 29.6, y: 0, legs: [[30.2, 0]], z: 96, platform: 0.5, platformZ: 89 },
    { kind: 'block', rect: [28.4, 30.4, -0.3, 0.3], z0: 92, z: 96, colour: 'steel' },
    // The two catapults, stowed fore and aft on the upper deck abreast the mainmast.
    { kind: 'catapult', x0: 31.6, x1: 37.4, y: 3.1, width: 0.55, z: 24 },
    { kind: 'catapult', x0: 31.6, x1: 37.4, y: -3.1, width: 0.55, z: 24 },
    // The deckhouses on the upper deck between the stacks: the casings of the fourth and third stacks, the boiler room
    // vents between them, the bakery, bread locker and crew's galley, a hatch, and the executive officer's office and
    // officers' galley before the second stack, the searchlight operating platform and an aircraft's pontoon on its roof.
    { kind: 'block', rect: [40.1, 42.4, -1.35, 1.35], z0: UPPER, z: 29, colour: 'upper' },
    { kind: 'block', rect: [42.4, 45.9, -2.2, 2.2], z0: UPPER, z: 28, colour: 'upper' },
    { kind: 'block', half: [[45.9, 0], [45.9, 2.85], [48.6, 2.85], [49.3, 1.85], [50.75, 1.85], [50.75, 0]], z0: UPPER, z: 29, colour: 'upper' },
    { kind: 'block', rect: [50.75, 52.1, -0.65, 0.65], z0: UPPER, z: 27, colour: 'upper' },
    { kind: 'block', rect: [52.8, 56.6, -1.75, 1.75], z0: UPPER, z: 29, colour: 'upper' },
    { kind: 'block', rect: [50.2, 55.0, -1.3, 1.3], z0: 29, z: 37, colour: 'upper' },
    { kind: 'block', capsule: [49.0, 53.4, -0.45, 0.45], z0: 41, z: 44, colour: 'boat' },
    { kind: 'block', rect: [56.6, 58.8, -1.3, 1.3], z0: UPPER, z: 29, colour: 'upper' },
    { kind: 'block', rect: [58.9, 62.0, -1.8, 1.8], z0: UPPER, z: 28, colour: 'upper' },
    { kind: 'block', rect: [62.0, 64.7, -1.25, 1.25], z0: UPPER, z: 29, colour: 'upper' },
    // The four stacks, and the 36-inch searchlights on their platform round the third.
    { kind: 'block', rect: [45.6, 48.2, -2.0, 2.0], z0: 50, z: 51, colour: 'upper' },
    { kind: 'searchlight', x: 46.9, y: 1.6, r: 0.45, z: 54, mirror: true },
    { kind: 'funnel', oval: [40.15, 42.15, -1.05, 1.05], z: 66 },
    { kind: 'funnel', oval: [45.9, 47.9, -1.05, 1.05], z: 66 },
    { kind: 'funnel', oval: [56.5, 58.6, -1.05, 1.05], z: 66 },
    { kind: 'funnel', oval: [61.95, 64.0, -1.05, 1.05], z: 66 },
    // The six 3-inch/50 guns on the upper deck between the stacks, the four 20 mm abaft the first stack, and the steam
    // winch before it.
    { kind: 'gun', x: 44.2, y: 3.7, r: 0.45, dir: 90, length: 1.6, z: 24, mirror: true },
    { kind: 'gun', x: 49.6, y: 3.6, r: 0.45, dir: 90, length: 1.6, z: 24, mirror: true },
    { kind: 'gun', x: 53.6, y: 3.7, r: 0.45, dir: 90, length: 1.6, z: 24, mirror: true },
    ...oerlikon(57.0, 3.95, UPPER),
    ...oerlikon(58.6, 3.95, UPPER),
    { kind: 'block', rect: [65.3, 66.3, -0.55, 0.55], z0: UPPER, z: 24, colour: 'steel' },
    // The 26-foot motor whaleboats in their davits.
    { kind: 'block', capsule: [64.5, 69.3, 2.7, 3.65], z0: 28, z: 31, colour: 'boat', mirror: true },
    // The bridge: the house on the upper deck (the captain's and admiral's quarters), the lower gun platform over it,
    // the upper gun platform and bridge deck, the radar plot, the navigating bridge with its wings and the pilot house,
    // and the sky control platform; the director platform above the upper gun platform and the first 40 mm mount
    // before it.
    { kind: 'block', half: [[70.8, 0], [70.8, 3.55], [77.3, 3.25], [80.8, 2.95], [80.8, 0]], z0: FORWARD, z: 30, colour: 'upper' },
    { kind: 'block', half: [[70.8, 0], [70.8, 3.0], [80.8, 2.8], [80.8, 0]], z0: 30, z: 40, colour: 'upper' },
    { kind: 'block', rect: [78.6, 80.6, -1.0, 1.0], z0: 40, z: 47, colour: 'upper' },
    ...twin40(81.7, 0.9, 40, 0),
    { kind: 'block', half: [[71.8, 0], [71.8, 2.2], [76.2, 2.2], [76.2, 0]], z0: 40, z: 46, colour: 'upper' },
    { kind: 'block', half: [[70.4, 0], [70.4, 3.6], [71.5, 3.6], [73.5, 2.6], [77.2, 2.0], [77.6, 1.2], [77.6, 0]], z0: 46, z: 50, colour: 'upper' },
    ...oerlikon(71.0, 3.2, 50),
    { kind: 'block', half: [[73.2, 0], [73.2, 1.6], [76.0, 1.6], [77.0, 1.0], [77.2, 0]], z0: 50, z: 57, colour: 'upper' },
    { kind: 'block', rect: [71.0, 75.5, -1.8, 1.8], z0: 50, z: 58, colour: 'upper' },
    // The tripod foremast, its 24-inch searchlights, the forward fire control station high on it with the fire
    // control radar on its roof, and the SG radar at its head.
    { kind: 'mast', x: 73.0, y: 0, legs: [[74.55, 0], [72.0, -3.2], [72.0, 3.2]], z: 111, platform: 0.5, platformZ: 100 },
    { kind: 'searchlight', x: 73.6, y: 0.8, r: 0.3, z: 69.5, mirror: true },
    { kind: 'block', rect: [72.7, 76.6, -1.6, 1.6], z0: 88, z: 98, colour: 'upper' },
    { kind: 'block', rect: [74.6, 76.0, -0.9, 0.9], z0: 98, z: 104, colour: 'steel' },
  ],
  leftOut: [
    {
      what: 'The propeller booms swung out over her quarters',
      at: [0, 8, -4.5, 4.5],
      source: "The booklet's own plans: the booms are drawn swung out to show their reach, and are stowed along her side at sea",
    },
    {
      what: 'The paravane booms swung out abreast the bridge',
      at: [70, 84, -5.5, 5.5],
      source: "The booklet's own plans: the booms are drawn swung out to show their reach, and are stowed along her side at sea",
    },
  ],
}
