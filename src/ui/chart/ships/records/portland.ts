import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Portland and Indianapolis, from Indianapolis's booklet of general plans (New York Shipbuilding, corrected by the
 * Navy to 1945; US Navy, public domain; the Internet Archive's scan, `art/plans/README.md`), all at 1/8 inch to the
 * foot. The plan is two of its deck plans laid in register by the frames they print on her centre line (frames 4
 * feet apart, frame 0 her forward perpendicular, 96.97 hundredths of her length from the stern) and by that centre
 * line: the main deck aft of the forecastle's break, its port half mirrored, and the forecastle and upper deck plan
 * forward of it; the tracer fits her ends to its hull, the main deck's stern and the forecastle's stem, 606 feet
 * apart, which puts the second turret's barbette at frame 40 at 70.6. The levels above (the deck over the hangar,
 * the communication platform, the signal and navigating bridges and the fire control station) are read from the
 * booklet's separate bridge plans, each set by the frames it prints. Heights are read by hand from its outboard
 * profile, at 7.14 pixels to the foot above its designed waterline. The plans give her main deck 60 feet across and
 * her forecastle deck 57; the 66 feet of her written beam is not drawn on any deck, so the hull is the plans'.
 *
 * The booklet draws her as she was in 1945; the class's data is of her in December 1941. Her hull, decks, turrets,
 * funnels, catapults, hangar, eight 5-inch guns, bridge levels and masts are as the plans draw them; the 40 mm and
 * 20 mm guns, their tubs and directors, and the radars, all added from 1942, are left out (`leftOut`), and the
 * 1945 tripod and lattice under the after radar is drawn as the plain tripod mainmast. The bridge's levels could
 * not be taken back to 1941: the plans draw the navigating bridge, its splinter shields and the fire control
 * station as rebuilt in her wartime refits (the open navigating bridge and the plating round it), and no plan of
 * her 1941 bridge was found, so its outlines are those of 1945. Short of a full tracing: the bridge levels are
 * simple outlines, and her boats and small deck fittings are not drawn.
 */

/** An 8-inch triple gun house as the plans draw all three: its rear, front and half breadth, and barrels to `muzzle`. */
function turret(rear: number, dir: 0 | 180, muzzle: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  const s = dir === 0 ? 1 : -1
  const at = (d: number): number => Math.round((rear + s * d) * 100) / 100
  const half: Point[] = [[at(0), 0], [at(0), 1.3], [at(0.5), 1.72], [at(4.6), 1.72], [at(5.35), 1.2], [at(5.35), 0]]
  if (dir === 180) half.reverse()
  return {
    kind: 'turret',
    dir,
    half,
    barbette: [at(3.77), 1.6],
    barrels: [-0.6, 0, 0.6],
    muzzle,
    z0,
    barbetteZ,
    z,
    barrelZ,
    barrelWidth: 0.2,
  }
}

/** A 5-inch/25 AA gun behind its splinter shield, trained aft as the plans draw it, on a deck `deck` feet up. */
function aaGun(x: number, y: number, deck: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.8, z0: deck, z: deck + 2, mirror: true },
    { kind: 'gun', x, y, r: 0.35, dir: 180, length: 1.5, z: deck + 4, mirror: true },
  ]
}

