import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Type IXC U-boats, from two drawings (`art/plans/README.md`, the Type IXC rows):
 *
 * - Her hull is the plan's own outline by `scripts/tracePlan.ts`: the horizontal sections of Deschimag's sketchbook
 *   for the IXC/40 and IXC/41 boats (plates 7 and 8, "Bootsplan für Leckwehrdienst", about 1942), joined at the
 *   bulkhead between the diesel room and the control room. They cut her at her widest, through her saddle tanks, so
 *   the hull is her outer hull as it lies in the water (the hydroplanes, under water, are left out). The IXC/40's
 *   6.86 metres of beam, against the IXC's 6.76, is too small a difference to draw: both records have this hull.
 * - Her heights, the length of her conning tower's fairing and the places of her deck guns' foundations are read off
 *   the same plates' side views, at their scale (35.8 pixels to the metre; her waterline is 4.7 metres above her
 *   keel): her casing deck 5 feet above the water, the fairing's top 16.7.
 * - Her casing deck, which the sections cut through, has the breadths the sheet's cross-sections give it, as a share
 *   of her breadth at each: seven tenths of it abaft the tower, eight tenths abreast it, nine forward.
 * - Her conning tower, bandstand and gun platforms are drawn from the US Navy's plan of U-177's superstructure
 *   (Op-16-Z's report on U-177, Plate III, 1944; a Type IXD2, sent to the Indian Ocean in 1943), its scale set by
 *   fitting its bridge and upper platform to the fairing the sketchbook's side view draws (60 pixels to the metre,
 *   which makes the bridge hatch 0.65 metres across, as it was). The two types' towers were alike; the plan is the
 *   only one found of either, so the IXC's are taken to be U-177's (UNSURE).
 *
 * A first tracing: the hull is traced, and the rest read off two plans over a grid. Neither plan draws a gun: the guns
 * are placed on their foundations and platforms as the written record arms her. Everything but the hull is `offPlan`,
 * the plan it is drawn beside being the hull's.
 */

const SKETCHBOOK = 'the side views and cross-sections of the same sketchbook plates (Deschimag, Type IXC/40-41, plates 7 and 8), read at the plan\'s scale'
const U177 = 'the US Navy\'s plan of U-177\'s superstructure (Op-16-Z, report on U-177, Plate III, 1944; National Archives, public domain), a Type IXD2, scaled to the fairing the sketchbook\'s side view draws'
const ARMS = 'her written record (`classes/type-ixc.json`, `classes/type-ixc-40.json`): the deck gun forward of the tower, standard until 1943 and kept by the boats in the Indian Ocean; the anti-aircraft guns on the tower\'s platforms'

/** Her hull at the waterline: her outer hull at its widest, the tracer's outline of the sketchbook's sections. */
const hull: Point[] = [[0, 0.13], [0.25, 0.37], [1.25, 0.79], [2.75, 1.09], [5, 1.47], [8, 1.88], [10, 2.15], [15, 2.65], [18.75, 3.02], [23.25, 3.41], [28.5, 3.8], [33.25, 4.08], [38.5, 4.32], [43, 4.42], [47.5, 4.47], [51.25, 4.46], [54.75, 4.45], [57, 4.41], [60, 4.28], [61.75, 4.2], [66, 3.97], [71, 3.62], [75.5, 3.25], [78, 2.99], [81.5, 2.71], [84.75, 2.32], [87.25, 2.11], [90.5, 1.81], [93.5, 1.48], [96.25, 1.08], [98, 0.78], [99.75, 0.38], [100, 0]]

/** Her casing deck, end to end. */
const casing: Part = {
  kind: 'deck',
  id: 'casing',
  surface: 'planking',
  offPlan: { plan: 'added', source: SKETCHBOOK, what: 'casing deck' },
  z0: 1,
  z: 5,
  half: [[1, 0], [1.25, 0.44], [2.75, 0.62], [5, 0.86], [8, 1.14], [10, 1.33], [15, 1.68], [18.75, 1.95], [23.25, 2.25], [28.5, 2.56], [33.25, 2.81], [38.5, 3.02], [43, 3.14], [47.5, 3.41], [51.25, 3.51], [54.75, 3.47], [57, 3.42], [60, 3.29], [61.75, 3.21], [66, 3.13], [71, 3.12], [75.5, 2.98], [78, 2.71], [81.5, 2.42], [84.75, 2.04], [87.25, 1.84], [90.5, 1.56], [93.5, 1.26], [96.25, 0.9], [98, 0.64], [99.5, 0]],
}

/** The 10.5 cm deck gun on its foundation forward of the tower, laid fore and aft (the sketchbook's "Gesch Unterb"). */
const deckGun: Part = { kind: 'gun', offPlan: { plan: 'added', source: `${ARMS}; its place the foundation the sketchbook's side view draws`, what: '10.5 cm deck gun' }, x: 57.4, y: 0, r: 0.75, dir: 0, length: 6.1, z: 10 }

/**
 * Her conning tower as U-177's plan draws it, its fore end at 53.8 hundredths of her length (the sketchbook's
 * fairing), at 0.0217 hundredths to the plan's pixel: the tower's nose at deck level, the bridge with its bulwark,
 * and the upper platform abaft it.
 */
