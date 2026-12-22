import type { OffPlan, Part, ShipRecord } from '../record.ts'

/**
 * The Ukuru class escort (kaibokan), from the Imperial Navy's own completion drawing of Uku, 1/50: her outboard
 * profile and upper plan (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`, evened
 * between her two sides; everything on her is read off the plan over a grid of hundredths of her length, as simple
 * shapes, and its height off the profile above it, which is to the same scale. The other ships of the class differed
 * in their light guns and depth charge gear, which are drawn as Uku's.
 */

/** A triple 25 mm on its low round base, trained out on the beam: `side` 1 to starboard, -1 to port. */
function tripleAbeam(x: number, y: number, side: 1 | -1, z: number): Part {
  return { kind: 'mount', rect: [x - 0.85, x + 0.85, Math.min(y, y + side * 1.3), Math.max(y, y + side * 1.3)], dir: side > 0 ? 90 : -90, barrels: [[x - 0.4, y + side * 1.3], [x, y + side * 1.3], [x + 0.4, y + side * 1.3]], length: 1.35, z }
}

/** The type 3 throwers along the quarterdeck, one a side at each station, each with its loading frame outboard. */
const THROWERS = [9.95, 11.2, 12.45, 13.7, 14.9, 16.15, 17.4, 19.6]

/**
 * Her quarterdeck: the charge rails over the stern, the roller path forward of them between the throwers, the
 * charge lifts' gantries across her, and the hoist's housing.
 */
const QUARTERDECK: Part[] = [
  { kind: 'block', rect: [0.2, 8.3, -0.72, 0.76], z0: 8.3, z: 10.6, colour: 'steel' },
  { kind: 'block', rect: [9.4, 17.8, -0.5, 0.5], z0: 8.3, z: 9.4, colour: 'steel' },
  { kind: 'block', rect: [8.3, 9.35, -2.45, 2.45], z0: 8.3, z: 9.6, colour: 'steel' },
  { kind: 'block', rect: [17.9, 18.95, -3.1, 3.1], z0: 8.3, z: 9.6, colour: 'steel' },
  ...THROWERS.flatMap((x): Part[] => [
    { kind: 'block', rect: [x - 0.48, x + 0.48, 1.9, 2.45], z0: 8.3, z: 9.6, colour: 'upper', mirror: true },
    { kind: 'block', capsule: [x - 0.36, x + 0.36, 0.68, 1.95], z0: 8.3, z: 10, colour: 'upper', mirror: true },
  ]),
  { kind: 'block', rect: [19.2, 20.75, -0.9, 0.8], z0: 8.3, z: 12, colour: 'upper' },
  { kind: 'block', rect: [21, 22, 1.7, 2.45], z0: 8.3, z: 9.5, colour: 'steel' },
  { kind: 'block', rect: [4.2, 5, -1.55, -0.75], z0: 8.3, z: 9.2, colour: 'steel' },
  { kind: 'block', rect: [7.3, 8, 0.9, 1.65], z0: 8.3, z: 9.2, colour: 'steel' },
]

