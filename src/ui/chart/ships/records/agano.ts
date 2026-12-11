import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Agano class, from the Imperial Navy's own general arrangement of Yahagi as completed: "軍艦矢矧一般艤装圖 1/5
 * (船外側面 上部平面 諸甲板平面)", scale 1/100 (ND-50-1007.7, NavTechJap Encl. 158; pencilled "Also for Sakawa"), as
 * the US Naval Technical Mission's captured plans were filmed and the National Diet Library holds them (CPD-1 reel R04,
 * frames 202 and 204, the darker exposures of the sheet's fore and after halves; public domain;
 * `art/plans/README.md`). Yahagi as completed, December 1943.
 *
 * The film prints the blueprint as faint lines, burnt out towards the middle of each frame. The two halves were
 * evened out (each pixel's darkness against its surroundings, divided by its own local mean), laid in register on the
 * plan's own lines in the 2,000-pixel stretch both frames hold (the after half turned 0.5 degrees and shifted, found
 * by correlation and checked at both ends of the overlap: within 4 pixels), and turned level on her centre line,
 * which then runs straight from her stern to her stem across the join (every station within 7 pixels of the line at
 * the plan's scale, 26.3 pixels to the metre). The plan is the upper plan (上部平面): everything seen from above,
 * the bridge's levels drawn over one another. Her hull is the plan's outline measured station by station; the
 * turrets, the bridge, the funnel, the foremast and the mounts are read off it over a grid of hundredths of her
 * length; heights are from the sheet's outboard profile at the same scale, above her waterline (the profile's row at
 * the foot of her transom, 5.4 m above her keel). The film washes out most of the middle of the profile and the
 * after half of the plan between the funnel and the after turret, where the catapult, the mainmast and the boats
 * stand: there the record places only what the plan's legible outlines show, and says so where it doesn't.
 *
 * So this is a first tracing ("Tracing tiers", tier 2): her hull is measured off the plan, but the bridge's levels,
 * the funnel and the mounts are simple shapes read over the grid, and the boats, the light fittings and the torpedo
 * gear under the catapult are not drawn. The sheet is good enough at its ends for a full tracing from a better scan.
 *
 * The sheet's labels for her decks' finish can't be read on the film, so her decks follow the practice of the other
 * Imperial Navy cruisers (`LINOLEUM`).
 */

/** A gun house as the plan draws them, square with its front corners cut: front, back, half its breadth. */
function house(front: number, back: number, half: number): Point[] {
  const d = front < back ? 1 : -1
  const pts: Point[] = [[front, 0.9], [front + d * 0.2, half], [back, half], [back, 0]]
  return d === 1 ? pts : pts.reverse()
}

function turret(front: number, back: number, half: number, dir: 0 | 180, centre: number, muzzle: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  return { kind: 'turret', dir, half: house(front, back, half), barbette: [centre, 1.2], barrels: [-0.45, 0.45], muzzle, z0, barbetteZ, z, barrelZ, barrelWidth: 0.2 }
}

