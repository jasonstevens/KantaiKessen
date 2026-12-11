import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Kuma class, from the shaded plan of the "Kuma class—CL3-7" in ONI 41-42 of October 1942 (page 145 of the
 * Internet Archive's 600 dpi scans; public domain, a US Navy work; `art/plans/README.md`). The sheet shows Kuma, Tama
 * and Kiso as one class of five with Kitakami and Oi, in their fit before the war: seven single 5.5-inch guns, the
 * catapult abaft the funnels, and the twin torpedo tubes in the well before the bridge. Her hull is the plan's own
 * outline by `scripts/tracePlan.ts`; her guns, funnels, houses, bridge, masts, tubes and catapult are read off the
 * plan over a grid of hundredths of her length (`scripts/planPatches.ts`, at twice the plan's scale), and her heights
 * off the sheet's side view against its rules every 15 feet (7.72 pixels to a foot, 535 feet overall, as the sheet
 * states her length).
 *
 * A first tracing ("Tracing tiers", tier 2): the bridge is two levels and a compass platform rather than every tier
 * the side view draws; the boats' davits (drawn empty along her starboard side), the depth charge gear at her
 * stern, the light guns and the small fittings on her decks are left out, and the shadows the plan casts to port
 * are not read as parts. The catapult is drawn trained as the plan draws it, on its pivot on the centre line.
 *
 * The plan's tones don't tell the decks apart: the side view gives the quarterdeck 10 feet above the water and the
 * upper deck amidships 17 feet from the after gun's platform to the torpedo well, and the forecastle 20 feet. The
 * lighter round platforms the after guns stand on are drawn as raised steel round each gun.
 *
 * Kitakami and Oi as torpedo cruisers, fast transports and Kitakami as a kaiten carrier are this record with their
 * changes (`kitakami.ts`), from the parts exported here.
 */

/** Her decks' finish, which the manual's plan doesn't show. */
export const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`), and as the other light cruisers' records lay it (`nagara.ts`, `agano.ts`): brown linoleum from end to end, bare steel round the anchor gear. The manual's plan doesn't show her decks' finish, and no colour drawing of her class was found"

/** The plan's hull, the tracer's outline as half breadths every few stations. */
export const HULL: Point[] = [[0, 0], [1, 1.38], [2, 1.72], [4, 2.06], [7, 2.48], [9, 2.75], [12, 3.01], [17, 3.4], [19, 3.6], [23, 3.88], [25, 3.98], [36, 4.39], [49, 4.53], [56, 4.46], [62, 4.31], [68, 4.2], [77, 3.8], [82, 3.49], [86, 3.19], [90, 2.78], [93, 2.33], [96, 1.71], [98, 1.2], [99, 0.84], [100, 0]]

/**
 * Her decks: the quarterdeck from end to end under the rest; the upper deck amidships from the after gun's platform
 * to the torpedo well (the side view's step at 14.7 per cent); the forecastle from the well to the bow, bare steel
 * forward of the breakwater; and the raised platforms round the two after guns.
 */
export const DECKS: Part[] = [
  { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 9, z: 10, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
  { kind: 'deck', id: 'shelter', surface: 'linoleum', z0: 10, z: 17, hull: { from: 14.7, to: 65.2, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
  { kind: 'deck', id: 'forecastle', surface: 'linoleum', z0: 10, z: 20, hull: { from: 70, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
  { kind: 'deck', id: 'bow', surface: 'steel', z0: 20, z: 20.05, hull: { from: 90, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
  { kind: 'chain', on: 'bow', points: [[91.7, -1.4], [95, -1.5]] },
  { kind: 'chain', on: 'bow', points: [[91.7, 1.4], [95, 1.5]] },
  // The windlass between the hawse pipes, and the house on the quarterdeck.
  { kind: 'block', capsule: [90.6, 91.9, -1.35, 1.35], z0: 20, z: 21.5, colour: 'steel' },
  { kind: 'block', rect: [4.8, 5.8, -0.55, 0.45], z0: 10, z: 13, colour: 'upper' },
  // The round platform of the after gun, and the gun platform abaft the catapult with its sponson to starboard.
  { kind: 'deck', id: 'aftPlatform', surface: 'steel', z0: 17, z: 18.5, poly: [[14.7, -0.5], [15.2, -1.6], [16.6, -2.35], [18, -1.9], [18.6, -0.6], [18.6, 1], [17.8, 2.1], [16.6, 2.45], [15.3, 1.9], [14.7, 0.6]] },
  { kind: 'deck', id: 'gunPlatform', surface: 'steel', z0: 17, z: 18.5, poly: [[25, -1.6], [28.4, -1.6], [28.4, 1.4], [27.6, 2.25], [26, 2.35], [25, 1.6]] },
]

/** The forward guns: 1 and 2 on the forecastle, 2 trained aft as the plan draws it. */
export const FORWARD_GUNS: Part[] = [
  { kind: 'gun', x: 86.9, y: 0, r: 0.7, dir: 0, length: 3.4, z: 26.5 },
  { kind: 'gun', x: 83.5, y: 0, r: 0.7, dir: 180, length: 3.4, z: 26.5 },
]

/** Guns 3 and 4, abreast the bridge on the forecastle. */
export const BRIDGE_GUNS: Part[] = [
  { kind: 'gun', x: 73.1, y: 3.1, r: 0.7, dir: 0, length: 3, z: 27, mirror: true },
]

/** The after guns: 5 abaft the catapult, 6 on its platform, 7 on the round platform aft. */
export const AFTER_GUNS: Part[] = [
  { kind: 'gun', x: 36.2, y: 0, r: 0.7, dir: 0, length: 3.4, z: 26 },
  { kind: 'gun', x: 26.35, y: 0, r: 0.7, dir: 0, length: 3.45, z: 26 },
  { kind: 'gun', x: 17.15, y: 0, r: 0.7, dir: 180, length: 3.45, z: 25 },
]

/** The catapult trained to port on its pedestal, as the plan draws it. */
export const CATAPULT: Part[] = [
  { kind: 'block', circle: [33.5, 0, 0.75], z0: 17, z: 28, colour: 'upper' },
  { kind: 'block', poly: [[28.85, 2.55], [29.2, 2.95], [39.85, -3.65], [39.5, -4.05]], z0: 28, z: 30.5, colour: 'upperLight' },
]

/** The forward pair of twin 21-inch tubes in the well, one a side. The after pair is inside her hull. */
export const WELL_TUBES: Part[] = [
  { kind: 'mount', rect: [65.9, 67.4, 2.6, 3.8], dir: 0, barrels: [[67.4, 2.95], [67.4, 3.45]], length: 2.1, z: 14, mirror: true },
]

/** The after deckhouse, the mainmast and its derrick. */
export const AFTER_HOUSE: Part[] = [
  // The octagonal house abaft the mainmast, 30 feet to its railed top, and the director on it.
  { kind: 'block', id: 'afterHouse', poly: [[18.9, -1.2], [19.6, -2.1], [21.4, -2.1], [22.2, -1.2], [22.2, 1], [21.5, 1.7], [19.6, 1.7], [18.9, 1]], z0: 17, z: 28, colour: 'upper', receives: true },
  { kind: 'block', rect: [20.4, 21.8, -0.75, 0.95], z0: 28, z: 29.5, colour: 'upperLight' },
  // The mainmast: its searchlight platform at 48 feet, its top at 73 feet and the pole at 105.
  { kind: 'block', circle: [23.55, 0.3, 0.75], z0: 46, z: 48, colour: 'upper' },
  { kind: 'searchlight', x: 23.55, y: 0.3, r: 0.4, z: 50 },
  { kind: 'mast', x: 24.4, y: 0, legs: [[22.6, -1], [22.6, 1]], z: 105, platform: 0.6, platformZ: 73 },
  { kind: 'jib', from: [24.3, 0], to: [20.8, -3.4], z: 40, width: 0.2 },
]

/** Amidships: the three funnels and the houses and searchlight platform between them. */
export const MIDSHIPS: Part[] = [
  // The house abaft the catapult with the post on it, and the two lockers beside.
  { kind: 'block', rect: [40.2, 41.4, -1.6, 1.3], z0: 17, z: 22, colour: 'upper' },
  { kind: 'block', rect: [41.4, 42.5, -0.35, 0.6], z0: 17, z: 21, colour: 'upperLight' },
  { kind: 'block', rect: [42.6, 43.3, -1.5, -0.4], z0: 17, z: 21, colour: 'upperLight', mirror: true },
  // The houses before the first funnel.
  { kind: 'block', rect: [44.5, 45.9, -1.6, 1.35], z0: 17, z: 23, colour: 'upperLight' },
  { kind: 'block', rect: [46, 47.2, -1.35, 1.35], z0: 17, z: 23, colour: 'upperLight' },
  { kind: 'funnel', oval: [47.5, 49.9, -1.2, 1.2], z: 47, grating: true },
  // The searchlight platform between the first and second funnels.
  { kind: 'block', rect: [50, 51.2, -1.35, 1.35], z0: 17, z: 22, colour: 'upper' },
  { kind: 'block', id: 'lights', rect: [51.8, 53.8, -1.2, 1.2], z0: 17, z: 26, colour: 'upper', receives: true },
  { kind: 'searchlight', x: 52.8, y: 0, r: 0.5, z: 29 },
  { kind: 'funnel', oval: [55.2, 57.6, -1.2, 1.2], z: 47, grating: true },
  // The skylight house between the second and third funnels.
  { kind: 'block', rect: [57.8, 58.7, -0.6, 0.2], z0: 17, z: 21, colour: 'upper' },
  { kind: 'block', id: 'midHouse', rect: [58.7, 61.3, -1.3, 1.2], z0: 17, z: 24, colour: 'upper', receives: true },
  { kind: 'funnel', oval: [62.9, 65.3, -1.2, 1.2], z: 47, grating: true },
]

/** The bridge and the foremast. */
export const BRIDGE: Part[] = [
  // The bridge's lower house, from the foremast's legs to its pointed front, 20 to 38 feet.
  { kind: 'block', id: 'bridge1', poly: [[71.8, -1.9], [74.9, -2.3], [76.8, -2.3], [80.7, -0.15], [80.7, 0.15], [76.8, 2.3], [74.9, 2.3], [71.8, 1.9]], z0: 20, z: 38, colour: 'upper', receives: true },
  // The navigating bridge, 46 feet to its rails, and the compass platform on it at 52.
  { kind: 'block', id: 'bridge2', poly: [[75, -2.2], [76.8, -2.3], [80.6, -0.1], [80.6, 0.1], [76.8, 2.3], [75, 2.2]], z0: 38, z: 46, colour: 'upperLight', receives: true },
  { kind: 'block', circle: [76.95, 0, 0.55], z0: 46, z: 52, colour: 'upper' },
  // The tub abreast the bridge's front.
  { kind: 'tub', x: 78.2, y: 2.25, r: 0.36, z0: 20, z: 24, mirror: true },
  // The foremast, its searchlights at 57 feet and its top at 86.
  { kind: 'searchlight', x: 71.6, y: -1.35, r: 0.45, z: 57, mirror: true },
  { kind: 'mast', x: 73.4, y: 0, legs: [[71.2, -1.3], [71.2, 1.3]], z: 115, platform: 0.6, platformZ: 86 },
]

export const kuma: ShipRecord = {
  name: 'Kuma class',
  asOf: 'as in the manual of October 1942',
  planLengthFt: 535,
  hull: HULL,
  hullZ: 9,
  parts: [...DECKS, ...WELL_TUBES, ...AFTER_GUNS, ...CATAPULT, ...AFTER_HOUSE, ...MIDSHIPS, ...BRIDGE, ...BRIDGE_GUNS, ...FORWARD_GUNS],
}
