import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Cleveland class, from USS Miami's (CL-89) booklet of general plans (the Bureau of Ships, as
 * corrected to the ship in 1946), public domain, on the Internet Archive (`art/plans/README.md`): its main deck plan
 * with the communication platform's plan laid over it inside its own outline, the two in register by the frame
 * numbers they print (4-foot frames, frame 0 at the forward perpendicular) and the centre line; its outboard profile
 * in register with them by the perpendiculars; and the sheets' own plans of each level of the bridge and the after
 * superstructure (flag bridge, navigating bridge, forward fire control station level, forward air defence level;
 * the middle level, after fire control station, after air defence level, after bridge; the tops of the smoke pipes),
 * each set in register by the frame numbers it prints and its smoke pipes and masts. The sheets draw her as the
 * class served in 1944-45: four quadruple and six twin 40 mm mounts, the Mark 37 and Mark 34 directors with their
 * radars, the SK and SG radars on the foremast, and the Mark 57 directors of 1945 on the bridge wings.
 *
 * Her outline is the main deck plan's edge, measured off its pixels at stations every 400 pixels (about 5 frames) and
 * mirrored, the starboard side being the cleaner; the main deck's wood decking runs between the two "end of wood
 * decking" lines the plan draws, by the after turret and the forward one. The turrets are placed by the barbettes'
 * circles the main deck plan draws (frames 37.5 and 110.7 for the superfiring pair) and by the gun houses it draws
 * of the first and fourth, whose outline the others share; the barrels are as long as the plan draws them. The 5-inch
 * mounts, the 40 mm and 20 mm tubs, the uptakes, the superstructure's levels and the directors are read off their own
 * plans over a grid of hundredths of her length; where the level plans' frame numbers and the profile disagree by
 * more than half a hundredth (the forward 40 mm quadruple mounts and the forward Mark 37), the profile's place is
 * taken, being in register by both perpendiculars. Heights are from the outboard profile, by hand, above its designed
 * waterline of 21 feet 10 5/8 inches (18.8 pixels to the foot), and from the heights the level plans write above the
 * base line. The booklet's sheets are paste-ups of photographed pieces, a frame or so out at the joins.
 */

/** A triple 6-inch gun house as the plan draws the first and fourth: half its breadth at each distance back from its face. */
const TRIPLE: Point[] = [[0, 0], [0, 1.35], [0.15, 1.55], [0.6, 1.6], [3.2, 1.6], [4.1, 1.35], [4.5, 1.2], [4.5, 0]]

/** A triple turret whose pivot (its barbette's centre) is `pivot`, facing ahead (0) or astern (180). */
function turret(pivot: number, dir: 0 | 180, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const sign = dir === 0 ? 1 : -1
  const face = pivot + sign * 1.95
  const half = TRIPLE.map(([d, y]): Point => [Math.round((face - sign * d) * 100) / 100, y])
  if (dir === 0) half.reverse()
  return {
    kind: 'turret',
    dir,
    half,
    barbette: [pivot, 1.6],
    barrels: [-0.64, 0, 0.64],
    muzzle: Math.round((face + sign * 2.65) * 100) / 100,
    z0,
    barbetteZ,
    z,
    barrelZ,
    barrelWidth: 0.2,
  }
}

/** A twin 5-inch mount off the centre line: its house from x to x and y to y, its barrels `length` beyond its face. */
function twin(x0: number, x1: number, y0: number, y1: number, dir: 0 | 180, length: number, z: number): Part {
  const face = dir === 0 ? x1 : x0
  const middle = Math.round(((y0 + y1) / 2) * 100) / 100
  return { kind: 'mount', rect: [x0, x1, y0, y1], dir, barrels: [[face, middle - 0.62], [face, middle + 0.62]], length, z, mirror: true }
}

/** A quadruple 40 mm mount in the circle of its splinter shield, on its gun platform, trained ahead as drawn. */
function quad(x: number, y: number, z0: number, z: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 1.35, z0, z, mirror: true },
    { kind: 'mount', rect: [x - 0.55, x + 0.45, y - 0.6, y + 0.6], dir: 0, barrels: [[x + 0.45, y - 0.48], [x + 0.45, y - 0.3], [x + 0.45, y + 0.3], [x + 0.45, y + 0.48]], length: 1.2, z: z + 1, mirror: true },
  ]
}

