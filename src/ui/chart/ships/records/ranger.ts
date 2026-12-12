import type { Part, ShipRecord } from '../record.ts'

/**
 * Ranger as she left her refit at Norfolk in February 1943, from her booklet of general plans (Norfolk Navy Yard,
 * 24 July 1944; US Navy, public domain; the Internet Archive's scan, `art/plans/README.md`). The plan is four plates of
 * the booklet laid in register by their frame ticks: the flight deck (plate 5), the gallery deck outboard of it
 * (plate 6), with the gun platforms above it drawn dashed, the forecastle (plate 7) at the bow and the main deck
 * (plate 8) at the stern. The island's levels are from plate 7's plans of them (air intelligence platform,
 * navigating bridge, flag bridge, after battle lookout), each set along her by its own frame numbers and across her
 * on the island's centre line; heights are read by hand from the outboard profile (plate 3), at the same scale and in
 * register with the plan, above the 20 ft 7 in waterline it draws.
 *
 * The booklet is dated after her refit of 1943 and before that of July 1944 had been drawn into it: it still draws
 * her eight 5-inch guns (taken off in July 1944) and no catapult on the flight deck, and its six quadruple 40 mm are
 * her fit of February 1943, so nothing it draws is left out for the date. It draws 44 single 20 mm, each in its tub;
 * her class's data has 46 (Navypedia's changes summed), and the two it doesn't draw are not placed.
 *
 * Every outline is the plan's, read over a grid of hundredths of her length: the flight deck narrow at both ends,
 * the galleries along her sides with a tub for each 20 mm, the 5-inch gun platforms at the four corners, the three
 * lifts, the island level by level and the three funnels a side, standing up at the squares the flight deck plate
 * draws for them (the plate draws them laid flat as well, outboard, as they were swung for flying).
 */

/** The 20 mm in their tubs along a gallery's edge, starboard and port. */
function oerlikons(xs: number[], y: number, z0: number): Part[] {
  return xs.flatMap((x): Part[] => [
    { kind: 'tub', x, y, r: 0.45, z0, z: z0 + 2.5, mirror: true },
    { kind: 'gun', x, y: y - 0.25, r: 0.18, dir: 90, length: 0.6, z: z0 + 5, mirror: true },
  ])
}

