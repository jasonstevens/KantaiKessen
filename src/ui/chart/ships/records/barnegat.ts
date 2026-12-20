import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Barnegat class of small seaplane tender, from USS Barnegat's (AVP-10) booklet of general plans (the Bureau of
 * Ships, BuShips no. 303470, 1943), public domain, on the Internet Archive (`art/plans/README.md`): its main deck
 * plan (plate 8) with the superstructure deck plan (plate 7) laid over it inside her deck edge from the after end of
 * the superstructure deck to its round forward end, the two in register by the frame numbers both print on the centre
 * line (frames of about 2 feet, frame 0 at the forward perpendicular, 150 at the after) and the centre line; the
 * bridges (plate 6) and the top of the pilot house and fire control platform (plate 5) read beside them, plate 5 by
 * its frame numbers, plate 6 set by the stack it shares with plate 7; and its outboard profile (plate 2) at the plan's
 * scale, levelled on her designed waterline of 11 feet 9 inches.
 *
 * A first tracing: her hull is the tracer's outline of the main deck's edge (the stern roller chock and ensign staff
 * aft of her transom painted out of the plan, and the deck edge drawn over where the photograph of the sheet prints
 * it faint). The decks, houses, bridge levels, stack, gun houses, tubs, crane and boats are read off the plans over a
 * grid of hundredths of her length, as simple shapes, their heights off the profile by hand (about 9.1 pixels to the
 * foot) and from the heights the plans write (the crane's rotating platform 27 feet 6 inches, the top of the chart
 * house 41 feet 5 inches above the waterline). The sheets draw her as fitted in 1943: three single 5-inch/38 gun
 * houses (the first on the forecastle, the second superfiring over it from the superstructure deck, the third on the
 * quarterdeck facing aft), two twin 40 mm in their tubs abreast the stack with their director's platform aft of them,
 * and eight 20 mm in pairs. The aircraft she tended were moored out, not carried; the crane aft lifted them.
 */

/** A single 5-inch/38 gun house as the plans draw it: half its breadth at each distance back from its face. */
const HOUSE: Point[] = [[0, 0], [0, 1.2], [0.4, 1.5], [3.9, 1.5], [3.9, 0]]

/** A single 5-inch mount: its house's face at `face`, facing ahead (0) or astern (180), its barrel to `muzzle`. */
function mount5(pivot: number, face: number, muzzle: number, dir: 0 | 180, z0: number, z: number): Part {
  const sign = dir === 0 ? 1 : -1
  const half = HOUSE.map(([d, y]): Point => [Math.round((face - sign * d) * 100) / 100, y])
  if (dir === 0) half.reverse()
  return { kind: 'turret', dir, half, barbette: [pivot, 1.2], barrels: [0], muzzle, z0, barbetteZ: z0 + 1.5, z, barrelZ: z0 + 4, barrelWidth: 0.25 }
}

/** A twin 40 mm mount in its round tub, trained outboard as drawn. */
function twin40(x: number, y: number, r: number, z0: number, z: number): Part[] {
  return [
    { kind: 'tub', x, y, r, z0, z, mirror: true },
    { kind: 'mount', rect: [x - 0.45, x + 0.45, y - 0.5, y + 0.5], dir: 90, barrels: [[x - 0.2, y + 0.5], [x + 0.2, y + 0.5]], length: 1.6, z: z + 1.5, mirror: true },
  ]
}

/** A single 20 mm gun in its tub, P and S, trained outboard. */
function oerlikon(x: number, y: number, deck: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.55, z0: deck, z: deck + 3.5, mirror: true },
    { kind: 'gun', x, y, r: 0.12, dir: 90, length: 0.9, z: deck + 4.5, mirror: true },
  ]
}

/** The main deck at the side, aft, amidships and forward (her sheer), feet above the waterline. */
const AFT = 12.3
const MID = 14.5
const FWD = 17
/** The superstructure deck (the 01 level), the navigating bridge and the top of the midship deckhouse (the 02). */
const LEVEL01 = 20
const LEVEL02 = 30
/** The top of the chart house, as the plan writes it. */
const CHART = 41.4

