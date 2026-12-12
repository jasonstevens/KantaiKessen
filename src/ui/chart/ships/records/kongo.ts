import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Kongo, Hiei, Kirishima and Haruna as of 1944, from Alexpl's drawing of Kongo on Wikimedia Commons ("Kongo1944.png",
 * CC BY 3.0; `art/plans/README.md`), a shaded plan and side view at 15.19 pixels to the metre against its 220-metre
 * scale. It draws her as refitted for the last year of the war: two casemate guns a side landed, three twin 5-inch
 * mounts a side, and her light guns in triple and single mounts. Every outline and station here is measured off its
 * pixels, which `scripts/tracePlan.ts` fits to the record's hundred units (her length as drawn, 3,340 pixels); the
 * decks' edges station by station from where the planking ends, the gun houses from their outlines and where the
 * blast bags leave them. Its decks are laid in the drawing's three finishes: planking (pale tan, ruled with planks),
 * linoleum (brown, ruled along her with its brass strips: the catapult deck and the compass bridge's roof) and steel
 * (grey). Heights are from its side view, at 4.63 pixels to the foot above its waterline. Things the
 * drawing shows that the record leaves out are listed (`leftOut`).
 */

/** An octagonal tub for a triple 25 mm mount, as the drawing draws them on deck: centre x, y, half its width. */
function octagon(x: number, y: number, r: number, z0: number, z: number): Part {
  const c = r * 0.41
  const poly: Point[] = [[x - r, y - c], [x - c, y - r], [x + c, y - r], [x + r, y - c], [x + r, y + c], [x + c, y + r], [x - c, y + r], [x - r, y + c]]
  return { kind: 'block', poly, z0, z, colour: 'steel', receives: true }
}

/**
 * A triple 25 mm mount as the drawing draws one: a dark body with its three barrels side by side, trained `dir`
 * (90 to starboard, -90 to port, 0 ahead, 180 astern), its body's middle at x, y.
 */
function triple(x: number, y: number, dir: 0 | 90 | -90 | 180, z: number): Part {
  const out = dir === 90 || dir === 0 ? 1 : -1
  if (dir === 90 || dir === -90) {
    const edge = y + out * 0.22
    return { kind: 'mount', rect: [x - 0.35, x + 0.35, y - 0.22, y + 0.22], dir, barrels: [[x - 0.13, edge], [x, edge], [x + 0.13, edge]], length: 0.45, z }
  }
  const edge = x + out * 0.22
  return { kind: 'mount', rect: [x - 0.22, x + 0.22, y - 0.35, y + 0.35], dir, barrels: [[edge, y - 0.13], [edge, y], [edge, y + 0.13]], length: 0.45, z }
}

/** A single 25 mm gun on the deck's edge, its barrel trained out over the side. */
function single(x: number, y: number, z0: number): Part[] {
  return [
    { kind: 'block', rect: [x - 0.17, x + 0.17, y - 0.17, y + 0.17], z0, z: z0 + 2.5, colour: 'steel', receives: true },
    { kind: 'gun', x, y, r: 0.1, dir: y > 0 ? 90 : -90, length: 0.4, z: z0 + 4 },
  ]
}

/**
 * A 14-inch gun house as the drawing draws all four, read edge by edge off the after turret, whose outline is clear
 * of everything (12 December 2026): half its breadth at each distance back from where the blast bags leave it. Its
 * sloped front plate reaches forward of them with its angled cheeks, its sides spread to their widest about two
 * fifths of the way back and close in again to its rounded rear. The outline is the house's outer edge, its sloped
 * side plates included, not the flat roof inside them.
 */
const HOUSE: [number, number][] = [[-0.65, 0.76], [0.17, 1.58], [1.01, 1.8], [1.9, 2.0], [2.9, 1.88], [4.03, 1.65], [4.3, 1.56], [4.51, 1.39], [4.66, 1.09], [4.75, 0.73], [4.79, 0.19], [4.8, 0]]

/** Its roof's hoods, as distances back and out: a square rangefinder hood each side aft, a sighting hood forward. */
const HOODS: [number, number, number, number][] = [[2.91, 3.12, 1.18, 1.39], [-0.08, 0.32, 0.84, 1.03]]

function turret(front: number, dir: 0 | 180, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const back = dir === 180 ? 1 : -1
  const at = (d: number): number => Math.round((front + back * d) * 100) / 100
  const half = HOUSE.map(([d, y]): Point => [at(d), y])
  if (dir === 0) half.reverse()
  return {
    kind: 'turret',
    dir,
    half,
    ports: front,
    hoods: HOODS.map(([d0, d1, y0, y1]): [number, number, number, number] => [Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), y0, y1]),
    barbette: [at(1.7), 2.25],
    barrels: [-0.45, 0.45],
    muzzle: at(-4.64),
    z0,
    barbetteZ,
    z,
    barrelZ,
  }
}

