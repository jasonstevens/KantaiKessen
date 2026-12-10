import type { ShipRecord } from '../record.ts'

/**
 * The short-hulled Essex class, from Bunker Hill's (CV-17) booklet of general plans (Newport News, revised by
 * Bethlehem's Fore River yard; US Navy, public domain; the Internet Archive's scan, `art/plans/README.md`): its
 * flight deck plan (plate 7), at 1/16 inch to the foot, read over a grid of hundredths of the flight deck's length,
 * the island's upper levels from its plate of island platforms and bridges laid in register by the island's after
 * end and its uptakes, and heights by hand from its outboard profile (plate 3) at the same scale, above the lowest
 * ruled line its stem reaches. The booklet was corrected to suit the ship from May 1943 to September 1946, so it
 * draws her as she ended the war; the class's data is of her as completed at the end of 1942, so the light guns
 * added since are not drawn (`leftOut`), and the flight deck's edge, lifts, island and 5-inch mounts, which did not
 * change, are as the plans draw them.
 *
 * The flight deck is the plan's outline, measured station by station: narrower at the ends and wider to port
 * amidships, with the deck-edge lift standing out from it. The island is each level as its own part, from the
 * houses on the flight deck to the communication platform, flag bridge and navigating bridge; the twin 5-inch mounts
 * are drawn as the plan draws them, the lower two on round sponsons at the deck's edge and the upper two on the
 * handling rooms. The hull under the flight deck is her recorded waterline beam. The galleries' single 5-inch guns,
 * on the gallery deck plan under the flight deck, are placed from the recognition manual of 1943 (`offPlan`).
 */