export const barnegat: ShipRecord = {
  name: 'Barnegat class',
  asOf: '1943, Barnegat\'s booklet of general plans',
  planLengthFt: 310.75,
  // The main deck's edge, the starboard side, from the tracer's outline.
  hull: [
    [0, 0.35], [0.25, 0.79], [1, 3.12], [1.5, 3.92], [2, 4.37], [2.75, 4.83], [3.75, 5.19], [4.75, 5.47], [6.25, 5.81],
    [8, 6.05], [11, 6.33], [13.5, 6.47], [16, 6.52], [20, 6.55], [30, 6.57], [40, 6.55], [50, 6.53], [57.5, 6.5],
    [61, 6.49], [64, 6.4], [67.5, 6.26], [70.25, 6.06], [73.5, 5.77], [76, 5.53], [78.25, 5.19], [81, 4.75], [85, 4.02],
    [88.75, 3.27], [92, 2.55], [95.5, 1.79], [98, 1.17], [99.25, 0.78], [100, 0],
  ],
  hullZ: 11,
  parts: [
    // The flush main deck, steel throughout, rising with her sheer.
    { kind: 'deck', id: 'quarterdeck', surface: 'steel', z0: 10, z: AFT, hull: { from: 0.1, to: 30, inset: 0.1 } },
    { kind: 'deck', id: 'main', surface: 'steel', z0: 10, z: MID, hull: { from: 29.9, to: 74, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 10, z: FWD, hull: { from: 73.9, to: 99.9, inset: 0.1 } },
    // The anchor cables from the chain pipes to the hawse pipes.
    { kind: 'chain', on: 'forecastle', points: [[89.6, -0.7], [93.6, -0.9]] },
    { kind: 'chain', on: 'forecastle', points: [[89.6, 0.7], [93.6, 0.9]] },
    // The depth charge release tracks over the stern, P and S.
    { kind: 'block', rect: [0.8, 4.0, 1.0, 2.1], z0: AFT, z: AFT + 2.5, colour: 'steel', mirror: true },
    // The third 5-inch mount, on the quarterdeck, facing aft.
    mount5(14.6, 12.8, 9.5, 180, AFT, 18.5),
    // The superstructure deck (the 01 level), round at both ends, nearly her full breadth between.
    {
      kind: 'deck', id: 'level01', surface: 'steel', z0: MID, z: LEVEL01,
      half: [[17.8, 0], [18.1, 1.6], [18.9, 3.0], [20.2, 4.2], [22, 5.2], [24.5, 5.9], [26, 6.0], [70, 6.0], [72, 5.4], [74.5, 4.5], [77, 3.2], [79, 1.8], [80, 0]],
    },
    // The raised 20 mm platform at its after end, its pair of guns.
    { kind: 'block', half: [[17.9, 0], [18.2, 1.8], [19.2, 3.4], [21.3, 4.0], [22.9, 3.6], [23.4, 2.4], [23.4, 0]], z0: LEVEL01, z: 24.4, colour: 'steel', id: 'after20' },
    ...oerlikon(21.4, 2.3, 24.4),
    // The aircraft crane: its rotating platform, the king post, and the jib laid forward over the boats.
    { kind: 'block', circle: [28.0, 0, 1.85], z0: LEVEL01, z: 27.5, colour: 'upper' },
    { kind: 'mast', x: 27.9, y: 0, legs: [], z: 67, platform: 0.3, platformZ: 62 },
    { kind: 'jib', from: [29.6, 0], to: [42.3, 0], z: 45, width: 0.45 },
    ...oerlikon(28.0, 5.1, LEVEL01),
    // The 40-foot motor launches, P and S, with the 26-foot motor whaleboats nested in them.
    { kind: 'block', oval: [30.0, 43.2, 3.2, 6.2], z0: 21, z: 28.5, colour: 'boat', mirror: true },
    { kind: 'block', oval: [31.6, 40.8, 3.8, 5.6], z0: 28.5, z: 32.5, colour: 'boat', mirror: true },
    // The midship deckhouse on the 01 level, under the navigating bridge.
    { kind: 'block', half: [[43.9, 0], [43.9, 2.6], [47.5, 2.6], [47.5, 3.8], [66, 3.8], [68.3, 3.0], [69.6, 1.6], [70, 0]], z0: LEVEL01, z: LEVEL02 - 1, colour: 'upper', id: 'midHouse', receives: true },
    // The 40 mm director's platform aft of the stack, and the twin 40 mm tubs abreast it, P and S.
    { kind: 'block', oval: [41.5, 45.1, -2.5, 2.5], z0: LEVEL01, z: 33, colour: 'steel', id: 'director40' },
    { kind: 'tub', x: 43.3, y: 0, r: 0.6, z0: 33, z: 37 },
    ...twin40(46.2, 4.3, 2.3, 27, 33),
    // The stack.
    { kind: 'funnel', capsule: [47.6, 51.4, -1.0, 1.0], z: 48.3 },
    // The SC radar's pole forward of the stack.
    { kind: 'mast', x: 51.6, y: 0, legs: [], z: 58, platform: 0.3, platformZ: 54 },
    ...oerlikon(52.3, 5.3, LEVEL01),
    // The navigating bridge (the 02 level), out to her sides abaft the chart house, round in front.
    { kind: 'deck', id: 'navBridge', surface: 'steel', z0: LEVEL02 - 1, z: LEVEL02, half: [[56.6, 0], [56.6, 6.3], [61.6, 6.3], [61.6, 5.4], [64.6, 5.4], [66.5, 4.7], [68.3, 3.4], [69.3, 1.8], [69.5, 0]] },
    // The chart house, with its wings at the top carrying a 20 mm each, and the 24-inch searchlights on it, P and S.
    { kind: 'block', half: [[57.6, 0], [57.6, 3.75], [65.7, 3.75], [65.7, 0]], z0: LEVEL02, z: CHART, colour: 'upper', id: 'chartHouse', receives: true },
    { kind: 'block', poly: [[57.6, 3.75], [57.6, 5.7], [58.2, 6.3], [60.1, 6.3], [60.7, 5.7], [60.7, 3.75]], z0: CHART - 1.5, z: CHART, colour: 'steel', mirror: true },
    ...oerlikon(59.4, 4.9, CHART),
    { kind: 'searchlight', x: 59.5, y: 2.2, r: 0.45, z: CHART + 2, mirror: true },
    // The round-fronted pilot house, and the fire control platform over the chart house.
    { kind: 'block', half: [[65.7, 0], [65.7, 2.8], [67.5, 2.6], [69, 1.8], [69.9, 0]], z0: LEVEL02, z: 40, colour: 'upper', id: 'pilotHouse', receives: true },
    { kind: 'block', half: [[59.3, 0], [59.3, 1.8], [64.2, 1.8], [65.9, 0]], z0: CHART, z: 46, colour: 'steel', id: 'fireControl' },
    // The foremast at frame 65.
    { kind: 'mast', x: 57.1, y: 0, legs: [], z: 99, platform: 0.4, platformZ: 72 },
    // The second 5-inch mount, superfiring from the superstructure deck's forward end.
    mount5(75.4, 77.6, 81.0, 0, 22, 31.5),
    // The first 5-inch mount, on the forecastle, facing ahead.
    mount5(85.6, 87.6, 90.5, 0, FWD, 25.8),
  ],
  leftOut: [
    {
      what: 'the 20 mm ready-service boxes, lockers, the gasoline tank, ventilators, ladders, bitts and chocks',
      at: [17, 80, -6.3, 6.3],
      source: 'too small to draw at the chart\'s size; the plans draw them',
    },
    {
      what: 'the boats\' davits, the life net stowage racks and the floater nets',
      at: [17, 45, -6.6, 6.6],
      source: 'too small to draw at the chart\'s size; the plans draw them',
    },
  ],
}
