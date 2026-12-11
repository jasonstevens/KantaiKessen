import type { OffPlan, Part, Point, ShipRecord } from '../record.ts'

/**
 * What the Kagero and Yugumo classes share, so a correction to one applies to both (`kagero.ts`, `yugumo.ts`). The
 * Yugumo class was the Kagero design repeated with small changes (Wikipedia, "Yūgumo-class destroyer", and the works
 * it cites, as the class data does): the same hull lengthened by about half a metre (119.17 metres overall to 118.5),
 * the same three twin 12.7 cm mounts, two quadruple torpedo tube mounts, two funnels and two twin 25 mm mounts, but
 * her guns in the Type D mount, elevating to 75 degrees for high-angle fire where the Kagero's Type C elevated to 55,
 * and a larger bridge whose front was raked back (the compass bridge's face sloping aft) where the Kagero's was
 * upright. From above, the two differ only at the bridge's front and in length; the gun houses of the C and D mounts
 * are the same outline at this scale.
 *
 * The shape is the Imperial Navy's own general arrangement of Kagero, "Destroyer Kagero, General Arrangement, scale
 * 1/100", made at Maizuru Navy Yard (her builder) for the Allied occupation forces and dated 29 November 1945
 * (ND-50-1010.2, NavTechJap Encl. 216), as the US Naval Technical Mission's captured plans were filmed and the National
 * Diet Library holds them (CPD-1 reel R05, frame 274; public domain; `art/plans/README.md`). Its title block gives her
 * as built: keel laid 3 September 1937, launched 27 September 1938, delivered 6 November 1939; length 116.2 m (at the
 * waterline), breadth 10.8 m, draught 3.76 m. It draws her as completed: three twin 12.7 cm mounts, the after two on
 * the centre line aft (No. 2 superfiring on the after deckhouse, No. 3 on the upper deck), two twin 25 mm mounts
 * abreast the after funnel, and no radar. The sheet draws her profile, her forecastle deck plan (the forecastle and
 * everything standing above the upper deck), her upper deck plan, her lower deck and hold, and the compass bridge and
 * shelter deck as small plans of their own.
 *
 * The plan given to the tracer is the forecastle deck plan laid on the upper deck plan in register (the sheet draws
 * them one above the other at the same stations: their frame numbers agree within 10 pixels of the film): forward of
 * the forecastle's break the forecastle deck plan alone, aft of it both, the upper deck plan's lines lighter. Her hull
 * is the tracer's outline, smoothed where the outline runs onto the accommodation ladder and the boats drawn over her
 * side at 63 to 67; everything else is read off the fitted plan over a grid of hundredths of her length, the
 * bridge's breadths from the sheet's compass bridge and shelter deck plans, and heights from the profile above her
 * waterline at the sheet's own scale (her draught of 3.76 m, 222 pixels of the film, gives 18.5 pixels to the foot).
 * The film's folds cross the sheet at five stations; at the foremast (67.5) one runs down the mast itself, so the
 * foremast's station and height are the least sure thing here.
 *
 * So this is a full tracing ("Tracing tiers", tier 1) of what the sheet draws above her upper deck, short of its
 * smallest fittings (see `leftOut`).
 *
 * Her decks: the sheet doesn't say what covered them, so they follow the destroyers' practice (`LINOLEUM`).
 */

export const LINOLEUM =
  "the Imperial Navy's practice for her destroyers' decks, as the colour drawings of her sisters show it: SnowCloudInSummer's Shigure of December 1944 (Wikimedia Commons, \"Fig of IJN DD Shigure(II) in 1944.gif\", CC BY-SA 3.0) and MacMoreno's Kagero class (Wikimedia Commons, \"Kagerō class destroyer outline and drawing.png\", CC BY-SA 4.0) both lay brown linoleum on the upper deck from a few feet forward of her stern to about the after deckhouse, and on the forecastle from the bridge to just forward of the first gun, and leave the rest bare steel. Her general arrangement doesn't show her decks' finish; the stations here are her own guns' and deckhouses'"

/** Her hull's half breadths, stern to bow: the tracer's outline of the general arrangement, smoothed. */
const HULL: Point[] = [
  [0, 0], [0.75, 0.98], [1.25, 1.35], [2.25, 2.04], [3.25, 2.51], [5, 3.03], [7.5, 3.25], [10, 3.6], [15, 3.99], [20, 4.25], [25, 4.42], [30.5, 4.55],
  [36.75, 4.62], [51.5, 4.65], [58.25, 4.6], [62.5, 4.52], [69, 4.47], [74.75, 4.41], [78.5, 4.24], [83, 3.91], [89, 3.2], [91.75, 2.77], [94.75, 2.22],
  [96.75, 1.75], [98, 1.43], [99.25, 0.93], [100, 0],
]

