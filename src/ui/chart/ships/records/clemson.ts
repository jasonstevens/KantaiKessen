import type { Part, ShipRecord } from '../record.ts'

/**
 * The flush-deck destroyers, the Clemson class and the Wickes class before it (the manual draws them as one "Flush
 * Deck Class"; seen from overhead they are the same ship), from the line plan and silhouette in FM 30-50 of October
 * 1941 (`art/plans/README.md`). A first tracing: her hull is the plan's outline measured station by station off the
 * plan, the mean of her two sides (the tracer closes its hull across a line the plan draws athwart her, so it was
 * measured instead); her guns, tubes, funnels, houses and bridge are read off the plan over a grid of hundredths of
 * her length, as simple shapes, and their heights off the silhouette, which has no ruled heights: its waterline is
 * the foot of her black side and its scale her 310 feet on the waterline. Four single 4-inch guns (one on the
 * forecastle, two in the waist on the galley house between the second and third funnels, one on the after
 * deckhouse), the 3-inch anti-aircraft gun right aft, four triple torpedo tube mounts at her sides, the after
 * searchlight platform and the four funnels in two pairs. Her masts are placed from the silhouette (the plan draws
 * neither). Not drawn: boats and davits, ventilators, depth charge racks, rails, the levels of her bridge (the plan
 * draws it as one outline), the lines the plan rules across her waist (at 34.5, 44 and 54 per cent), and her anchor
 * gear.
 *
 * She is drawn in her destroyer fit of 1941 all war. Several of the ships on file were converted in the war (to fast
 * transports, which lost their two forward funnels and their tubes and carried landing craft in davits, or to
 * auxiliaries); the ships' files give no date of conversion, so the record doesn't show it and no plan of a
 * conversion was looked for. Her light guns of 1942 on (20 mm in place of the machine guns, a 3-inch/50 for the
 * 3-inch/23) are left out with her other light guns.
 */

/** A triple torpedo tube mount trained fore and aft along her side, as the plan draws it: its three tubes. */
function tubes(from: number, to: number, y: number[], z: number): Part[] {
  return y.map((t) => ({ kind: 'block', rect: [from, to, t - 0.16, t + 0.16], z0: z - 1.2, z, colour: 'steel' }) as Part)
}

export const clemson: ShipRecord = {
  name: 'Clemson class',
  asOf: 'as in the manual of October 1941',
  planLengthFt: 314,
  hull: [[0, 0], [0.5, 0.5], [1, 0.8], [2, 1.27], [3, 1.7], [4, 2.05], [6, 2.51], [8, 2.85], [10, 3.18], [13, 3.56], [16, 3.79], [20, 4.04], [25, 4.21], [30, 4.42], [35, 4.6], [40, 4.62], [45, 4.7], [50, 4.73], [55, 4.67], [60, 4.58], [65, 4.44], [70, 4.27], [75, 4.05], [80, 3.79], [84, 3.45], [88, 3.01], [91, 2.59], [94, 2.11], [96, 1.71], [98, 1.2], [99, 0.8], [99.5, 0.5], [100, 0]],
  hullZ: 5,
  parts: [
    // Her flush deck, from end to end, its sheer rising from about 9.5 feet aft to 17 at the bow (the silhouette),
    // drawn in steps.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 5, z: 9.5, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'waistAft', surface: 'steel', z0: 9.5, z: 11.5, hull: { from: 19, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'waist', surface: 'steel', z0: 11.5, z: 13.5, hull: { from: 36, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'waistFore', surface: 'steel', z0: 13.5, z: 15, hull: { from: 61, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 15, z: 17, hull: { from: 80, to: 100, inset: 0.1 } },
    // The 3-inch anti-aircraft gun right aft.
    { kind: 'gun', x: 7.8, y: 0, r: 0.5, dir: 180, length: 1.2, z: 12.5 },
    // The after deckhouse, round at its after end, with the after 4-inch gun on it trained aft, and the mainmast at
    // its fore end.
    { kind: 'block', half: [[11.3, 0], [11.6, 1.5], [12.5, 2.4], [13.8, 2.85], [17.2, 2.85], [18.3, 2], [18.3, 1.4], [18.9, 1.4], [18.9, 0]], z0: 9.5, z: 16.8, colour: 'upper', id: 'afterHouse', receives: true },
    { kind: 'gun', x: 15.9, y: 0, r: 0.8, dir: 180, length: 3.8, z: 19 },
    { kind: 'mast', x: 18, y: 0, legs: [], z: 65, platform: 0.3, platformZ: 50 },
    // The after pair of torpedo tube mounts, starboard forward of port as the plan draws them.
    ...tubes(18.4, 26.3, [1.9, 2.5, 3.2], 14.5),
    ...tubes(23.6, 32, [-3.35, -2.9, -2.45], 14.5),
    // The after searchlight on its platform.
    { kind: 'block', circle: [31.9, 0, 0.9], z0: 11.5, z: 23, colour: 'upper' },
    { kind: 'searchlight', x: 31.9, y: 0, r: 0.6, z: 25 },
    // The forward pair of torpedo tube mounts.
    ...tubes(36.5, 44.7, [2.45, 3.3, 4.1], 16),
    ...tubes(41, 46.7, [-4.05, -3.45, -2.9], 16),
    // The four funnels, in two pairs either side of the galley house.
    { kind: 'funnel', circle: [47.1, 0, 1], z: 38.8 },
    { kind: 'funnel', circle: [52.3, 0, 1], z: 40 },
    { kind: 'funnel', circle: [59.4, 0, 1], z: 39.5 },
    { kind: 'funnel', circle: [64.5, 0, 1], z: 40 },
    // The galley house, with the waist 4-inch guns at its sides.
    { kind: 'block', rect: [55.1, 61, -3.9, 3.9], z0: 13.5, z: 22.6, colour: 'upper', id: 'galleyHouse', receives: true },
    { kind: 'gun', x: 57, y: 3.9, r: 0.8, dir: 0, length: 1.8, z: 24.5, mirror: true },
    // The foremast, abaft the bridge.
    { kind: 'mast', x: 69.4, y: 0, legs: [], z: 95, platform: 0.4, platformZ: 73 },
    // The bridge with its pointed front, one outline on the plan and one height in the silhouette, and the
    // searchlight on its top.
    { kind: 'block', half: [[70.7, 0], [70.7, 4.0], [74.2, 3.7], [77.4, 0.5], [77.4, 0]], z0: 15, z: 31, colour: 'upper', id: 'bridge', receives: true },
    { kind: 'searchlight', x: 73.9, y: 0, r: 0.6, z: 35 },
    // The forward 4-inch gun on the forecastle, trained ahead.
    { kind: 'gun', x: 83.6, y: 0, r: 0.8, dir: 0, length: 3.6, z: 20.5 },
  ],
}
