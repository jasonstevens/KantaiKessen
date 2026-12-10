import type { OffPlan, Part, ShipRecord } from '../record.ts'

/**
 * The New Orleans class, from USS Vincennes's booklet of general plans (Bethlehem Shipbuilding, Quincy, 1936,
 * corrected to the ship at the Boston Navy Yard on 12 March 1942; public domain, on the Internet Archive; see
 * `art/plans/README.md`): her upper deck plan forward of the hangar's after wall, Tuscaloosa's main deck plan (her
 * sister's booklet, 1933) aft of it, set in register by the frame numbers they print, and Vincennes's outboard
 * profile. So she is drawn as Vincennes was in early 1942, with her quadruple 1.1-inch mounts and the first 20 mm
 * guns; the class's New Orleans group (New Orleans, Astoria, Minneapolis) and the Tuscaloosa group share it.
 *
 * Her outline is the plans' deck edge as traced: the main deck aft, the upper deck forward of the hangar's after
 * wall, narrower by its tumblehome. The turrets, the 5-inch guns, the funnels' casings, the hangar and the deck fittings
 * are read off the plan over a grid of hundredths of her length (the fit puts frame 0, the forward perpendicular, at
 * 98.63 and each 4-foot frame at 0.683, which sets the turrets' barbettes at the frames the booklets give them). The
 * communication platform, the flag and signal bridge, the navigating bridge and the battle lookout and machine gun
 * platform are each the booklet's own plan of that level, set in register by the foremast each prints (and the
 * communication platform by its frame numbers), so their breadths are as drawn. Heights are from the outboard profile
 * by hand, at 9.47 pixels to the foot above her waterline of 21 feet 7 1/2 inches (row 1,248), which the booklet's own
 * table of heights bears out (navigating bridge 49 feet 5 inches, battle lookout platform 58 feet 5 inches).
 */

const PROFILE: OffPlan = {
  plan: 'added',
  source: 'Vincennes\'s outboard profile of 1942 (its place and height); the deck plan, Tuscaloosa\'s of 1933, has no gun there, and its breadth is judged',
}

/** A triple 8-inch turret: half its breadth from back to face, its barrels at the face. */
function turret(back: number, face: number, dir: 0 | 180, barbette: number, muzzle: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const [a, b] = dir === 0 ? [back, face] : [face, back]
  const half: [number, number][] = dir === 0
    ? [[a, 0], [a, 1.5], [a + 0.4, 1.9], [b - 1.2, 1.9], [b - 0.4, 1.5], [b, 0.9], [b, 0]]
    : [[a, 0], [a, 0.9], [a + 0.4, 1.5], [a + 1.2, 1.9], [b - 0.4, 1.9], [b, 1.5], [b, 0]]
  return { kind: 'turret', dir, half, barbette: [barbette, 1.85], barrels: [-0.85, 0, 0.85], muzzle, z0, barbetteZ, z, barrelZ, barrelWidth: 0.22 }
}

/** A 5-inch/25 AA gun in its open ring, trained forward as the plans draw them. */
function aaGun(x: number, y: number, r: number, z0: number): Part[] {
  return [
    { kind: 'tub', x, y, r, z0: z0 - 3, z: z0, mirror: true },
    { kind: 'gun', x, y, r: 0.45, dir: 0, length: 1.75, z: z0 + 3, mirror: true },
  ]
}

/** A 20 mm gun in its tub. */
function oerlikon(x: number, y: number, z0: number, offPlan?: OffPlan): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.55, z0, z: z0 + 3, mirror: true, ...(offPlan ? { offPlan } : {}) },
    { kind: 'gun', x, y, r: 0.15, dir: 0, length: 0.7, z: z0 + 4, mirror: true, ...(offPlan ? { offPlan } : {}) },
  ]
}