export const portland: ShipRecord = {
  name: 'Portland class',
  asOf: 'in December 1941, from the general plans of Indianapolis as corrected to 1945',
  planLengthFt: 606,
  // The deck's edge, measured station by station off the plan: the main deck's abaft the forecastle's break, the
  // forecastle deck's forward of it.
  hull: [
    [0, 0], [1.6, 1.65], [4.0, 2.41], [7.4, 3.07], [10.0, 3.66], [12.2, 4.15], [16.6, 4.56], [21.0, 4.74], [25.4, 4.89],
    [32.0, 4.98], [51.7, 4.98], [56.1, 4.91], [60.6, 4.76], [65.0, 4.65], [69.4, 4.48], [73.7, 4.12], [78.1, 3.71],
    [82.5, 3.29], [86.9, 2.72], [91.3, 2.15], [95.7, 1.58], [97.9, 1.10], [100, 0],
  ],
  hullZ: 21,
  parts: [
    // The main deck, 22 feet up at the stern, from the stern to the forecastle's break.
    { kind: 'deck', id: 'main', surface: 'planking', z0: 20, z: 22, hull: { from: 0.2, to: 18.7, inset: 0.1 } },
    // The forecastle deck, 29 feet up amidships and 31 at the stem, from the break to the stem.
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 22, z: 29, hull: { from: 18.6, to: 99.8, inset: 0.1 } },
    // The cables from the wildcats to the hawse pipes.
    { kind: 'chain', on: 'forecastle', points: [[91.4, -0.55], [97.0, -0.45]] },
    { kind: 'chain', on: 'forecastle', points: [[91.4, 0.55], [97.0, 0.45]] },
    // The main battery: three triple 8-inch turrets, the second superfiring over the first on the communication
    // platform's level; the first and third from the forecastle and main deck plans, the second from the communication
    // platform's, each pivoting 3.77 hundredths ahead of its rear (the second's on its barbette at frame 40).
    turret(75.1, 0, 84.2, 29, 31, 40.5, 36),
    turret(66.9, 0, 76.0, 35, 37, 49.5, 44.5),
    turret(18.7, 180, 9.55, 22, 24, 30, 23.5),
    // The after superstructure on the forecastle deck: the deckhouse abaft the break, pointed aft; the after fire
    // control station and power room on the centre line, with the 8-inch director on its foundation over it; and the
    // four after 5-inch guns abreast it, trained aft.
    { kind: 'block', id: 'aftHouse', half: [[19.2, 0], [19.2, 1.0], [20.8, 2.4], [26.5, 2.4], [26.5, 0]], z0: 29, z: 34, colour: 'upper', receives: true },
    { kind: 'block', id: 'aftControl', half: [[28.6, 0], [28.6, 1.4], [31.1, 1.4], [31.1, 0]], z0: 29, z: 45, colour: 'upper', receives: true },
    { kind: 'block', circle: [30.3, 0, 0.7], z0: 45, z: 58, colour: 'upperLight' },
    ...aaGun(28.0, 3.7, 29),
    ...aaGun(31.95, 3.7, 29),
    // The deck over the hangar, 34 feet up: its catwalk tapering aft, and out to the 5-inch guns' splinter shields.
    {
      kind: 'deck',
      id: 'hangarDeck',
      surface: 'steel',
      z0: 29,
      z: 34,
      half: [[34.0, 0], [34.0, 1.0], [36.7, 2.9], [36.7, 4.6], [45.7, 4.6], [45.7, 0]],
    },
    ...aaGun(38.3, 3.9, 34),
    ...aaGun(42.2, 3.9, 34),
    // The after funnel, its smoke stack's oval as the deck over the hangar draws it.
    { kind: 'funnel', oval: [39.35, 41.9, -1.1, 1.1], z: 74, grating: true },
    // The mainmast, a tripod abaft the funnel, and the aircraft crane's turntable on the deck over the hangar.
    { kind: 'mast', x: 42.1, y: 0, legs: [[38.4, -1.5], [38.4, 1.5]], z: 100, platform: 0.7, platformZ: 98 },
    { kind: 'tub', x: 43.4, y: 0, r: 0.5, z0: 34, z: 36 },
    { kind: 'jib', from: [43.4, 0], to: [48.5, 2.2], z: 62, width: 0.3 },
    // The two catapults on their foundations abreast amidships, trained fore and aft.
    { kind: 'tub', x: 51.5, y: 3.95, r: 1.3, z0: 29, z: 34, mirror: true },
    { kind: 'catapult', x0: 46.0, x1: 54.6, y: -3.95, width: 0.5, z: 36 },
    { kind: 'catapult', x0: 46.0, x1: 54.6, y: 3.95, width: 0.5, z: 36 },
    // The communication platform's level, 35 feet up, from the forward funnel to the second turret's barbette, which
    // it runs out to round; the radio central and communication office on it.
    {
      kind: 'deck',
      id: 'communication',
      surface: 'steel',
      z0: 29,
      z: 35,
      half: [[53.9, 0], [53.9, 4.1], [69.0, 4.1], [74.9, 0.6], [74.9, 0]],
    },
    { kind: 'block', id: 'radioCentral', half: [[62.1, 0], [62.1, 2.0], [65.2, 2.0], [66.3, 0.6], [66.3, 0]], z0: 35, z: 40, colour: 'upper', receives: true },
    // The forward funnel.
    { kind: 'funnel', oval: [55.8, 58.6, -1.05, 1.05], z: 74, grating: true },
    // The bridge, level by level from the profile, each outline from its own plan: the signal bridge (40 feet), the
    // navigating bridge (55 feet, its weather shield to 59), the forward fire control station (75 feet) and its
    // top (85 feet), and the 8-inch director on it.
    { kind: 'block', id: 'signalBridge', half: [[58.0, 0], [58.0, 2.0], [63.2, 2.0], [64.3, 1.7], [65.6, 1.4], [65.6, 0]], z0: 35, z: 40, colour: 'steel', receives: true },
    { kind: 'block', id: 'pilotHouse', half: [[60.4, 0], [60.4, 1.8], [64.6, 1.8], [65.6, 0.9], [65.6, 0]], z0: 40, z: 55, colour: 'upper', receives: true },
    { kind: 'block', id: 'navBridge', half: [[60.6, 0], [60.6, 2.1], [64.3, 2.1], [67.0, 1.4], [67.0, 0]], z0: 55, z: 59, colour: 'steel', receives: true },
    { kind: 'block', id: 'lookout', half: [[61.2, 0], [61.2, 1.3], [64.0, 1.3], [64.6, 0.7], [64.6, 0]], z0: 59, z: 75, colour: 'upper', receives: true },
    { kind: 'block', id: 'fireControl', half: [[60.4, 0], [60.4, 1.6], [62.9, 1.6], [64.1, 0.8], [64.1, 0]], z0: 75, z: 78, colour: 'steel', receives: true },
    { kind: 'block', id: 'fireControlTop', half: [[61.2, 0], [61.2, 1.2], [63.8, 1.2], [63.8, 0]], z0: 78, z: 85, colour: 'upper', receives: true },
    { kind: 'block', circle: [62.85, 0, 0.75], z0: 85, z: 95, colour: 'upperLight' },
    // The tripod foremast through the bridge.
    { kind: 'mast', x: 60.5, y: 0, legs: [[58.0, -1.0], [58.0, 1.0]], z: 130, platform: 0.4, platformZ: 104 },
  ],
  leftOut: [
    {
      what: 'the quadruple 40 mm mounts and their tubs (aft on the main deck, on the deck over the hangar and abreast the bridge), the 20 mm guns, and the 40 mm directors',
      at: [2, 66, -4.8, 4.8],
      source: 'added from 1942 (the class\'s data: four quadruple 1.1-inch and twelve 20 mm early in 1942, 40 mm later); the plans are of 1945',
    },
    {
      what: 'the radars (SK, SG, Mark 3/8 and Mark 28) on the masts and directors',
      at: [24, 64, -2, 2],
      source: 'fitted from 1942; the plans are of 1945',
    },
    {
      what: 'the boats, life rafts, floater nets, vents, bitts and chocks on her decks',
      at: [0, 100, -4.8, 4.8],
      source: 'too small to show at the chart\'s scale; the plans draw them, and they are left for a later pass',
    },
  ],
}
