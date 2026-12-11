import type { Part, ShipRecord } from '../record.ts'

/**
 * The Modified Leander class: HMAS Perth as from her refit at Cockatoo Island (August to November 1941) to her loss
 * in Sunda Strait on 1 March 1942, from her general arrangement "as fitted", June 1939 (Portsmouth Dockyard, M.C.D.
 * 013109, "modified in violet at Portsmouth Yard, June 1939"; National Archives of Australia, series MP551/1, items
 * 137/1P to 137/4P, public domain; the scan used is the Internet Archive's copy, d29ga1939: `art/plans/README.md`).
 * Hobart, whose fit differed, has records of her own spread from this one (`hobart-1941.ts`, `hobart.ts`).
 *
 * The plan is put together from two sheets of the set at an eighth of an inch to the foot: the forecastle deck
 * (137/3P) forward of the forecastle's break and over the after superstructure, the upper deck (137/4P) aft of the
 * break, set in register by the catapult, A turret and the stem. Her hull is the upper deck sheet's outline (her
 * forecastle deck's edge on the other sheet lies on it), traced by `scripts/tracePlan.ts`. Everything else is read
 * off the plan over a grid of hundredths of her length, at its stations: the four turrets (A and Y from the plan, B
 * from its gun support and the superstructure deck sheet, X on the after superstructure), the two funnels of her
 * unit machinery, the four twin 4-inch mounts on their platforms trained aft, the boats, the catapult in its stowing
 * position athwartships and the seaplane crane, and the anchor gear. The superstructure deck, its signal deck, the
 * platforms abreast the bridge and the forward funnel, and the lower and upper bridges are from the superstructure
 * deck and bridges sheet (137/2P), the superstructure deck set in register by B turret and the forward funnel, the
 * bridges' insets placed by eye over it and by the profile. Heights are read by hand off her profile (137/1P) above
 * its drawn waterline (about 16 feet of draught), at 4.4 pixels to the foot of the sheet.
 *
 * Her fit by early 1942 differs from the plan's of June 1939, and each difference is marked `offPlan` with its
 * source (Wikipedia, "HMAS Perth (D29)", after Cassells, Gillett and Frame): the catapult was landed at Alexandria in
 * February 1941 for two Breda guns and a pom-pom on its base, and put back in July 1941, so it is as drawn; the Type
 * 286 radar of 1941 was taken off in the Cockatoo refit; two quadruple 0.5-inch machine guns were "reinstalled on her
 * quarterdeck", and she "probably" had four single 20 mm Oerlikons, on the turret roofs and near the bridge. The
 * plan's 0.5-inch mounts abreast the bridge are left out for these (`leftOut`). Her Walrus is the profile's, not the
 * plan's. Small fittings (lockers, ventilators, Carley floats, ladders, bollards) are not drawn. A first tracing of a
 * builder's plan: everything the plan draws large is in it, but the bridges' levels are placed by eye from their
 * insets and her deckhouses are drawn as the superstructure deck that covers them.
 */
const refit = 'Wikipedia, "HMAS Perth (D29)": in her refit at Cockatoo Island, August to November 1941, "two quadruple 0.5-inch machinegun mounts were reinstalled on her quarterdeck"; their place there is estimated, beside the after superstructure'
const oerlikon = 'Wikipedia, "HMAS Perth (D29)": in the Cockatoo refit of 1941 she "probably received four 20-millimetre Oerlikon" guns, on the turret roofs and near the bridge (a 1942 photograph shows "20 mm guns atop her turrets"); Navypedia (Sydney class) has four fitted in July 1941; their places are estimated'
const walrus = 'her profile of the same set (137/1P), which draws a seaplane on the catapult; she carried a Supermarine Walrus (Wikipedia, "HMAS Perth (D29)")'

