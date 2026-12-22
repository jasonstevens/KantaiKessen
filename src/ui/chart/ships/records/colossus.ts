import type { Part, Point, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * The Colossus class of light fleet carrier, from the general arrangement, as fitted, of HMAS Sydney, laid down as
 * HMS Terrible of the Majestic class, which was the same design with a stronger deck and later fittings (Devonport
 * Dockyard, November 1948; National Archives of Australia, SP1271/1, 372/53; `art/plans/README.md`), at an eighth of
 * an inch to the foot: the flight deck, its lifts, wires, barriers and accelerator, the foot of the island, the crane
 * and the gun mountings (sheet 3), and the hangar deck for the sponsons' outlines, the stern gallery and the Carley
 * floats (sheet 5), in register by the two lifts. No side view is with them: the heights, and the island above its
 * foot, are judged from photographs of HMS Glory in 1945 (Imperial War Museum A 28925 and A 28926, and Don Coltman's
 * at Vancouver that November), measured against the island's length on the plan.
 *
 * Sydney had twin Bofors where the Colossus class had quadruple 2-pounders: those are put back here at the same five
 * stations. The class is given six; the sixth's station wasn't found, and it isn't drawn.
 */
const FT = 691.7
const { boat, multiple } = fittings(FT)
const FLIGHT = 39
const SPONSON = 31

const PLAN = "the class's six quadruple 2-pounders; one can be seen under canvas on the port forward sponson in Don Coltman's photograph of HMS Glory at Vancouver, November 1945"

/** The flight deck's edge: hull and sides lie within it. */
const EDGE: Point[] = [
  ...curve([[0, 0], [0.03, 2.2], [0.12, 3.3], [0.42, 4.15], [0.95, 4.9], [1.6, 5.4], [2.3, 5.8]], 4),
  [40, 5.8], [84, 5.64], ...curve([[84, 5.64], [88, 5.34], [91.4, 4.93], [95.6, 4.13], [100, 3.2]], 4), [100, 0],
]

/** Her hull under it, rounded in at the bow as the hangar deck sheet draws it, so that the flight deck's square end covers it. */
const HULL: Point[] = [...EDGE.filter(([x]) => x < 84), ...curve([[84, 5.6], [88, 5.15], [92, 4.55], [95.5, 3.8], [97.8, 2.95], [99.6, 1.4], [100, 0]], 4)]

/** A quadruple 2-pounder in a round shield, trained fore or aft along the ship's side. */
function pomPom(x: number, y: number, deck: number, dir: 0 | 180): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.98, z0: deck, z: deck + 4 },
    ...multiple(x, y, deck + 4, dir, 4, { lengthFt: 6, widthFt: 8, depthFt: 9 })
      .map((p): Part => p.kind === 'mount' ? { ...p, offPlan: { plan: 'differs', source: PLAN, drawn: 'a twin Bofors', what: 'A quadruple 2-pounder.' } } : p),
  ]
}

/** A single Bofors on a sponson. */
function bofors(x: number, y: number, dir: 0 | 180): Part[] {
  const d = dir === 0 ? 1 : -1
  return [
    { kind: 'block', poly: [[x - 0.42, y - 0.3], [x + 0.42, y - 0.3], [x + 0.42, y + 0.3], [x - 0.42, y + 0.3]], z0: SPONSON, z: SPONSON + 2.5, colour: 'steel' },
    { kind: 'mount', rect: [x - 0.3, x + 0.3, y - 0.22, y + 0.22], dir, barrels: [[x + d * 0.3, y]], length: 0.95, z: SPONSON + 5 },
  ]
}

/** A sponson out from the ship's side, plated in below. */
function sponson(outer: Point[], side: 1 | -1): Part {
  const poly: Point[] = [[outer[0]![0], 4.8 * side], ...outer.map(([x, y]): Point => [x, y * side]), [outer[outer.length - 1]![0], 4.8 * side]]
  return { kind: 'block', poly, z0: 17, z: SPONSON, colour: 'steel', receives: true, wall: 2.6 }
}