/** A twin 12.7 cm gun house as the plan draws it, square with its back corners cut, trained aft: its face, back, half breadth. */
function aftHouse(face: number, back: number, half: number): Point[] {
  return [[face, 0], [face, half - 0.4], [face + 0.6, half], [back, half], [back, 0]]
}

export interface DestroyerFigures {
  name: string
  lengthFt: number
  asOf: string
  /** The compass bridge's outline (its starboard half): hers. */
  compassBridge: Point[]
  /** What the compass bridge is marked with, if it isn't the plan's. */
  bridgeOffPlan?: OffPlan
  /** What every part is marked with when the plan isn't hers (Yugumo's). */
  mark?: OffPlan
}

export function kageroClass(f: DestroyerFigures): ShipRecord {
  const parts: Part[] = [
    // Her upper deck from end to end, 7 feet above the water amidships (the profile), and the forecastle from its
    // break at 70.3, 16 feet up at the bridge and rising to 21 at the stem.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 6, z: 7, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 7, z: 16, hull: { from: 70.3, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'lino', surface: 'linoleum', z0: 6, z: 7.05, hull: { from: 3, to: 23, inset: 0.35 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastleLino', surface: 'linoleum', z0: 7, z: 16.05, hull: { from: 75.3, to: 88, inset: 0.4 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    // The forecastle's fittings: the capstan and riding bitts, the cables to the hawse pipes at 97.5, the bollards.
    { kind: 'block', circle: [91.6, 0, 0.45], z0: 16, z: 17.2, colour: 'steel' },
    { kind: 'block', rect: [93.6, 94.2, -0.35, 0.35], z0: 16, z: 17, colour: 'steel' },
    { kind: 'chain', on: 'forecastle', points: [[91.6, -0.4], [97.5, -0.8]] },
    { kind: 'chain', on: 'forecastle', points: [[91.6, 0.4], [97.5, 0.8]] },
    { kind: 'dots', on: 'forecastle', at: [[95.3, -2.3], [95.7, -2.3], [95.3, 2.3], [95.7, 2.3]], r: 0.2 },
    // No. 1 mount forward, on the forecastle, trained ahead: its house from the plan (82.7 to 87.3, 1.9 either side,
    // its front rounded), its barrels to 90; 17 to 22.5 feet up (the profile).
    { kind: 'turret', dir: 0, half: [[82.7, 0], [82.7, 1.5], [83.1, 1.9], [86.7, 1.9], [87.3, 1.3], [87.4, 0]], barbette: [85.3, 1.5], barrels: [-0.8, 0.8], muzzle: 90, z0: 16, barbetteZ: 17.5, z: 22.5, barrelZ: 21, barrelWidth: 0.2 },
    // The bridge: the house on the forecastle (the reserve room and the captain's), the shelter deck level, the
    // compass bridge with the signal flat running aft round the foremast (the sheet's small plans of the two upper
    // levels give their breadths), the director tower and the 3 m rangefinder on top; heights from the profile.
    { kind: 'block', id: 'bridge1', half: [[70.4, 0], [70.4, 1.5], [70.6, 1.7], [74.7, 1.7], [75, 1.4], [75, 0]], z0: 16, z: 21, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[71.1, 0], [71.1, 1.5], [71.3, 1.73], [74.7, 1.73], [75, 1.4], [75, 0]], z0: 21, z: 25.8, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: f.compassBridge, z0: 25.8, z: 31.5, colour: 'upperLight', receives: true, ...(f.bridgeOffPlan ? { offPlan: f.bridgeOffPlan } : {}) },
    { kind: 'block', rect: [70.4, 72, -0.9, 0.9], z0: 31.5, z: 37, colour: 'upper' },
    { kind: 'block', rect: [70.9, 71.5, -1.27, 1.27], z0: 37, z: 39.5, colour: 'steel' },
    // The tripod foremast abaft the bridge, its legs to the forecastle at 69.8, its yard at 55 feet.
    { kind: 'mast', x: 68.4, y: 0, legs: [[69.8, -0.9], [69.8, 0.9]], z: 66, platform: 0.3, platformZ: 55 },
    // The boats on the forecastle abreast the bridge: the 7 m cutter to port, the dinghy to starboard.
    { kind: 'block', poly: [[71, -3.9], [75, -3.8], [77.1, -2.6], [75, -2.5], [71, -3.1]], z0: 16, z: 18, colour: 'boat' },
    { kind: 'block', poly: [[71, 3.9], [71, 3.1], [75, 2.5], [77.1, 2.6], [75, 3.8]], z0: 16, z: 18, colour: 'boat' },
    // Two ventilators on the upper deck at the forecastle's break.
    { kind: 'block', circle: [68.4, 0.9, 0.45], z0: 7, z: 11, colour: 'upperLight', mirror: true },
    // The fore funnel, its casing to 15 feet, its cap 36 feet up (the profile: raked, 34 at its front, 36.5 aft).
    { kind: 'block', rect: [58.5, 65, -1.6, 1.6], z0: 7, z: 15, colour: 'upper' },
    { kind: 'funnel', capsule: [59.9, 63.6, -1.4, 1.4], z: 36, grating: true },
    // The torpedo reload lockers either side of the fore funnel ("torpedo shed"), 58.4 to 67.3.
    { kind: 'block', rect: [58.4, 67.3, 1.4, 2.6], z0: 7, z: 11, colour: 'upper', mirror: true },
    // No. 1 quadruple torpedo tube mount on its deckhouse, 51.8 to 56.4, 2.2 either side.
    { kind: 'block', rect: [51.8, 56.4, -2.2, 2.2], z0: 7, z: 10.5, colour: 'upper', receives: true },
    { kind: 'block', circle: [54.2, 0, 1.5], z0: 10.5, z: 11.2, colour: 'steel' },
    { kind: 'block', rect: [52, 56.8, -1.1, 1.1], z0: 11, z: 16, colour: 'upperLight' },
    // The after funnel, its cap 31 feet up, and the platform abaft it with the two twin 25 mm mounts in their tubs.
    { kind: 'funnel', capsule: [47, 49.9, -1, 1], z: 31, grating: true },
    { kind: 'block', rect: [46.5, 52, -2, 2], z0: 7, z: 19.5, colour: 'upper', receives: true },
    { kind: 'tub', x: 50.8, y: 2.6, r: 0.9, z0: 17, z: 20, mirror: true },
    { kind: 'mount', rect: [50.45, 51.15, 2.3, 2.9], dir: 90, barrels: [[50.65, 2.9], [50.95, 2.9]], length: 1, z: 21, mirror: true },
    // The 90 cm searchlight on its tower, 43.7 to 46.2.
    { kind: 'block', rect: [43.7, 46.2, -0.8, 0.8], z0: 7, z: 20.5, colour: 'upper' },
    { kind: 'searchlight', x: 45, y: 0, r: 0.5, z: 23 },
    // The boats aft: the 15 m motor boat to port and a dinghy to starboard, on the upper deck's edge.
    { kind: 'block', rect: [43.8, 49.6, -4.3, -3.6], z0: 7, z: 9.5, colour: 'boat' },
    { kind: 'block', rect: [44, 48.9, 3.1, 4.2], z0: 7, z: 9, colour: 'boat' },
    // No. 2 quadruple torpedo tube mount on the upper deck, its turntable at 40.2.
    { kind: 'block', circle: [40.2, 0, 1.5], z0: 7, z: 9.5, colour: 'steel' },
    { kind: 'block', rect: [37.8, 42.6, -1.1, 1.1], z0: 9.5, z: 16.5, colour: 'upperLight' },
    // The after deckhouse, 23.3 to 35.7, its after end the round platform No. 2 mount stands on; the mainmast and
    // the 2 m rangefinder on it.
    { kind: 'block', id: 'afterHouse', half: [[23.3, 0], [23.3, 1.4], [24.2, 2.3], [25.6, 2.65], [35.7, 2.7], [35.7, 0]], z0: 7, z: 14, colour: 'upper', receives: true },
    { kind: 'mast', x: 31.4, y: 0, legs: [[33.6, 0]], z: 49, platform: 0.25, platformZ: 39 },
    { kind: 'block', circle: [34.4, 0, 0.45], z0: 14, z: 19, colour: 'upper' },
    { kind: 'block', rect: [34.15, 34.65, -0.85, 0.85], z0: 19, z: 20.5, colour: 'steel' },
    // No. 2 mount, superfiring, trained aft: its house 24.9 to 29.5 on the after deckhouse, barrels to 22.1.
    { kind: 'turret', dir: 180, half: aftHouse(24.9, 29.5, 1.85), barbette: [26.9, 1.3], barrels: [-0.8, 0.8], muzzle: 22.1, z0: 14, barbetteZ: 16, z: 21.5, barrelZ: 20.5, barrelWidth: 0.2 },
    // No. 3 mount, on the upper deck, trained aft: its house 17.6 to 21.4 (the upper deck plan's outline), barrels to 14.9.
    { kind: 'turret', dir: 180, half: aftHouse(17.6, 21.4, 1.7), barbette: [19.8, 1.2], barrels: [-0.8, 0.8], muzzle: 14.9, z0: 7, barbetteZ: 9.5, z: 15.5, barrelZ: 13.5, barrelWidth: 0.2 },
  ]
  return {
    name: f.name,
    asOf: f.asOf,
    planLengthFt: f.lengthFt,
    hull: HULL,
    hullZ: 7,
    parts: f.mark ? parts.map((p) => ('offPlan' in p && p.offPlan ? p : { ...p, offPlan: f.mark }) as Part) : parts,
    leftOut: [
      { what: 'the torpedo rails on the upper deck, either side from the stern to the torpedo tubes', at: [5, 60, -4.2, 4.2], source: 'the plan itself: a reload track on the deck, too fine to draw at the chart\'s scale' },
      { what: 'the depth charge rails and throwers, the paravanes and the steering gear hatches aft', at: [0, 14, -3.5, 3.5], source: 'too small to draw at the chart\'s scale; the sheet draws them as outlines among the deck\'s labels' },
      { what: 'the accommodation ladders drawn out over her side at 63 to 67', at: [63, 67, -5.5, 5.5], source: 'rigged in harbour only' },
      { what: 'the training arcs drawn round the gun mounts and the torpedo tubes', at: [14, 90, -4.5, 4.5], source: 'the plan itself: construction lines, not fittings' },
    ],
  }
}

