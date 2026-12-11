import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Fletcher class, from USS Sigsbee's (DD-502) booklet of general plans (the Bureau of Ships, dated 12 January
 * 1944; she was built by Federal Shipbuilding, Kearny), public domain, on the Internet Archive (`art/plans/README.md`):
 * its main deck plan with the superstructure deck sheet's plans (the tops of the after and midship deckhouses and
 * the superstructure deck) laid over it inside her deck edge from the after deckhouse to the bridge, the two in
 * register by the frame numbers they print on the centre line (frames of 21.09 inches, frame 0 at the forward
 * perpendicular, 210 at the after) and the centre line; its outboard profile in register with them by the
 * perpendiculars; and the bridges sheet's plans of each level (navigating bridge, top of the pilot house, the
 * searchlight, gun director and 40 mm platforms), read beside them by the funnels and the centre line. A tier 1
 * tracing. The sheets draw her as the class served in 1943-44, with the round-fronted enclosed bridge of the first
 * ships: five single 5-inch/38 mounts, two quintuple torpedo tube mounts, five twin 40 mm mounts (one on the
 * after deckhouse's gun platform, two abreast the after funnel, two abreast the bridge) and the 20 mm guns, the Mark
 * 37 director with its Mark 4 radar on the pilot house, the SC and SG radars on the foremast.
 *
 * Her outline is the main deck plan's edge, measured off its pixels by the tracer, the round stern by hand. The
 * 5-inch mounts are placed by the base rings the main deck plan draws (their stations checked against its frame
 * numbers: the first's at frame 32, the second's at 44, the third's at 142, the fourth's at 164, the fifth's at
 * 179), their houses and barrels as the plans draw them. The decks, houses, funnels, tube mounts, 40 mm and 20 mm
 * platforms and boats are read off the plans over a grid of hundredths of her length. Heights are from the outboard
 * profile, by hand, above her designed waterline of 12 feet 6 1/2 inches (about 10.2 pixels to the foot), and from
 * the heights it writes: the main deck 19 feet 9 inches at the bow, the navigating bridge 29 feet 8 inches, the pilot
 * house top 37 feet 7 inches, the 40 mm director 43 feet 10 inches. The booklet's sheets are paste-ups of
 * photographed pieces, a frame or so out at the joins; the profile's stations run up to a hundredth of her length
 * aft of the deck plans' amidships, and the deck plans' are taken.
 */

/** A single 5-inch/38 gun house as the plans draw them: half its breadth at each distance back from its face. */
const HOUSE: Point[] = [[0, 0], [0, 1.05], [0.25, 1.3], [3.5, 1.3], [3.5, 0]]

/** A single 5-inch mount: its house's face at `face`, facing ahead (0) or astern (180), its barrel to `muzzle`. */
function mount5(pivot: number, face: number, muzzle: number, dir: 0 | 180, z0: number, z: number): Part {
  const sign = dir === 0 ? 1 : -1
  const half = HOUSE.map(([d, y]): Point => [Math.round((face - sign * d) * 100) / 100, y])
  if (dir === 0) half.reverse()
  return { kind: 'turret', dir, half, barbette: [pivot, 1.0], barrels: [0], muzzle, z0, barbetteZ: z0 + 1.5, z, barrelZ: z0 + 3.5, barrelWidth: 0.22 }
}

/** A twin 40 mm mount in its round tub, trained as drawn. */
function twin40(x: number, y: number, r: number, deck: number, dir: 0 | 180): Part[] {
  const face = dir === 0 ? x + 0.35 : x - 0.35
  return [
    { kind: 'tub', x, y, r, z0: deck, z: deck + 3, mirror: y !== 0 },
    { kind: 'mount', rect: [x - 0.35, x + 0.35, y - 0.42, y + 0.42], dir, barrels: [[face, y - 0.2], [face, y + 0.2]], length: 1.35, z: deck + 4.5, mirror: y !== 0 },
  ]
}

/** A single 20 mm gun in its tub, trained outboard. */
function oerlikon(x: number, y: number, deck: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.42, z0: deck, z: deck + 3.5, mirror: true },
    { kind: 'gun', x, y, r: 0.1, dir: 90, length: 0.75, z: deck + 4.5, mirror: true },
  ]
}

/** The main deck at the side, aft, amidships and forward (her sheer), feet above the waterline. */
const AFT = 11.5
const MID = 14
const FWD = 17.5
/** The deckhouses' tops and the superstructure deck (the 01 level). */
const HOUSES = 19
const LEVEL01 = 24.5