/** A twin 4-inch Mark XVI mount trained aft, its shield's middle at x, on the starboard side and mirrored to port. */
function twin(x: number): Part {
  return { kind: 'mount', rect: [x - 0.55, x + 0.55, 2.95, 3.95], dir: 180, barrels: [[x - 0.55, 3.27], [x - 0.55, 3.63]], length: 1.8, z: 33, mirror: true }
}

/** A single 20 mm Oerlikon, added in 1941. */
function twenty(x: number, y: number, z: number): Part {
  return { kind: 'gun', offPlan: { plan: 'added', source: oerlikon, what: '20 mm Oerlikon' }, x, y, r: 0.18, dir: y > 0 ? 90 : y < 0 ? -90 : 0, length: 0.4, z }
}

/** A quadruple 0.5-inch machine gun mount trained abeam, added on the quarterdeck in 1941. */
function quad(x: number): Part {
  return {
    kind: 'mount',
    offPlan: { plan: 'added', source: refit, what: 'quadruple 0.5-inch machine guns' },
    rect: [x - 0.35, x + 0.35, 3.55, 4.1],
    dir: 90,
    barrels: [[x - 0.2, 4.1], [x - 0.07, 4.1], [x + 0.07, 4.1], [x + 0.2, 4.1]],
    length: 0.5,
    z: 21,
    mirror: true,
  }
}