export const newOrleans: ShipRecord = {
  name: 'New Orleans class',
  asOf: 'as Vincennes in March 1942',
  planLengthFt: 588,
  // The deck edge, the mean of her two sides: the main deck to the hangar's after wall, the upper deck forward.
  hull: [
    [0, 0], [0.25, 0.98], [0.5, 1.42], [1, 1.94], [1.5, 2.26], [2.5, 2.67], [3.25, 2.88], [6.5, 3.51], [10.5, 4.13], [14, 4.53],
    [17.5, 4.82], [20, 4.95], [25, 5.07], [28.6, 5.17], [28.8, 4.88], [46, 4.88], [62, 4.85], [64, 4.65], [68, 4.6], [70, 4.49],
    [72, 4.23], [74, 4.13], [76, 4.02], [78, 3.86], [80, 3.68], [82, 3.46], [84, 3.25], [86, 3.02], [88, 2.76], [90, 2.49],
    [92, 2.22], [94, 1.92], [96, 1.58], [97, 1.41], [98, 1.18], [99, 0.9], [99.5, 0.55], [100, 0],
  ],
  hullZ: 16,
  parts: [
    // The main deck, the quarterdeck, 16 feet up, from the stern to the hangar; the upper deck forward of it, 20 feet
    // up amidships and rising to the bow.
    { kind: 'deck', id: 'main', surface: 'planking', z0: 15, z: 16, hull: { from: 0.2, to: 28.8, inset: 0.12 } },
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 16, z: 21, hull: { from: 28.7, to: 99.8, inset: 0.12 } },
    // The anchor gear on the forecastle: the wildcats and the chains to the hawse pipes.
    { kind: 'block', rect: [86.8, 88.45, 0.35, 1.2], z0: 21, z: 23, colour: 'steel', mirror: true },
    { kind: 'chain', on: 'upper', points: [[88.4, 0.8], [94.2, 1.05]] },
    { kind: 'chain', on: 'upper', points: [[88.4, -0.8], [94.2, -1.05]] },
    // The main battery: two turrets forward, the second firing over the first from the communication platform's
    // level, and one aft; each house from the profile, each barbette at its frame.
    turret(76.6, 80.7, 0, 79.2, 85.2, 24.6, 26, 32.7, 29),
    turret(69.0, 74.1, 0, 72.8, 78.8, 29, 34, 41.5, 38),
    turret(20.6, 15.5, 180, 17.9, 11.3, 16, 18, 24.4, 21),
    // The quadruple 1.1-inch mounts on the quarterdeck, behind their bulwarks, and the 20 mm guns abreast the third
    // turret (the profile's, the plan of that deck being Tuscaloosa's of 1933).
    { kind: 'tub', x: 6.0, y: 2.2, r: 1.1, z0: 16, z: 20, mirror: true, offPlan: PROFILE },
    { kind: 'mount', rect: [5.5, 6.5, 1.75, 2.65], dir: 180, barrels: [[5.5, 1.9], [5.5, 2.1], [5.5, 2.3], [5.5, 2.5]], length: 0.9, z: 22, mirror: true, offPlan: PROFILE },
    ...oerlikon(10.8, 3.6, 16, PROFILE),
    // The hangar on the main deck, its after walls slanting in to the middle, and the deck over it (the boat deck),
    // 33.7 feet up, to its rolling curtain forward.
    {
      kind: 'deck',
      id: 'hangarDeck',
      surface: 'steel',
      z0: 16,
      z: 33.7,
      half: [[21.8, 0], [21.8, 0.6], [28.7, 4.86], [33.2, 4.86], [33.2, 0]],
    },
    // The after control tower on the deck over the hangar: the 8-inch director and machine gun platform, the
    // director and the 5-inch director over it, and the mainmast.
    { kind: 'block', id: 'afterHouse', rect: [20.4, 24.9, -1.6, 1.6], z0: 33.7, z: 44, colour: 'upper', receives: true },
    { kind: 'block', id: 'afterPlatform', rect: [19.8, 24.8, -2.0, 2.0], z0: 44, z: 44.8, colour: 'steel', receives: true },
    { kind: 'block', rect: [21.2, 23.6, -1.0, 1.0], z0: 44.8, z: 55, colour: 'upper' },
    { kind: 'block', rect: [22.7, 24.0, -0.8, 0.8], z0: 55, z: 66, colour: 'upperLight' },
    ...oerlikon(20.6, 1.5, 44.8, PROFILE),
    { kind: 'mast', x: 24.8, y: 0, legs: [], z: 121, platform: 0.4, platformZ: 95 },
    // The boats on the deck over the hangar: the 26-foot motor whale boats aft, the 40-foot motor launches forward.
    { kind: 'block', capsule: [24.4, 28.1, 2.2, 3.4], z0: 34, z: 39, colour: 'boat', mirror: true },
    { kind: 'block', capsule: [29.0, 35.8, 1.0, 2.6], z0: 34, z: 40, colour: 'boat', mirror: true },
    // The boat and aeroplane cranes at the deck's sides, their jibs topped up forward over the catapults.
    { kind: 'tub', x: 30.0, y: 3.9, r: 0.45, z0: 33.7, z: 45, mirror: true },
    { kind: 'jib', from: [30.0, 3.9], to: [37.6, 3.0], z: 70, width: 0.3 },
    { kind: 'jib', from: [30.0, -3.9], to: [37.6, -3.0], z: 70, width: 0.3 },
    // The two catapults on their towers at the hangar's fore corners, trained fore and aft.
    { kind: 'tub', x: 39.6, y: 3.96, r: 1.0, z0: 21, z: 33, mirror: true },
    { kind: 'catapult', x0: 31.5, x1: 45.5, y: 3.96, width: 0.5, z: 36 },
    { kind: 'catapult', x0: 31.5, x1: 45.5, y: -3.96, width: 0.5, z: 36 },
    // The 5-inch/25 AA guns on the upper deck, three a side, in their rings.
    ...aaGun(48.32, 3.85, 1.17, 24),
    ...aaGun(53.1, 3.7, 1.17, 24),
    ...aaGun(57.9, 3.85, 1.17, 24),
    // The two funnels, each its casing as the upper deck plan draws it, and the searchlight tower between them.
    { kind: 'funnel', oval: [46.25, 49.5, -1.2, 1.2], z: 65 },
    { kind: 'funnel', oval: [55.76, 59.15, -1.2, 1.2], z: 68 },
    { kind: 'block', id: 'searchlightTower', rect: [50.6, 54.4, -1.6, 1.6], z0: 21, z: 50, colour: 'upper', receives: true },
    { kind: 'block', rect: [50.9, 54.2, -1.9, 1.9], z0: 50, z: 55.8, colour: 'steel', receives: true },
    { kind: 'searchlight', x: 51.6, y: 1.1, r: 0.45, z: 59, mirror: true },
    { kind: 'searchlight', x: 53.5, y: 1.1, r: 0.45, z: 59, mirror: true },
    // The bridge house on the upper deck, under the communication platform.
    { kind: 'block', id: 'bridgeHouse', half: [[60.2, 0], [60.2, 3.5], [69.5, 3.1], [71.2, 1.8], [71.2, 0]], z0: 21, z: 28.5, colour: 'upper', receives: true },
    // The communication platform, 29 feet up, from its own plan: the 5-inch guns 1 and 2 in rings at its after
    // corners, and forward round the second barbette.
    {
      kind: 'block',
      id: 'commPlatform',
      half: [[59.5, 0], [59.5, 2.45], [61.0, 2.45], [64.3, 2.62], [69.1, 2.62], [72.9, 1.36], [73.8, 0.63], [73.8, 0]],
      z0: 28.5,
      z: 29.2,
      colour: 'steel',
      receives: true,
    },
    ...aaGun(62.6, 3.7, 1.5, 29.2),
    // The radio and coding rooms on it, under the flag bridge.
    { kind: 'block', rect: [62.6, 67.4, -2.2, 2.2], z0: 29.2, z: 36.5, colour: 'upper', receives: true },
    // The flag and signal bridge, 37 feet up, from its own plan: its wings aft, the radar and spare rooms on it, and
    // four 20 mm guns in tubs at its fore end.
    {
      kind: 'block',
      id: 'flagBridge',
      half: [[62.5, 0], [62.5, 4.1], [63.1, 4.1], [65.6, 2.3], [68.0, 2.3], [68.0, 0]],
      z0: 36.5,
      z: 37.2,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', id: 'radarRoom', rect: [64.1, 67.0, -1.63, 1.63], z0: 37.2, z: 48.7, colour: 'upper', receives: true },
    ...oerlikon(67.7, 1.85, 37.2),
    ...oerlikon(68.9, 1.08, 37.2),
    // The navigating bridge, 49 feet up, from its own plan: wings to her sides aft with the signal searchlights at
    // their ends, coming to a point forward; the pilot house and chart house on it.
    {
      kind: 'block',
      id: 'navBridge',
      half: [[61.0, 0], [61.0, 4.95], [62.3, 4.7], [67.6, 0.3], [67.75, 0]],
      z0: 48.7,
      z: 49.4,
      colour: 'steel',
      receives: true,
    },
    { kind: 'searchlight', x: 61.4, y: 4.6, r: 0.3, z: 51, mirror: true },
    { kind: 'block', id: 'pilotHouse', rect: [62.5, 65.4, -1.54, 1.54], z0: 49.4, z: 57.6, colour: 'upper', receives: true },
    // The battle lookout and machine gun platform, 58 feet up, from its own plan: the battle lookout station on it,
    // and a quadruple 1.1-inch mount either side in its bulwark.
    {
      kind: 'block',
      id: 'lookoutPlatform',
      half: [[61.7, 0], [63.0, 3.7], [64.27, 3.89], [66.07, 2.35], [67.88, 0.72], [68.0, 0]],
      z0: 57.7,
      z: 58.4,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', id: 'lookoutStation', rect: [63.9, 66.0, -1.55, 1.55], z0: 58.4, z: 64.7, colour: 'upper', receives: true },
    { kind: 'tub', x: 65.0, y: 2.71, r: 1.17, z0: 58.4, z: 61, mirror: true },
    { kind: 'mount', rect: [64.55, 65.45, 2.3, 3.12], dir: 0, barrels: [[65.45, 2.42], [65.45, 2.6], [65.45, 2.8], [65.45, 3.0]], length: 0.9, z: 62, mirror: true },
    // The fire control platform, 65 feet up, the 8-inch director on it, and the 5-inch director's tower.
    { kind: 'block', id: 'fireControlPlatform', rect: [62.6, 67.5, -2.0, 2.0], z0: 64.7, z: 65.4, colour: 'steel', receives: true },
    { kind: 'block', rect: [64.4, 66.6, -1.1, 1.1], z0: 65.4, z: 73.5, colour: 'upper' },
    { kind: 'block', circle: [63.3, 0, 0.75], z0: 65.4, z: 80, colour: 'upper' },
    { kind: 'block', rect: [62.5, 64.2, -0.9, 0.9], z0: 80, z: 87, colour: 'upperLight' },
    // The foremast, a pole, abaft the bridge.
    { kind: 'mast', x: 61.7, y: 0, legs: [], z: 126, platform: 0.4, platformZ: 100 },
  ],
  leftOut: [
    {
      what: 'the boat booms, life rafts, paravanes and their stowage, ladders, bitts, chocks, vents, ready service boxes, the rooms and the labels the plans print',
      at: [0, 100, -5.5, 5.5],
      source: 'too small to show at the chart\'s scale, or inside the ship; the plans draw them',
    },
  ],
}
