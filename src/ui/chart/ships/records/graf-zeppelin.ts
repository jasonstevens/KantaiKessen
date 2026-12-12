import type { OffPlan, Part, Point, ShipRecord } from '../record.ts'

/**
 * Graf Zeppelin as the 1942 programme would have completed her (the what-if `graf-zeppelin-finished`; her class's
 * data is the 1942 design). No drawing of her as finished exists, nor any of the 1942 design: her plan is ONI 204's
 * card "Graf Zeppelin - CV1" of September 1942 as printed for FM 30-50 (Office of Naval Intelligence, on Wikimedia
 * Commons, public domain; `art/plans/README.md`), a shaded plan and side view of her as the United States Navy
 * estimated her from photographs of her launch in 1938, the card saying that "certain superstructural features,
 * including AA battery disposition, vary from these drawings". A first tracing: the flight deck's outline, the
 * casemates' sponsons, the forecastle and the catapult tracks are read off the plan's pixels across her from both
 * sides (the plan enlarged fourfold), the island, its turrets and directors off the plan over a grid of hundredths
 * of her length, as simple shapes, with heights from the side view (cut at her waterline, 3.41 pixels to the foot).
 * Her hundred units are her written record's 262.5 metres over all, over the plan's ends.
 *
 * Where the record departs from the card, it says so (`offPlan`): the lifts and the island's place along her are
 * from the Royal Air Force's overhead photograph of her at Gotenhafen on 6 February 1942 (US Navy NH 78306; Commons, "German
 * aircraft carrier Graf Zeppelin at Gdynia on 6 February 1942", public domain), which shows her three lifts and the
 * island as built to 1940, where the card guessed them; and what the 1942 design added (the bulges, the curved
 * funnel cap, the fighter-director cabin on a heavier mainmast, the air search radar and the quadruple 2 cm mounts),
 * which no drawing shows, is put on from her written record, in places estimated. The 15 cm guns, hidden under the
 * flight deck's edge on the card, and the 3.7 cm twins, which it doesn't place, are put on the same way.
 */

/** Her overhead of 6 February 1942, read for the lifts and the island's place along her. */
const PHOTO = 'the Royal Air Force\'s overhead photograph of her at Gotenhafen, 6 February 1942 (US Navy NH 78306; Commons, "German aircraft carrier Graf Zeppelin at Gdynia on 6 February 1942", public domain), its stations scaled between the flight deck\'s ends'

/**
 * The island and everything on it, as the card draws them but moved 15 hundredths (39 metres) forward: the photo of
 * 6 February 1942 shows the island's shadow from about 59 to 69 and the forward lift at 72, "abreast the forward end
 * of the island" (Wikipedia, "Graf Zeppelin-class aircraft carrier", after Breyer), where the card puts the island's
 * forward end at 56.5 and draws no lift there.
 */
const SHIFT = 15
const MOVED: OffPlan = {
  plan: 'differs',
  source: `${PHOTO}: the island's shadow from about 59 to 69, the forward lift at 72 abreast its forward end (Wikipedia, "Graf Zeppelin-class aircraft carrier", after Breyer)`,
  drawn: 'the island, its turrets and directors 15 hundredths further aft, from 40 to 62',
}

/** The 1942 design's additions and the guns the card doesn't place, from her written record. */
const DESIGN_1942 = 'her written record (Wikipedia, "German aircraft carrier Graf Zeppelin" and "Graf Zeppelin-class aircraft carrier", after Whitley and Breyer): the changes proposed in 1942'
const LIGHT_AA: OffPlan = { plan: 'added', source: `${DESIGN_1942}: eleven twin 3.7 cm on sponsons and the island, as the class's data has them; no source places them, so their places are estimated`, what: 'twin 3.7 cm' }
const QUAD: OffPlan = { plan: 'added', source: `${DESIGN_1942}: the single 2 cm replaced by seven quadruple Flakvierlinge (Whitley 1985, p. 31); no source places them, so their places are estimated`, what: 'quadruple 2 cm' }

/** A twin 10.5 cm turret, its middle at x, y (the card's station, moved), trained ahead (0) or astern (180). */
function turret(x: number, y: number, dir: 0 | 180, z: number, offPlan: OffPlan = MOVED): Part {
  const at = x + SHIFT
  const end = dir === 0 ? at + 0.7 : at - 0.7
  return { kind: 'mount', offPlan, rect: [at - 0.7, at + 0.7, y - 0.6, y + 0.6], dir, barrels: [[end, y - 0.22], [end, y + 0.22]], length: 1.6, z }
}

