import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Ise and Hyuga as rebuilt in 1943-44, with a flight deck and hangar in place of their two after turrets, from
 * Alexpl's drawing of Ise as at the Battle off Cape Engaño, October 1944, on Wikimedia Commons (CC BY-SA 3.0; `art/plans/README.md`): a shaded plan, side
 * view and end view, about 4.26 pixels to the metre by its own 219-metre scale, enlarged fourfold. Her hull is the
 * plan's own outline by `scripts/tracePlan.ts`, which takes the drawing as level with her centre line on row 89;
 * every other outline and station is read off the drawing's pixels over a grid of hundredths of her length, and each
 * height off its side view, at 5.19 pixels (enlarged) to the foot along her waterline of 697 feet. A first tracing,
 * as fine as a drawing of a thousand pixels allows. Her casemate guns had been landed.
 * What the drawing shows that the record leaves out is listed (`leftOut`).
 */

/** A rectangle with rounded corners, as a polygon: from x to x, from y to y, the corners' radius. */
function rounded(x0: number, x1: number, y0: number, y1: number, r: number): Point[] {
  const points: Point[] = []
  const corners: [number, number, number][] = [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]]
  for (const [cx, cy, start] of corners) {
    for (const step of [0, 45, 90]) {
      const angle = ((start + step) * Math.PI) / 180
      points.push([Math.round((cx + r * Math.cos(angle)) * 100) / 100, Math.round((cy + r * Math.sin(angle)) * 100) / 100])
    }
  }
  return points
}

/**
 * A triple 25 mm mount as the drawing draws one: a dark body with its three barrels side by side, trained `dir`
 * (90 to starboard, -90 to port, 0 ahead, 180 astern), its body's middle at x, y.
 */
function triple(x: number, y: number, dir: 0 | 90 | -90 | 180, z: number): Part {
  const out = dir === 90 || dir === 0 ? 1 : -1
  if (dir === 90 || dir === -90) {
    const edge = y + out * 0.3
    return { kind: 'mount', rect: [x - 0.4, x + 0.4, y - 0.3, y + 0.3], dir, barrels: [[x - 0.17, edge], [x, edge], [x + 0.17, edge]], length: 0.55, z }
  }
  const edge = x + out * 0.3
  return { kind: 'mount', rect: [x - 0.3, x + 0.3, y - 0.4, y + 0.4], dir, barrels: [[edge, y - 0.17], [edge, y], [edge, y + 0.17]], length: 0.55, z }
}

/** A round tub for light guns, its top `z` feet up. */
function tub(x: number, y: number, r: number, z0: number, z: number, mirror = false): Part {
  return { kind: 'block', circle: [x, y, r], z0, z, colour: 'steel', receives: true, mirror }
}

/** A twin 12.7 cm mount in its shield, trained out over the side, at x and y on the starboard side, mirrored. */
function twin(x: number, y: number, z: number): Part {
  return { kind: 'mount', rect: [x - 0.55, x + 0.55, y - 0.45, y + 0.45], dir: 90, barrels: [[x + 0.1, y + 0.45], [x + 0.35, y + 0.45]], length: 1.0, z, mirror: true }
}