/** The compass bridge's outline as the sheet's own small plan draws it (Kagero's): its round front, its body 1.73 either side, the signal flat narrowing aft to the foremast. */
export const KAGERO_BRIDGE: Point[] = [[67.4, 0], [67.4, 0.15], [69.7, 1.5], [70, 1.73], [74.6, 1.73], [75.1, 1.3], [75.3, 0.6], [75.3, 0]]

/** What a later light fit changes in a Kagero or Yugumo record, each change with its source. */
export interface LightFit {
  name: string
  asOf: string
  /** The twin 25 mm on a bandstand before the bridge. */
  bridgeTwin?: OffPlan
  /** The after funnel's twins replaced by triples. */
  funnelTriples?: OffPlan
  /** Two triples on a platform abaft the fore funnel (the Yugumo class's last ships). */
  foreFunnelTriples?: OffPlan
  /** No. 2 mount landed for two triples on its platform. */
  mountTriples?: OffPlan
}

/** A triple 25 mm mount in its tub at x, y and its mirror, trained outboard. */
function triple(x: number, y: number, r: number, z0: number, z: number, offPlan: OffPlan): Part[] {
  return [
    { kind: 'tub', x, y, r, z0, z, mirror: true, offPlan },
    { kind: 'mount', rect: [x - 0.4, x + 0.4, y - 0.35, y + 0.35], dir: 90, barrels: [[x - 0.25, y + 0.35], [x, y + 0.35], [x + 0.25, y + 0.35]], length: 1.1, z: z + 1, mirror: true, offPlan },
  ]
}

