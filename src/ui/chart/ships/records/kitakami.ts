import type { LeftOut, OffPlan, Part, ShipRecord } from '../record.ts'
import { AFTER_HOUSE, BRIDGE, BRIDGE_GUNS, DECKS, FORWARD_GUNS, HULL, kuma, MIDSHIPS } from './kuma.ts'

/**
 * Kitakami and Oi as they were rebuilt, three records from the Kuma class's (`kuma.ts`, traced from ONI 41-42's sheet
 * of October 1942, which draws the five as one class before the war), as `soryuClass.ts` shares Soryu's: the hull,
 * decks, funnels, bridge and masts are Kuma's, and everything the rebuilds changed is marked as a departure from
 * that sheet with its source. No plan of either ship in any of her rebuilt fits under a free licence was found
 * (survey of 12 December 2026: ONI 41-42 and FM 30-50 draw them as Kuma; ONI 222-J has dropped the class); the
 * one drawing of either rebuilt is the Second Demobilization Bureau's sketch of Kitakami as a kaiten carrier in
 * "Japanese Naval Vessels at the End of War" (25 April 1947, page 12; the National Diet Library's film of it, CPD-1
 * reel R01, frame 44, public domain), a freehand profile with a sketch of her after deck, not to scale aft. It gives
 * the sponsons' length, measured against her funnels, and the kaiten carrier's fit.
 *
 * - `kitakami`: the torpedo cruisers, from their conversion of August to September 1941 to August 1942: the three
 *   after guns, the catapult and the old tubes off, ten quadruple 24-inch mounts on sponsons along her upper deck,
 *   five a side.
 * - `kitakamiTransport`: as fast transports, from their rebuild at Kure and Yokosuka of August to September 1942:
 *   the after four mounts off (six left), a 14-metre landing craft a side abaft them.
 * - `kitakamiKaiten`: Kitakami as a kaiten carrier, completed at Sasebo in January 1945: every 5.5-inch gun off,
 *   a twin 12.7 cm mount forward and aft, and eight kaiten on rails along her upper deck, four a side.
 *
 * Their light guns (two twin 25 mm in 1941, two triples added in 1942, and the kaiten carrier's twelve triple and
 * thirty-one single mounts) are not drawn: nothing found places them beyond the 1947 sketch's arrows. The kaiten
 * carrier's stern, cut away into a launching overhang, is drawn as Kuma's. A first tracing at most ("Tracing tiers",
 * tier 2), and no better than her written record where she departs from the sheet.
 */

const SHEET_1947 =
  "the Second Demobilization Bureau's \"Japanese Naval Vessels at the End of War\" (25 April 1947), page 12, Kitakami (National Diet Library, CPD-1 reel R01, frame 44, public domain)"

const CONVERSION = `the conversion of August to September 1941, as combinedfleet.com's tabular records of movement of Kitakami and Oi (B. Hackett and S. Kingsepp) and ${SHEET_1947} record it: the three after 5.5-inch guns, the catapult and the 21-inch tubes taken off, and ten quadruple 24-inch mounts on long sponsons along her upper deck, five a side`

const SPONSONS = `${CONVERSION}. Their length is the 1947 sheet's profile's ("sponson for T.T. but used as M.G. platforms"), from abreast the mainmast to the torpedo well, measured against her funnels; their breadth, about 2 metres outboard of her side, is estimated from it`

const MOUNT_STATIONS = `${CONVERSION}. No drawing of the torpedo cruisers' fit was found, so the mounts are spaced evenly along the sponsons, not placed from a plan`

/** What the conversion took off, as the Kuma sheet draws it. */
const CONVERTED_OFF: LeftOut[] = [
  { what: 'Gun 5, abaft the catapult', at: [35.5, 39.6, -0.7, 0.75], source: CONVERSION },
  { what: 'Gun 6, on its platform abaft the mainmast', at: [25.5, 29.8, -0.85, 0.75], source: CONVERSION },
  { what: 'Gun 7, on the round platform aft', at: [13.7, 17.9, -0.7, 0.7], source: CONVERSION },
  { what: 'The catapult, trained to port, and its pedestal', at: [28.8, 39.9, -4.1, 3], source: CONVERSION },
  { what: 'The twin 21-inch tubes in the well, one a side', at: [65.9, 69.5, -3.8, 3.8], source: CONVERSION },
]

/** The sponsons along her upper deck, one a side, 17 feet up with the deck. */
function sponsons(offPlan: OffPlan): Part[] {
  return [1, -1].map((s): Part => ({
    kind: 'deck',
    id: s > 0 ? 'sponsonStarboard' : 'sponsonPort',
    surface: 'linoleum',
    z0: 10,
    z: 17,
    poly: [[26.5, s * 3.6], [26.5, s * 4.3], [28.5, s * 5.1], [63.8, s * 5.1], [65.2, s * 4.6], [65.2, s * 3.6]],
    offPlan,
  }))
}

/** A quadruple 24-inch mount at x, one a side, stowed fore and aft. */
function tubes(x: number, offPlan: OffPlan): Part {
  const y = 4.35
  return { kind: 'mount', rect: [x - 1.3, x + 1.3, y - 0.55, y + 0.55], dir: 0, barrels: [[x + 1.3, y - 0.42], [x + 1.3, y - 0.14], [x + 1.3, y + 0.14], [x + 1.3, y + 0.42]], length: 2.2, z: 21, mirror: true, offPlan }
}