/** A twin 40 mm mount in its round tub, trained as drawn. */
function twin40(x: number, y: number, r: number, deck: number, dir: 0 | 180): Part[] {
  const face = dir === 0 ? x + 0.35 : x - 0.35
  return [
    { kind: 'tub', x, y, r, z0: deck, z: deck + 3, mirror: true },
    { kind: 'mount', rect: [x - 0.35, x + 0.35, y - 0.45, y + 0.45], dir, barrels: [[face, y - 0.22], [face, y + 0.22]], length: 1.1, z: deck + 4.5, mirror: true },
  ]
}

/** A single 20 mm gun in its round tub, trained outboard as drawn. */
function oerlikon(x: number, y: number, r: number, deck: number): Part[] {
  return [
    { kind: 'tub', x, y, r, z0: deck, z: deck + 3.5, mirror: true },
    { kind: 'gun', x, y, r: 0.12, dir: 90, length: Math.round((r + 0.1) * 100) / 100, z: deck + 4.5, mirror: true },
  ]
}

/** Her main deck at the side, and the communication platform (the 01 level), feet above the waterline. */
const MAIN = 22.5
const LEVEL01 = 30

export const cleveland: ShipRecord = {
  name: 'Cleveland class',
  asOf: 'as completed in 1943-44, Miami\'s booklet of general plans as corrected to 1946',
  planLengthFt: 610,
  // The main deck's edge, the starboard side: the round stern between the after 40 mm tubs, the bow.
  hull: [
    [0, 0], [0.2, 0.7], [0.6, 1.4], [1.3, 2.1], [2.99, 3.05], [4.73, 3.45], [6.46, 3.69], [8.2, 3.96], [11.67, 4.2],
    [15.14, 4.39], [18.61, 4.58], [22.08, 4.7], [25.55, 4.83], [29.02, 4.93], [32.49, 5.01], [35.96, 5.05], [39.43, 5.07],
    [42.9, 5.1], [46.37, 5.12], [49.84, 5.07], [53.31, 4.94], [56.78, 4.84], [60.25, 4.75], [63.72, 4.66], [67.19, 4.38],
    [70.66, 4.16], [74.13, 3.92], [77.6, 3.69], [81.07, 3.37], [84.54, 3.0], [88.01, 2.6], [91.48, 2.1], [94.95, 1.5],
    [97.55, 1.0], [99.28, 0.45], [100, 0],
  ],
  hullZ: 22,
  parts: [
    // The main deck: steel aft of the "end of wood decking" by the fourth turret and forward of the one by the
    // first, planked between.
    { kind: 'deck', id: 'quarterdeck', surface: 'steel', z0: 21, z: 24, hull: { from: 0.2, to: 17.0, inset: 0.1 } },
    { kind: 'deck', id: 'main', surface: 'planking', z0: 21, z: MAIN, hull: { from: 16.9, to: 84.9, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 21, z: 25, hull: { from: 84.8, to: 99.9, inset: 0.1 } },
    // The sliding hangar hatch over the hangar in the stern, and the anchor gear forward.
    { kind: 'hatch', on: 'quarterdeck', rect: [2.95, 10.25, -1.55, 1.55] },
    { kind: 'chain', on: 'forecastle', points: [[88.3, -0.45], [94.0, -0.9]] },
    { kind: 'chain', on: 'forecastle', points: [[88.3, 0.45], [94.0, 0.9]] },
    // The wildcats and the capstans.
    { kind: 'tub', x: 87.75, y: 0.48, r: 0.45, z0: 25, z: 26.5, mirror: true },
    { kind: 'tub', x: 86.4, y: 1.0, r: 0.55, z0: 25, z: 26.5, mirror: true },
    // The catapults either side of the quarterdeck, trained fore and aft as stowed, on their turntables, and the
    // aeroplane crane at the stern with its jib stowed along the centre line.
    { kind: 'tub', x: 11.5, y: 3.4, r: 0.95, z0: 24, z: 26, mirror: true },
    { kind: 'catapult', x0: 6.0, x1: 16.8, y: -3.35, width: 0.45, z: 31 },
    { kind: 'catapult', x0: 6.0, x1: 16.8, y: 3.35, width: 0.45, z: 31 },
    { kind: 'tub', x: 1.95, y: 0, r: 0.45, z0: 24, z: 30 },
    { kind: 'jib', from: [1.95, 0], to: [9.9, 0], z: 52, width: 0.3 },
    // The 40 mm twin mounts on the stern either side, and their directors inboard of them.
    ...twin40(2.75, 3.05, 1.27, 24, 180),
    { kind: 'tub', x: 2.8, y: 1.05, r: 0.45, z0: 24, z: 31, mirror: true },
    // The main battery: four triple 6-inch turrets, the second and third superfiring.
    turret(80.7, 0, MAIN, 24, 35, 31.5),
    turret(74.65, 0, MAIN, 31, 41.5, 37),
    turret(26.85, 180, MAIN, 30, 40, 36),
    turret(20.8, 180, MAIN, 24, 32.5, 29.5),
    // The 20 mm guns on the main deck: abreast the third turret, and at the bow.
    ...oerlikon(23.65, 4.0, 0.6, MAIN),
    ...oerlikon(95.55, 0.72, 0.72, 25),
    // The 40 mm twin mounts on the main deck abreast the after superstructure and the second turret.
    ...twin40(30.75, 3.65, 1.18, MAIN, 180),
    ...twin40(71.3, 3.2, 1.2, MAIN, 0),
    // The motor whaleboats on their davits amidships.
    { kind: 'block', capsule: [45.3, 49.4, 4.0, 4.9], z0: 26, z: 31, colour: 'boat', mirror: true },
    // The communication platform, the 01 level, as its own plan draws it: out round the handling rooms under the
    // 5-inch mounts, pointed forward round the first mount.
    {
      kind: 'deck',
      id: 'level01',
      surface: 'planking',
      z0: MAIN,
      z: LEVEL01,
      half: [
        [32.95, 0], [32.95, 2.3], [33.3, 2.65], [37.3, 2.65], [37.4, 4.75], [41.3, 4.75], [41.4, 2.65], [45.6, 2.65], [46.0, 2.4],
        [53.0, 2.4], [53.6, 2.65], [58.7, 2.65], [58.8, 4.6], [62.2, 4.6], [62.3, 3.5], [63.6, 3.55], [70.85, 1.0], [71.05, 0.8],
        [71.05, 0],
      ],
    },
    // The 5-inch twin mounts: the first ahead on the 01 level, the second and third abreast the bridge, the fourth
    // and fifth abreast the after superstructure, the sixth astern on its raised house.
    { kind: 'turret', dir: 0, half: [[66.6, 0], [66.6, 0.9], [66.9, 1.2], [68.95, 1.2], [68.95, 0]], barbette: [67.75, 1.0], barrels: [-0.55, 0.55], muzzle: 70.3, z0: LEVEL01, barbetteZ: LEVEL01, z: 37.5, barrelZ: 34, barrelWidth: 0.15 },
    twin(59.0, 62.05, 2.2, 4.7, 0, 1.25, 37.5),
    twin(37.9, 41.3, 2.55, 5.0, 180, 1.3, 38.5),
    { kind: 'block', circle: [34.05, 0, 1.55], z0: LEVEL01, z: 37, colour: 'upper', receives: true },
    { kind: 'turret', dir: 180, half: [[33.6, 0], [33.6, 1.2], [35.65, 1.2], [35.95, 0.9], [35.95, 0]], barbette: [34.4, 1.0], barrels: [-0.55, 0.55], muzzle: 32.25, z0: 37, barbetteZ: 37, z: 46, barrelZ: 42, barrelWidth: 0.15 },
    // The 20 mm guns on the 01 level: abreast the sixth mount and the first.
    ...oerlikon(36.65, 2.55, 0.75, LEVEL01),
    ...oerlikon(65.05, 2.4, 0.65, LEVEL01),
    // The ready service magazines under the 40 mm gun platforms, round on the 01 level.
    { kind: 'block', circle: [44.3, 3.7, 1.25], z0: LEVEL01, z: 35, colour: 'upper', mirror: true },
    { kind: 'block', circle: [55.9, 3.43, 1.1], z0: LEVEL01, z: 35, colour: 'upper', mirror: true },
    // The houses on the 01 level: the shops aft, the boatswain's locker between the funnels, radio central forward.
    { kind: 'block', id: 'shops', half: [[36.3, 0], [36.9, 1.2], [45.4, 1.2], [45.4, 0]], z0: LEVEL01, z: 38.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'boatswain', rect: [48.1, 52.3, -2.35, 2.35], z0: LEVEL01, z: 37, colour: 'upper', receives: true },
    { kind: 'block', id: 'radioCentral', rect: [56.6, 65.3, -1.35, 1.35], z0: LEVEL01, z: 38.5, colour: 'upper', receives: true },
    // The after superstructure. The middle level (the 02 level aft): the house pointed aft, its wings at the berths.
    {
      kind: 'block',
      id: 'middleLevel',
      half: [[36.8, 0], [37.4, 1.1], [38.2, 1.2], [38.2, 2.0], [40.3, 2.0], [40.3, 1.2], [46.2, 1.2], [46.2, 0]],
      z0: LEVEL01,
      z: 38.5,
      colour: 'upper',
      receives: true,
    },
    // The after 40 mm quadruple mounts, on their gun platforms abreast the after funnel (57 feet 5 1/2 inches above
    // the base line).
    ...quad(44.6, 3.4, 30, 38.5),
    // The after fire control station level, 38.5 feet up: its deck out round the designators' platforms, the fire
    // control station's house on it, the lookout station's round house at its after end.
    {
      kind: 'block',
      id: 'afterFireControl',
      half: [[35.2, 0], [35.2, 0.9], [35.6, 1.25], [37.0, 1.35], [37.6, 2.0], [38.9, 2.1], [39.4, 1.4], [40.6, 1.4], [41.0, 2.1], [42.3, 2.1], [42.6, 1.25], [44.0, 1.25], [44.0, 0]],
      z0: 38.5,
      z: 39.3,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', rect: [38.35, 43.45, -0.85, 0.85], z0: 39.3, z: 46.5, colour: 'upper', receives: true },
    { kind: 'block', circle: [36.4, 0, 0.7], z0: 39.3, z: 45, colour: 'upper' },
    ...oerlikon(46.1, 1.8, 0.7, 46.5),
    // The after air defence level, 50 feet up (72 feet above the base line): its broad after end round the after
    // main battery director's foundation, narrowing forward to the mainmast.
    {
      kind: 'block',
      id: 'afterAirDefence',
      half: [[37.0, 0], [37.0, 0.95], [38.1, 1.0], [38.3, 1.3], [39.9, 1.3], [40.0, 0.65], [44.4, 0.65], [44.4, 0]],
      z0: 46.5,
      z: 50,
      colour: 'steel',
      receives: true,
    },
    // The after bridge, 57 feet up: its house before the mainmast, the 40 mm directors either side.
    { kind: 'block', rect: [42.6, 44.3, -1.0, 1.0], z0: 50, z: 57, colour: 'upper', receives: true },
    { kind: 'tub', x: 43.35, y: 1.6, r: 0.55, z0: 50, z: 57, mirror: true },
    // The after Mark 34 main battery director on its pedestal (58 feet up), its radar over it.
    { kind: 'tub', x: 37.75, y: 0, r: 0.95, z0: 50, z: 58.4 },
    { kind: 'block', rect: [37.1, 38.5, -0.75, 0.75], z0: 58.4, z: 63, colour: 'upper' },
    { kind: 'block', rect: [37.55, 38.05, -0.75, 0.75], z0: 63, z: 67, colour: 'upperLight' },
    // The after Mark 37 director, its radar over it.
    { kind: 'block', oval: [40.75, 42.6, -0.9, 0.9], z0: 57, z: 67, colour: 'upper' },
    { kind: 'block', rect: [41.2, 41.8, -0.8, 0.8], z0: 67, z: 75, colour: 'upperLight' },
    // The searchlight platform round the after funnel (73 feet 6 inches above the base line) and its 36-inch lights.
    { kind: 'block', half: [[46.4, 0], [46.4, 1.0], [47.0, 1.95], [48.0, 1.95], [48.3, 1.0], [48.3, 0]], z0: 50.6, z: 51.6, colour: 'steel' },
    { kind: 'searchlight', x: 47.5, y: 1.4, r: 0.5, z: 54, mirror: true },
    // The funnels, as the plans of their tops draw them.
    { kind: 'funnel', oval: [44.95, 46.95, -0.65, 0.65], z: 72, grating: true },
    { kind: 'funnel', oval: [51.3, 53.2, -0.7, 0.7], z: 78, grating: true },
    // The mainmast abaft the after funnel, and the foremast's tripod before the forward one with the SK radar's
    // platform; the SK antenna on it, trained abeam as the profile draws it.
    { kind: 'mast', x: 44.35, y: 0, legs: [[43.6, -0.45], [43.6, 0.45]], z: 116, platform: 0.7, platformZ: 89 },
    { kind: 'mast', x: 54.4, y: 0, legs: [[56.2, -0.9], [56.2, 0.9]], z: 118, platform: 0.6, platformZ: 112 },
    { kind: 'block', rect: [53.6, 57.0, -0.75, 0.75], z0: 94, z: 95, colour: 'steel' },
    { kind: 'block', rect: [54.9, 56.9, -0.25, 0.25], z0: 95, z: 112, colour: 'upperLight' },
    // The forward superstructure. The flag bridge (the 02 level), 38.5 feet up: its house, the surface lookout
    // station and the clipping room at its fore end.
    {
      kind: 'block',
      id: 'flagBridge',
      half: [[53.0, 0], [53.0, 1.65], [61.8, 1.65], [61.8, 1.2], [63.45, 1.2], [63.45, 0.85], [64.1, 0.85], [64.1, 0]],
      z0: 38.5 - 8.5,
      z: 38.5,
      colour: 'upper',
      receives: true,
    },
    // The forward 40 mm quadruple mounts abreast the foremast, on their gun platforms.
    ...quad(55.6, 3.4, 30, 38.5),
    // The navigating bridge, 46.5 feet up, from its own plan: wings out to the Mark 57 and Mark 51 directors, the
    // pilot house and chart house on it.
    {
      kind: 'block',
      id: 'navBridge',
      half: [[54.0, 0], [54.0, 1.6], [54.8, 2.05], [56.3, 2.0], [57.6, 2.35], [58.7, 2.25], [59.5, 1.75], [62.4, 1.75], [63.3, 1.55], [64.4, 0.95], [64.6, 0]],
      z0: 38.5,
      z: 39.3,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', id: 'pilotHouse', rect: [56.95, 63.8, -1.05, 1.05], z0: 39.3, z: 46.5, colour: 'upper', receives: true },
    { kind: 'tub', x: 57.45, y: 2.1, r: 0.35, z0: 39.3, z: 43, mirror: true },
    { kind: 'tub', x: 58.7, y: 1.8, r: 0.3, z0: 39.3, z: 43, mirror: true },
    // The forward fire control station level, 54.5 feet up: the sky lookouts' tubs at its after corners, the Mark 51
    // directors forward, the fire control station's house on it.
    {
      kind: 'block',
      id: 'fireControlLevel',
      half: [[55.9, 0], [55.9, 1.0], [56.6, 1.9], [57.6, 1.9], [57.8, 1.35], [60.6, 1.4], [61.2, 1.25], [62.0, 1.6], [63.0, 1.3], [64.0, 1.2], [64.7, 0.5], [64.7, 0]],
      z0: 46.5,
      z: 47.3,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', id: 'fireControlStation', rect: [57.95, 60.6, -1.15, 1.15], z0: 47.3, z: 54.5, colour: 'upper', receives: true },
    { kind: 'tub', x: 61.6, y: 1.3, r: 0.4, z0: 47.3, z: 50, mirror: true },
    // The forward air defence level, 61 feet up, round the two directors' foundations.
    {
      kind: 'block',
      id: 'airDefence',
      half: [[56.6, 0], [56.6, 0.9], [57.0, 1.25], [57.3, 1.55], [59.5, 1.45], [60.6, 1.0], [61.4, 0.9], [62.3, 0.95], [63.2, 0.6], [63.3, 0]],
      z0: 54.5,
      z: 61,
      colour: 'steel',
      receives: true,
    },
    // The forward Mark 37 director and its radar; the forward Mark 34 main battery director and its radar.
    { kind: 'block', oval: [57.6, 59.6, -0.9, 0.9], z0: 61, z: 72, colour: 'upper' },
    { kind: 'block', rect: [58.3, 58.9, -0.8, 0.8], z0: 72, z: 80, colour: 'upperLight' },
    { kind: 'block', circle: [62.3, 0, 0.75], z0: 61, z: 70, colour: 'upper' },
    { kind: 'block', rect: [62.0, 62.6, -0.8, 0.8], z0: 70, z: 75, colour: 'upperLight' },
  ],
  leftOut: [
    {
      what: 'the boats swung out on their davits, the paravanes and their booms, and the propeller guards over the side',
      at: [16, 75, -6.5, 6.5],
      source: 'painted out of the plan with everything outside her deck edge; the boats are drawn stowed',
    },
    {
      what: 'the life rafts, lockers, vents, bitts, cleats, chocks, ladders, hatches and the rooms the plans draw inside her houses',
      at: [0, 100, -5.2, 5.2],
      source: 'too small to show at the chart\'s scale, or under the deck above; the plans draw them',
    },
  ],
}