const isFunnelTwin = (p: Part) => (p.kind === 'tub' && p.x === 50.8) || (p.kind === 'mount' && p.rect[0] === 50.45)
const isNo2 = (p: Part) => p.kind === 'turret' && p.barbette[0] === 26.9

/** A record of the class (`kageroClass`) with a later light fit: the plan's parts the fit took away, and its new ones. */
export function withLightFit(base: ShipRecord, fit: LightFit): ShipRecord {
  const parts = base.parts.filter((p) => !(fit.funnelTriples && isFunnelTwin(p)) && !(fit.mountTriples && isNo2(p)))
  if (fit.bridgeTwin) {
    // On a bandstand on the forecastle before the bridge, trained ahead (its station estimated).
    parts.push(
      { kind: 'tub', x: 76.4, y: 0, r: 0.9, z0: 16, z: 19, offPlan: fit.bridgeTwin },
      { kind: 'mount', rect: [76.05, 76.75, -0.35, 0.35], dir: 0, barrels: [[76.75, -0.15], [76.75, 0.15]], length: 1, z: 20, offPlan: fit.bridgeTwin },
    )
  }
  if (fit.funnelTriples) parts.push(...triple(50.8, 2.6, 0.95, 17, 20, fit.funnelTriples))
  if (fit.foreFunnelTriples) {
    parts.push({ kind: 'block', rect: [56.6, 58.4, -3, 3], z0: 7, z: 13, colour: 'upper', receives: true, offPlan: fit.foreFunnelTriples })
    parts.push(...triple(57.5, 2.2, 0.9, 13, 15.5, fit.foreFunnelTriples))
  }
  if (fit.mountTriples) parts.push(...triple(26.9, 1.15, 0.95, 14, 16.5, fit.mountTriples))
  return { ...base, name: fit.name, asOf: fit.asOf, parts }
}
