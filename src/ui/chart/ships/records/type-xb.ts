import type { ShipRecord } from '../record.ts'

/**
 * The Type XB minelayers, as U-219 sailed for Batavia as a transport in August 1944 (`classes/type-xb.json`), from
 * Krupp Germaniawerft's drawings in the type's manual (Kiel, 1941; the U-boat Archive's photographs, public domain;
 * `art/plans/README.md`, the Type XB row):
 *
 * - Her hull is the outer hull of the "Einrichtungsplan, Horizontalschnitt" (1:50), read by eye over a grid: the
 *   sheet is three photographs joined, its outline thin and crossed by the dimension lines, tanks and hydroplanes, so
 *   the tracer could not follow it. Its breadths are scaled to her 9.2 metres of beam, the joined photograph drawing
 *   her about 8 per cent too broad for her length.
 * - Her heights are read off the "Bootssilhouette" (1 to 100) of the same manual: her casing deck 9.8 feet above the
 *   water, her bridge 20.6. The silhouette is two photographs with a gap between them across the tower, so the
 *   tower's place along her is not read from it: it stands over her control room ("Zentrale"), which the plan
 *   draws from 52 to 57 hundredths of her length.
 * - Her casing deck's breadth is not drawn on any sheet found: it is taken as three quarters of her breadth, as the
 *   Type IXC's is about (`type-ixc.ts`) (UNSURE).
 * - No plan of her tower as refitted was found: it is drawn as U-177's, the US Navy's plan of the Type IXD2's
 *   superstructure (Op-16-Z's report on U-177, Plate III, 1944; National Archives, public domain), at its own scale,
 *   with the 1944 anti-aircraft fit her written record gives (a 3.7 cm and two twin 2 cm), and no deck gun (UNSURE).
 *
 * By eye: nothing in it is the tracer's. Everything but the hull is `offPlan`.
 */

const CASING = 'three quarters of her breadth, as the Type IXC\'s casing deck is about (Deschimag\'s sketchbook): no sheet found draws hers; its height the "Bootssilhouette" of her manual (Krupp Germaniawerft, 1941)'
const U177 = 'the US Navy\'s plan of U-177\'s superstructure (Op-16-Z, report on U-177, Plate III, 1944; National Archives, public domain), a Type IXD2, at its own scale, set over her control room as her plan draws it: no plan of her own tower as refitted was found; its heights the "Bootssilhouette" of her manual'
const ARMS = 'her written record (`classes/type-xb.json`): a 3.7 cm and two twin 2 cm in 1944, no deck gun; placed as U-177\'s plan places them'

export const typeXb: ShipRecord = {
  name: 'Type XB',
  asOf: 'as U-219 sailed for Batavia, August 1944',
  planLengthFt: 294.6,
  hull: [[0, 0], [1.24, 0.51], [4.1, 1.44], [6.95, 2], [9.81, 2.49], [12.67, 2.87], [15.52, 3.22], [18.38, 3.52], [21.24, 3.84], [24.1, 4.11], [26.95, 4.37], [32.67, 4.77], [35.52, 4.9], [38.38, 5], [46.95, 5.11], [52.67, 5.12], [55.52, 5.08], [61.24, 4.84], [64.1, 4.68], [66.95, 4.47], [69.81, 4.2], [72.67, 3.9], [75.52, 3.56], [78.38, 3.21], [81.24, 3.02], [85.05, 2.54], [89.81, 2.02], [94.57, 1.08], [97.43, 0.57], [100, 0]],
  hullZ: 1,
  parts: [
    {
      kind: 'deck',
      id: 'casing',
      surface: 'planking',
      offPlan: { plan: 'added', source: CASING, what: 'casing deck' },
      z0: 1,
      z: 9.8,
      half: [[0.8, 0], [1.24, 0.38], [4.1, 1.08], [6.95, 1.5], [9.81, 1.87], [12.67, 2.15], [15.52, 2.42], [18.38, 2.64], [21.24, 2.88], [24.1, 3.08], [26.95, 3.28], [32.67, 3.58], [35.52, 3.68], [38.38, 3.75], [46.95, 3.83], [52.67, 3.84], [55.52, 3.81], [61.24, 3.63], [64.1, 3.51], [66.95, 3.35], [69.81, 3.15], [72.67, 2.92], [75.52, 2.67], [78.38, 2.41], [81.24, 2.27], [85.05, 1.91], [89.81, 1.52], [94.57, 0.81], [96.5, 0]],
    },
    { kind: 'block', offPlan: { plan: 'added', source: U177, what: 'conning tower\'s nose' }, half: [[56.5, 0], [56.34, 0.26], [55.5, 0.6], [54.5, 0.68], [54.5, 0]], z0: 9.8, z: 14, colour: 'upper' },
    { kind: 'block', offPlan: { plan: 'added', source: U177, what: 'bridge' }, half: [[55.18, 0], [55.18, 0.37], [54.81, 0.95], [54.44, 1.43], [54.07, 1.7], [53.7, 1.85], [53.33, 1.94], [52.59, 1.96], [51.85, 1.99], [51.11, 1.98], [50.74, 1.83], [50.37, 1.68], [50.18, 1.68], [50.18, 0]], z0: 9.8, z: 20.6, wall: 1.2, colour: 'upper', receives: true },
    { kind: 'block', offPlan: { plan: 'added', source: U177, what: 'periscope standard' }, capsule: [50.8, 53, -0.37, 0.37], z0: 16, z: 24, colour: 'upper' },
    { kind: 'block', offPlan: { plan: 'added', source: U177, what: 'upper platform' }, half: [[50.18, 0], [50.18, 1.68], [49.81, 2.16], [49.44, 2.46], [49.07, 2.48], [48.7, 2.54], [47.96, 2.55], [47.59, 2.49], [47.22, 2.36], [46.85, 2.23], [46.48, 2.14], [46.11, 1.84], [45.73, 1.54], [45.36, 1.3], [45.3, 0]], z0: 9.8, z: 19, wall: 1, colour: 'upper', receives: true },
    { kind: 'block', offPlan: { plan: 'added', source: U177, what: 'lower platform' }, half: [[45.3, 0], [45.25, 1.28], [44.88, 1.15], [44.14, 1.2], [43.4, 1.23], [43.03, 1.2], [42.66, 1.32], [42.29, 1.51], [41.92, 2], [41.55, 2.21], [41.18, 2.4], [40.44, 2.37], [39.69, 2.35], [39.5, 1.5], [39.45, 0]], z0: 9.8, z: 14.5, wall: 1, colour: 'upper', receives: true },
    { kind: 'mount', offPlan: { plan: 'added', source: ARMS, what: 'twin 2 cm' }, rect: [48.13, 48.73, 0.91, 1.51], dir: 0, barrels: [[48.73, 1.11], [48.73, 1.31]], length: 1.45, z: 20.5, mirror: true },
    { kind: 'gun', offPlan: { plan: 'added', source: ARMS, what: '3.7 cm' }, x: 40.4, y: 0, r: 0.6, dir: 180, length: 3.4, z: 16.5 },
  ],
}