const both = (outer: Point[]): Part[] => [sponson(outer, 1), sponson(outer, -1)]

const floats = (from: number, to: number, n: number): Part[] => Array.from({ length: n }, (_, i): Part => {
  const x = from + (to - from) * (i + 0.5) / n
  return { kind: 'block', capsule: [x - 0.36, x + 0.36, -6.55, -6.2], z0: 24, z: 30, colour: 'upperLight' }
})

/** The island's foot, round at both ends. */
const ISLAND: Point[] = [
  ...curve([[52.9, 5.02], [52, 5.25], [51.45, 5.7], [51.25, 6.25], [51.45, 6.8], [52, 7.25], [52.9, 7.42]], 4),
  ...curve([[62, 7.42], [62.85, 7.2], [63.35, 6.75], [63.55, 6.22], [63.35, 5.7], [62.85, 5.22], [62, 5.02]], 4),
]

export const colossus: ShipRecord = {
  name: 'Colossus class',
  asOf: 'on the plan of HMAS Sydney, 1948, with the guns of 1945',
  planLengthFt: FT,
  hull: HULL,
  hullZ: 24,
  parts: [
    // The after corners' galleries, with the depth charges stowed, and the walkways along the deck's edge.
    { kind: 'block', rect: [2, 5.8, 5.4, 6.5], z0: 26, z: 35, colour: 'steel', receives: true, mirror: true },
    ...[2.4, 3, 3.6, 4.2, 4.8, 5.4].map((x): Part => ({ kind: 'block', rect: [x - 0.16, x + 0.16, 5.95, 6.4], z0: 35, z: 36.4, colour: 'upperLight', mirror: true })),
    { kind: 'block', rect: [5.8, 17.4, 5.4, 6.12], z0: 32, z: 34.5, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', rect: [24.4, 40.9, 5.4, 6.12], z0: 33, z: 34.5, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', rect: [40.9, 49.2, -6.12, -5.4], z0: 33, z: 34.5, colour: 'steel', receives: true },
    { kind: 'block', rect: [65.8, 84.4, 5.4, 6.05], z0: 33, z: 34.5, colour: 'steel', receives: true, mirror: true },
    // The safety barriers' platforms, and the ammunition davit's and accelerator control's to port.
    { kind: 'block', rect: [50.4, 62.6, -6.35, -5.4], z0: 33, z: 36.5, colour: 'steel', receives: true },
    ...[52.75, 56.7, 62.4].map((x): Part => ({ kind: 'block', rect: [x - 0.18, x + 0.5, -6.85, -6.1], z0: 30, z: 37.5, colour: 'steel' })),
    { kind: 'block', rect: [65.6, 68.6, -6.6, -5.4], z0: 33, z: 36, colour: 'steel', receives: true },
    { kind: 'block', rect: [76.1, 78.6, -6.65, -5.4], z0: 33, z: 38, colour: 'steel', receives: true, wall: 1.5 },
    // The sponsons: singles, a pom-pom, a director, singles; and forward the same in turn.
    ...both([[17.9, 5.7], [18.25, 7.45], [24.2, 7.45], [24.6, 5.7]]),
    ...both([[26.6, 5.7], [27.6, 8.1], [29.4, 8.1], [30.2, 5.7]]),
    ...both([[31.5, 5.7], [32.2, 7.5], [33.5, 7.5], [34.1, 5.7]]),
    ...both([[35.2, 5.7], [35.8, 7.45], [38.8, 7.45], [39.4, 5.7]]),
    sponson([[42.7, 5.7], [43.15, 7.5], [44.9, 7.5], [45.4, 5.7]], -1),
    sponson([[62.9, 5.7], [63.35, 7.5], [65.1, 7.5], [65.35, 6.55], [66.2, 6.55], [66.2, 5.7]], -1),
    ...both([[69.1, 5.65], [69.7, 7.5], [71, 7.5], [71.5, 5.6]]),
    ...both([[72.6, 5.6], [73.6, 8.1], [75.5, 8.1], [76.5, 5.55]]),
    ...both([[78.6, 5.5], [79.2, 7.1], [83, 7.1], [84.1, 5.3]]),
    ...[-1, 1].flatMap(s => [
      ...bofors(18.75, s * 6.78, 180), ...bofors(20.9, s * 6.78, 180), ...bofors(23.05, s * 6.78, 180),
      ...bofors(36.2, s * 6.75, s < 0 ? 180 : 0), ...bofors(37.95, s * 6.75, 0),
      ...bofors(80.4, s * 6.5, 0), ...bofors(82.4, s * 6.5, 0),
      ...pomPom(28.25, s * 7, SPONSON, 180), ...pomPom(74.6, s * 6.95, SPONSON, 0),
      { kind: 'tub' as const, x: 32.85, y: s * 6.65, r: 0.55, z0: SPONSON, z: SPONSON + 7 },
      { kind: 'tub' as const, x: 70.3, y: s * 6.65, r: 0.55, z0: SPONSON, z: SPONSON + 7 },
    ]),
    ...bofors(43.85, -6.8, 0),
    ...bofors(63.95, -6.8, 0),
    // Carley floats hung along the port side.
    ...floats(10.5, 17.6, 8), ...floats(47.5, 53.3, 7), ...floats(57.6, 62.6, 6),
    // The landing signals officer's platform and its net.
    { kind: 'block', poly: [[23.9, -5.4], [24, -6.3], ...curve([[24.4, -6.75], [25.2, -7.12], [26.2, -7.12], [26.9, -6.6]], 4), [26.95, -5.4]], z0: 34, z: 36.5, colour: 'steel', receives: true },
    // To starboard: the admiral's barge, the platform for the rafts and dinghy, and the island's own sponson.
    ...boat(39.65, 6.85, 20, 30, 7.5),
    { kind: 'block', poly: [[41.3, 5.4], [41.6, 6.9], [43.7, 6.8], [44.1, 6.5], [46.2, 6.7], [48, 6.4], [48, 5.4]], z0: 30, z: 37.6, colour: 'steel', receives: true },
    { kind: 'block', rect: [41.8, 43.4, 6, 6.7], z0: 37.6, z: 39.6, colour: 'upperLight' },
    ...boat(45.35, 6.2, 37.6, 16, 6),
    {
      kind: 'block',
      poly: [[46.6, 5], [46.6, 5.85], [48.3, 6.55], ...curve([[48.3, 6.55], [48.55, 7.05], [49.3, 7.38], [51, 7.55]], 4), [64.4, 7.45], ...curve([[65, 7.05], [65.8, 7.3], [66.6, 7.1], [67, 6.6], [67.1, 6.2]], 4), [69.2, 5.9], [69.2, 5]],
      z0: 30, z: FLIGHT - 0.2, colour: 'steel', receives: true,
    },
    { kind: 'block', rect: [51.2, 58.6, 7.4, 7.7], z0: 28, z: 38, colour: 'steel' },
    ...Array.from({ length: 9 }, (_, i): Part => ({ kind: 'block', capsule: [51.35 + i * 0.8, 52.03 + i * 0.8, 7.75, 8.12], z0: 28, z: 37, colour: 'upperLight' })),
    // The flight deck: two lifts, ten arresting wires and three barriers, and the accelerator slewed in to the bow.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 36, z: FLIGHT, half: EDGE },
    { kind: 'lift', on: 'flight', x: 25.95, y: 0.05, length: 6.5, width: 4.9 },
    { kind: 'lift', on: 'flight', x: 73.2, y: 0.05, length: 6.6, width: 5 },
    { kind: 'wires', on: 'flight', from: 6.05, to: 62.5, count: 13, halfWidth: 5.1, at: [6.05, 8.95, 11.9, 15.5, 18.55, 21.6, 25.35, 30.15, 34.25, 40.15, 52.55, 56.55, 62.5] },
    { kind: 'block', poly: [[77.4, -3.02], [99.7, -2.12], [99.7, -1.62], [77.4, -2.45]], z0: FLIGHT, z: FLIGHT + 0.12, colour: 'steel' },
    { kind: 'block', poly: [[77.4, -2.78], [99.9, -1.92], [99.9, -1.82], [77.4, -2.68]], z0: FLIGHT, z: FLIGHT + 0.3, colour: 'upperLight' },
    // The deck's centre line, broken as the plan paints it.
    ...Array.from({ length: 35 }, (_, i) => 1.4 + i * 2.86).filter(x => (x < 22 || x > 30) && (x < 69.5 || x > 77) && x < 98).map((x): Part => ({ kind: 'line', on: 'flight', points: [[x, 0], [x + 1.35, 0]] })),
    // The pom-pom before the island in its bulwark, and its director's drum.
    ...pomPom(65.95, 6.25, FLIGHT, 0),
    { kind: 'block', circle: [64.35, 6.1, 0.36], z0: FLIGHT, z: FLIGHT + 11, colour: 'upperLight' },
    // The island: her long house, lower abaft the funnel; the bridge round its fore end, and the platform over it.
    { kind: 'block', poly: ISLAND, z0: FLIGHT, z: FLIGHT + 15, colour: 'upper', receives: true },
    { kind: 'block', poly: [[54.3, 5.05], [62, 5.05], ...curve([[62, 5.05], [62.85, 5.25], [63.3, 5.72], [63.5, 6.22], [63.3, 6.72], [62.85, 7.18], [62, 7.4]], 4), [54.3, 7.4]], z0: 50, z: FLIGHT + 26, colour: 'upper', receives: true },
    { kind: 'block', poly: [[59.2, 4.75], ...curve([[62.3, 4.75], [63.3, 5], [63.95, 5.55], [64.15, 6.22], [63.95, 6.9], [63.3, 7.45], [62.3, 7.7]], 4), [59.2, 7.7]], z0: 55, z: FLIGHT + 25.5, colour: 'upper', receives: true },
    { kind: 'block', poly: [[59, 4.6], ...curve([[62.5, 4.6], [63.6, 4.9], [64.25, 5.5], [64.45, 6.22], [64.25, 6.95], [63.6, 7.55], [62.5, 7.85]], 4), [59, 7.85]], z0: 65, z: FLIGHT + 31, colour: 'upper', receives: true, wall: 3.5 },
    { kind: 'block', poly: [[59.2, 5.3], ...curve([[61.4, 5.3], [62, 5.55], [62.25, 6.22], [62, 6.9], [61.4, 7.15]], 4), [59.2, 7.15]], z0: 66, z: FLIGHT + 37, colour: 'upperLight', receives: true, wall: 1.5 },
    { kind: 'block', circle: [60.9, 6.22, 0.36], z0: 76, z: 82, colour: 'steel' },
    { kind: 'funnel', oval: [54.85, 57.2, 5.35, 6.65], z: FLIGHT + 43 },
    { kind: 'mast', x: 58.6, y: 6.22, legs: [[57.6, 5.5], [57.6, 6.95]], z: 172, platform: 0.7, platformZ: 112 },
    { kind: 'tub', x: 53.3, y: 6.22, r: 0.55, z0: 54, z: 64 },
    { kind: 'mast', x: 52.2, y: 6.22, legs: [], z: 100, platform: 0.3, platformZ: 88 },
    // The seaplane crane on its drum abaft the island, the jib laid aft along the deck's edge.
    { kind: 'block', circle: [49.85, 6.05, 0.92], z0: FLIGHT, z: FLIGHT + 1.2, colour: 'steel', receives: true },
    { kind: 'block', circle: [49.85, 6.05, 0.62], z0: FLIGHT, z: FLIGHT + 14, colour: 'upperLight' },
    { kind: 'jib', from: [49.6, 6.15], to: [42.4, 7], z: 52, width: 0.3 },
    // The lattice wireless masts, raised, two to port.
    { kind: 'mast', x: 46.7, y: -6.3, legs: [], z: 95, platform: 0.2, platformZ: 94 },
    { kind: 'mast', x: 65.4, y: -6.35, legs: [], z: 95, platform: 0.2, platformZ: 94 },
  ],
}