export const ukuru: ShipRecord = {
  name: 'Ukuru class',
  asOf: 'Uku as completed',
  planLengthFt: 258.5,
  hull: [[0, 2.24], [1, 2.34], [2, 2.45], [3, 2.56], [5, 2.77], [7, 2.97], [10, 3.27], [14, 3.66], [18, 4.07], [22, 4.48], [26, 4.85], [30, 5.16], [35, 5.47], [40, 5.69], [45, 5.8], [50, 5.8], [55, 5.7], [60, 5.52], [65, 5.28], [70, 5.02], [74, 4.79], [78, 4.51], [82, 4.15], [85, 3.81], [88, 3.42], [90, 3.13], [92, 2.82], [94, 2.48], [96, 2.08], [97, 1.84], [98, 1.55], [98.6, 1.35], [99.1, 1.13], [99.5, 0.87], [99.8, 0.55], [100, 0]],
  hullZ: 8,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 8, z: 8.3, hull: { from: 0, to: 100, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8.3, z: 16, hull: { from: 71.8, to: 100, inset: 0.12 } },

    ...QUARTERDECK,

    // The after twin 12 cm, open, on its low octagonal platform with the folding sides out, trained aft.
    { kind: 'block', half: [[22.65, 0], [22.65, 1.7], [25.2, 4.2], [28.7, 4.2], [31.1, 1.65], [31.1, 0]], z0: 8.3, z: 10.2, colour: 'steel', receives: true },
    { kind: 'mount', rect: [26.05, 28.45, -0.8, 0.8], dir: 180, barrels: [[26.05, -0.36], [26.05, 0.36]], length: 4.4, z: 15.4 },
    // Ready-use lockers at the platform's forward corners.
    { kind: 'block', poly: [[31.2, 1.9], [31.75, 1.4], [32.9, 2.1], [32.3, 2.7]], z0: 8.3, z: 11.5, colour: 'upper', mirror: true },

    // The after deckhouse, a triple 25 mm on its after end; the funnel's platform across her breadth forward, and on
    // it a triple a side.
    { kind: 'block', id: 'afterHouse', rect: [31.2, 45.9, -2.7, 2.7], z0: 8.3, z: 15, colour: 'upper', wall: 0.12, receives: true },
    { kind: 'mount', rect: [32.9, 34.4, -0.75, 0.75], dir: 180, barrels: [[32.9, -0.4], [32.9, 0], [32.9, 0.4]], length: 1.5, z: 18.8 },
    { kind: 'block', rect: [34.3, 35.7, 2.2, 2.65], z0: 15, z: 16.8, colour: 'upperLight', mirror: true },
    { kind: 'block', id: 'aaPlatform', half: [[40.9, 0], [40.9, 2.7], [41.7, 5.95], [45.8, 5.95], [46.7, 3.7], [45.9, 1.5], [45.9, 0]], z0: 13.6, z: 15, colour: 'steel', receives: true },
    // The lockers that make the platform's fore and after screens.
    { kind: 'block', poly: [[40.95, 2.75], [41.4, 2.65], [42.1, 5.35], [41.65, 5.5]], z0: 15, z: 17, colour: 'upperLight', mirror: true },
    { kind: 'block', poly: [[45.7, 5], [46.1, 5.1], [46.75, 3.7], [46.3, 3.6]], z0: 15, z: 17, colour: 'upperLight', mirror: true },
    { kind: 'block', poly: [[46.3, 3.6], [46.75, 3.7], [45.7, 0.75], [45.25, 0.9]], z0: 15, z: 17, colour: 'upperLight', mirror: true },
    tripleAbeam(43.85, 3.3, 1, 19),
    tripleAbeam(43.85, -3.3, -1, 19),
    // The mainmast, its two struts splayed forward, and the exhaust's hexagonal funnel in its low casing.
    { kind: 'mast', x: 36.6, y: 0, legs: [[38.1, -1.1], [38.1, 1.1]], z: 50, platform: 0.2, platformZ: 40 },
    { kind: 'block', rect: [37.5, 38.5, -0.7, 0.6], z0: 15, z: 20.5, colour: 'upper' },
    { kind: 'block', half: [[39, 0], [40.05, 1.3], [42.6, 1.3], [43.3, 0]], z0: 15, z: 16.4, colour: 'upper' },
    { kind: 'funnel', half: [[39.55, 0], [40.05, 0.88], [42.55, 0.88], [43.05, 0]], z: 28.3 },
    { kind: 'block', circle: [43.9, 0.95, 0.35], z0: 15, z: 18.5, colour: 'upper' },

    // Boats: the motor boat and a cutter to port, a cutter to starboard, with the plan's lockers abreast them.
    { kind: 'block', poly: [[46.8, -5.35], [49, -5.62], [51, -5.6], [53, -5.2], [54.55, -4.4], [53, -3.6], [51, -3.3], [49, -3.35], [46.8, -3.65]], z0: 10, z: 17, colour: 'boat' },
    { kind: 'block', poly: [[54.8, -5.1], [57, -5.5], [59, -5.5], [61, -5.05], [62.55, -4.05], [61, -3.35], [59, -2.98], [57, -3.05], [54.8, -3.5]], z0: 10, z: 15.8, colour: 'boat' },
    { kind: 'block', poly: [[54.8, 5.25], [57, 5.55], [59, 5.6], [61, 5.2], [62.55, 4.2], [61, 3.45], [59, 3.08], [57, 3.2], [54.8, 3.6]], z0: 10, z: 15.8, colour: 'boat' },
    { kind: 'block', rect: [47.5, 51.1, 4.65, 5.25], z0: 8.3, z: 9.9, colour: 'upper' },
    { kind: 'block', rect: [46.4, 47.4, 4.4, 5.25], z0: 8.3, z: 11.3, colour: 'upper' },

    // The midship house, the searchlight on its octagonal stand and the direction finder's loop forward of it.
    { kind: 'block', id: 'midHouse', rect: [51.8, 56.4, -1.95, 2], z0: 8.3, z: 15, colour: 'upper', wall: 0.12, receives: true },
    { kind: 'block', half: [[50.75, 0], [50.75, 0.45], [51.8, 1.4], [53.05, 1.4], [53.9, 0.6], [53.9, 0]], z0: 15, z: 18.2, colour: 'upperLight', receives: true },
    { kind: 'searchlight', x: 52.55, y: 0, r: 0.62, z: 24.5 },
    { kind: 'block', circle: [54.35, 0, 0.3], z0: 15, z: 25, colour: 'upperLight' },
    { kind: 'block', rect: [51.6, 55.1, 2.1, 2.65], z0: 8.3, z: 11, colour: 'upper' },
    { kind: 'block', rect: [58.7, 60.5, 1.4, 2], z0: 8.3, z: 11, colour: 'upper' },

    // The foremast: its tripod, the platform for the surface search radar over it, and the radar's cabin and walk to
    // the bridge.
    { kind: 'mast', x: 59.3, y: 0, legs: [[61.4, -1.05], [61.4, 1.05]], z: 62, platform: 0.25, platformZ: 56 },
    { kind: 'block', half: [[59.6, 0], [59.9, 0.6], [60.9, 0.85], [61.8, 0.5], [61.8, 0]], z0: 38, z: 41, colour: 'upperLight', receives: true },
    { kind: 'block', half: [[59.4, 0], [59.4, 0.6], [61, 2.2], [61.9, 2.2], [61.9, 0]], z0: 22.3, z: 25, colour: 'upper', receives: true },
    // The derrick that serves the cutters.
    { kind: 'jib', from: [59.5, 0.2], to: [58.2, -3.7], z: 26, width: 0.14 },

    // The gun platform across her under the bridge, sponsoned out over her sides, a triple 25 mm a side on it.
    { kind: 'block', id: 'bridgeDeck', half: [[59.9, 0], [59.9, 1], [61.9, 2.85], [63.6, 5.55], [64.95, 6.7], [66.5, 6.7], [67.95, 5.4], [68.8, 3.4], [70.7, 2.45], [71.2, 2.45], [71.9, 2.85], [71.9, 0]], z0: 13.8, z: 15.2, colour: 'steel', receives: true },
    { kind: 'block', half: [[62, 0], [62, 2.6], [70.3, 2.6], [71.8, 1.8], [71.8, 0]], z0: 8.3, z: 15.2, colour: 'upper' },
    { kind: 'block', poly: [[61.95, 2.75], [62.4, 2.5], [63.7, 5], [63.2, 5.25]], z0: 15.2, z: 17.3, colour: 'upperLight', mirror: true },
    { kind: 'block', poly: [[67.85, 4.65], [68.3, 4.75], [68.75, 3.4], [68.3, 3.25]], z0: 15.2, z: 17.3, colour: 'upperLight', mirror: true },
    tripleAbeam(65.7, 4, 1, 19.4),
    tripleAbeam(65.7, -4, -1, 19.4),
    // The bridge: its block, the wheelhouse and compass bridge narrowing forward, and the type 97 rangefinder on top.
    { kind: 'block', id: 'bridge1', half: [[61.7, 0], [61.7, 2.05], [64.4, 2.95], [68, 2.95], [70.65, 1.65], [70.65, 0]], z0: 15.2, z: 25.8, colour: 'upper', wall: 0.14, receives: true },
    { kind: 'block', id: 'bridge2', half: [[63.9, 0], [64.05, 1.55], [65.65, 1.6], [65.65, 2.7], [67.95, 2.7], [70.55, 1.45], [70.55, 0]], z0: 25.8, z: 30.2, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[63.9, 0], [64.05, 1.55], [66.8, 1.55], [70, 0.62], [70, 0]], z0: 30.2, z: 33.6, colour: 'upperLight', wall: 0.12, receives: true },
    { kind: 'block', rect: [65.45, 65.95, -1.4, 1.4], z0: 34.5, z: 37.4, colour: 'upperLight' },
    { kind: 'block', circle: [65.7, 0, 0.72], z0: 33.6, z: 38.6, colour: 'upper' },
    { kind: 'searchlight', x: 68.5, y: 2, r: 0.32, z: 31.6, mirror: true },
    // The single 25 mm on the platform before the bridge, and the hedgehog's place forward of that.
    { kind: 'block', id: 'gunPlatform', half: [[70.65, 0], [70.65, 1.55], [73.4, 1.55], [73.4, 0]], z0: 15.2, z: 24.4, colour: 'upper', wall: 0.12, receives: true },
    { kind: 'gun', x: 72.2, y: 0, r: 0.4, dir: 0, length: 1.8, z: 27 },
    { kind: 'block', half: [[73.4, 0], [73.4, 1.45], [74.9, 1.05], [75.45, 0.75], [75.45, 0]], z0: 16, z: 18.4, colour: 'steel', receives: true },
    { kind: 'block', circle: [73.8, 1.9, 0.28], z0: 16, z: 19, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [73.6, 74.3, 3.55, 4.5], z0: 16, z: 18.5, colour: 'upper', mirror: true },

    // The forward 12 cm in its shield, the screen before it, and her cable gear.
    { kind: 'turret', dir: 0, half: [[79.85, 0], [79.85, 2.1], [82.55, 2.1], [82.55, 0]], barbette: [81.05, 1.3], barrels: [0], muzzle: 86.6, z0: 16, barbetteZ: 16.8, z: 24, barrelZ: 21.6, barrelWidth: 0.32 },
    { kind: 'block', poly: [[84, 2.95], [84.15, 3.05], [85.75, 1.55], [85.75, 0], [85.55, 0], [85.55, 1.5]], z0: 16, z: 19, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [89.05, 0, 0.42], z0: 16, z: 18.4, colour: 'upper' },
    { kind: 'block', circle: [91.2, 0.95, 0.3], z0: 16, z: 17.4, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [91.2, 0, 0.26], z0: 16, z: 17.4, colour: 'upperLight' },
    { kind: 'chain', on: 'forecastle', points: [[89.4, 0.3], [94.9, 1.15]] },
    { kind: 'chain', on: 'forecastle', points: [[89.4, -0.3], [94.9, -1.15]] },
    { kind: 'dots', on: 'forecastle', at: [[92.9, 2.2], [93.8, 2.05], [92.9, -2.2], [93.8, -2.05], [75.2, 4.4], [76.1, 4.35], [75.2, -4.4], [76.1, -4.35]], r: 0.2 },
    { kind: 'dots', on: 'upper', at: [[20.8, 3.9], [21.7, 3.95], [20.8, -3.9], [21.7, -3.95], [0.7, 1.15], [0.7, -1.35]], r: 0.2 },
  ],
}

