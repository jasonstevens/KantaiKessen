import type { OffPlan, Part, Point, ShipRecord } from '../record.ts'
import { TROMP_DECKS, TROMP_HULL } from './tromp.ts'

/**
 * Jacob van Heemskerck as an anti-aircraft cruiser, as she was completed at Portsmouth in February 1941 and served to
 * 1943. No plan view of her in this fit was found: of her own sheets in the Nationaal Archief (4.MST, public domain,
 * the user's decision of 11 December 2026), inv. 3493 ("Algemeen plan, indeling", drawing Z71, 21 March 1940) is the
 * Dutch yard's deck plan of her from before she was towed to Britain, with an armament she never carried (two twin
 * mounts forward and four abreast in pairs aft), and inv. 3494 draws only her lower decks. What draws her in this fit
 * is inv. 3492, the Navy's outboard profile marked by hand "Hr.Ms. Jacob van Heemskerck, toestand 1940 tot 1943" (her
 * state from 1940 to 1943), photographed in two parts, joined in register (within 11 grey levels over the overlap),
 * levelled on its waterline and scaled to her length between her deck ends: 11.2 pixels to the foot.
 *
 * So her record is Tromp's hull and decks (`tromp.ts`, traced from Tromp's sheets of 1939), the two ships being one
 * design, whose outline the March 1940 deck plan draws the same (the tentdek's round after end, the waist narrowing to
 * its house, the forecastle); and everything standing on them is read off the profile, at its stations and heights,
 * each part `offPlan` with the profile as its source. A profile gives no breadths: where a part stands where Tromp has
 * one like it (the forward houses, the bridge's levels, the boats, the funnel casing) it is given Tromp's breadths;
 * the rest are judged, and say so.
 *
 * The profile draws four twin 4-inch mounts (on the quarterdeck, on a raised platform over the waist house, and A and
 * B forward), one four-barrelled pom-pom on the after house, the high-angle director's lattice tower abaft the boats,
 * Oerlikons in tubs at 30.9 and 43.8 hundredths of her length, two tripod masts, the black-topped funnel and the HACS
 * director over the bridge; no torpedo tubes, no aircraft. Every written source gives her five twin mounts, and
 * Schedel ("Ask Infoser", Warship International, 2001, pp. 136-137, via Wikipedia, "Tromp-class cruiser") says where:
 * three where Tromp had her turrets, "and a turret on each side where the torpedo tubes and aircraft were planned".
 * The profile, an outboard view, draws the near one of that pair; the record draws both, abreast on the raised
 * platform at Tromp's tubes' station, their breadth judged from Tromp's tubes (`tromp.ts`), the platform widened to
 * carry them.
 *
 * Tier: from a side view on a sister's traced hull ("Tracing tiers", tier 4 for what stands on her decks).
 */

const PROFILE =
  'the Navy\'s outboard profile of her in her 1940-1943 state (Nationaal Archief 4.MST inv. 3492, "toestand 1940 tot 1943", public domain), which gives its station and height'
const judged = (what: string, breadth: string): OffPlan => ({ plan: 'added', source: `${PROFILE}; ${breadth}`, what })
const asTromp = (what: string): OffPlan => judged(what, 'its breadth as Tromp\'s like part (`tromp.ts`)')
const guess = (what: string): OffPlan => judged(what, 'its breadth judged, no plan of her in this fit being found')

/** A twin 4-inch Mark XIX mounting, its shield end on and its two barrels, as the profile draws them. */
function twin4in(from: number, to: number, dir: 0 | 180, length: number, z: number): Part {
  const face = dir === 0 ? to : from
  return { kind: 'mount', rect: [from, to, -1.0, 1.0], dir, barrels: [[face, -0.3], [face, 0.3]], length, z, offPlan: guess('twin 4-inch mounting') }
}

const WAIST =
  `${PROFILE}, which draws the near one; Schedel, "Ask Infoser", Warship International 38:2 (2001), pp. 136-137, via Wikipedia, "Tromp-class cruiser": "a turret on each side where the torpedo tubes and aircraft were planned"; their breadth judged from Tromp's tubes (\`tromp.ts\`)`

/** The waist's pair of twin 4-inch mountings abreast, trained forward, the starboard one mirrored to port. */
function waistPair(from: number, to: number, y: number, length: number, z: number): Part {
  return { kind: 'mount', rect: [from, to, y - 1.0, y + 1.0], dir: 0, barrels: [[to, y - 0.3], [to, y + 0.3]], length, z, mirror: true, offPlan: { plan: 'added', source: WAIST, what: 'twin 4-inch mounting' } }
}

