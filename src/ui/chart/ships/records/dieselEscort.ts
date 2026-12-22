import type { OffPlan, Part, Point } from '../record.ts'
import { curve } from './curve.ts'
import { anchors, box, director, ESCORT_FT, offPlan, round, racks, threeInch, throwers, twenty, whaleboat } from './escortParts.ts'
import { fittings } from './fittings.ts'

/**
 * What the Edsall and the Cannon class destroyer escorts had alike: the long hull with three 3-inch guns, diesels under
 * a low wide stack, and the tall bridge. The two were built from sister designs, so their booklets of general plans
 * draw the same parts within a foot or two of one another; where each has them is `at`, read off its own booklet, and
 * what only one of them had is in its own record.
 */
const { bitts, float, light, multiple, tubes } = fittings(ESCORT_FT)

const MAIN = 10.5
const BOW = 17
const HOUSE = 18.2
const FORWARD = 19
export const DIESEL = { MAIN, BOW, HOUSE, FORWARD, BRIDGE: 26.6, TOP: 34 }
const { BRIDGE, TOP } = DIESEL

export interface DieselStations {
  /** No. 3 gun's pivot, the first of the depth charge throwers' and the after house's after end. */
  gun3: number
  throwers: number[]
  house: number
  /** The after 40 mm and its director. */
  forty: number
  director: number
  /** The bridge house's after end on the superstructure deck, its shoulder and its front. */
  bridgeHouse: [number, number, number]
  /** The navigating bridge's after end, its shoulder and its front; and the pilot house's after end, shoulder and front. */
  bridge: [number, number, number]
  pilotHouse: [number, number, number]
  /** The top of the steering station: its after end, the lookouts' sponsons from and to, the sound hut's after end and the front. */
  top: [number, number, number, number, number]
  mast: number
  /** No. 2 gun, its blast shield's front, and No. 1 gun. */
  gun2: number
  blast: number
  gun1: number
  /** The forward pair of 20 mm. */
  forward20: number
  capstan: number
}

/** The torpedo tubes, which neither booklet draws, being of ships after their 1945 refit or later. */
const tubesAdded: OffPlan = {
  plan: 'added', what: 'torpedo tubes',
  source: 'the John C. Butler class\'s Booklet of General Plans of 1944 and the Bureau of Ships\' camouflage design 19D for the Buckley class, which draw the triple tubes at one place on the same after house (the fit by class is from src/data/classes/edsall.json and cannon.json)',
}