export const ranger: ShipRecord = {
  name: 'USS Ranger (CV-4)',
  asOf: 'as refitted in early 1943, from her general plans of 1944',
  planLengthFt: 769,
  // The main deck's edge (plate 8), which the forecastle's follows at the bow: round at the stern under the 40 mm.
  hull: [[0.1, 0], [0.4, 0.8], [1, 1.15], [1.5, 2], [2.2, 3], [3, 3.95], [4, 4.6], [5, 5.05], [6, 5.35], [8, 5.65], [10, 5.8], [14, 5.9], [66, 5.9], [70, 5.6], [75, 5.1], [80, 4.4], [85, 3.6], [90, 2.85], [95, 2], [97.5, 1.6], [99, 0.9], [99.8, 0]],
  hullZ: 31,
  parts: [
    // The main deck at the stern, beyond the flight deck, and the forecastle at the bow (teak, plate 7).
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 30, z: 31, hull: { from: 0.2, to: 3, inset: 0.05 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 31, z: 43, half: [[76, 0], [76, 4.7], [80, 4.4], [85, 3.6], [90, 2.85], [95, 2], [96.6, 2.4], [97.5, 2.1], [98.6, 1.5], [99.3, 0.6], [99.6, 0]] },
    // The hangar's sides, from the main deck up to the gallery deck.
    { kind: 'block', half: [[2.6, 0], [2.6, 3.4], [4, 4.5], [6, 5.25], [10, 5.7], [14, 5.8], [66, 5.8], [70, 5.5], [76, 4.7], [76, 0]], z0: 31, z: 50, colour: 'upper' },
    // The quadruple 40 mm on its round platform at the stern, its director forward of it, and a 20 mm either side.
    { kind: 'block', half: [[0.1, 0], [0.3, 0.6], [0.6, 0.95], [1.1, 1.15], [2.2, 1.15], [2.2, 0]], z0: 31, z: 33, colour: 'steel', receives: true },
    { kind: 'mount', rect: [0.95, 1.75, -0.7, 0.65], dir: 180, barrels: [[0.95, -0.5], [0.95, -0.32], [0.95, 0.22], [0.95, 0.4]], length: 0.85, z: 37 },
    { kind: 'tub', x: 2.45, y: 0, r: 0.28, z0: 33, z: 43 },
    { kind: 'tub', x: 1.9, y: 2, r: 0.3, z0: 31, z: 33, mirror: true },
    { kind: 'gun', x: 1.9, y: 2, r: 0.18, dir: 135, length: 0.6, z: 35, mirror: true },
    // The after gun platforms at the quarters, dashed on the gallery deck plate, each with two 5-inch guns (Nos. 5
    // and 7 to starboard, as the profile names them).
    {
      kind: 'block',
      poly: [[5.05, 4.9], [5.1, 5.15], [5.3, 5.9], [5.75, 6.58], [6.4, 6.92], [9.5, 6.95], [9.8, 6.78], [11.2, 6.78], [11.4, 6.37], [11.8, 5.75], [12.1, 5.4], [12.1, 4.9]],
      z0: 48.5,
      z: 51.5,
      colour: 'steel',
      receives: true,
      mirror: true,
    },
    { kind: 'gun', x: 6.6, y: 6.2, r: 0.45, dir: 120, length: 1.3, z: 54, mirror: true },
    { kind: 'gun', x: 10.35, y: 6.2, r: 0.45, dir: 120, length: 1.3, z: 54, mirror: true },
    // The galleries under the flight deck's edge, a tub for each 20 mm: four aft, the funnels' gallery, five more and
    // a 24-inch searchlight abreast the lifts' after end, eight forward of the island's beam, four at the bow.
    { kind: 'block', rect: [12.1, 20.3, 5.4, 6.55], z0: 50, z: 53, colour: 'steel', receives: true, mirror: true },
    ...oerlikons([14.75, 16.47, 18.2, 19.78], 6.55, 53),
    { kind: 'block', rect: [20.3, 30.4, 5.4, 6.35], z0: 50, z: 53, colour: 'steel', receives: true, mirror: true },
    { kind: 'block', rect: [30.4, 40.4, 5.4, 6.55], z0: 50, z: 53, colour: 'steel', receives: true, mirror: true },
    { kind: 'tub', x: 31.5, y: 6.55, r: 0.45, z0: 53, z: 55.5, mirror: true },
    { kind: 'searchlight', x: 31.5, y: 6.55, r: 0.3, z: 57, mirror: true },
    ...oerlikons([32.86, 34.16, 36.1, 37.65, 39.23], 6.55, 53),
    // Amidships to port a plain walkway; to starboard the island's catwalk.
    { kind: 'block', rect: [40.4, 57.5, -6.2, -5.4], z0: 50, z: 53, colour: 'steel', receives: true },
    { kind: 'block', rect: [40.4, 57.5, 5.4, 6.3], z0: 50, z: 53, colour: 'steel', receives: true },
    { kind: 'block', poly: [[57.5, 5.4], [58.6, 6.55], [71, 6.55], [73.3, 6], [73.3, 5.4]], z0: 50, z: 53, colour: 'steel', receives: true, mirror: true },
    ...oerlikons([59.6, 61.28, 62.86, 64.4, 65.9, 67.42, 69.04, 70.6], 6.55, 53),
    // The platform of the 5-inch director and the 36-inch searchlight.
    { kind: 'block', rect: [73.3, 77, 5.4, 6.3], z0: 50, z: 53, colour: 'steel', receives: true, mirror: true },
    { kind: 'tub', x: 74.4, y: 6.3, r: 0.55, z0: 53, z: 59, mirror: true },
    { kind: 'tub', x: 76, y: 6.3, r: 0.45, z0: 53, z: 55.5, mirror: true },
    { kind: 'searchlight', x: 76, y: 6.3, r: 0.32, z: 57.5, mirror: true },
    // The forward gun platforms (plate 7's plan of them, dashed on plate 6): a quadruple 40 mm in its big tub abaft
    // two 5-inch guns (Nos. 1 and 3 to starboard).
    {
      kind: 'block',
      poly: [[77.1, 4.2], [77.1, 5.3], [79.5, 5.95], [80, 6.05], [81.6, 6.05], [82.4, 5.95], [83, 6.15], [84.6, 6.15], [85.2, 5.5], [85.2, 4.2]],
      z0: 49,
      z: 52,
      colour: 'steel',
      receives: true,
      mirror: true,
    },
    { kind: 'block', circle: [78.3, 5.4, 1.2], z0: 52, z: 54, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [77.9, 78.7, 4.9, 5.7], dir: 90, barrels: [[77.95, 5.7], [78.15, 5.7], [78.45, 5.7], [78.65, 5.7]], length: 0.85, z: 57, mirror: true },
    { kind: 'gun', x: 80.8, y: 5.6, r: 0.45, dir: 60, length: 1.3, z: 55, mirror: true },
    { kind: 'gun', x: 83.8, y: 5.3, r: 0.45, dir: 60, length: 1.3, z: 55, mirror: true },
    { kind: 'block', rect: [85.2, 94.6, 4.2, 5.1], z0: 52, z: 55, colour: 'steel', receives: true, mirror: true },
    ...oerlikons([88.68, 90.42, 92.25, 93.97], 5.1, 55),
    // The quadruple 40 mm on its platform at the stem, its director abaft it.
    { kind: 'block', half: [[97.4, 0], [97.4, 1.1], [98, 1.25], [98.8, 1.2], [99.4, 0.8], [99.8, 0]], z0: 43, z: 45, colour: 'steel', receives: true },
    { kind: 'mount', rect: [97.6, 98.2, -0.75, 0.6], dir: 0, barrels: [[98.2, -0.55], [98.2, -0.45], [98.2, 0.25], [98.2, 0.35]], length: 0.9, z: 48 },
    { kind: 'tub', x: 96.8, y: 0, r: 0.3, z0: 43, z: 50 },
    // The flight deck, 57 feet up: 4.94 a side over the stern, 5.6 amidships and 4.28 over the bow, its after end a
    // ramp.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 53,
      z: 57,
      poly: [[2.55, -4.94], [12.18, -4.94], [13.17, -5.6], [76.73, -5.6], [77.66, -4.28], [96.58, -4.28], [96.58, 4.28], [77.66, 4.28], [76.73, 5.6], [13.17, 5.6], [12.18, 4.94], [2.55, 4.94]],
    },
    { kind: 'lift', on: 'flight', x: 7.35, y: 0.03, length: 6.7, width: 5.95 },
    { kind: 'lift', on: 'flight', x: 46.9, y: 1.55, length: 6.85, width: 5.34 },
    { kind: 'lift', on: 'flight', x: 61.1, y: 1.55, length: 6.95, width: 5.34 },
    { kind: 'wires', on: 'flight', offPlan: { plan: 'differs', drawn: 'the arresting gear labelled along this stretch, its wires not told apart from the deck\'s beams on the scan', source: 'the plan\'s labels for the arresting gear, from 13 to 36 per cent: the wires are spaced evenly over that stretch' }, from: 13, to: 36, count: 8, halfWidth: 4.6 },
    // The funnels, three a side, upright at the squares the flight deck plate draws for them; their tops from the
    // profile.
    { kind: 'funnel', oval: [21.15, 22.45, 4.35, 5.55], z: 74, mirror: true },
    { kind: 'funnel', oval: [24.45, 25.75, 4.35, 5.55], z: 74, mirror: true },
    { kind: 'funnel', oval: [27.95, 29.25, 4.35, 5.55], z: 74, mirror: true },
    // The island, on the flight deck's starboard edge: its quadruple 40 mm in round tubs at either end, with their
    // directors inboard of them.
    { kind: 'block', circle: [41.6, 5.3, 1.22], z0: 57, z: 64, colour: 'steel', receives: true },
    { kind: 'mount', rect: [41.4, 42.2, 4.75, 5.85], dir: 180, barrels: [[41.4, 4.9], [41.4, 5.15], [41.4, 5.45], [41.4, 5.7]], length: 0.9, z: 67 },
    { kind: 'tub', x: 43, y: 5, r: 0.6, z0: 64, z: 79 },
    { kind: 'block', circle: [54.95, 5.2, 1.17], z0: 57, z: 64, colour: 'steel', receives: true },
    { kind: 'mount', rect: [54.55, 55.35, 4.65, 5.75], dir: 0, barrels: [[55.35, 4.8], [55.35, 5.05], [55.35, 5.35], [55.35, 5.6]], length: 0.9, z: 67 },
    { kind: 'tub', x: 52.6, y: 4.8, r: 0.55, z0: 57, z: 71 },
    // Its levels: the house on the flight deck; the air intelligence platform 8 ft 9 in above it, pointed aft; the
    // navigating bridge at 17 ft 3 in, with the chart house and pilot house on it; the flag bridge at 25 ft 3 in,
    // wider forward, with the flag plot; the after battle lookout above it.
    { kind: 'block', id: 'island', capsule: [43.3, 51.3, 3.95, 6.05], z0: 57, z: 65.75, colour: 'upper', receives: true },
    { kind: 'block', id: 'airIntelligence', poly: [[43.4, 5], [44.3, 3.8], [51.7, 3.8], [52.3, 4.4], [52.3, 5.6], [51.7, 6.2], [44.3, 6.2]], z0: 65.75, z: 74.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'navBridge', capsule: [42.3, 51.4, 3.8, 6.2], z0: 74.5, z: 75.5, colour: 'steel', receives: true },
    { kind: 'block', rect: [44.5, 51, 3.95, 5.9], z0: 75.5, z: 82.5, colour: 'upper', receives: true },
    {
      kind: 'block',
      id: 'flagBridge',
      poly: [[46.1, 4.14], [51, 4.14], [51, 3.95], [51.6, 3.95], [52.1, 4.6], [52.1, 5.9], [51.6, 6.44], [46.1, 6.44]],
      z0: 82.5,
      z: 83.5,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', rect: [46.4, 50.4, 4.3, 5.9], z0: 83.5, z: 90, colour: 'upper', receives: true },
    { kind: 'block', circle: [47.9, 5, 0.93], z0: 90, z: 97, colour: 'upperLight', receives: true },
    { kind: 'mast', x: 48.6, y: 5, legs: [[47.6, 5], [49.2, 4.5]], z: 122, platform: 0.6, platformZ: 108 },
  ],
  leftOut: [
    {
      what: 'the barriers, palisades, landing lights, securing tracks and the boom of the stern\'s crane along and across the flight deck',
      at: [2, 97, -5.6, 5.6],
      source: 'too small to show at the chart\'s scale; the plan draws them, and they are left for a later pass',
    },
  ],
}