/** A single Oerlikon in its tub, mirrored. */
function oerlikon(x: number, y: number, z0: number, z: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.55, z0, z, mirror: true, offPlan: guess('Oerlikon tub') },
    { kind: 'gun', x, y, r: 0.2, dir: 0, length: 0.8, z: z + 1.5, mirror: true, offPlan: guess('20 mm Oerlikon') },
  ]
}

const BRUGDEK: Point[] = [[65.76, 0], [66.7, 2.75], [67.68, 2.8], [67.68, 4.5], [68.57, 4.57], [70.23, 4.63], [72.1, 4.37], [73.66, 3.64], [74.7, 2.7], [75.22, 1.98], [75.64, 1.35], [75.69, 0]]

export const jacobVanHeemskerck: ShipRecord = {
  name: 'Jacob van Heemskerck',
  asOf: '1941-1943: as completed as an anti-aircraft cruiser, from her profile of 1940-1943 on Tromp\'s hull',
  planLengthFt: 433.1,
  hull: TROMP_HULL,
  hullZ: 12.5,
  parts: [
    ...TROMP_DECKS,
    // The quarterdeck's twin 4-inch on its bandstand, trained aft (10.0 to 16.4; its shield 12.2 to 14.6, 21.9 feet).
    { kind: 'block', rect: [10.0, 16.4, -2.0, 2.0], z0: 12.5, z: 16.5, colour: 'steel', receives: true, offPlan: guess('bandstand') },
    twin4in(12.2, 14.55, 180, 1.5, 21.9),
    // The after house, 23.3 feet up, with the pom-pom on it trained aft.
    { kind: 'block', id: 'afterHouse', rect: [16.6, 22.05, -2.5, 2.5], z0: 12.5, z: 23.3, colour: 'steel', receives: true, offPlan: guess('after house') },
    { kind: 'mount', rect: [18.0, 20.0, -1.0, 1.0], dir: 180, barrels: [[18.0, -0.45], [18.0, -0.15], [18.0, 0.15], [18.0, 0.45]], length: 1.0, z: 29, offPlan: guess('four-barrelled pom-pom') },
    // The boats on the tentdek, as Tromp's.
    { kind: 'block', capsule: [23.4, 27.0, -3.6, -2.05], z0: 20, z: 23.5, colour: 'boat', mirror: true, offPlan: asTromp('boat') },
    // The high-angle director on its lattice tower, 36 feet to its top.
    { kind: 'block', rect: [27.6, 29.6, -0.8, 0.8], z0: 20, z: 32.5, colour: 'upper', offPlan: guess('director tower') },
    { kind: 'block', circle: [28.6, 0, 0.9], z0: 32.5, z: 36, colour: 'upperLight', offPlan: guess('high-angle director') },
    ...oerlikon(30.85, -3.3, 20, 25.8),
    // The raised platform over the waist house, 23.2 feet up, with the pair of twin 4-inch abreast on it, trained
    // forward, where Tromp has her torpedo tubes.
    { kind: 'block', rect: [35.1, 40.7, -3.9, 3.9], z0: 20, z: 23.2, colour: 'steel', receives: true, offPlan: { plan: 'added', source: WAIST, what: 'gun platform' } },
    waistPair(37.0, 39.1, 2.6, 1.5, 27.6),
    ...oerlikon(43.8, -3.6, 20, 24.7),
    // The mainmast, a tripod with its legs forward, 102 feet, and the boat crane's jib.
    { kind: 'mast', x: 46.8, y: 0, legs: [[49.9, -1.5], [49.9, 1.5]], z: 102, platform: 0.4, platformZ: 82, offPlan: guess('mainmast') },
    { kind: 'jib', from: [46.9, 0], to: [52.6, 0], z: 40, width: 0.2, offPlan: guess('crane jib') },
    { kind: 'block', capsule: [49.85, 55.95, -4.4, -2.9], z0: 20, z: 24.5, colour: 'boat', mirror: true, offPlan: asTromp('boat') },
    { kind: 'block', capsule: [49.85, 55.95, -2.2, -0.6], z0: 20, z: 24.5, colour: 'boat', mirror: true, offPlan: asTromp('boat') },
    // The searchlight tower abaft the funnel, 33.6 feet, and the funnel, black-topped, 47 feet.
    { kind: 'block', rect: [56.1, 58.15, -1.2, 1.2], z0: 20, z: 33.6, colour: 'steel', receives: true, offPlan: guess('searchlight platform') },
    { kind: 'searchlight', x: 57.1, y: 0, r: 0.5, z: 37, offPlan: guess('searchlight') },
    { kind: 'block', rect: [57.0, 65.8, -2.25, 2.25], z0: 20, z: 26, colour: 'steel', receives: true, offPlan: asTromp('funnel casing') },
    { kind: 'funnel', oval: [58.5, 63.85, -1.75, 1.75], z: 47, blackTop: true, offPlan: asTromp('funnel') },
    { kind: 'block', capsule: [59.2, 65.7, -4.2, -2.6], z0: 20, z: 24, colour: 'boat', offPlan: asTromp('boat') },
    { kind: 'block', capsule: [59.2, 65.5, 2.6, 4.4], z0: 20, z: 24, colour: 'boat', offPlan: asTromp('boat') },
    // The forward superstructure: the house on the forecastle and the Onderbrugdek over it, 27.5 feet, as Tromp's.
    { kind: 'block', id: 'fwdHouse', half: [[66.0, 0], [66.0, 2.9], [79.6, 2.9], [80.3, 2.5], [80.9, 1.6], [81.2, 0]], z0: 20, z: 27.5, colour: 'steel', receives: true, offPlan: asTromp('forward house') },
    {
      kind: 'block',
      id: 'onderbrugdek',
      half: [[65.9, 0], [65.9, 4.37], [76.3, 4.37], [77.3, 4.0], [78.47, 3.65], [79.6, 3.1], [80.4, 2.4], [81.0, 1.5], [81.3, 0.6], [81.3, 0]],
      z0: 26.5,
      z: 27.5,
      colour: 'steel',
      receives: true,
      offPlan: asTromp('Onderbrugdek'),
    },
    twin4in(76.7, 78.8, 0, 1.7, 37),
    // The house on it to 33.6 feet, the bridge deck, the bridge front and the compass platform (39.8 feet), the
    // director control house and the HACS director over it, 57.4 feet to its top.
    { kind: 'block', id: 'cabins', half: [[66.0, 0], [66.0, 3.0], [74.0, 3.0], [74.6, 2.0], [74.6, 0]], z0: 27.5, z: 33.6, colour: 'upper', receives: true, offPlan: asTromp('cabins') },
    { kind: 'block', id: 'brugdek', half: BRUGDEK, z0: 32.6, z: 33.6, colour: 'steel', receives: true, offPlan: asTromp('Brugdek') },
    { kind: 'block', rect: [68.7, 74.2, -1.9, 1.9], z0: 33.6, z: 38.8, colour: 'upper', receives: true, offPlan: guess('bridge') },
    { kind: 'block', id: 'compassPlatform', rect: [65.4, 74.6, -1.9, 1.9], z0: 38.8, z: 39.8, colour: 'steel', receives: true, offPlan: guess('compass platform') },
    { kind: 'block', rect: [68.4, 75.1, -1.3, 1.3], z0: 39.8, z: 45.9, colour: 'upper', receives: true, offPlan: guess('director control house') },
    { kind: 'block', circle: [71.35, 0, 0.5], z0: 45.9, z: 50.6, colour: 'upper', offPlan: guess('director pedestal') },
    { kind: 'block', circle: [71.35, 0, 1.0], z0: 50.6, z: 57.4, colour: 'upperLight', offPlan: guess('HACS director') },
    ...oerlikon(72.5, -3.6, 32.6, 36),
    // The foremast, a tripod with its legs forward, 102 feet, its spotting top 73 feet up.
    { kind: 'mast', x: 66.0, y: 0, legs: [[67.5, -1.4], [67.5, 1.4]], z: 102, platform: 1.0, platformZ: 73, offPlan: guess('foremast') },
    // A on the forecastle, trained forward (30.6 feet), and the capstans and cables as Tromp's.
    twin4in(82.8, 85.0, 0, 1.6, 30.6),
    { kind: 'block', circle: [90.5, -0.87, 0.5], z0: 20, z: 21.5, colour: 'upperLight', mirror: true, offPlan: asTromp('capstan') },
    { kind: 'chain', on: 'forecastle', points: [[90.95, -0.8], [95.3, -0.4]] },
    { kind: 'chain', on: 'forecastle', points: [[90.95, 0.8], [95.3, 0.4]] },
  ],
}