export const fletcher: ShipRecord = {
  name: 'Fletcher class',
  asOf: '1943-44, Sigsbee\'s booklet of general plans of January 1944',
  planLengthFt: 376,
  // The main deck's edge, the starboard side, from the tracer's outline: the round stern, the bow.
  hull: [
    [0, 0], [0.25, 1.6], [0.75, 2.64], [1.5, 3.34], [3, 3.85], [6.5, 4.15], [12, 4.5], [16, 4.75], [24, 5.05],
    [30, 5.2], [37, 5.3], [43, 5.35], [50, 5.27], [54, 5.22], [58, 5.13], [62, 5.03], [66, 4.85], [70, 4.7],
    [75, 4.47], [78, 4.24], [82.5, 3.88], [86, 3.45], [89.5, 3.09], [92.5, 2.5], [95.75, 2.05], [98, 1.64],
    [99.5, 0.95], [100, 0],
  ],
  hullZ: 11,
  parts: [
    // The flush main deck, steel throughout, rising with her sheer.
    { kind: 'deck', id: 'quarterdeck', surface: 'steel', z0: 10, z: AFT, hull: { from: 0.1, to: 30, inset: 0.1 } },
    { kind: 'deck', id: 'main', surface: 'steel', z0: 10, z: MID, hull: { from: 29.9, to: 74, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 10, z: FWD, hull: { from: 73.9, to: 99.9, inset: 0.1 } },
    // The anchor cables and windlass on the forecastle.
    { kind: 'chain', on: 'forecastle', points: [[89.5, -0.5], [96.3, -1.1]] },
    { kind: 'chain', on: 'forecastle', points: [[89.5, 0.5], [96.3, 1.1]] },
    { kind: 'tub', x: 89.2, y: 0, r: 0.45, z0: FWD, z: FWD + 1.5 },
    // The depth charge release tracks over the stern, P and S.
    { kind: 'block', rect: [1.2, 4.9, 1.55, 2.3], z0: AFT, z: AFT + 2.5, colour: 'steel', mirror: true },
    // The 20 mm platform on the quarterdeck, its three guns: a pair abreast and one on the centre line at frame 200,
    // trained aft.
    { kind: 'block', half: [[4.7, 0], [5.2, 1.0], [6.4, 2.9], [7.6, 3.4], [8.8, 3.1], [9.1, 2.3], [8.8, 1.3], [9.2, 0]], z0: AFT, z: 13, colour: 'steel', id: 'stern20' },
    ...oerlikon(7.8, 1.95, 13),
    { kind: 'tub', x: 5.8, y: 0, r: 0.42, z0: 13, z: 16.5 },
    { kind: 'gun', x: 5.8, y: 0, r: 0.1, dir: 180, length: 0.75, z: 17.5 },
    // The fifth 5-inch mount, on the main deck, facing aft.
    mount5(15.6, 14.4, 11.6, 180, AFT, 18.5),
    // The after deckhouse, pointed aft, with the fourth and third mounts on it facing aft, and between them the
    // house under the 40 mm gun platform, with its twin mount and director.
    { kind: 'block', half: [[18.4, 0], [18.4, 0.85], [20.2, 2.65], [25.3, 2.65], [25.6, 3.05], [36.8, 3.05], [37.2, 2.4], [37.2, 0]], z0: AFT, z: HOUSES, colour: 'upper', id: 'afterHouse', receives: true },
    mount5(22.5, 21.3, 18.4, 180, HOUSES, 26.2),
    { kind: 'block', half: [[25.45, 0], [25.45, 1.0], [26.6, 2.4], [30.0, 2.4], [30.8, 1.9], [30.8, 0]], z0: HOUSES, z: 25, colour: 'upper', id: 'gunPlatform', receives: true },
    ...twin40(27.4, 0, 1.25, 25, 180),
    { kind: 'tub', x: 29.6, y: 0, r: 0.55, z0: 25, z: 30 },
    { kind: 'mast', x: 30.2, y: 0, legs: [], z: 40, platform: 0.2, platformZ: 37 },
    mount5(33.0, 31.55, 28.7, 180, HOUSES, 26.9),
    // The floater nets on the after deckhouse and the life rafts on their racks either side of the third mount.
    { kind: 'block', rect: [21.8, 24.7, 2.95, 3.4], z0: HOUSES, z: HOUSES + 1, colour: 'upperLight', mirror: true },
    { kind: 'block', oval: [32.9, 34.4, 3.95, 5.0], z0: MID, z: MID + 3, colour: 'boat', mirror: true },
    // The four 20 mm guns on the main deck abreast the after tube mount.
    ...oerlikon(38.6, 3.85, MID),
    ...oerlikon(39.9, 3.85, MID),
    // The midship deckhouse: the after tube mount, the after funnel, the 40 mm platforms abreast it, the forward
    // tube mount, the forward funnel.
    { kind: 'block', half: [[37.9, 0], [37.9, 2.3], [65, 2.3], [65, 0]], z0: MID, z: HOUSES - 1.5, colour: 'upper', id: 'midHouse', receives: true },
    { kind: 'block', rect: [38.1, 45.0, -1.45, 1.5], z0: HOUSES - 1.5, z: 21, colour: 'steel', id: 'tubes2' },
    { kind: 'tub', x: 41.2, y: 0, r: 0.85, z0: 21, z: 22.5 },
    { kind: 'funnel', oval: [45.35, 48.7, -1.33, 1.38], z: 43, grating: true, blackTop: true },
    { kind: 'block', half: [[44.6, 2.1], [44.6, 4.4], [45.6, 5.2], [47.7, 5.2], [48.2, 4.6], [48.2, 2.1]], z0: 17, z: 20.8, colour: 'steel', id: 'aa40', mirror: true },
    ...twin40(46.4, 4.0, 0.8, 20.8, 180),
    { kind: 'block', rect: [48.9, 49.9, -0.5, 0.5], z0: HOUSES - 1.5, z: 35, colour: 'upper' },
    { kind: 'block', rect: [50.0, 56.8, -1.4, 1.4], z0: HOUSES - 1.5, z: 21, colour: 'steel', id: 'tubes1' },
    { kind: 'tub', x: 53.2, y: 0, r: 0.85, z0: 21, z: 22.5 },
    { kind: 'funnel', oval: [58.3, 61.3, -1.27, 1.35], z: 46.5, grating: true, blackTop: true },
    // The searchlight platform forward of the forward funnel, its two 36-inch searchlights.
    { kind: 'block', half: [[61.4, 0], [61.4, 1.5], [62.0, 2.6], [63.0, 2.6], [63.4, 1.5], [63.4, 0]], z0: HOUSES, z: 36.5, colour: 'upper' },
    { kind: 'searchlight', x: 62.4, y: 1.9, r: 0.55, z: 38.5, mirror: true },
    // The 26-foot motor whaleboats in their davits either side of the forward funnel.
    { kind: 'block', capsule: [58.3, 65.3, 3.1, 4.95], z0: 19, z: 23.5, colour: 'boat', mirror: true },
    // The superstructure deck (the 01 level): full breadth abreast the bridge, out round the 40 mm tubs, tapering
    // round the second mount.
    {
      kind: 'deck', id: 'level01', surface: 'steel', z0: MID, z: LEVEL01,
      half: [[65.0, 0], [65.0, 4.6], [71.4, 4.6], [72.2, 4.3], [73.3, 4.3], [74.6, 3.9], [75.3, 3.4], [80.4, 2.2], [81.2, 1.2], [81.4, 0]],
    },
    ...twin40(73.3, 2.65, 0.85, LEVEL01, 0),
    mount5(78.8, 79.9, 82.3, 0, LEVEL01, 32.8),
    // The bridge: the house on the 01 level, the navigating bridge over it, the round-fronted pilot house, and on its
    // top the Mark 37 director.
    { kind: 'block', half: [[66.3, 0], [66.3, 2.3], [71.6, 2.3], [72.4, 1.8], [72.8, 0.9], [72.9, 0]], z0: LEVEL01, z: 29.6, colour: 'upper', id: 'bridgeHouse', receives: true },
    { kind: 'deck', id: 'navBridge', surface: 'steel', z0: 29, z: 30.4, half: [[64.6, 0], [64.6, 3.1], [71.4, 3.1], [72.7, 2.6], [73.5, 1.5], [73.8, 0]] },
    { kind: 'block', half: [[68.6, 0], [68.6, 2.1], [71.6, 2.1], [72.6, 1.6], [73.2, 0.8], [73.3, 0]], z0: 30.4, z: 37.5, colour: 'upper', id: 'pilotHouse', receives: true },
    { kind: 'block', circle: [70.4, 0, 1.25], z0: 37.5, z: 44, colour: 'upper' },
    { kind: 'block', rect: [69.4, 71.6, -1.2, 1.2], z0: 44, z: 52, colour: 'upperLight' },
    { kind: 'block', rect: [70.0, 70.8, -1.0, 1.0], z0: 52, z: 55, colour: 'steel' },
    // The 40 mm director at the after end of the pilot house top.
    { kind: 'tub', x: 68.9, y: 0, r: 0.45, z0: 37.5, z: 43.8 },
    // The foremast, with the SC radar's platform and the SG radar at its head.
    { kind: 'mast', x: 63.4, y: 0, legs: [[64.8, -1.2], [64.8, 1.2]], z: 86, platform: 0.7, platformZ: 60 },
    // The first 5-inch mount, on the forecastle, facing ahead.
    mount5(84.5, 85.5, 88.1, 0, FWD, 26.9),
  ],
  leftOut: [
    {
      what: 'the depth charge projectors (K-guns) and their stowage, the torpedo handling cranes, ladders, ventilators, bitts and chocks',
      at: [5, 66, -5.4, 5.4],
      source: 'too small to draw at the chart\'s size; the plans draw them',
    },
    {
      what: 'the boats\' davits, the boat booms and the floater nets on the superstructure deck',
      at: [56, 72, -5.4, 5.4],
      source: 'too small to draw at the chart\'s size; the plans draw them',
    },
  ],
}
