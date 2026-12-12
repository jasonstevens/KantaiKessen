import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Type IXD2 U-boats, and the IXD1 as a transport, from the US Navy's plans in Op-16-Z's report on U-177 (1944;
 * National Archives, public domain; `art/plans/README.md`, the Type IXD2 row). U-177, an IXD2, served in the Indian
 * Ocean in 1943, and her report's plans are of her as she was then:
 *
 * - Her conning tower and gun platforms are Plate III's plan of her superstructure, read over a grid at 60 of its
 *   pixels to the metre (the scale that fits its bridge and upper platform to the Type IXC's fairing, `type-ixc.ts`,
 *   and makes the bridge hatch 0.65 metres across), its fore end over the forward bulkhead of her control room as
 *   Plate I, her compartment plan, places it (52 hundredths of her length from the stern).
 * - Plate I draws her outline as a diagram, far too broad for her length, so her hull is not traced from it: it is
 *   the Type IXC's traced outline (`type-ixc.ts`) lengthened by 10.74 metres of parallel body in her diesel room, to
 *   her 87.5 metres, and widened to her 7.5 metres of beam, Plate I drawing her with a long parallel middle body.
 *   Her casing deck is the IXC's, stretched with her.
 * - Her heights are the IXC's (`type-ixc.ts`), no side view of her being found but Plate III's of the tower, whose
 *   heights over the casing are scaled to the IXC's fairing: the lower platform 8, the upper platform's bulwark 15 and
 *   the bridge's 16.7 feet above the water.
 *
 * Not a tracing: tier 2 in its tower, read off her own plan, and from the written record in her hull. Plate III draws
 * no guns, only their places ("2 cm Doppel", "3.7 cm Automat"): they are drawn there, and the deck gun forward of
 * the tower where the IXC's is, as the written record arms her. Every part is `offPlan` against Plate III but the
 * tower, the plan the gallery draws beside her being Plate III.
 */

const STRETCHED = 'the Type IXC\'s outline traced from Deschimag\'s sketchbook (`type-ixc.ts`), lengthened by 10.74 metres in the diesel room and widened to her 7.5 metres, as her written record and U-177\'s compartment plan (Op-16-Z, Plate I) have her'
const ARMS = 'her written record (`classes/type-ixd2.json`): the deck gun, kept by the boats in the Indian Ocean, forward of the tower where the Type IXC\'s stood (Deschimag\'s sketchbook)'

const hull: Point[] = [[0, 0.12], [0.22, 0.35], [1.1, 0.76], [2.41, 1.05], [4.39, 1.41], [7.02, 1.8], [8.77, 2.06], [13.16, 2.54], [16.45, 2.9], [20.4, 3.27], [25, 3.64], [29.17, 3.91], [33.77, 4.14], [35.97, 4.2], [48.24, 4.2], [50, 4.24], [53.94, 4.29], [57.23, 4.28], [60.3, 4.27], [62.28, 4.23], [64.91, 4.1], [66.44, 4.03], [70.17, 3.81], [74.56, 3.47], [78.51, 3.12], [80.7, 2.87], [83.77, 2.6], [86.62, 2.22], [88.81, 2.02], [91.67, 1.74], [94.3, 1.42], [96.71, 1.04], [98.25, 0.75], [99.78, 0.36], [100, 0]]

const casing: Part = {
  kind: 'deck',
  id: 'casing',
  surface: 'planking',
  offPlan: { plan: 'added', source: STRETCHED, what: 'casing deck' },
  z0: 1,
  z: 5,
  half: [[0.88, 0], [1.1, 0.42], [2.41, 0.59], [4.39, 0.82], [7.02, 1.09], [8.77, 1.28], [13.16, 1.61], [16.45, 1.87], [20.4, 2.16], [25, 2.45], [29.17, 2.69], [33.77, 2.9], [35.97, 2.95], [48.24, 2.95], [50, 3.01], [53.94, 3.27], [57.23, 3.37], [60.3, 3.33], [62.28, 3.28], [64.91, 3.15], [66.44, 3.08], [70.17, 3], [74.56, 2.99], [78.51, 2.86], [80.7, 2.6], [83.77, 2.32], [86.62, 1.96], [88.81, 1.76], [91.67, 1.5], [94.3, 1.21], [96.71, 0.86], [98.25, 0.61], [99.56, 0]],
}