export const kongo: ShipRecord = {
  name: 'Kongo class',
  asOf: '1944',
  planLengthFt: 721,
  // Her outline at the waterline, her bulges included: half her breadth at each station, the mean of her two sides.
  hull: [
    [0, 0], [0.25, 0.32], [0.5, 0.55], [1, 0.75], [2, 1.1], [3, 1.38], [4, 1.65], [5, 1.89], [6, 2.13], [8, 2.55], [10, 2.94], [12, 3.33],
    [14, 3.72], [16, 4.02], [18, 4.29], [20, 4.56], [22, 4.83], [24, 5.06], [26, 5.33], [28, 5.57], [30, 5.81], [32, 6.02], [34, 6.23],
    [36, 6.44], [38, 6.59], [40, 6.71], [42, 6.77], [59, 6.77], [61, 6.71], [63, 6.59], [64, 6.53], [66, 6.35], [68, 6.11], [70, 5.87],
    [72, 5.57], [74, 5.24], [76, 4.89], [78, 4.56], [80, 4.2], [82, 3.84], [83, 3.69], [84, 3.57], [87, 3.57], [88, 3.51], [89, 3.39],
    [90, 3.27], [91, 3.12], [92, 2.88], [93, 2.64], [94, 2.4], [95, 2.1], [96, 1.8], [97, 1.44], [98, 1.02], [99, 0.5], [99.6, 0.2], [100, 0],
  ],
  hullZ: 9,
  parts: [
    // The upper deck, 13 feet up: the quarterdeck, to where its planking ends inboard of the bulges, and on forward
    // under the forecastle deck.
    {
      kind: 'deck',
      id: 'upper',
      surface: 'planking',
      z0: 9,
      z: 13,
      half: [
        [0, 0], [0.3, 0.2], [1, 0.46], [2, 0.98], [3, 1.31], [4, 1.55], [5, 1.85], [6, 2.1], [8, 2.45], [10, 2.9], [12, 3.29], [14, 3.62], [16, 3.98],
        [18, 4.25], [20, 4.52], [22, 4.64], [24, 4.82], [26, 5.0], [28, 5.16], [30, 5.35], [32, 5.53], [34, 5.74], [36, 5.92], [38, 6.05],
        [40, 6.12], [65, 6.12], [65, 0],
      ],
    },
    // The skylights and fittings on the quarterdeck, and the bollards a side abreast them.
    { kind: 'hatch', on: 'upper', rect: [3.22, 4.49, -0.43, 0.39] },
    { kind: 'hatch', on: 'upper', rect: [6.77, 8.04, -0.43, 0.39] },
    { kind: 'block', rect: [2.37, 2.84, -1.03, -0.51], z0: 13, z: 15, colour: 'steel' },
    { kind: 'block', rect: [10.0, 10.7, -0.25, 0.24], z0: 13, z: 14.5, colour: 'steel' },
    { kind: 'block', rect: [11.75, 12.87, 2.75, 3.5], z0: 13, z: 14, colour: 'steel', mirror: true },
    { kind: 'dots', on: 'upper', at: [[12.05, 3.12], [12.55, 3.12], [12.05, -3.12], [12.55, -3.12]], r: 0.17 },
    // The catapult deck, 22 feet up between the after turrets: linoleum, the drawing's brown deck ruled fore and aft,
    // on a platform over the quarterdeck. Its edge is where the brown and its steel rim end: narrowing aft to the
    // second turret's barrels, out to starboard as the forecastle deck's edge, to port in from the crane's rail,
    // and its forward end the diagonal line where the planking begins either side of the third turret.
    {
      kind: 'deck',
      id: 'catapultDeck',
      surface: 'linoleum',
      z0: 13,
      z: 22,
      poly: [
        [24.85, -1.1], [27.75, -2.65], [32.6, -2.65], [32.75, -3.85], [33.4, -4.3], [36.0, -4.3], [36.3, -4.6], [36.75, -3.95], [37.0, -3.45], [37.3, -2.1], [37.6, -1.9],
        [37.6, 1.9], [37.3, 2.1], [37.0, 3.5], [36.75, 3.95], [36.3, 4.6], [35.6, 4.35], [34.6, 3.45], [28.9, 3.45], [24.85, 1.1],
      ],
    },
    // The forecastle deck, 22 feet up, planked, from the catapult deck's forward end to the stem. Its edge is the
    // drawing's, from the starboard side: out round the aftermost casemate; along the side inboard of the bulge, cut
    // in round each casemate, the four that keep their guns and the one that has lost its gun; then in diagonally to
    // the forward turrets and in again where the bulge ends abreast the first.
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 13,
      z: 22,
      half: [
        [37.6, 0], [37.6, 1.9], [37.3, 2.1], [37.0, 3.5], [36.75, 3.95], [36.3, 4.6], [36.9, 5.2], [39.3, 5.2], [39.9, 5.6], [40.6, 6.15],
        [45.6, 6.15], [46.4, 5.52], [48.0, 5.52], [48.75, 6.15], [51.6, 6.15], [52.4, 5.52], [53.4, 5.52], [54.2, 6.15], [57.0, 6.12],
        [57.8, 5.52], [58.9, 5.52], [59.9, 6.08], [63.5, 5.95], [65.0, 5.82], [65.8, 5.05], [66.9, 5.05], [67.6, 5.52], [68.6, 5.52],
        [70.5, 5.3], [71.75, 4.33], [75.9, 4.33], [76.0, 3.5], [83.0, 3.47], [84, 3.53], [87, 3.55], [88, 3.5], [89, 3.37], [90, 3.25],
        [91, 3.1], [92, 2.86], [93, 2.62], [94, 2.38], [95, 2.08], [96, 1.78], [97, 1.42], [98, 1.0], [99, 0.49], [99.9, 0],
      ],
    },
    // On the forecastle: the capstans and the cables from them to the hawse pipes, the hatch and fittings on the
    // centre line forward, and the breakwater.
    { kind: 'block', circle: [84.2, -1.33, 0.4], z0: 22, z: 24, colour: 'steel', mirror: true },
    { kind: 'chain', on: 'forecastle', points: [[84.4, -1.6], [94.6, -1.6]] },
    { kind: 'chain', on: 'forecastle', points: [[84.4, 1.6], [94.6, 1.6]] },
    { kind: 'block', oval: [94.1, 95.0, -1.85, -1.3], z0: 22, z: 23.5, colour: 'steel', mirror: true },
    { kind: 'hatch', on: 'forecastle', rect: [89.48, 89.98, -0.55, 0.55] },
    { kind: 'block', rect: [92.85, 93.35, -0.25, 0.25], z0: 22, z: 23.5, colour: 'steel' },
    { kind: 'block', rect: [86.5, 87.3, -0.4, 0.4], z0: 22, z: 23.5, colour: 'steel' },
    { kind: 'block', rect: [81.0, 82.1, 2.15, 2.65], z0: 22, z: 23.5, colour: 'steel' },
    { kind: 'line', on: 'forecastle', points: [[79.8, -3.47], [80.35, -1.55]] },
    { kind: 'line', on: 'forecastle', points: [[79.8, 3.47], [80.35, 1.55]] },
    // The catapult on its turntable on the centre line of the catapult deck, trained fore and aft; the trolley
    // rails along the deck and the turntables they run to; and the rail along the deck's port side.
    { kind: 'block', circle: [28.0, 0, 0.65], z0: 22, z: 23.5, colour: 'steel' },
    { kind: 'catapult', x0: 24.2, x1: 32.9, y: 0, width: 0.55, z: 27 },
    { kind: 'track', on: 'catapultDeck', from: 26.7, to: 32.0, y: -1.65 },
    { kind: 'track', on: 'catapultDeck', from: 26.7, to: 32.0, y: -2.2 },
    { kind: 'track', on: 'catapultDeck', from: 29.0, to: 32.0, y: 1.45 },
    { kind: 'track', on: 'catapultDeck', from: 29.0, to: 32.0, y: 1.95 },
    { kind: 'ring', on: 'catapultDeck', circle: [32.63, -1.75, 0.55] },
    { kind: 'ring', on: 'catapultDeck', circle: [32.63, 1.7, 0.55] },
    { kind: 'line', on: 'catapultDeck', points: [[33.1, -2.05], [36.0, -3.85]] },
    { kind: 'line', on: 'catapultDeck', points: [[33.2, -1.55], [36.3, -3.5]] },
    { kind: 'line', on: 'catapultDeck', points: [[33.1, 1.95], [36.6, 4.0]] },
    { kind: 'line', on: 'catapultDeck', points: [[33.2, 1.45], [36.8, 3.6]] },
    { kind: 'track', on: 'upper', from: 22.6, to: 33.7, y: -3.9 },
    // The crane's post to port at the catapult deck's forward end, its jib raised aft as the side view draws it.
    { kind: 'block', circle: [33.6, -3.9, 0.2], z0: 22, z: 47, colour: 'upper' },
    { kind: 'jib', from: [33.6, -3.9], to: [27.9, -3.9], z: 52, width: 0.25 },
    // Two boats on the catapult deck either side of the third turret, their bows angled out.
    { kind: 'block', poly: [[36.5, 2.15], [39.6, 2.95], [40.1, 3.23], [39.7, 3.55], [36.6, 2.8]], z0: 22, z: 25.5, colour: 'boat', mirror: true },
    // The main battery. Each gun house is the after turret's outline, set by where its blast bags leave it; the
    // after pair train aft, and the higher of each pair fires over the lower.
    turret(19.1, 180, 13, 17.5, 25.4, 21.4),
    turret(37.3, 180, 22, 29, 36.5, 32.9),
    turret(74.55, 0, 22, 34.6, 42.1, 38.5),
    turret(80.33, 0, 22, 25, 33.7, 28.8),
    // Triple 25 mm mounts on the roofs of the second and third turrets.
    triple(40.45, -1.1, 180, 38.5),
    triple(40.45, 1.1, 180, 38.5),
    triple(71.4, -0.95, 0, 44),
    triple(71.4, 0.95, 0, 44),
    // The 6-inch casemates that keep their guns, four a side in the side under the forecastle deck, each in the
    // deck's recess: the aftermost trained aft, the next aft and out, the two forward ones forward and out.
    { kind: 'casemate', x: 35.95, y: 4.7, dir: 180, length: 2.35, r: 0.45, z0: 13, z: 21, mirror: true },
    { kind: 'casemate', x: 47.15, y: 5.9, dir: 158, length: 2.0, r: 0.45, z0: 13, z: 21, mirror: true },
    { kind: 'casemate', x: 58.35, y: 5.9, dir: 16, length: 2.2, r: 0.45, z0: 13, z: 21, mirror: true },
    { kind: 'casemate', x: 66.5, y: 5.4, dir: 28, length: 1.6, r: 0.45, z0: 13, z: 21, mirror: true },
    // A boat boom stowed along the side abaft the empty casemate.
    { kind: 'jib', from: [50.75, 6.6], to: [48.4, 6.55], z: 18, width: 0.1, light: true },
    { kind: 'jib', from: [50.75, -6.6], to: [48.4, -6.55], z: 18, width: 0.1, light: true },
    // Single 25 mm guns along the quarterdeck's edges abreast the catapult deck, and forward abreast the bridge.
    ...[25.95, 27.5, 28.75, 30.0, 31.75].flatMap((x): Part[] => single(x, -4.65, 13)),
    ...[24.55, 26.0, 27.5, 28.75, 30.0, 31.75].flatMap((x): Part[] => single(x, 4.55, 13)),
    ...single(69.9, -4.75, 13),
    ...single(70.5, -4.3, 13),
    ...single(69.8, 4.75, 13),
    ...single(70.5, 4.4, 13),
    // Triple 25 mm mounts in octagonal tubs on the forecastle deck: a pair a side abreast the after superstructure
    // and a pair a side abreast the bridge.
    ...([[40.8, 5.32], [43.5, 3.15], [66.1, 3.7], [68.2, 3.0]] as const).flatMap(([x, y]): Part[] => [
      octagon(x, y, 0.8, 22, 25),
      octagon(x, -y, 0.8, 22, 25),
      triple(x, y, 90, 27),
      triple(x, -y, -90, 27),
    ]),
    // Ready-use lockers on the forecastle deck.
    { kind: 'block', rect: [41.4, 42.45, 2.43, 2.95], z0: 22, z: 24, colour: 'steel', mirror: true },
    { kind: 'block', rect: [46.26, 47.3, 2.88, 3.4], z0: 22, z: 24, colour: 'steel', mirror: true },
    // The after superstructure. Over the third turret's rear, the platform across her; then the after control
    // station, a six-sided platform 50 feet up with a triple 25 mm mount a side, its tower and the director on top.
    { kind: 'block', id: 'afterBar', capsule: [41.0, 41.9, -2.4, 2.35], z0: 38, z: 45.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'afterStation', half: [[42.1, 0], [42.1, 0.8], [42.8, 2.05], [44.0, 2.05], [44.4, 1.6], [44.4, 0]], z0: 22, z: 50.3, colour: 'upper', receives: true },
    triple(43.1, -1.25, -90, 52),
    triple(43.1, 1.25, 90, 52),
    { kind: 'block', oval: [42.75, 43.85, -0.6, 0.6], z0: 50.3, z: 59, colour: 'upper', receives: true },
    { kind: 'block', circle: [43.3, 0, 0.55], z0: 59, z: 62, colour: 'upperLight' },
    // The shelter deck, 29 feet up, from the after control station to the bridge: round the funnels, out to the
    // inner pair of twin 5-inch mounts, and along the boats.
    {
      kind: 'block',
      id: 'shelter',
      half: [[44.4, 0], [44.4, 1.95], [47.6, 1.95], [49.4, 3.6], [50.2, 4.35], [52.8, 4.35], [53.3, 4.0], [53.4, 3.6], [57.6, 3.6], [58.3, 2.6], [58.74, 2.6], [58.74, 0]],
      z0: 22,
      z: 29,
      colour: 'steel',
      receives: true,
    },
    // The after funnel and the forward one, each its oval casing as drawn and the grating filling its mouth.
    { kind: 'funnel', oval: [45.8, 48.5, -1.35, 1.35], z: 75, grating: true },
    { kind: 'funnel', oval: [52.5, 56.0, -1.5, 1.5], z: 75, grating: true },
    // The mainmast before the after funnel: the platform at its foot with a triple 25 mm mount a side, the tripod with
    // its legs aft, and the derrick raised forward from its foot.
    { kind: 'block', id: 'mastPlatform', oval: [48.9, 50.6, -1.55, 1.55], z0: 29, z: 58, colour: 'upper', receives: true },
    triple(49.6, -1.0, -90, 60),
    triple(49.6, 1.0, 90, 60),
    { kind: 'mast', x: 50.25, y: 0, legs: [[47.6, -1.9], [47.6, 1.9]], z: 128, platform: 0.5, platformZ: 98 },
    { kind: 'jib', from: [50.25, 0], to: [52.2, 0], z: 92, width: 0.15 },
    // The twin 5-inch high-angle mounts, three a side, each on its round platform, their barrels trained out over the
    // side: the inner pair on the shelter deck abreast the mainmast, the others at the forecastle's edge.
    { kind: 'block', oval: [50.3, 53.1, 2.0, 4.4], z0: 29, z: 36, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [51.0, 52.6, 2.3, 3.5], dir: 90, barrels: [[51.6, 3.5], [52.0, 3.5]], length: 1.4, z: 40, mirror: true },
    { kind: 'block', oval: [54.77, 57.0, 4.03, 6.72], z0: 22, z: 40, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [54.9, 56.9, 4.55, 5.75], dir: 90, barrels: [[55.74, 5.75], [56.12, 5.75]], length: 1.7, z: 45, mirror: true },
    { kind: 'block', oval: [60.9, 63.5, 3.73, 6.57], z0: 22, z: 40, colour: 'steel', receives: true, mirror: true },
    { kind: 'mount', rect: [61.3, 63.15, 4.48, 5.67], dir: 90, barrels: [[62.06, 5.67], [62.43, 5.67]], length: 1.65, z: 45, mirror: true },
    // Boats on the shelter deck either side of the forward funnel, and a motor launch inboard of the port one.
    { kind: 'block', oval: [53.65, 57.3, 2.6, 3.37], z0: 29, z: 33, colour: 'boat', mirror: true },
    { kind: 'block', oval: [53.6, 56.3, -2.38, -1.63], z0: 29, z: 33, colour: 'boat' },
    // Abaft the bridge: the platform with four triple 25 mm mounts, and forward of it the searchlight platform with
    // its two lamps.
    { kind: 'block', id: 'gunPlatform', poly: [[55.8, -1.6], [56.4, -2.25], [57.3, -2.25], [57.9, -1.6], [57.9, 1.6], [57.3, 2.25], [56.4, 2.25], [55.8, 1.6]], z0: 29, z: 44, colour: 'upper', receives: true },
    triple(56.75, -0.75, -90, 46),
    triple(56.75, 0.75, 90, 46),
    triple(57.25, -1.75, -90, 46),
    triple(57.25, 1.75, 90, 46),
    { kind: 'block', id: 'searchlightPlatform', capsule: [57.9, 59.0, -1.44, 1.44], z0: 29, z: 56, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 58.45, y: 0.87, r: 0.35, z: 58, mirror: true },
    // The searchlight house at the bridge's after end, and the searchlights on round platforms either side of it.
    { kind: 'block', id: 'searchlightHouse', rect: [58.74, 60.9, -1.85, 1.85], z0: 22, z: 48, colour: 'upper', receives: true },
    { kind: 'tub', x: 59.85, y: 2.75, r: 0.55, z0: 44, z: 48, mirror: true },
    { kind: 'searchlight', x: 59.85, y: 2.75, r: 0.4, z: 50, mirror: true },
    { kind: 'tub', x: 59.8, y: 4.0, r: 0.5, z0: 40, z: 44, mirror: true },
    { kind: 'searchlight', x: 59.8, y: 4.0, r: 0.38, z: 46, mirror: true },
    // The bridge, its pagoda built up level on level, each at the stations and height the side view draws it: its
    // base on the forecastle deck, out to the platforms a side with a triple 25 mm mount on each; the levels up to the
    // wide platform at 98 feet; the planked roof over the compass bridge; and on top the tower and the rangefinder.
    { kind: 'block', id: 'bridgeBase', half: [[60.9, 0], [60.9, 1.85], [62.0, 2.4], [67.4, 2.4], [68.2, 1.85], [70.0, 1.85], [70.0, 0]], z0: 22, z: 30, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge40', half: [[60.9, 0], [60.9, 1.6], [62.3, 2.0], [67.4, 2.0], [68.2, 1.6], [69.9, 1.6], [69.9, 0]], z0: 30, z: 40, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge50', half: [[60.9, 0], [60.9, 1.55], [69.9, 1.55], [69.9, 0]], z0: 40, z: 50, colour: 'upper', receives: true },
    { kind: 'block', rect: [65.6, 67.9, 1.6, 2.5], z0: 48, z: 50, colour: 'steel', receives: true, mirror: true },
    triple(66.5, -2.1, -90, 52),
    triple(66.5, 2.1, 90, 52),
    { kind: 'searchlight', x: 68.6, y: 1.45, r: 0.4, z: 53, mirror: true },
    triple(69.7, -0.8, 0, 52),
    triple(69.7, 0.8, 0, 52),
    { kind: 'block', id: 'bridgeBar', rect: [70.0, 70.8, -2.3, 2.3], z0: 50, z: 54.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge58', half: [[61.2, 0], [61.2, 1.5], [66.6, 1.5], [67.8, 1.1], [67.8, 0]], z0: 50, z: 58, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge67', half: [[61.2, 0], [61.2, 1.45], [66.6, 1.45], [67.2, 1.1], [67.2, 0]], z0: 58, z: 67, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge72', half: [[60.9, 0], [60.9, 1.4], [66.3, 1.4], [66.3, 0]], z0: 67, z: 72.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge79', half: [[61.5, 0], [61.5, 1.35], [66.8, 1.35], [66.8, 0]], z0: 72.5, z: 79.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge86', half: [[61.8, 0], [61.8, 1.3], [66.3, 1.3], [66.3, 0]], z0: 79.5, z: 86.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge94', half: [[61.2, 0], [61.2, 1.4], [67.0, 1.4], [67.0, 0]], z0: 86.5, z: 94, colour: 'upper', receives: true },
    { kind: 'block', id: 'platform98', half: [[62.07, 0], [62.07, 1.3], [62.4, 1.6], [66.0, 1.6], [66.33, 1.3], [66.33, 0]], z0: 94, z: 98, colour: 'steel', receives: true },
    // The compass bridge's roof, linoleum as the drawing colours it.
    { kind: 'deck', id: 'compassRoof', surface: 'linoleum', half: [[62.3, 0], [62.3, 1.2], [62.6, 1.5], [66.0, 1.5], [66.35, 1.2], [66.35, 0]], z0: 98, z: 105.5 },
    { kind: 'block', rect: [63.0, 63.9, -0.5, 0.5], z0: 105.5, z: 115.5, colour: 'upper', receives: true },
    { kind: 'block', circle: [65.0, 0, 0.6], z0: 105.5, z: 112, colour: 'upperLight' },
    { kind: 'mast', x: 63.45, y: 0, legs: [], z: 128, platform: 0.2, platformZ: 115.5 },
    // The struts from the searchlight platforms to the bridge.
    { kind: 'jib', from: [60.4, -2.6], to: [62.6, -1.5], z: 60, width: 0.15 },
    { kind: 'jib', from: [60.4, 2.6], to: [62.6, 1.5], z: 60, width: 0.15 },
  ],
  leftOut: [
    { what: 'the two pairs of bitts and the fitting forward of them on the centre line astern of the after turret, which the tracer reads as a grating', at: [11.5, 14.5, -0.5, 0.45], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the mushroom ventilators and small fittings round the turrets and along the decks', at: [14.5, 84, -4, 4], source: 'too small to draw at any scale the chart shows her' },
    { what: 'the steel plating under the anchor cables, from the capstans to the stem', at: [84, 99.5, -1.4, 1.4], source: "drawn in the deck's colour; the record's decks carry no plating" },
    { what: 'the rigging and wireless aerials of the side view', at: [20, 100, -0.2, 0.2], source: 'too fine to draw at any scale the chart shows her' },
  ],
}