const bridge: Part[] = [
  { kind: 'block', offPlan: { plan: 'added', source: U177, what: 'conning tower\'s nose' }, half: [[53.8, 0], [53.6, 0.3], [52.6, 0.71], [51.5, 0.8], [51.5, 0]], z0: 5, z: 11, colour: 'upper' },
  { kind: 'block', offPlan: { plan: 'added', source: U177, what: 'bridge' }, half: [[52.26, 0], [52.26, 0.43], [52.04, 0.74], [51.83, 1.12], [51.61, 1.45], [51.39, 1.67], [51.18, 1.85], [50.96, 1.98], [50.74, 2.09], [50.53, 2.17], [50.09, 2.27], [49.44, 2.29], [48.58, 2.33], [47.71, 2.32], [47.49, 2.32], [47.28, 2.25], [47.06, 2.14], [46.84, 2.02], [46.41, 1.96], [46.41, 0]], z0: 5, z: 16.7, wall: 1.2, colour: 'upper', receives: true },
  { kind: 'block', offPlan: { plan: 'added', source: U177, what: 'periscope standard' }, capsule: [47.4, 50, -0.43, 0.43], z0: 12, z: 20, colour: 'upper' },
]

/** The upper platform (the "Wintergarten") abaft the bridge, its bulwark at `z`. */
function upperPlatform(z: number): Part {
  return { kind: 'block', offPlan: { plan: 'added', source: U177, what: 'upper platform' }, half: [[46.41, 0], [46.41, 1.96], [46.19, 2.23], [45.97, 2.53], [45.76, 2.7], [45.54, 2.88], [45.11, 2.9], [44.67, 2.97], [44.24, 2.97], [43.81, 2.99], [43.37, 2.92], [42.94, 2.76], [42.51, 2.61], [42.07, 2.5], [41.86, 2.33], [41.64, 2.15], [41.42, 1.97], [41.21, 1.8], [40.99, 1.62], [40.77, 1.52], [40.7, 0]], z0: 5, z, wall: 1, colour: 'upper', receives: true }
}

/** The lower platform for the 3.7 cm abaft the upper one, added in the refits of 1943. */
const lowerPlatform: Part = { kind: 'block', offPlan: { plan: 'added', source: U177, what: 'lower platform' }, half: [[40.7, 0], [40.64, 1.5], [40.21, 1.36], [39.56, 1.4], [38.69, 1.43], [38.26, 1.43], [37.82, 1.46], [37.61, 1.55], [37.39, 1.58], [37.17, 1.77], [36.96, 2.1], [36.74, 2.34], [36.52, 2.4], [36.31, 2.58], [36.09, 2.69], [35.87, 2.81], [35.44, 2.79], [34.79, 2.77], [34.36, 2.75], [34.14, 2.72], [33.97, 1.8], [33.9, 0]], z0: 5, z: 11, wall: 1, colour: 'upper', receives: true }

/** A twin 2 cm on the upper platform at x, on the starboard side and mirrored, laid forward. */
function twinTwenty(x: number, y: number, z: number): Part {
  return { kind: 'mount', offPlan: { plan: 'added', source: `${ARMS}; its place the "2 cm Doppel" U-177's plan draws`, what: 'twin 2 cm' }, rect: [x - 0.3, x + 0.3, y - 0.3, y + 0.3], dir: 0, barrels: [[x + 0.3, y - 0.1], [x + 0.3, y + 0.1]], length: 1.7, z, mirror: true }
}

/**
 * The Type IXC as U-511 sailed for Japan in May 1943 and U-510 for Penang in November (`classes/type-ixc.json`), and
 * Ro-500 (U-511 in Japanese hands): the deck gun forward, the bandstand abaft the bridge with a single 2 cm, and the
 * 3.7 cm on the casing deck abaft the tower, on the foundation the sketchbook's side view draws ("Geschützunterbau").
 * The sketchbook's fairing steps down abaft the bridge to a bandstand 9.8 feet above the water: it is drawn as the
 * upper platform of U-177's plan at that height, the lower platform of 1943 not yet fitted.
 */
export const typeIxc: ShipRecord = {
  name: 'Type IXC',
  asOf: 'as U-511 sailed for Japan, May 1943',
  planLengthFt: 251.8,
  hull,
  hullZ: 1,
  parts: [
    casing,
    deckGun,
    ...bridge,
    upperPlatform(9.8),
    { kind: 'gun', offPlan: { plan: 'added', source: `${ARMS}; its place on the bandstand estimated, U-177's plan drawing her twin mounts on it`, what: 'single 2 cm' }, x: 43.8, y: 0, r: 0.4, dir: 180, length: 1.7, z: 13 },
    { kind: 'gun', offPlan: { plan: 'added', source: `${ARMS}; its place the foundation abaft the tower the sketchbook's side view draws`, what: '3.7 cm' }, x: 37.4, y: 0, r: 0.6, dir: 180, length: 4, z: 9 },
  ],
}

/**
 * The Type IXC/40 boats that went east in 1943-44 (`classes/type-ixc-40.json`), with the anti-aircraft fit of the
 * refits of 1943 as U-177's plan draws it: two twin 2 cm on the upper platform, at the bridge's height, and a lower
 * platform abaft it for the 3.7 cm; the deck gun kept forward, as by the boats sent to the Indian Ocean.
 */
export const typeIxc40: ShipRecord = {
  name: 'Type IXC/40',
  asOf: 'as the Monsun boats sailed, mid-1943',
  planLengthFt: 251.8,
  hull,
  hullZ: 1,
  parts: [
    casing,
    deckGun,
    ...bridge,
    upperPlatform(15.3),
    lowerPlatform,
    twinTwenty(45.2, 1.32, 17),
    { kind: 'gun', offPlan: { plan: 'added', source: `${ARMS}; its place the "3.7 cm Automat" U-177's plan draws`, what: '3.7 cm' }, x: 34.9, y: 0, r: 0.7, dir: 180, length: 4, z: 13 },
  ],
}