export const essex: ShipRecord = {
  name: 'Essex class',
  asOf: 'as completed, from the general plans of Bunker Hill',
  planLengthFt: 862,
  hull: [[0.5, 0], [1.2, 2.6], [5, 3.9], [12, 4.9], [25, 5.4], [65, 5.4], [78, 4.7], [88, 3.3], [94, 1.9], [98, 0.7], [100, 0]],
  hullZ: 38,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 37, z: 38, hull: { from: 0.8, to: 99.8, inset: 0.1 } },
    // The hangar's sides, from the forecastle deck up to the flight deck.
    { kind: 'block', half: [[3, 0], [3, 3.9], [12, 4.9], [25, 5.4], [65, 5.4], [78, 4.7], [90, 2.9], [90, 0]], z0: 38, z: 56, colour: 'upper' },
    // The port galleries and their single 5-inch guns, under the flight deck's edge.
    {
      kind: 'block',
      offPlan: { plan: 'added', source: 'the plan of Essex in FM 30-50 (1943), which draws the galleries and their guns standing out to port; the flight deck plan draws only the deck above them' },
      rect: [1, 16, -7.2, -5.7],
      z0: 50,
      z: 54,
      colour: 'steel',
      receives: true,
    },
    { kind: 'gun', offPlan: { plan: 'added', source: 'FM 30-50 (1943): the single 5-inch guns in the after port gallery' }, x: 8.6, y: -6.6, r: 0.45, dir: 250, length: 1.4, z: 56 },
    { kind: 'gun', offPlan: { plan: 'added', source: 'FM 30-50 (1943): the single 5-inch guns in the after port gallery' }, x: 14.6, y: -6.6, r: 0.45, dir: 250, length: 1.4, z: 56 },
    {
      kind: 'block',
      offPlan: { plan: 'added', source: 'the plan of Essex in FM 30-50 (1943), which draws the forward port gallery and its guns; the flight deck plan draws only the deck above them' },
      rect: [77.6, 87, -7.2, -5.75],
      z0: 50,
      z: 54,
      colour: 'steel',
      receives: true,
    },
    { kind: 'gun', offPlan: { plan: 'added', source: 'FM 30-50 (1943): the single 5-inch guns in the forward port gallery' }, x: 79.6, y: -6.6, r: 0.45, dir: 290, length: 1.4, z: 56 },
    { kind: 'gun', offPlan: { plan: 'added', source: 'FM 30-50 (1943): the single 5-inch guns in the forward port gallery' }, x: 85.4, y: -6.6, r: 0.45, dir: 290, length: 1.4, z: 56 },
    // The flight deck, 61 feet up: 5.8 to port at the ends and 7.2 amidships, stepping out diagonally between, 5.3 to
    // starboard all along; the deck-edge lift stands out to port.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 56,
      z: 61,
      poly: [
        [0, -5.78], [16, -5.78], [18.3, -7.2], [52.3, -7.2], [52.3, -8.07], [59, -8.07], [59, -7.2], [73.3, -7.2], [77.6, -5.83], [100, -5.83],
        [100, 5.27], [0, 5.27],
      ],
    },
    { kind: 'lift', on: 'flight', x: 34.2, y: 0.37, length: 5.8, width: 5.37 },
    { kind: 'lift', on: 'flight', x: 55.65, y: -6.72, length: 6.7, width: 2.7 },
    { kind: 'lift', on: 'flight', x: 83, y: -0.04, length: 5.85, width: 5.2 },
    // The arresting gear's wires at the stations the plan draws them, and the two catapult tracks over the bow.
    { kind: 'wires', on: 'flight', from: 7.3, to: 31.2, count: 11, halfWidth: 5, at: [7.3, 9.7, 11.9, 14.2, 16.5, 19, 21.4, 23.7, 26.5, 28.6, 31.2] },
    { kind: 'track', on: 'flight', from: 79.5, to: 97, y: -4 },
    { kind: 'track', on: 'flight', from: 80.5, to: 99.5, y: 3.37 },
    // On the flight deck at its starboard edge: the round sponsons of the lower 5-inch mounts, the handling rooms under
    // the upper ones, the houses abaft the island, and the island's own foot, round at its after end.
    { kind: 'block', circle: [38.15, 4.85, 1.17], z0: 56, z: 61, colour: 'steel', receives: true },
    { kind: 'block', circle: [68.1, 4.85, 1.17], z0: 56, z: 61, colour: 'steel', receives: true },
    { kind: 'block', rect: [40.28, 42.19, 3.82, 5.32], z0: 61, z: 71, colour: 'upper', receives: true },
    { kind: 'block', rect: [63.78, 65.72, 3.82, 5.32], z0: 61, z: 71, colour: 'upper', receives: true },
    { kind: 'block', rect: [43.04, 44.26, 3.7, 5.32], z0: 61, z: 71, colour: 'upper', receives: true },
    { kind: 'block', rect: [44.26, 45.51, 4.27, 5.32], z0: 61, z: 71, colour: 'upper', receives: true },
    { kind: 'block', id: 'island', capsule: [46.53, 61.6, 3.7, 5.32], z0: 61, z: 71, colour: 'upper', receives: true },
    // The lower twin 5-inch mounts, aft and forward of the island, their barrels as long as the plan draws them.
    { kind: 'mount', rect: [37.6, 39.25, 3.75, 5.4], dir: 180, barrels: [[37.6, 4.1], [37.6, 4.95]], length: 0.9, z: 70 },
    { kind: 'mount', rect: [67.5, 68.72, 3.72, 5.48], dir: 0, barrels: [[68.72, 4.19], [68.72, 5.12]], length: 1, z: 70 },
    // The communication platform, 71 feet up, and the house on it to the flag bridge; the round house abaft it.
    { kind: 'block', id: 'communication', capsule: [46.55, 62.58, 3.7, 5.38], z0: 71, z: 79, colour: 'upper', receives: true },
    { kind: 'block', circle: [43.87, 4.5, 1.2], z0: 71, z: 79, colour: 'upper', receives: true },
    // The upper twin 5-inch mounts on their handling rooms, firing over the lower.
    { kind: 'block', circle: [41.2, 4.5, 1.4], z0: 71, z: 72, colour: 'steel', receives: true },
    { kind: 'mount', rect: [40.4, 42, 3.75, 5.25], dir: 180, barrels: [[40.4, 4.1], [40.4, 4.9]], length: 1, z: 81 },
    { kind: 'block', circle: [64.77, 4.5, 1.45], z0: 71, z: 72, colour: 'steel', receives: true },
    { kind: 'mount', rect: [64, 65.6, 3.75, 5.25], dir: 0, barrels: [[65.6, 4.1], [65.6, 4.9]], length: 1, z: 81 },
    // The quadruple 40 mm on the after end of the island, on the round house.
    { kind: 'tub', x: 43.5, y: 4.8, r: 1.2, z0: 79, z: 81 },
    { kind: 'mount', rect: [43, 44, 4.2, 5.4], dir: 180, barrels: [[43, 4.35], [43, 4.65], [43, 4.95], [43, 5.25]], length: 0.9, z: 83 },
    // The flag bridge, 79 feet up, wide at its forward end; the house on it to the navigating bridge.
    {
      kind: 'block',
      id: 'flagBridge',
      poly: [[46.2, 3.64], [58.7, 3.64], [58.7, 2.13], [61.5, 2.13], [62.58, 3.6], [62.58, 5.4], [61.5, 6.5], [58.7, 6.5], [58.7, 5.46], [46.2, 5.46]],
      z0: 79,
      z: 80,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', rect: [47, 58.5, 3.75, 5.35], z0: 80, z: 88, colour: 'upper', receives: true },
    // The navigating bridge and the pilot house on it.
    { kind: 'block', id: 'navBridge', poly: [[56, 3.2], [61.8, 3.2], [62.4, 4], [62.4, 5.1], [61.8, 5.9], [56, 5.9]], z0: 80, z: 90, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [57, 61, 3.7, 5.3], z0: 90, z: 96, colour: 'upper', receives: true },
    // The 5-inch directors, before the bridge and abaft the funnel.
    { kind: 'tub', x: 64.6, y: 4.4, r: 0.8, z0: 88, z: 94 },
    { kind: 'tub', x: 48.4, y: 4.5, r: 0.8, z0: 88, z: 100 },
    // The funnel, leaning outboard over the starboard side, and the tripod mast before it.
    { kind: 'funnel', oval: [49.3, 53.6, 3.7, 5.5], z: 110, grating: true },
    { kind: 'mast', x: 55.8, y: 4.5, legs: [[57.2, 3.9], [57.2, 5.1]], z: 150, platform: 0.5, platformZ: 125 },
  ],
  leftOut: [
    {
      what: 'the twin 20 mm sponsons and 40 mm directors outboard of the island, which the plate of island platforms, corrected to 1946, draws',
      at: [46, 63, 5.3, 6.6],
      source: 'the class data of her as completed at the end of 1942 (eight quadruple 40 mm, 46 single 20 mm): they were added later in the war',
    },
    {
      what: 'the life floats, floater nets, landing lights, securing tracks, crash barriers and small fittings along the deck\'s edges',
      at: [0, 100, -7.2, 6],
      source: 'too small to show at the chart\'s scale; the plan draws them, and they are left for a later pass',
    },
  ],
}