const ONI_STERN: OffPlan = { plan: 'differs', drawn: 'sixteen type 3 throwers and their charge rails', source: 'ONI 222-J, "DE-UN-1 Class" (June 1945, printed page 115): two racks over the stern, throwers in two pairs and their charges between, "the old depth charge gear"; Wikipedia (Japanese), "日振型海防艦", two type 94 throwers in place of the Ukuru\'s sixteen' }

/**
 * The Hiburi class, "almost sisters" of the Ukuru to the same design (E20b; Wikipedia (Japanese), "日振型海防艦"),
 * with the older depth charge gear: Uku's record with the quarterdeck of ONI 222-J's "DE-UN-1", the manual's drawing
 * of a ship of the family photographed at Tanapag on 29 May 1944. The Mikura class, the design (E20) both came
 * from, of the same size, guns and gear, is drawn with her: Uku's flat-sided hull was a simplifying of the Mikuras'
 * curved one, which no plan found shows.
 */
export const hiburi: ShipRecord = {
  ...ukuru,
  name: 'Hiburi class',
  asOf: 'as completed, 1944',
  parts: [
    ...ukuru.parts.filter(part => !QUARTERDECK.includes(part)),
    { kind: 'block', rect: [0.2, 5.4, 0.95, 1.75], z0: 8.3, z: 11, colour: 'steel', mirror: true, offPlan: { ...ONI_STERN, what: 'depth charge rack' } },
    ...[12, 18.9].flatMap((x): Part[] => [
      { kind: 'block', circle: [x, 0, 0.5], z0: 8.3, z: 10.4, colour: 'upper', offPlan: { ...ONI_STERN, what: 'type 94 depth charge thrower' } },
      { kind: 'block', capsule: [x - 0.35, x + 0.35, 0.45, 1.75], z0: 9.5, z: 12, colour: 'upper', mirror: true, offPlan: { ...ONI_STERN, what: 'type 94 depth charge thrower' } },
    ]),
    { kind: 'block', rect: [13.9, 14.9, 0.4, 2.3], z0: 8.3, z: 10.4, colour: 'steel', mirror: true, offPlan: { ...ONI_STERN, what: 'depth charge loading rack' } },
    { kind: 'block', rect: [15.6, 16.6, 0.4, 2.3], z0: 8.3, z: 10.4, colour: 'steel', mirror: true, offPlan: { ...ONI_STERN, what: 'depth charge loading rack' } },
  ],
}