/** A triple 25 mm mount on its round tub, trained outboard. */
function triple(x: number, y: number): Part[] {
  const s = y < 0 ? -1 : 1
  return [
    { kind: 'tub', x, y, r: 1.0, z0: 16, z: 24 },
    { kind: 'mount', rect: [x - 0.45, x + 0.45, y - 0.4, y + 0.4], dir: s * 90, barrels: [[x - 0.3, y + s * 0.4], [x, y + s * 0.4], [x + 0.3, y + s * 0.4]], length: 1.1, z: 26 },
  ]
}

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`), and as the other light cruisers' records lay it (`nagara.ts`): brown linoleum, with bare steel round the anchor gear. Her general arrangement labels her decks, but the labels can't be read on the National Diet Library's film"

export const agano: ShipRecord = {
  name: 'Agano class',
  asOf: 'Yahagi as completed, December 1943, from her general arrangement',
  planLengthFt: 571,
  hull: [
    [0, 0], [0.1, 0.48], [0.28, 0.87], [0.5, 1.09], [1.05, 1.48], [1.92, 1.85], [3.01, 2.18], [7.36, 2.94], [11.72, 3.38], [16.08, 3.66], [20.44, 3.88], [24.79, 4.07], [29.15, 4.2],
    [55.29, 4.2], [64.01, 4.2], [70.55, 4.03], [77.08, 3.68], [81.44, 3.4], [85.8, 3.2], [90.15, 2.88], [94.51, 2.44], [96.69, 2.0], [98.87, 1.15], [99.52, 0.76], [100, 0],
  ],
  hullZ: 16,
  parts: [
    // Her weather deck, flush from end to end, 16 feet up amidships (the profile), its sheer forward rising to 25 feet
    // at the stem; bare steel forward of the breakwater.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 13, z: 16, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 13, z: 16.05, hull: { from: 88, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    // The forecastle's fittings: the breakwater from the side bollards in to the anchor gear's plate, the windlass
    // with the cables running forward to the hawse pipes, and the bollards.
    { kind: 'line', on: 'bow', points: [[87.45, -3.0], [87.97, -1.4]] },
    { kind: 'line', on: 'bow', points: [[87.45, 3.0], [87.97, 1.4]] },
    { kind: 'block', rect: [87.97, 91.6, -1.4, 1.4], z0: 16, z: 16.6, colour: 'steel', receives: true },
    { kind: 'block', circle: [88.6, 0.55, 0.3], z0: 16.6, z: 17.6, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'bow', points: [[89, -0.7], [98.4, -1.0]] },
    { kind: 'chain', on: 'bow', points: [[89, 0.7], [98.4, 1.0]] },
    { kind: 'dots', on: 'bow', at: [[90.6, -3.0], [91.3, -3.0], [90.6, 3.0], [91.3, 3.0]], r: 0.2 },
    // The main battery: two twin 15 cm turrets forward, the second firing over the first from its raised barbette,
    // and one aft trained aft. Each house from its outline on the plan, its turntable's centre from the dashed circle
    // the plan draws round it, its barrels to where the plan's end; heights from the profile.
    turret(82.48, 79.26, 1.52, 0, 80.8, 84.36, 16, 16, 26, 23),
    turret(77.6, 73.7, 1.57, 0, 75.2, 79.8, 16, 26, 34.8, 31.5),
    turret(17.6, 21.2, 1.42, 180, 19.45, 15.86, 14.5, 14.5, 24.5, 21.5),
    // The bridge level by level, its outlines as the upper plan draws them over one another, its heights from the
    // profile: the house from the funnel to the second turret's barbette, the wide level with its wings, the compass
    // bridge, the top, and the director on it.
    { kind: 'block', id: 'bridge0', half: [[59.43, 0], [59.43, 1.25], [72.5, 1.25], [72.5, 0]], z0: 16, z: 31, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge1', half: [[61.4, 0], [61.4, 2.0], [65.3, 2.0], [65.6, 2.78], [67.6, 2.78], [67.9, 2.0], [67.9, 0]], z0: 31, z: 41, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[63.4, 0], [63.4, 1.6], [66.2, 1.6], [66.2, 0]], z0: 41, z: 56, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[61.4, 0], [61.4, 1.3], [64.0, 1.3], [64.0, 0]], z0: 56, z: 70, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [62.7, 0, 1.2], z0: 70, z: 75, colour: 'upperLight' },
    // The foremast's tripod abaft the bridge, its legs splayed aft.
    { kind: 'mast', x: 60.7, y: 0, legs: [[59.0, -1.0], [59.0, 1.0]], z: 95, platform: 0.4, platformZ: 81 },
    // The single funnel raked aft: its uptake from the deck, and its mouth as the plan's oval, 58 feet up.
    { kind: 'block', rect: [50.0, 55.7, -1.0, 1.0], z0: 16, z: 45, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [49.6, 53.1, -0.98, 0.98], z: 58, blackTop: true },
    // The triple 25 mm mounts on their tubs abreast the funnel, two a side (the plan's pairs of ringed circles).
    ...triple(53.66, -3.3),
    ...triple(53.66, 3.3),
    ...triple(48.5, -3.2),
    ...triple(48.5, 3.2),
    // The mainmast, and the catapult on the centre line between it and the funnel.
    { kind: 'mast', x: 30.9, y: 0, legs: [], z: 67, platform: 0.3, platformZ: 55 },
    {
      kind: 'catapult',
      x0: 35,
      x1: 46,
      y: 0,
      width: 0.5,
      z: 25,
      offPlan: { plan: 'added', source: 'the Agano class\'s written record (Wikipedia, "Agano-class cruiser"): one catapult on the centre line between the funnel and the mainmast; the film washes this stretch of the sheet out' },
    },
    // The platform forward of the after turret with the two twin 8 cm mounts side by side on it (the plan's
    // octagon with its two gun circles).
    { kind: 'block', id: 'aaPlatform', half: [[24.4, 0], [24.4, 2.0], [24.9, 2.55], [26.3, 2.55], [26.8, 2.0], [26.8, 0]], z0: 16, z: 24, colour: 'steel', receives: true },
    { kind: 'mount', rect: [25.0, 26.2, 0.7, 1.7], dir: 0, barrels: [[26.2, 1.0], [26.2, 1.4]], length: 1.8, z: 27, mirror: true },
  ],
}