/** A twin 3.7 cm on a small sponson at the flight deck's edge, trained outboard: starboard, and mirrored to port. */
function twin37(x: number, y: number): Part[] {
  const edge = y + 0.3
  return [
    { kind: 'tub', offPlan: LIGHT_AA, x, y, r: 0.42, z0: 42, z: 48.5, mirror: true },
    { kind: 'mount', offPlan: LIGHT_AA, rect: [x - 0.3, x + 0.3, y - 0.3, y + 0.3], dir: 90, barrels: [[x - 0.1, edge], [x + 0.1, edge]], length: 0.6, z: 50, mirror: true },
  ]
}

/** A twin 3.7 cm on the island, trained `dir`. */
function island37(x: number, y: number, dir: number, z: number): Part {
  const ahead = dir === 0
  return {
    kind: 'mount',
    offPlan: LIGHT_AA,
    rect: [x - 0.3, x + 0.3, y - 0.3, y + 0.3],
    dir,
    barrels: ahead ? [[x + 0.3, y - 0.1], [x + 0.3, y + 0.1]] : [[x - 0.1, y + 0.3], [x + 0.1, y + 0.3]],
    length: 0.6,
    z,
  }
}

/** A quadruple 2 cm Flakvierling, trained `dir` (0 ahead, 180 astern, 90 to starboard). */
function quad(x: number, y: number, dir: 0 | 90 | 180, z: number, mirror = false): Part {
  const along = dir !== 90
  const end = dir === 0 ? x + 0.3 : dir === 180 ? x - 0.3 : y + 0.3
  const barrels: Point[] = along ? [-0.18, -0.06, 0.06, 0.18].map((d): Point => [end, y + d]) : [-0.18, -0.06, 0.06, 0.18].map((d): Point => [x + d, end])
  return { kind: 'mount', offPlan: QUAD, rect: [x - 0.3, x + 0.3, y - 0.3, y + 0.3], dir, barrels, length: 0.45, z, mirror }
}

/** A domed fire-control director on the island, as the card draws one, moved with it. */
function director(x: number, y: number): Part {
  return { kind: 'block', offPlan: MOVED, circle: [x + SHIFT, y, 0.42], z0: 64, z: 70, colour: 'upperLight' }
}

/** The 15 cm casemate guns, two to a casemate, trained outboard and fore or aft: hidden under the deck on the card. */
const CASEMATES: OffPlan = { plan: 'added', source: 'her written record: sixteen 15 cm SK C/28 paired in eight armoured casemates at the corners of the upper hangar deck (Whitley 1985, p. 159; Breyer, p. 43), in the two sponsons a side the card draws; the guns are hidden under the flight deck\'s edge on the card', what: '15 cm casemate' }
function casemate(x: number, dir: number): Part[] {
  return [
    { kind: 'casemate', offPlan: CASEMATES, x: x - 0.2, y: 6.0, dir, length: 1.6, r: 0.45, z0: 20, z: 28, mirror: true },
    { kind: 'casemate', offPlan: CASEMATES, x: x + 0.2, y: 6.0, dir, length: 1.6, r: 0.45, z0: 20, z: 28, mirror: true },
  ]
}

// The flight deck's half breadth, the mean of its two sides as the plan draws them, from the rounded after end to
// the square forward end where the catapult tracks finish; narrowed forward of 76.
const FLIGHT: Point[] = [
  [0.15, 0], [0.15, 4.4], [1, 4.54], [2, 4.69], [3, 4.84], [4, 4.94], [5, 5.07], [7, 5.29], [10, 5.46], [12, 5.62], [14, 5.74], [16, 5.8],
  [18, 5.88], [22, 5.92], [25, 5.95], [72, 5.95], [74, 5.8], [76, 5.7], [78, 5.55], [79, 5.35], [82, 5.2], [93.6, 5.25], [93.6, 0],
]