export const iseHybrid: ShipRecord = {
  name: 'Ise class, with flight deck',
  asOf: 'October 1944',
  planLengthFt: 717,
  // Her hull: the drawing's outline, with the galleries and sponsons round the flight deck taken off.
  hull: [[0, 0.95], [0.5, 1.8], [1.5, 3.4], [3, 4.2], [8, 5.0], [14, 6.2], [20, 6.9], [26, 7.2], [32, 7.3], [42, 7.2], [55, 7.3], [60, 7.2], [64, 7.08], [68, 6.76], [72, 6.2], [76, 5.69], [80, 5.05], [84, 4.36], [86, 4.08], [88, 4.0], [90, 3.76], [92, 3.25], [94, 2.68], [96, 2.0], [98, 1.34], [100, 0.09]],
  hullZ: 13,
  parts: [
    // The upper deck aft, under the hangar and round the after turrets, and the forecastle from abreast the funnel.
    { kind: 'deck', id: 'main', surface: 'planking', z0: 13, z: 15, hull: { from: 0, to: 100, inset: 0.15 } },
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 15, z: 25, hull: { from: 46.4, to: 100, inset: 0.15 } },
    // The steel waterways along the forecastle's edges abreast the funnel, drawn chequered.
    { kind: 'block', rect: [46.4, 58.5, 6.45, 7.15], z0: 24.9, z: 25.3, colour: 'steel', mirror: true },
    // The hangar, under the flight deck, and its forward end tapering down to the upper deck.
    { kind: 'block', half: [[9, 0], [9, 5.0], [14, 6.0], [20, 6.6], [31.9, 6.8], [31.9, 0]], z0: 15, z: 33, colour: 'upper' },
    { kind: 'block', half: [[31.9, 0], [31.9, 5.8], [34.6, 1.0], [34.6, 0]], z0: 15, z: 33, colour: 'upper', receives: true },
    { kind: 'block', half: [[31.9, 0], [31.9, 6.9], [37.7, 6.9], [37.7, 0]], z0: 15, z: 15.4, colour: 'steel', receives: true },
    // The flight deck: a steel margin round it, with the galleries at its after end, and the deck within.
    { kind: 'block', half: [[0.3, 0], [0.7, 1.1], [1.6, 2.6], [2.7, 3.95], [9.1, 4.0], [9.1, 5.1], [13, 5.95], [18, 6.95], [25, 7.1], [31.9, 7.3], [31.9, 0]], z0: 33, z: 36.4, colour: 'steel', receives: true },
    { kind: 'deck', id: 'flight', surface: 'steel', z0: 33, z: 36.5, half: [[3.75, 0], [3.75, 3.6], [7, 4.0], [9.1, 4.3], [13, 5.0], [18, 5.8], [25, 6.3], [31.7, 6.3], [31.7, 0]] },
    // Its lift, the rails along its middle, and the turntables on its branch rails.
    { kind: 'lift', on: 'flight', x: 12.3, y: 0, length: 5.25, width: 6.0 },
    { kind: 'stripes', on: 'flight', from: 3.75, to: 31.7, y: [-0.42, 0.42] },
    ...([[8.5, 3.6], [14.6, 4.2], [19.3, 4.6], [23.3, 4.9], [28.4, 5.8]] as const).flatMap(([x, y]): Part[] => [
      { kind: 'ring', on: 'flight', circle: [x, y, 0.55] },
      { kind: 'ring', on: 'flight', circle: [x, -y, 0.55] },
    ]),
    { kind: 'ring', on: 'flight', circle: [23.3, 0, 0.55] },
    // The single 25 mm guns set on the flight deck.
    ...([[8.2, 0], [11.2, 2.4], [11.2, -2.4], [16.6, 1.8], [16.6, -1.8], [18.5, 1.8], [18.5, -1.8], [20.7, 1.8], [20.7, -1.8], [25, 3.9], [25, -4.0]] as const).map(
      ([x, y]): Part => ({ kind: 'gun', x, y, r: 0.2, dir: y === 0 ? 180 : y > 0 ? 90 : -90, length: 0.35, z: 38 }),
    ),
    // Astern, a gallery with a triple 25 mm mount a side, trained aft.
    triple(2.4, 2.3, 180, 39),
    triple(2.4, -2.3, 180, 39),
    // Galleries a side at the flight deck's after end, with three boxed fittings each, below its edge, and the
    // chequered gratings outboard of the deck's edge at its after end and abreast the lift.
    { kind: 'block', rect: [3.55, 8.2, 4.0, 5.5], z0: 26, z: 30, colour: 'steel', receives: true, mirror: true },
    ...[4.5, 5.9, 7.3].map((x): Part => ({ kind: 'block', rect: [x - 0.45, x + 0.45, 4.3, 5.2], z0: 30, z: 32, colour: 'upper', mirror: true })),
    { kind: 'block', poly: [[0.2, 1.0], [1.3, 3.3], [1.75, 3.05], [0.65, 0.9]], z0: 34, z: 35, colour: 'steel', mirror: true },
    { kind: 'block', poly: [[8.5, 5.2], [13.0, 6.1], [13.0, 6.6], [8.5, 5.6]], z0: 34, z: 35, colour: 'steel', mirror: true },
    // The galleries along the flight deck's sides, with their round sponsons: triple 25 mm mounts at four of them a
    // side, and a small round tub at two.
    { kind: 'block', half: [[14, 6.1], [14.3, 6.8], [20, 7.4], [31.9, 7.9], [31.9, 6.1]], z0: 31, z: 35.5, colour: 'steel', receives: true, mirror: true },
    ...([[15.4, 7.1, 0.85], [18.8, 7.6, 0.9], [25.6, 8.5, 0.9], [28.6, 8.75, 0.9]] as const).flatMap(([x, y, r]): Part[] => [
      tub(x, y, r, 30, 35.5, true),
      triple(x, y - 0.1, 90, 38),
      triple(x, -(y - 0.1), -90, 38),
    ]),
    { kind: 'tub', x: 21.0, y: 8.0, r: 0.45, z0: 30, z: 36, mirror: true },
    { kind: 'tub', x: 23.4, y: 7.95, r: 0.45, z0: 30, z: 36, mirror: true },
    // The two catapults forward of the flight deck: to port laid fore and aft, to starboard trained out.
    { kind: 'catapult', x0: 30.6, x1: 41.6, y: -6.7, width: 0.8, z: 35 },
    { kind: 'jib', from: [32.4, 4.9], to: [41.0, 8.3], z: 35, width: 0.8 },
    // The mainmast at the flight deck's forward end: its house, with four sponsons for triple 25 mm mounts round it,
    // its platforms at the heights the side view draws, and the mast itself.
    { kind: 'block', id: 'mainmast', poly: rounded(28.6, 33.7, -1.5, 1.5, 0.4), z0: 36.5, z: 46, colour: 'upper', receives: true },
    ...([[29.4, 2.3], [32.6, 2.3]] as const).flatMap(([x, y]): Part[] => [
      tub(x, y, 0.95, 36.5, 46, true),
      triple(x, y, 90, 48),
      triple(x, -y, -90, 48),
    ]),
    { kind: 'block', rect: [29.3, 31.8, -1.0, 1.0], z0: 46, z: 72, colour: 'upper', receives: true },
    { kind: 'block', poly: rounded(29.2, 33.3, -1.3, 1.3, 0.3), z0: 53, z: 55, colour: 'steel', receives: true },
    { kind: 'block', poly: rounded(28.6, 32.7, -1.2, 1.2, 0.3), z0: 60, z: 63, colour: 'steel', receives: true },
    { kind: 'mast', x: 30.4, y: 0, legs: [], z: 160, platform: 0.5, platformZ: 92 },
    // The main battery left to her: four twin 14-inch turrets, two aft facing aft and two forward, each with its
    // barrels as long as the plan draws them.
    { kind: 'turret', dir: 180, half: [[38.0, 0], [38.0, 1.4], [38.5, 2.0], [40.5, 2.25], [42.2, 1.9], [43.2, 1.0], [43.2, 0]], barbette: [41.0, 2.25], barrels: [-0.47, 0.47], muzzle: 34.0, z0: 15, barbetteZ: 17, z: 24, barrelZ: 22 },
    { kind: 'turret', dir: 180, half: [[44.0, 0], [44.0, 1.5], [44.6, 2.1], [46.5, 2.25], [48.0, 1.7], [48.5, 0.9], [48.5, 0]], barbette: [46.6, 2.2], barrels: [-0.47, 0.47], muzzle: 39.8, z0: 15, barbetteZ: 33, z: 41, barrelZ: 38 },
    { kind: 'turret', dir: 0, half: [[73.05, 0], [73.05, 0.9], [73.6, 1.8], [74.8, 2.28], [76.3, 2.1], [76.95, 1.3], [76.95, 0]], barbette: [75.0, 2.1], barrels: [-0.42, 0.42], muzzle: 81.5, z0: 25, barbetteZ: 39, z: 47, barrelZ: 43 },
    { kind: 'turret', dir: 0, half: [[78.15, 0], [78.15, 1.0], [78.7, 1.9], [80, 2.3], [82.6, 2.3], [83.4, 1.5], [83.4, 0]], barbette: [80.5, 2.3], barrels: [-0.42, 0.42], muzzle: 87.1, z0: 25, barbetteZ: 27, z: 35, barrelZ: 31 },
    // The boat deck, a raised planked deck from the after turrets to the bridge, round the funnel.
    { kind: 'deck', id: 'boatDeck', surface: 'planking', z0: 25, z: 31, poly: [[46.9, 0], [50, -3.3], [53.6, -6.0], [57.5, -4.75], [60.5, -4.75], [61.6, -4.0], [61.6, 4.0], [60.5, 4.75], [57.5, 4.75], [53.6, 6.0], [50, 3.3]] },
    // The funnel's house and the searchlight platform round it, its sponsons with triple 25 mm mounts and its round
    // fittings, the searchlights on their towers, and the funnel with its grating.
    { kind: 'block', id: 'funnelHouse', rect: [50.2, 56.8, -2.2, 2.2], z0: 31, z: 44, colour: 'upper', receives: true },
    { kind: 'block', poly: rounded(49.4, 56.9, -3.2, 3.2, 0.8), z0: 60, z: 63, colour: 'steel', receives: true },
    ...([51.3, 55.2] as const).flatMap((x): Part[] => [tub(x, 2.7, 0.8, 60, 64, true), triple(x, 2.7, 90, 66), triple(x, -2.7, -90, 66)]),
    { kind: 'block', circle: [53.6, 2.2, 0.55], z0: 60, z: 66, colour: 'upper', receives: true, mirror: true },
    { kind: 'block', circle: [49.9, 1.8, 0.45], z0: 63, z: 80, colour: 'upper', receives: true, mirror: true },
    { kind: 'searchlight', x: 49.9, y: 1.8, r: 0.35, z: 82, mirror: true },
    { kind: 'block', circle: [56.3, 1.1, 0.45], z0: 63, z: 80, colour: 'upper', receives: true, mirror: true },
    { kind: 'searchlight', x: 56.3, y: 1.1, r: 0.35, z: 82, mirror: true },
    {
      kind: 'funnel',
      oval: [51.75, 55.9, -1.43, 1.43],
      z: 93,
      grating: { mouth: [51.9, 55.8, -1.26, 1.29], columns: [[52.39, 52.85], [53.01, 53.38], [53.54, 53.89], [54.11, 54.48], [54.62, 55.07]], rows: [[-1.18, -0.37], [-0.27, 0.27], [0.38, 1.18]] },
    },
    // The twin 12.7 cm mounts, three a side: in round shields abreast the funnel and the bridge, and in square ones
    // forward of the bridge.
    { kind: 'block', oval: [51.0, 53.8, 3.4, 5.8], z0: 31, z: 38, colour: 'steel', receives: true, mirror: true },
    twin(52.1, 4.5, 44),
    { kind: 'block', oval: [60.8, 63.6, 3.6, 6.5], z0: 31, z: 42, colour: 'steel', receives: true, mirror: true },
    twin(62.3, 5.1, 48),
    { kind: 'block', rect: [69.1, 72.2, 1.9, 4.55], z0: 25, z: 50, colour: 'upper', receives: true, mirror: true },
    twin(70.45, 3.3, 54),
    // The boats between the funnel and the bridge: a ribbed grey one to port, two brown ones either side of the
    // middle and a white one to starboard; and the boat crane between them.
    { kind: 'block', oval: [56.25, 62.1, -3.7, -2.3], z0: 31, z: 35, colour: 'steel' },
    { kind: 'block', oval: [57.1, 61.9, -1.66, -0.66], z0: 31, z: 34, colour: 'boat' },
    { kind: 'block', oval: [57.1, 61.9, 0.55, 1.62], z0: 31, z: 34, colour: 'boat' },
    { kind: 'block', oval: [56.65, 62.15, 1.89, 3.24], z0: 31, z: 34.5, colour: 'upperLight' },
    { kind: 'jib', from: [61.9, 0], to: [56.7, 0], z: 50, width: 0.35 },
    // The pagoda, tier by tier at the heights the side view draws, its platforms wider than the houses between them,
    // with the sponsons of its triple 25 mm mounts and round fittings, up to the director and the foremast.
    { kind: 'block', id: 'bridge1', poly: rounded(62.0, 71.0, -3.4, 3.4, 0.6), z0: 25, z: 46, colour: 'upper', receives: true },
    triple(70.6, 0, 0, 52),
    { kind: 'block', poly: rounded(62.5, 68.5, -2.5, 2.5, 0.5), z0: 46, z: 58, colour: 'upper', receives: true },
    { kind: 'block', poly: rounded(61.5, 69.0, -4.2, 4.2, 0.7), z0: 58, z: 61, colour: 'steel', receives: true },
    { kind: 'block', circle: [63.4, 4.15, 0.5], z0: 58, z: 63, colour: 'upper', receives: true, mirror: true },
    { kind: 'block', circle: [67.0, 3.0, 0.55], z0: 61, z: 62, colour: 'steel', receives: true, mirror: true },
    triple(67.0, 3.0, 90, 64),
    triple(67.0, -3.0, -90, 64),
    { kind: 'block', poly: rounded(62.5, 68.5, -2.4, 2.4, 0.5), z0: 61, z: 70, colour: 'upper', receives: true },
    { kind: 'block', poly: rounded(61.3, 67.5, -3.0, 3.0, 0.5), z0: 70, z: 72, colour: 'steel', receives: true },
    { kind: 'block', poly: rounded(63.0, 68.5, -1.9, 1.9, 0.4), z0: 72, z: 98, colour: 'upperLight', receives: true },
    { kind: 'block', poly: rounded(62.0, 68.5, -2.1, 2.1, 0.4), z0: 98, z: 101, colour: 'steel', receives: true },
    { kind: 'block', poly: rounded(63.3, 68.0, -1.6, 1.6, 0.35), z0: 101, z: 110, colour: 'upperLight', receives: true },
    { kind: 'block', poly: rounded(62.5, 66.8, -1.9, 1.9, 0.35), z0: 110, z: 112, colour: 'steel', receives: true },
    { kind: 'block', poly: rounded(63.5, 67.5, -1.3, 1.3, 0.3), z0: 112, z: 128, colour: 'upperLight', receives: true },
    { kind: 'block', poly: rounded(63.6, 67.9, -1.75, 1.75, 0.4), z0: 128, z: 131, colour: 'steel', receives: true },
    { kind: 'block', rect: [63.8, 65.1, -0.6, 0.6], z0: 131, z: 150, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [66.1, 0, 0.85], z0: 131, z: 146, colour: 'upperLight' },
    { kind: 'mast', x: 64.4, y: 0, legs: [], z: 160, platform: 0.3, platformZ: 150 },
    // On the forecastle: the anchor cables to the hawses, a round fitting on the middle line and the bollards in
    // pairs at its edges.
    { kind: 'chain', on: 'forecastle', points: [[86.6, -1.02], [95.5, -1.6]] },
    { kind: 'chain', on: 'forecastle', points: [[86.6, 1.13], [95.5, 1.7]] },
    { kind: 'block', circle: [90.4, 0, 0.25], z0: 25, z: 27, colour: 'steel' },
    { kind: 'dots', on: 'forecastle', at: [[83.3, -3.84], [83.7, -3.84], [87.3, -3.5], [87.7, -3.5], [90.2, -3.3], [90.6, -3.3], [83.3, 3.84], [83.7, 3.84], [87.3, 3.5], [87.7, 3.5], [90.2, 3.3], [90.6, 3.3]], r: 0.12 },
  ],
  leftOut: [
    { what: "the rails branching across the flight deck to the turntables, and the deck's painted lines", at: [3.75, 31.7, -6.3, 6.3], source: 'too fine to draw at any scale the chart shows her' },
    { what: 'small round fittings, ladders and lockers on the upper deck round the after turrets', at: [37.7, 46.4, -6.9, 6.9], source: 'too small to draw at any scale the chart shows her' },
    { what: "the dark band along the forecastle's edges from the bridge to turret 1, the drawing's shading of her flared side", at: [63, 85, -7.1, 7.1], source: 'shading, not a part of her' },
    { what: 'the rigging, aerials and the ensign drawn in the side view', at: [0, 70, -1, 1], source: 'too fine to draw at any scale the chart shows her' },
  ],
}