export const perth: ShipRecord = {
  name: 'Modified Leander (Perth) class',
  asOf: 'November 1941 to March 1942 (Perth)',
  planLengthFt: 562,
  hull: [[0, 0.56], [0.25, 1], [0.5, 1.25], [1, 1.59], [1.75, 1.95], [4, 2.61], [5, 2.72], [7, 3.07], [10, 3.5], [14.5, 3.97], [16, 4.06], [17.75, 4.19], [21, 4.38], [24.75, 4.57], [27, 4.71], [31.75, 4.8], [33.75, 4.88], [41.25, 4.9], [55.75, 4.9], [58.75, 4.85], [60.75, 4.77], [63.5, 4.7], [66, 4.62], [70.5, 4.42], [74.75, 4.31], [80.25, 4.07], [84, 3.85], [86.75, 3.66], [88.25, 3.56], [90.25, 3.35], [92, 3.11], [94, 2.75], [95.5, 2.45], [97.25, 1.85], [98.75, 1.15], [99.25, 0.85], [99.75, 0.36], [100, 0]],
  hullZ: 17,
  parts: [
    // Her quarterdeck (the upper deck aft of the forecastle's break) and the forecastle deck forward of it, planked.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 15, z: 17, hull: { from: 0, to: 33, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 17, z: 27, hull: { from: 32.6, to: 100, inset: 0.1 } },
    // The after superstructure on the quarterdeck, carrying X turret, its deck level with the forecastle's.
    { kind: 'deck', id: 'aft', surface: 'steel', z0: 17, z: 26.5, half: [[19.6, 0], [19.6, 0.7], [20.1, 1.45], [21.9, 3.15], [27.2, 3.2], [28.2, 2.98], [31.8, 2.3], [32.8, 2.3], [32.8, 0]] },
    // The main battery: Y on the quarterdeck and X on the after superstructure, trained aft; A on the forecastle and B
    // on the superstructure deck, trained ahead. A's and Y's gun houses as the plan draws them, B's and X's alike.
    { kind: 'turret', dir: 180, half: [[14.6, 0], [14.6, 0.9], [15.1, 1.35], [18.1, 1.4], [18.6, 1.0], [18.7, 0]], barbette: [16.2, 1.45], barrels: [-0.6, 0.6], muzzle: 12.0, z0: 17, barbetteZ: 19, z: 26, barrelZ: 22, barrelWidth: 0.24 },
    { kind: 'turret', dir: 180, half: [[20.4, 0], [20.4, 0.9], [20.9, 1.4], [24.4, 1.45], [24.9, 1.0], [25.0, 0]], barbette: [22.8, 1.45], barrels: [-0.6, 0.6], muzzle: 17.8, z0: 26.5, barbetteZ: 28, z: 34, barrelZ: 31, barrelWidth: 0.24 },
    { kind: 'turret', dir: 0, half: [[75.2, 0], [75.2, 0.9], [75.7, 1.5], [78.5, 1.6], [79.2, 1.2], [79.6, 0.7], [79.6, 0]], barbette: [77.55, 1.3], barrels: [-0.68, 0.68], muzzle: 82.1, z0: 35, barbetteZ: 37, z: 45.5, barrelZ: 41, barrelWidth: 0.24 },
    { kind: 'turret', dir: 0, half: [[79.1, 0], [79.1, 0.9], [79.6, 1.5], [82.4, 1.6], [83.1, 1.2], [83.5, 0.7], [83.5, 0]], barbette: [81.45, 1.45], barrels: [-0.68, 0.68], muzzle: 86.0, z0: 28, barbetteZ: 30, z: 37, barrelZ: 33, barrelWidth: 0.24 },
    // The after control house on the after superstructure, its tower and director, and the pole mainmast.
    { kind: 'block', id: 'aftHouse', rect: [26, 31.6, -1.5, 1.5], z0: 26.5, z: 35, colour: 'upper', receives: true },
    { kind: 'block', rect: [27.6, 29.8, -0.9, 0.9], z0: 35, z: 44, colour: 'upper', receives: true },
    { kind: 'block', circle: [28.7, 0, 0.6], z0: 44, z: 48, colour: 'upperLight' },
    { kind: 'mast', x: 30, y: 0, legs: [], z: 85, platform: 0.3, platformZ: 60 },
    // The two quadruple 0.5-inch mounts of 1941 on the quarterdeck, beside the after superstructure.
    quad(23.9),
    // The 4-inch platforms either side of the after funnel, at the forecastle's break, and the four twin mounts.
    { kind: 'block', rect: [32.7, 42.9, 2.4, 4.8], z0: 26, z: 28, colour: 'steel', receives: true, mirror: true },
    twin(34.05),
    twin(40.6),
    // The after funnel on its casing, and the boats abaft the catapult.
    { kind: 'block', rect: [37.6, 43.3, -1.6, 1.6], z0: 27, z: 33, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [38.5, 42.4, -1.12, 1.12], z: 62 },
    { kind: 'block', rect: [44.4, 48.2, 3.3, 4.55], z0: 27, z: 31, colour: 'boat', mirror: true },
    // The catapult in its stowing position, trained athwartships and reaching out over both sides, with the seaplane
    // crane forward of it (its jib lowered aft to port, as the plan draws it) and her Walrus.
    { kind: 'block', rect: [48.45, 49.15, -7.2, 7.2], z0: 28, z: 31, colour: 'steel' },
    { kind: 'block', circle: [53.7, 0.1, 0.55], z0: 27, z: 33, colour: 'upper' },
    { kind: 'jib', from: [53.7, 0.1], to: [42.9, -4.8], z: 40, width: 0.22 },
    { kind: 'aircraft', offPlan: { plan: 'added', source: walrus, what: 'Walrus' }, spanM: 13.97, at: [[48.8, 0]], z: 36 },
    // The boats between the funnels: motor boats and the pinnace, and the dinghies inboard of them.
    { kind: 'block', rect: [51.8, 57.6, 3.1, 4.4], z0: 27, z: 31, colour: 'boat', mirror: true },
    { kind: 'block', rect: [52.2, 57.0, 1.9, 2.9], z0: 27, z: 31, colour: 'boat', mirror: true },
    // The forward funnel on its casing, the searchlight platforms abreast it, and the boiler room vent.
    { kind: 'block', rect: [54.6, 59.0, -1.5, 1.5], z0: 27, z: 33, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [55.1, 58.7, -1.1, 1.1], z: 62 },
    { kind: 'block', rect: [56.2, 59.2, 1.25, 3.2], z0: 33, z: 37, colour: 'steel', receives: true, mirror: true },
    { kind: 'searchlight', x: 57.7, y: 2.25, r: 0.45, z: 40, mirror: true },
    { kind: 'block', rect: [58.9, 60.0, -1.5, 1.5], z0: 27, z: 31, colour: 'upper' },
    // The 32-foot cutters stowed abreast the forward funnel.
    { kind: 'block', rect: [59.0, 63.9, 2.8, 4.3], z0: 27, z: 31, colour: 'boat', mirror: true },
    // The house forward of the vent, then the superstructure deck over the forecastle's houses from the signal deck to
    // B turret, and the platforms abreast the bridge.
    { kind: 'block', rect: [60.0, 61.6, -1.9, 1.9], z0: 27, z: 34, colour: 'upper', receives: true },
    { kind: 'deck', id: 'superstructure', surface: 'steel', z0: 27, z: 35, half: [[61.6, 0], [61.6, 2.0], [64.4, 2.0], [64.4, 3.0], [65.2, 3.2], [72.3, 3.1], [79.8, 1.8], [80.2, 0]] },
    { kind: 'block', rect: [64.3, 66.9, 2.9, 4.95], z0: 30, z: 35, colour: 'steel', receives: true, mirror: true },
    { kind: 'searchlight', x: 64.7, y: 4.2, r: 0.35, z: 38, mirror: true },
    // The bridge: the lower bridge, the upper (compass) bridge, the 6-inch director tower and its director, the HACS
    // director on its pedestal, and the tripod foremast abaft them.
    { kind: 'block', id: 'bridge1', half: [[65.2, 0], [65.2, 2.2], [66, 2.85], [71.2, 2.6], [72.4, 1.2], [72.6, 0]], z0: 35, z: 44, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[63.6, 0], [63.6, 1.6], [64.4, 2.9], [66.5, 3.1], [70.4, 2.7], [71.6, 1.3], [71.7, 0]], z0: 44, z: 50, colour: 'upper', receives: true },
    { kind: 'block', rect: [66.0, 68.4, -1.2, 1.2], z0: 50, z: 60, colour: 'upper', receives: true },
    { kind: 'block', circle: [67.2, 0, 1.0], z0: 60, z: 64, colour: 'upperLight' },
    { kind: 'block', circle: [64.9, 0, 0.7], z0: 50, z: 70, colour: 'upperLight' },
    { kind: 'mast', x: 62.1, y: 0, legs: [[61.2, -0.9], [61.2, 0.9]], z: 73, platform: 0.35, platformZ: 58 },
    // The Oerlikons of 1941: on B's and X's roofs, and either side of the signal deck.
    twenty(76.4, 0, 47),
    twenty(23.6, 0, 35.5),
    twenty(62.6, 1.9, 37),
    twenty(62.6, -1.9, 37),
    // The forecastle's anchor gear: the breakwater forward of A, the capstan and cable holders, and the cables.
    { kind: 'block', poly: [[82.4, -3.8], [85.0, -1.45], [85.0, 1.45], [82.4, 3.8], [82.6, 3.9], [85.25, 1.5], [85.25, -1.5], [82.6, -3.9]], z0: 27, z: 31, colour: 'steel' },
    { kind: 'block', circle: [91.9, 0, 0.33], z0: 28, z: 30, colour: 'steel' },
    { kind: 'block', circle: [89.2, 0.75, 0.35], z0: 28, z: 29.5, colour: 'steel', mirror: true },
    { kind: 'block', circle: [93.5, 0.75, 0.25], z0: 28, z: 29.5, colour: 'steel', mirror: true },
    { kind: 'chain', on: 'forecastle', points: [[89.2, -0.75], [97.3, -1.05]] },
    { kind: 'chain', on: 'forecastle', points: [[89.2, 0.75], [97.3, 1.05]] },
  ],
  leftOut: [
    { what: 'a quadruple 0.5-inch machine gun mount on the platform abreast the bridge, each side (the superstructure deck sheet, 137/2P)', at: [65.6, 66.6, -4.5, 4.5], source: refit },
  ],
}