/** Her tower and platforms as Plate III draws them, at 0.019 hundredths of her length to its pixel. */
const tower: Part[] = [
  { kind: 'block', half: [[52.2, 0], [52.03, 0.27], [51.15, 0.62], [50.2, 0.7], [50.2, 0]], z0: 5, z: 11, colour: 'upper' },
  { kind: 'block', half: [[50.85, 0], [50.85, 0.38], [50.66, 0.65], [50.47, 0.98], [50.28, 1.27], [50.09, 1.46], [49.9, 1.63], [49.71, 1.74], [49.52, 1.84], [49.33, 1.9], [48.95, 1.99], [48.38, 2], [47.62, 2.04], [46.86, 2.03], [46.67, 2.03], [46.48, 1.97], [46.29, 1.87], [46.1, 1.77], [45.72, 1.72], [45.72, 0]], z0: 5, z: 16.7, wall: 1.2, colour: 'upper', receives: true },
  { kind: 'block', capsule: [46.4, 48.7, -0.38, 0.38], z0: 12, z: 20, colour: 'upper' },
  { kind: 'block', half: [[45.72, 0], [45.72, 1.72], [45.53, 1.96], [45.34, 2.22], [45.15, 2.37], [44.95, 2.53], [44.57, 2.54], [44.19, 2.6], [43.81, 2.61], [43.43, 2.62], [43.05, 2.56], [42.67, 2.42], [42.29, 2.29], [41.91, 2.19], [41.72, 2.04], [41.53, 1.89], [41.34, 1.73], [41.15, 1.58], [40.96, 1.42], [40.77, 1.33], [40.7, 0]], z0: 5, z: 15.3, wall: 1, colour: 'upper', receives: true },
  { kind: 'block', half: [[40.7, 0], [40.66, 1.31], [40.28, 1.2], [39.71, 1.23], [38.95, 1.26], [38.57, 1.26], [38.19, 1.28], [38, 1.36], [37.8, 1.39], [37.61, 1.55], [37.42, 1.84], [37.23, 2.05], [37.04, 2.1], [36.85, 2.26], [36.66, 2.36], [36.47, 2.46], [35.9, 2.44], [35.33, 2.42], [34.95, 2.4], [34.8, 1.6], [34.75, 0]], z0: 5, z: 11, wall: 1, colour: 'upper', receives: true },
]

/** The anti-aircraft guns on their platforms: two twin 2 cm on the upper one, laid forward, and the 3.7 cm. */
const antiAircraft: Part[] = [
  { kind: 'mount', offPlan: { plan: 'added', source: 'her written record: two twin 2 cm from 1943, at the "2 cm Doppel" Plate III draws', what: 'twin 2 cm' }, rect: [44.35, 44.95, 0.86, 1.46], dir: 0, barrels: [[44.95, 1.06], [44.95, 1.26]], length: 1.5, z: 17, mirror: true },
  { kind: 'gun', offPlan: { plan: 'added', source: 'her written record: one 3.7 cm, at the "3.7 cm Automat" Plate III draws', what: '3.7 cm' }, x: 35.7, y: 0, r: 0.6, dir: 180, length: 3.5, z: 13 },
]

/** The Type IXD2 boats that came east in 1943-44 (`classes/type-ixd2.json`), as U-177 was in the Indian Ocean in 1943. */
export const typeIxd2: ShipRecord = {
  name: 'Type IXD2',
  asOf: 'as U-177 in the Indian Ocean, 1943',
  planLengthFt: 287.1,
  hull,
  hullZ: 1,
  parts: [
    casing,
    { kind: 'gun', offPlan: { plan: 'added', source: ARMS, what: '10.5 cm deck gun' }, x: 55.35, y: 0, r: 0.65, dir: 0, length: 5.4, z: 10 },
    ...tower,
    ...antiAircraft,
  ],
}

/**
 * U-195, a Type IXD1, as she sailed for Batavia as a transport in August 1944 (`classes/type-ixd1-transport.json`):
 * the same hull and tower as the IXD2's (the two were built to one hull, 87.58 metres against 87.5), with no deck
 * gun, her written record giving the 1943 anti-aircraft fit and none. Her own tower is not on any plan found, and is
 * drawn as U-177's (UNSURE).
 */
export const typeIxd1Transport: ShipRecord = {
  name: 'Type IXD1 (transport)',
  asOf: 'as U-195 sailed for Batavia, August 1944',
  planLengthFt: 287.3,
  hull,
  hullZ: 1,
  parts: [casing, ...tower, ...antiAircraft],
}