export const grafZeppelin: ShipRecord = {
  name: 'Graf Zeppelin',
  asOf: 'as the 1942 design would have completed her: ONI 204\'s card of September 1942, her overhead of February 1942 and her written record',
  planLengthFt: 861,
  // Her waterline: the forecastle ahead of the flight deck as the plan draws it, from 94 to the stem; under the
  // flight deck, which hides it, her beam before the bulges, 31.5 metres (Wikipedia (German), after Gröner).
  hull: [
    [0.8, 0], [1, 2.5], [2, 3.8], [4, 4.6], [8, 5.3], [14, 5.75], [20, 6.0], [78, 6.0], [83, 5.6], [88, 5.0], [92, 4.0], [94, 3.12],
    [95, 2.85], [96, 2.52], [97, 2.1], [98, 1.59], [99, 1.03], [99.5, 0.6], [100, 0],
  ],
  hullZ: 31,
  parts: [
    // The forecastle and the open quarterdeck under the flight deck's after end, 31 feet up by the side view.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 27, z: 31, hull: { from: 0.8, to: 100, inset: 0.1 } },
    // The hangars' sides under the flight deck, from the open stern to where the side view opens out under the
    // flight deck's forward end over the forecastle.
    { kind: 'block', half: [[3, 0], [3, 4.6], [8, 5.3], [14, 5.75], [20, 5.95], [78, 5.95], [82.5, 5.6], [82.5, 0]], z0: 31, z: 46, colour: 'upper' },
    // The casemates' sponsons, two a side at each end of the hangars, beyond the flight deck's edge as the plan
    // draws them, from 8 to 31 feet by the side view.
    { kind: 'block', poly: [[30.2, 5.9], [30.4, 6.28], [31.2, 6.36], [34.0, 6.3], [34.6, 6.0], [34.6, 5.9]], z0: 8, z: 31, colour: 'upper', mirror: true },
    { kind: 'block', poly: [[83.2, 5.2], [83.8, 5.62], [84.5, 5.82], [88.2, 5.9], [89.0, 5.55], [89.6, 5.2]], z0: 8, z: 31, colour: 'upper', mirror: true },
    ...casemate(30.9, 150),
    ...casemate(33.7, 150),
    ...casemate(85.0, 30),
    ...casemate(88.0, 30),
    // The sponson the plan draws out from the starboard side at 74 to 78.5, under the forward turrets.
    { kind: 'block', poly: [[73.6, 5.8], [74.2, 6.7], [76.5, 6.8], [77.6, 6.5], [78.6, 5.5]], z0: 38, z: 46, colour: 'steel', receives: true },
    // The bulges of the 1942 design, 2.4 metres a side at the waterline: their length and height are estimated.
    {
      kind: 'block',
      offPlan: { plan: 'added', source: `${DESIGN_1942}: bulges for stability (Whitley 1985, p. 31), "a maximum width of 2.4 meters" (warhistory.org, after Breyer), beam 36.2 metres over them; their ends and height estimated`, what: 'bulge' },
      poly: [[16, 5.8], [20, 6.6], [26, 6.9], [72, 6.9], [80, 6.4], [84, 5.6]],
      z0: 0,
      z: 3,
      colour: 'upper',
      mirror: true,
    },
    // The flight deck, with the rails the plan draws along it from the catapults aft (Wikipedia: "a dual set of
    // rails led back from the catapults to the forward and midship elevators") and its other lines.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 46, z: 49, half: FLIGHT },
    { kind: 'stripes', on: 'flight', from: 1, to: 83.5, y: [-2.05, 2.05] },
    { kind: 'line', on: 'flight', points: [[76.5, 0], [84, 0]] },
    { kind: 'line', on: 'flight', points: [[30, -5.6], [40, -3.5]] },
    { kind: 'line', on: 'flight', points: [[40, -3.5], [46, -3.5]] },
    { kind: 'line', on: 'flight', points: [[7.85, -5.0], [7.85, -2.1]] },
    { kind: 'line', on: 'flight', points: [[7.85, 2.1], [7.85, 4.9]] },
    // The two catapults' tracks at the forward end, printed dark, 10 hundredths (26 metres) long.
    { kind: 'catapult', x0: 83.6, x1: 93.6, y: -3.9, width: 0.55, z: 49 },
    { kind: 'catapult', x0: 83.6, x1: 93.6, y: 3.9, width: 0.55, z: 49 },
    // The three lifts, octagonal forward and amidships and square aft, 13 by 14 metres (Breyer, p. 54), where the
    // photo shows them.
    ...[72.0, 43.4].map((x): Part => ({
      kind: 'lift',
      on: 'flight',
      offPlan: { plan: 'added', source: `${PHOTO}: the lift's middle; its size 13 by 14 metres (Breyer, p. 54)` },
      x,
      y: 0,
      length: 4.95,
      width: 5.33,
      poly: [[x - 2.48, -1.6], [x - 1.4, -2.67], [x + 1.4, -2.67], [x + 2.48, -1.6], [x + 2.48, 1.6], [x + 1.4, 2.67], [x - 1.4, 2.67], [x - 2.48, 1.6]],
    })),
    { kind: 'lift', on: 'flight', offPlan: { plan: 'added', source: `${PHOTO}: the lift's middle; its size 13 by 14 metres (Breyer, p. 54)` }, x: 15.9, y: 0, length: 4.95, width: 5.33 },
    // Arrester wires: four aft and an emergency wire either side of the middle lift (Wikipedia, after Breyer).
    { kind: 'wires', on: 'flight', offPlan: { plan: 'added', source: 'her written record: "four arrester wires ... at the after end of the flight deck with two more emergency wires located afore and abaft of the amidships elevator" (Wikipedia, "Graf Zeppelin-class aircraft carrier"); their places estimated' }, from: 4, to: 46.8, count: 6, halfWidth: 4.6, at: [4, 6.5, 9, 11.5, 40, 46.8] },

    // The island, as the card draws it and moved forward: its base along the starboard edge from the pointed after
    // end, overhanging the side to 6.9, and its forward part narrower; 64 feet up, the forward part 70.
    { kind: 'block', id: 'island', offPlan: MOVED, poly: [[44.4 + SHIFT, 5.6], [45.3 + SHIFT, 2.3], [50.5 + SHIFT, 2.2], [52 + SHIFT, 2.7], [52 + SHIFT, 6.4], [51.3 + SHIFT, 6.9], [45 + SHIFT, 6.9]], z0: 49, z: 64, colour: 'upper', receives: true },
    { kind: 'block', offPlan: MOVED, poly: [[52 + SHIFT, 2.7], [56.3 + SHIFT, 3.2], [56.6 + SHIFT, 4.9], [56 + SHIFT, 5.9], [52 + SHIFT, 6.4]], z0: 49, z: 70, colour: 'upper', receives: true },
    // The bridge tower forward of the funnel, to 86 feet, its top to 100.
    { kind: 'block', offPlan: MOVED, rect: [49.5 + SHIFT, 51.4 + SHIFT, 3.0, 5.6], z0: 64, z: 86, colour: 'upperLight', receives: true },
    { kind: 'block', offPlan: MOVED, rect: [49.8 + SHIFT, 51.1 + SHIFT, 3.4, 5.0], z0: 86, z: 100, colour: 'upperLight', receives: true },
    // The funnel, its grating on the card, 92 feet up; the 1942 design's curved cap over its mouth, turned aft.
    { kind: 'funnel', offPlan: MOVED, oval: [46.5 + SHIFT, 49.4 + SHIFT, 3.3, 4.9], z: 92, grating: true },
    {
      kind: 'block',
      offPlan: { plan: 'added', source: `${DESIGN_1942}: "a curved cap for her funnel ... to keep smoke and exhaust gases away from the armored fighter-director cabin"; its shape estimated`, what: 'funnel cap' },
      rect: [47.6 + SHIFT, 49.4 + SHIFT, 3.4, 4.8],
      z0: 90,
      z: 95,
      colour: 'upper',
    },
    // The four domed fire-control directors, a pair aft of the funnel and two forward of the bridge.
    director(45.25, 2.9),
    director(45.25, 5.0),
    director(51.6, 3.9),
    director(54.3, 4.0),
    // The mainmast abaft the funnel, 143 feet, with the 1942 design's armoured fighter-director cabin on it; the
    // foremast on the bridge tower, 120 feet, with the air search radar the 1942 design added.
    { kind: 'mast', offPlan: MOVED, x: 46.2 + SHIFT, y: 4.1, legs: [[45.4 + SHIFT, 3.6], [45.4 + SHIFT, 4.6]], z: 143, platform: 0.3, platformZ: 110 },
    {
      kind: 'block',
      offPlan: { plan: 'added', source: `${DESIGN_1942}: "a tall fighter-director tower" with "an armoured fighter-director cabin on a heavier mainmast" (Whitley 1985, p. 31); its size and height estimated`, what: 'fighter-director cabin' },
      rect: [45.6 + SHIFT, 46.8 + SHIFT, 3.5, 4.7],
      z0: 98,
      z: 106,
      colour: 'upperLight',
    },
    { kind: 'mast', offPlan: MOVED, x: 50.4 + SHIFT, y: 4.2, legs: [], z: 120, platform: 0.25, platformZ: 104 },
    {
      kind: 'block',
      offPlan: { plan: 'added', source: `${DESIGN_1942}: air search radar antennas; the mattress's place on the bridge tower and its size estimated`, what: 'air search radar' },
      rect: [50.3 + SHIFT, 50.5 + SHIFT, 3.5, 4.9],
      z0: 100,
      z: 108,
      colour: 'upper',
    },
    // The 10.5 cm twin turrets along the starboard edge: the card draws two aft of the island and two forward, the
    // nearer forward one raised; her written record has three either side, so one more at each end.
    turret(41.4, 4.1, 180, 57),
    turret(43.6, 4.1, 180, 57),
    { kind: 'block', offPlan: MOVED, rect: [57.0 + SHIFT, 58.6 + SHIFT, 3.3, 4.8], z0: 49, z: 54, colour: 'upper', receives: true },
    turret(57.8, 4.05, 0, 62),
    turret(60.8, 4.05, 0, 57),
    turret(39.2, 4.1, 180, 57, { plan: 'added', source: 'her written record: twelve 10.5 cm "paired in six turrets positioned three afore and three aft of the carrier\'s island" (Wikipedia, "Graf Zeppelin-class aircraft carrier", after Brown, p. 10), where the card draws two each side; this one placed by estimate', what: 'twin 10.5 cm turret' }),
    turret(63.8, 4.05, 0, 57, { plan: 'added', source: 'her written record: twelve 10.5 cm "paired in six turrets positioned three afore and three aft of the carrier\'s island" (Wikipedia, "Graf Zeppelin-class aircraft carrier", after Brown, p. 10), where the card draws two each side; this one placed by estimate', what: 'twin 10.5 cm turret' }),
    // The light guns of the 1942 design: eight twin 3.7 cm at the deck's edges and three on the island; seven
    // quadruple 2 cm, at the flight deck's four corners and three on the island.
    ...twin37(10, 6.1),
    ...twin37(24, 6.25),
    ...twin37(36, 6.25),
    ...twin37(50, 6.25),
    island37(44.6 + SHIFT, 5.9, 180, 66),
    island37(52.6 + SHIFT, 5.8, 90, 72),
    island37(56.0 + SHIFT, 4.2, 0, 72),
    quad(1.2, 3.9, 180, 50, true),
    quad(92.6, 4.4, 0, 50, true),
    quad(47.6 + SHIFT, 5.8, 90, 66),
    quad(48.6 + SHIFT, 2.6, 90, 66),
    quad(54.6 + SHIFT, 5.2, 90, 72),
  ],
  leftOut: [
    { what: 'the ring painted near the flight deck\'s after end', at: [2.9, 6.5, -1.8, 1.8], source: `${PHOTO}, which shows no ring there: the card's guess at a lift, replaced by the three lifts the photo shows` },
    { what: 'the forward ring, between the catapults', at: [83.8, 87.2, -1.7, 1.7], source: `${PHOTO}, which shows no ring there: the card's guess at a lift, replaced by the three lifts the photo shows` },
    { what: 'the square outline aft, under the aircraft', at: [10.3, 13.0, -2.6, 2.6], source: `${PHOTO}, which shows the after lift at 15.9 instead` },
    { what: 'the square outline amidships', at: [55.3, 60.0, -4.3, -1.1], source: `${PHOTO}, which shows the middle lift at 43.4 instead` },
    { what: 'the four aircraft parked on the flight deck', at: [8.5, 74, -2.8, 2.8], source: 'aircraft on deck, not part of the ship' },
    { what: 'the small round fittings along the flight deck inside its edges', at: [14, 70, -4.5, 4.5], source: 'too small to say what they are on the card; the light guns are put at the deck\'s edges instead' },
  ],
}