const MOUNTS = [30.5, 37.5, 44.5, 51.5, 58.5]

export const kitakami: ShipRecord = {
  name: 'Kuma class torpedo cruisers (Kitakami and Oi)',
  asOf: 'as converted in 1941, to August 1942',
  planLengthFt: kuma.planLengthFt,
  hull: HULL,
  hullZ: kuma.hullZ,
  parts: [
    ...DECKS,
    ...sponsons({ plan: 'added', what: 'the torpedo sponsons', source: SPONSONS }),
    ...MOUNTS.map(x => tubes(x, { plan: 'added', what: 'a quadruple 24-inch torpedo mount', source: MOUNT_STATIONS })),
    ...AFTER_HOUSE,
    ...MIDSHIPS,
    ...BRIDGE,
    ...BRIDGE_GUNS,
    ...FORWARD_GUNS,
  ],
  leftOut: CONVERTED_OFF,
}

const TRANSPORT =
  `their rebuild of August to September 1942: the after four quadruple mounts landed at Yokosuka on 10 September to make room for four Daihatsu and three AA guns, six left (Wikipedia (Japanese), "北上 (軽巡洋艦)", after the 9th Sentai's war diary and 田村, "「北上」型の雷装の変遷", p. 125; combinedfleet.com's tabular records of movement of Kitakami and Oi; classes/kitakami-transport.json says how the 1947 sheet's "8 T.T. removed" is read), with ${SHEET_1947}: "also several 14 m daihatsu (landing crafts) mounted on deck"`

const DAIHATSU = `${TRANSPORT}. One 14-metre daihatsu a side, on the sponson abaft the mounts left, in the after mounts' place; Kitakami carried four and Oi two (their records of movement), and where the others stood is not recorded`

export const kitakamiTransport: ShipRecord = {
  name: 'Kuma class fast transports (Kitakami and Oi)',
  asOf: 'as rebuilt in September 1942',
  planLengthFt: kuma.planLengthFt,
  hull: HULL,
  hullZ: kuma.hullZ,
  parts: [
    ...DECKS,
    ...sponsons({ plan: 'added', what: 'the torpedo sponsons', source: SPONSONS }),
    ...MOUNTS.slice(2).map(x => tubes(x, { plan: 'added', what: 'a quadruple 24-inch torpedo mount', source: MOUNT_STATIONS })),
    { kind: 'block', capsule: [27.5, 36.1, 3.3, 4.9], z0: 17, z: 21, colour: 'boat', mirror: true, offPlan: { plan: 'added', what: 'a 14-metre landing craft', source: DAIHATSU } },
    ...AFTER_HOUSE,
    ...MIDSHIPS,
    ...BRIDGE,
    ...BRIDGE_GUNS,
    ...FORWARD_GUNS,
  ],
  leftOut: CONVERTED_OFF,
}

const KAITEN = `${SHEET_1947}: rebuilt as a kaiten carrier at Sasebo, completed in December 1944; "2 12.7 cm H.A. guns", "8 kaitens", "can carry 8 kaitens 4 in each side of U.D. on rails, which can be launched by means of winch from her stern"; its profile and sketch of her after deck`

const KAITEN_OFF: LeftOut[] = [
  ...CONVERTED_OFF,
  { what: 'Guns 1 and 2 on the forecastle', at: [80.1, 90.3, -0.7, 0.7], source: `${KAITEN}: no 14 cm guns, a twin 12.7 cm mount forward` },
  { what: 'Guns 3 and 4 abreast the bridge', at: [72.4, 76.1, -3.8, 3.8], source: `${KAITEN}: no 14 cm guns` },
]

/** A twin 12.7 cm high-angle mount at x on the centre line. */
function twin(x: number, z: number, where: string): Part {
  return { kind: 'mount', rect: [x - 0.9, x + 0.9, -0.85, 0.85], dir: 0, barrels: [[x + 0.9, -0.3], [x + 0.9, 0.3]], length: 2.4, z, offPlan: { plan: 'added', what: `the twin 12.7 cm mount ${where}`, source: `${KAITEN}: the profile draws one on the forecastle where gun 1 stood, and the sketch one on the after house` } }
}

const RAILS = `${KAITEN}. The sketch is not to scale, so they are laid end to end along her sides from the after gun's old platform forward, each 14.75 metres long and a metre across (the Type 1 kaiten)`

export const kitakamiKaiten: ShipRecord = {
  name: 'Kitakami (kaiten carrier)',
  asOf: 'as rebuilt in 1944-45',
  planLengthFt: kuma.planLengthFt,
  hull: HULL,
  hullZ: kuma.hullZ,
  parts: [
    ...DECKS,
    ...sponsons({ plan: 'added', what: 'the old torpedo sponsons, with light guns on them', source: SPONSONS }),
    ...[17, 26.3, 35.6, 44.9].map((x): Part => ({ kind: 'block', capsule: [x, x + 9, 3, 3.6], z0: 17, z: 18.8, colour: 'steel', mirror: true, offPlan: { plan: 'added', what: 'a kaiten on its rails', source: RAILS } })),
    ...AFTER_HOUSE,
    twin(20.6, 32, 'on the after house'),
    ...MIDSHIPS,
    ...BRIDGE,
    twin(86.9, 26.5, 'on the forecastle'),
  ],
  leftOut: KAITEN_OFF,
}