/** Everything but the stack, the deck beside it, and the light guns that only one booklet draws. */
export function dieselEscort(at: DieselStations): Part[] {
  const [h0, h1, h2] = at.bridgeHouse
  const [b0, b1, b2] = at.bridge
  const [p0, p1, p2] = at.pilotHouse
  const [t0, s0, s1, hut, t1] = at.top
  const g2 = at.gun2
  /** No. 1 gun's splinter shield, open aft, round the Hedgehog's place. */
  const wall = (half: Point[], inner: Point[]): Part => ({ kind: 'block', poly: [...half, ...[...inner].reverse()], z0: BOW - 1, z: BOW + 3.4, colour: 'steel', mirror: true })
  const g1 = at.gun1
  return [
    { kind: 'deck', id: 'main', surface: 'steel', z0: 6, z: MAIN, hull: { from: 0, to: 81.2, inset: 0.1 } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 6, z: BOW, hull: { from: 81.1, to: 99.9, inset: 0.1 } },
    // The quarterdeck: the depth charge racks, the towing pad, the throwers and No. 3 gun in its splinter shield.
    ...racks(0.7, 6.4, 2.2, 0.45, MAIN),
    { kind: 'block', capsule: [4.8, 6, -0.32, 0.32], z0: MAIN, z: MAIN + 1, colour: 'steel' }, round(3.1, -1.1, MAIN, 0.32, 3), round(6.6, -0.35, MAIN, 0.24, 2),
    ...bitts(6.9, 3.85, MAIN, { lengthFt: 2.6, mirror: true }),
    box([14.4, 15.6, -0.42, 0.42], MAIN, MAIN + 1.6, 'steel'),
    ...throwers(at.throwers, 4.05, [0.55, 1.95], [4.35, 5.15], MAIN),
    {
      kind: 'block', z0: MAIN, z: MAIN + 3, colour: 'upper', receives: true, wall: 3.4,
      half: [...curve([[at.gun3 - 2.62, 0], [at.gun3 - 2.5, 0.85], [at.gun3 - 2, 1.72], [at.gun3 - 1.1, 2.4], [at.gun3, 2.63], [at.gun3 + 0.8, 2.5]], 4), [at.gun3 + 4, 1.4], [at.gun3 + 4, 0]],
    },
    ...threeInch(at.gun3, MAIN + 3, 180),
    ...[-0.72, 0.72].map((y): Part => box([at.gun3 + 2.8, at.gun3 + 3.9, y - 0.6, y + 0.6], MAIN + 3, MAIN + 6)),
    // The after house, the twin 40 mm in its shield open forward, and the director behind it.
    { kind: 'block', half: [[at.house, 0], [at.house, 2.6], [46.4, 2.6], [46.4, 0]], z0: MAIN, z: HOUSE, colour: 'upper', receives: true },
    {
      kind: 'block', z0: HOUSE - 0.4, z: HOUSE + 0.2, colour: 'steel', receives: true, wall: 3.8,
      half: [...curve([[at.forty - 2.7, 0], [at.forty - 2.58, 0.9], [at.forty - 2.1, 1.75], [at.forty - 1.2, 2.35], [at.forty, 2.55]], 4), [at.forty + 2.7, 1.15], [at.forty + 2.7, 0]],
    },
    ...multiple(at.forty, 0, HOUSE, 180, 2, { lengthFt: 9, widthFt: 7, depthFt: 6.4 }),
    round(at.forty + 3.05, 0, HOUSE, 0.22, 1), round(at.forty + 3.7, 0, HOUSE, 0.2, 5),
    ...director(at.director, 0, 1, HOUSE + 2.6),
    ...offPlan(tubesAdded, tubes(37.6, 46.2, HOUSE, 3, 180, { pivot: 40.5 })),
    { kind: 'mast', x: 36.3, y: 0, legs: [], z: 36, platform: 0.14, platformZ: 28 },
    // The bridge: the house on the main deck with the deck over it, narrowing to No. 2 gun and its blast shield.
    { kind: 'block', half: [[h0, 0], [h0, 3.8], [h1, 3.7], [77.8, 3.1], [80.2, 1.7], [80.2, 0]], z0: MAIN, z: FORWARD - 0.8, colour: 'upper' },
    { kind: 'block', poly: [[h0 - 1.3, 3.4], [h0 - 1.15, 5.45], [h0 - 0.75, 5.45], [h0 - 0.05, 4.2], [h0, 3.4]], z0: FORWARD - 1, z: FORWARD, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', half: [[h0, 0], [h0, 4.1], [h1, 3.65], [g2, 3.2], [g2 + 2, 2], [at.blast, 0.9], [at.blast, 0]], z0: FORWARD - 1, z: FORWARD, colour: 'steel', receives: true },
    {
      kind: 'block', z0: FORWARD - 0.2, z: FORWARD + 0.3, colour: 'steel', receives: true, wall: 3.2,
      half: [[at.forward20 + 2.2, 0], [at.forward20 + 2.2, 2.35], [g2 - 1.6, 2.5], ...curve([[g2 - 1.6, 2.5], [g2, 2.55], [g2 + 1.1, 2.25], [g2 + 2, 1.5], [g2 + 2.4, 0.7], [g2 + 2.5, 0]], 4)],
    },
    ...threeInch(g2, FORWARD + 0.3, 0),
    { kind: 'block', poly: [[at.forward20 + 3.1, 3.1], [g2 + 1.4, 2.35], [g2 + 1.55, 2.75], [at.forward20 + 3.2, 3.55]], z0: FORWARD, z: FORWARD + 2.6, colour: 'deck', mirror: true },
    { kind: 'block', half: [[h0, 0], [h0, 4], [h1, 3.6], [h2, 2.3], [h2, 0]], z0: FORWARD, z: BRIDGE - 0.8, colour: 'upper' },
    // The navigating bridge round the pilot house, and the flag bags aft of it.
    { kind: 'block', half: [[b0, 0], [b0, 4.02], [b1, 3.7], [b2, 1.95], [b2, 0]], z0: BRIDGE - 0.8, z: BRIDGE, colour: 'steel', receives: true, wall: 3.6 },
    ...[-3.1, 3.1].map((y): Part => box([b0 - 0.9, b0 - 0.05, y - 1, y + 1], BRIDGE - 1, BRIDGE + 2.6, 'deck')),
    { kind: 'block', half: [[p0, 0], [p0, 2.42], [p1, 2.42], [p1 + 1.3, 2.1], [p2, 0.9], [p2, 0]], z0: BRIDGE, z: TOP - 0.8, colour: 'upper' },
    // The top of it: the lookouts on their sponsons, the control house aft, the rangefinder, the pelorus and the sound hut.
    {
      kind: 'block', z0: TOP - 0.8, z: TOP, colour: 'steel', receives: true, wall: 3.6,
      half: [[t0, 0], [t0, 2.42], [s0, 2.42], [s0, 4], [s1, 4], [s1, 2.42], [t1 - 0.8, 2.42], [t1, 1.5], [t1, 0]],
    },
    ...[-3.4, 3.4].map((y): Part => round((s0 + s1) / 2, y, TOP, 0.28, 4)),
    { kind: 'block', half: [[at.mast, 0], [at.mast + 0.7, 1.35], ...curve([[at.mast + 2.2, 1.35], [at.mast + 2.8, 1.05], [at.mast + 3.15, 0.55], [at.mast + 3.2, 0]], 4)], z0: TOP, z: TOP + 5.6, colour: 'upper', receives: true },
    { kind: 'block', circle: [at.mast + 1.9, 0, 0.55], z0: TOP + 5.6, z: TOP + 8.6, colour: 'upperLight' },
    { kind: 'block', capsule: [at.mast + 3.9, at.mast + 5.8, -0.85, 0.85], z0: TOP, z: TOP + 2, colour: 'steel', receives: true }, box([at.mast + 4.6, at.mast + 4.85, -1.2, 1.2], TOP + 4, TOP + 5.6), round(at.mast + 4.72, 0, TOP + 2, 0.26, 3),
    round(at.mast + 6.3, 0, TOP, 0.26, 4.6),
    box([at.mast + 5.7, at.mast + 6.8, 1.6, 2.35], TOP, TOP + 4),
    { kind: 'block', half: [[hut, 0], [hut, 2.4], [t1 - 0.8, 2.4], [t1, 1.5], [t1, 0]], z0: TOP, z: TOP + 6.4, colour: 'upper', receives: true },
    { kind: 'block', capsule: [at.mast - 2.4, at.mast + 0.1, -0.45, 0.45], z0: TOP - 1, z: TOP, colour: 'steel', receives: true },
    { kind: 'mast', x: at.mast, y: 0, legs: [], z: 100, platform: 0.3, platformZ: 80 },
    // Before the bridge: the Hedgehog, and No. 1 gun in its shield round the bow of it.
    { kind: 'block', rect: [81.6, 83.9, -0.75, 0.75], z0: BOW - 1, z: BOW + 0.3, colour: 'steel', receives: true },
    ...Array.from({ length: 24 }, (_, i): Part => ({ kind: 'block', circle: [81.8 + (i % 6) * 0.36, -0.5 + Math.floor(i / 6) * 0.333, 0.09], z0: BOW + 0.3, z: BOW + 0.9, colour: 'upperLight' })),
    wall([[82.3, 3.1], [g1 - 0.4, 2.9], ...curve([[g1 - 0.4, 2.9], [g1 + 0.9, 2.55], [g1 + 1.9, 1.8], [g1 + 2.55, 0.85], [g1 + 2.7, 0]], 4)], [[82.3, 2.97], [g1 - 0.4, 2.76], ...curve([[g1 - 0.4, 2.76], [g1 + 0.84, 2.42], [g1 + 1.78, 1.7], [g1 + 2.41, 0.8], [g1 + 2.55, 0]], 4)]),
    ...threeInch(g1, BOW, 0),
    ...[-2, 2].map((y): Part => box([g1 - 3.2, g1 - 2.2, y - 0.45, y + 0.45], BOW, BOW + 3)),
    ...bitts(78.9, 4.05, MAIN + 3, { lengthFt: 2.6, mirror: true }), ...bitts(89.9, 2.75, BOW, { lengthFt: 2.6, mirror: true }),
    box([at.capstan - 1.8, at.capstan - 0.9, -0.36, 0.36], BOW, BOW + 1.6, 'steel'),
    round(at.capstan, 0, BOW, 0.42, 3.6), round(at.capstan + 0.95, 0.72, BOW, 0.34, 1.4), round(at.capstan + 0.95, -0.72, BOW, 0.34, 1.4),
    { kind: 'chain', on: 'bow', points: [[at.capstan + 1.2, 0.8], [at.capstan + 2.9, 1.35]] }, { kind: 'chain', on: 'bow', points: [[at.capstan + 1.2, -0.8], [at.capstan + 2.9, -1.35]] },
    ...anchors([at.capstan + 2.9, 1.35], [at.capstan + 5.1, 1.98], BOW),
    ...float(31.35, 4.05, HOUSE - 2, 5, 4, { mirror: true }),
  ]
}

/** The eight 20 mm as Earl K. Olsen's booklet places them: two on the stern, four by the stack and two before the bridge. */
export function eightTwenties(forward: number): Part[] {
  return [
    {
      kind: 'block', z0: MAIN, z: MAIN + 0.6, colour: 'steel', receives: true, wall: 3.6,
      half: [...curve([[8.1, 0], [8.12, 1.7], [8.45, 2.75], [9.1, 3.3], [9.9, 3.42]], 4), ...curve([[9.9, 3.42], [10.7, 3.3], [11.35, 2.75], [11.68, 1.7], [11.7, 0]], 4).slice(1)],
    },
    ...light(9.9, 1.85, MAIN + 0.6, 180, { barrelFt: 7, mirror: true }),
    ...[-1.7, 1.7].flatMap((y): Part[] => [box([7.3, 8, y - 0.8, y + 0.8], MAIN, MAIN + 2.8), box([11.8, 12.4, y - 0.8, y + 0.8], MAIN, MAIN + 2.8)]),
    ...[-3.35, 3.35].flatMap((y) => [...twenty(48.15, y, 1.62, HOUSE, 3.6, y < 0 ? 250 : 110), ...twenty(51.45, y, 1.62, HOUSE, 3.6, y < 0 ? 300 : 60)]),
    {
      kind: 'block', z0: FORWARD - 1, z: FORWARD, colour: 'steel', receives: true, wall: 3.4, mirror: true,
      poly: [[forward - 1.9, 2.5], [forward - 2.2, 4.2], [forward - 1.8, 4.9], [forward + 1.8, 4.75], [forward + 2.1, 3.8], [forward + 2.1, 2.5]],
    },
    ...light(forward, 4.05, FORWARD, 25, { barrelFt: 7, mirror: true }),
  ]
}

/** The whaleboat to starboard on its davits. */
export const dieselBoat = (x: number, after: number, fore: number): Part[] => [
  ...whaleboat(x, 4.05, MAIN + 9, 9),
  ...[after, fore].flatMap((d): Part[] => [{ kind: 'block', circle: [d, 5.25, 0.32], z0: MAIN, z: MAIN + 12, colour: 'steel' }, { kind: 'jib', from: [d, 5.25], to: [d + (d === after ? 0.8 : -1.2), 4.3], z: MAIN + 15, width: 0.18 }]),
]
