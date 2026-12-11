import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * De Ruyter, from the Ingenieurskantoor voor Scheepsbouw's top view of the "Kruiser voor Nederland", "Bovenaanzicht-
 * Tentdek en dekken van bovenbouw", 1:100 (drawing S.0203, Bouw No. 652, updated 15 September 1932), and its outboard
 * profile of the same set, "Buitenaanzicht met tuig", 1:100 (S.0201): Nationaal Archief, Den Haag, Ministerie van
 * Marine: Bouwtekeningen (4.MST), inv. nrs. 3240 and 3238, public domain (the user's decision, 11 December 2026;
 * `art/plans/README.md`). Each sheet is photographed in two parts; the parts were laid in register on the sheet's own
 * lines (within 5 pixels at both ends of the overlap) and joined, then levelled on her centre line.
 *
 * Her hull is the top view's outline measured station by station off its pixels, either side of the printed centre
 * line; the turrets, the deckhouses, the tower, the funnel, the boats, the catapult and the deck fittings are read off
 * it over a grid of hundredths of her length, as simple shapes. Heights are read by hand off the design profile at the
 * plan's scale, 8.47 pixels to the foot above its waterline, and, for what she was given as built, off the yard's
 * 1:50 outboard profile of her as completed (Wilton-Fijenoord, "Hr.Ms. Kruiser De Ruyter, Buitenaanzicht",
 * inv. 3237), in register with the top view by her stern and her X and Y turrets (within 0.4 hundredths).
 *
 * The plan is the design of 1932; she was completed in October 1936 and lost in the Java Sea on the night of 27/28
 * February 1942. The record shows her as she was then, so where the as-built profile shows her otherwise the record
 * follows it, marked `offPlan`: the single 15 cm gun superfiring over A (which the top view leaves out, though its
 * own profile draws a turret there), and the after superstructure's raised platform with the five twin 40 mm Bofors
 * and their Hazemeyer director, in place of the design's two mounts. No refit between 1936 and 1942 changed her
 * outline from above, so far as her written record says.
 *
 * So this is a first tracing ("Tracing tiers", tier 2): her hull is measured off the plan, but the tower's levels,
 * the funnel and the mounts are simple shapes read over the grid, and the ladders, ventilators and small deck fittings
 * are not drawn. The sheet's labels don't name the decks' finish legibly at this size, so her main decks are planked
 * and the levels above them steel, as "Writing a full tracing" has it.
 */

const asBuilt =
  'the yard\'s 1:50 outboard profile of her as completed (Wilton-Fijenoord, "Hr.Ms. Kruiser De Ruyter, Buitenaanzicht", Nationaal Archief 4.MST inv. 3237, public domain), which places it, and her class data'
const bofors =
  'the as-built profile (Nationaal Archief 4.MST inv. 3237): a raised platform from 36 to 45 hundredths of her length, 37 feet up, with twin 40 mm mounts at three stations (37.2, 39.1, 42.3) and the Hazemeyer director at 40.4; her class data: five twin Bofors grouped on the after superstructure (Navypedia; netherlandsnavy.nl). Which of them stood on the centre line and which in pairs abreast is not on the profile; the US Navy\'s photograph of the platform of 1939, looking aft from the catapult (NH 80901, public domain), shows the director on its pedestal in the middle with twin mounts either side of it, four of them in view, the fifth hidden behind it: so two pairs abreast and one on the centre line aft, their exact seats estimated'
const bGun =
  'the top view leaves it out, but its own profile (S.0201, inv. 3238) draws a turret here on the deckhouse, 30 feet up; the as-built profile (inv. 3237) and her class data give it one gun, the single 15 cm No. 10 firing over A'

/** A gun house as the plan draws them: flat at the face the barrels leave, rounded at the back. */
function house(face: number, back: number, half: number): Point[] {
  const d = back > face ? 1 : -1
  const pts: Point[] = [[face, 0], [face, half], [back - d * 0.45, half], [back - d * 0.12, half * 0.62], [back, 0]]
  return d === 1 ? pts : pts.reverse()
}

/** A twin Bofors mount on the after platform: its middle, its training. */
function bofors40(x: number, y: number, dir: number): Part {
  const r = (dir * Math.PI) / 180
  const c = Math.cos(r)
  const s = Math.sin(r)
  const end = (o: number): Point => [x + c * 0.45 - s * o, y + s * 0.45 + c * o]
  return {
    kind: 'mount',
    rect: [x - 0.45, x + 0.45, y - 0.45, y + 0.45],
    dir,
    barrels: [end(-0.15), end(0.15)],
    length: 1.3,
    z: 41,
    mirror: y !== 0,
    offPlan: { plan: 'differs', source: bofors, drawn: 'two twin mounts on round seats on the centre line at 30.2 and 36.5, on a lower house ending at 41.2', what: 'twin 40 mm Bofors' },
  }
}

export const deRuyter: ShipRecord = {
  name: 'De Ruyter',
  asOf: 'February 1942: her design top view of 1932, brought to her as-built fit',
  planLengthFt: 560.7,
  hull: [
    [0, 0.25], [0.3, 0.64], [1, 0.99], [2, 1.4], [3, 1.77], [4, 2.1], [5, 2.4], [6, 2.7], [8, 3.1], [10, 3.21], [12, 3.39], [14, 3.55], [16, 3.65], [18, 3.75],
    [20, 3.83], [22, 3.9], [24, 3.97], [26, 4.06], [28, 4.12], [30, 4.18], [34, 4.3], [38, 4.38], [42, 4.45], [46, 4.47], [62, 4.5], [66, 4.47], [70, 4.4],
    [74, 4.2], [76, 4.0], [78, 3.8], [80, 3.62], [82, 3.5], [84, 3.33], [86, 3.13], [88, 2.85], [90, 2.62], [92, 2.31], [94, 1.94], [96, 1.53], [97, 1.29],
    [98, 1.05], [99, 0.78], [99.5, 0.55], [100, 0],
  ],
  hullZ: 14.5,
  parts: [
    // The quarterdeck, 14.5 feet up (the profile), and the long forecastle deck, 22 feet up amidships and 24 at the
    // stem, from its V-shaped break forward of X turret (the plan's line from 21.4 on the centre line to her sides
    // at 26.4, with its two ladders) to the bow. Both planked.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 12, z: 14.5, hull: { from: 0, to: 27, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'forecastle',
      surface: 'planking',
      z0: 14.5,
      z: 22,
      half: [[21.37, 0], [26.4, 3.98], [30, 4.08], [34, 4.2], [38, 4.28], [42, 4.35], [46, 4.37], [62, 4.4], [66, 4.37], [70, 4.3], [74, 4.1], [76, 3.9], [78, 3.7], [80, 3.52], [82, 3.4], [84, 3.23], [86, 3.03], [88, 2.75], [90, 2.52], [92, 2.21], [94, 1.84], [96, 1.43], [97, 1.19], [98, 0.95], [99, 0.68], [99.6, 0]],
    },
    // The quarterdeck's fittings: the capstan inside its dashed sweep, and the bollards.
    { kind: 'block', rect: [6.6, 7.5, -0.15, 0.6], z0: 14.5, z: 15.5, colour: 'steel', receives: true },
    { kind: 'block', circle: [6.95, 0.15, 0.3], z0: 15.5, z: 17, colour: 'upperLight' },
    { kind: 'dots', on: 'quarterdeck', at: [[7.95, -2.1], [8.55, -2.1], [7.95, 2.1], [8.55, 2.1], [17.55, -3.15], [18.1, -3.15], [17.55, 3.1], [18.1, 3.1]], r: 0.2 },
    // The main battery: Y on the quarterdeck and X on the forecastle deck, trained aft, A forward; each house flat at
    // its face and rounded at the back, as the plan draws them, X and A with their rangefinder's ends out at the sides.
    // Heights from the profile.
    { kind: 'turret', dir: 180, half: house(15.63, 19.4, 1.12), barbette: [17.5, 1.2], barrels: [-0.37, 0.37], muzzle: 13.1, z0: 14.5, barbetteZ: 14.5, z: 24.3, barrelZ: 20 },
    { kind: 'turret', dir: 180, half: house(24.37, 28.1, 1.15), barbette: [26.2, 1.2], barrels: [-0.37, 0.37], muzzle: 21.9, z0: 22, barbetteZ: 25, z: 33, barrelZ: 28.7 },
    { kind: 'block', rect: [27.2, 27.76, -1.66, 1.62], z0: 28, z: 31.5, colour: 'upper' },
    { kind: 'turret', dir: 0, half: house(81.58, 78.05, 1.12), barbette: [79.8, 1.2], barrels: [-0.37, 0.37], muzzle: 84.3, z0: 22.5, barbetteZ: 22.5, z: 33, barrelZ: 28.7 },
    { kind: 'block', rect: [78.5, 78.9, -1.62, 1.55], z0: 28, z: 31.5, colour: 'upper' },
    // The deckhouse forward of the tower, 30 feet up (the profile), its outline as the plan draws it, with the single
    // 15 cm gun superfiring over A on it.
    { kind: 'block', id: 'fwdHouse', half: [[64.5, 0], [64.5, 2.2], [73.3, 2.4], [74.6, 2.45], [77.05, 1.3], [77.05, 0]], z0: 22, z: 30, colour: 'steel', receives: true },
    { kind: 'block', rect: [76.4, 76.95, -0.55, 0.55], z0: 30, z: 31, colour: 'upperLight' },
    { kind: 'turret', dir: 0, half: house(76.2, 73.4, 0.95), barbette: [74.8, 1.0], barrels: [0], muzzle: 79, z0: 30, barbetteZ: 30, z: 39.7, barrelZ: 37.3, offPlan: { plan: 'added', source: bGun, what: 'single 15 cm gun' } },
    // The tower: the octagonal level with its round tubs either side, the round tower rising from it to 74.5 feet,
    // the director on its top, the forward platform, the pole mast at its back. Outlines from the plan, heights from
    // the profile.
    { kind: 'block', id: 'octagon', half: [[66.65, 0], [66.65, 1.3], [68.6, 3.5], [70.3, 3.5], [72.26, 1.3], [72.26, 0]], z0: 30, z: 38.5, colour: 'steel', receives: true },
    { kind: 'tub', x: 69.3, y: 2.15, r: 0.8, z0: 38.5, z: 42, mirror: true },
    { kind: 'searchlight', x: 69.3, y: 2.15, r: 0.4, z: 43, mirror: true },
    { kind: 'block', id: 'tower', circle: [69.47, 0, 1.68], z0: 38.5, z: 74.5, colour: 'upper', receives: true },
    { kind: 'block', capsule: [71.2, 72.9, -0.8, 0.8], z0: 56, z: 64, colour: 'steel', receives: true },
    { kind: 'block', circle: [69.47, 0, 1.37], z0: 74.5, z: 80, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [67.9, 71.0, -0.3, 0.3], z0: 86, z: 89, colour: 'upperLight', offPlan: { plan: 'added', source: 'the sheet\'s own profile (S.0201, inv. 3238), which draws the rangefinder across the director\'s top, 87 to 89 feet up; the top view draws only the director\'s round top', what: 'rangefinder' } },
    { kind: 'mast', x: 66.85, y: 0, legs: [], z: 123, platform: 0.3, platformZ: 96 },
    // The funnel house, with the boat deck on it 30 feet up: its railed edge as the plan draws it, wider abaft the
    // funnel, the narrow house forward of it under the boats.
    { kind: 'block', id: 'funnelHouse', half: [[51.7, 0], [51.7, 1.4], [58.7, 1.4], [59.2, 0.95], [64.5, 0.95], [64.5, 0]], z0: 22, z: 30, colour: 'steel', receives: true },
    // The funnel (the plan's oval casing with its mouth inside), 67.5 feet up, and the light mast on its fore side
    // carrying the aircraft crane.
    { kind: 'funnel', oval: [55.42, 59.47, -1.0, 1.0], z: 67.5 },
    { kind: 'mast', x: 55.7, y: 0, legs: [], z: 105, platform: 0.25, platformZ: 79 },
    // Abaft the funnel: the searchlight on its round-ended platform and the two round vents.
    { kind: 'block', capsule: [53.8, 55.3, -0.75, 0.75], z0: 30, z: 32, colour: 'steel', receives: true },
    { kind: 'searchlight', x: 54.7, y: 0, r: 0.35, z: 34 },
    { kind: 'block', circle: [52.2, 0, 0.2], z0: 30, z: 33, colour: 'upperLight' },
    { kind: 'block', circle: [52.65, 0, 0.2], z0: 30, z: 33, colour: 'upperLight' },
    // The boats on the boat deck forward of the funnel, five abreast in two rows a side and one in the middle, as the
    // plan draws them (28-foot motor boats outboard, a 35-foot motor boat and a pinnace inboard, the dinghy amidships),
    // and the boat cranes abreast the funnel with their jibs stowed aft.
    { kind: 'block', capsule: [60.05, 65.2, -3.37, -2.47], z0: 31, z: 35, colour: 'boat' },
    { kind: 'block', capsule: [59.7, 65.0, -2.53, -1.05], z0: 31, z: 35.5, colour: 'boat' },
    { kind: 'block', capsule: [60.4, 63.9, -0.55, 0.55], z0: 30, z: 33.5, colour: 'boat' },
    { kind: 'block', capsule: [59.9, 65.8, 1.0, 2.2], z0: 31, z: 35.5, colour: 'boat' },
    { kind: 'block', capsule: [60.05, 65.2, 2.47, 3.37], z0: 31, z: 35, colour: 'boat' },
    { kind: 'block', rect: [57.75, 59.5, -2.4, -1.7], z0: 22, z: 25, colour: 'steel', mirror: true },
    { kind: 'jib', from: [57.3, -1.8], to: [53.3, -3.2], z: 45, width: 0.2 },
    { kind: 'jib', from: [57.3, 1.8], to: [53.3, 3.2], z: 45, width: 0.2 },
    // The two long spars stowed on the deck either side, from 53.6 to 65.3.
    { kind: 'block', rect: [53.6, 65.3, -3.5, -2.85], z0: 22, z: 23.5, colour: 'steel', mirror: true },
    // The two hatches or ventilator trunks forward of the catapult either side.
    { kind: 'block', rect: [47.8, 49.8, -2.9, -1.6], z0: 22, z: 25, colour: 'steel', mirror: true },
    // The catapult on the centre line from its turntable forward to the funnel house, 32.6 feet up (the profile), with
    // her two Fokker C.XI-W: one on the catapult, one on the deck by the funnel house as the plan places it.
    { kind: 'block', circle: [46.6, 0, 2.03], z0: 22, z: 23.5, colour: 'steel', receives: true },
    { kind: 'catapult', x0: 45, x1: 51.8, y: 0, width: 0.5, z: 32.6 },
    { kind: 'aircraft', spanM: 13, at: [[48.6, 0]], z: 36, offPlan: { plan: 'differs', source: asBuilt, drawn: 'the aircraft at 41 to 44, on the catapult\'s after end over the after house', what: 'Fokker C.XI-W' } },
    { kind: 'aircraft', spanM: 13, at: [[52.8, 0]], z: 33 },
    // The after house, its pointed after end as the plan draws it, 31.5 feet up as built (the as-built profile; the
    // design's is a little lower), carried forward to the catapult as built; on it the raised platform with the five
    // twin Bofors and their director.
    { kind: 'block', id: 'afterHouse', half: [[28.47, 0], [28.47, 0.79], [30.05, 2.95], [41.2, 2.9], [41.2, 0]], z0: 22, z: 31.5, colour: 'steel', receives: true },
    { kind: 'block', id: 'afterHouseFwd', rect: [41.2, 44.9, -2.9, 2.9], z0: 22, z: 31.5, colour: 'steel', receives: true, offPlan: { plan: 'differs', source: asBuilt, drawn: 'the house ending at 41.2, the catapult\'s track running on over the deck' } },
    { kind: 'block', id: 'aaPlatform', rect: [36.0, 44.9, -2.7, 2.7], z0: 31.5, z: 37.2, colour: 'steel', receives: true, offPlan: { plan: 'added', source: bofors, what: 'Bofors platform' } },
    bofors40(37.2, 0, 180),
    bofors40(39.1, 1.7, 90),
    bofors40(42.3, 1.7, 90),
    { kind: 'block', circle: [40.4, 0, 0.9], z0: 37.2, z: 54, colour: 'upper', offPlan: { plan: 'added', source: bofors, what: 'Hazemeyer director' } },
    // The forecastle's fittings: the bollards abreast A turret and forward, the two capstans with the cables running
    // forward to the hawse pipes, and the stoppers.
    { kind: 'dots', on: 'forecastle', at: [[80.15, -3.07], [80.65, -3.07], [80.15, 3.07], [80.65, 3.07], [89.0, -1.95], [89.6, -1.95], [89.0, 1.9], [89.6, 1.9]], r: 0.22 },
    { kind: 'block', circle: [86.75, -0.8, 0.42], z0: 22, z: 23.5, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'forecastle', points: [[87.1, -0.75], [95.2, -0.28]] },
    { kind: 'chain', on: 'forecastle', points: [[87.1, 0.75], [95.2, 0.28]] },
    { kind: 'chain', on: 'forecastle', points: [[87.1, -0.95], [90.4, -0.4]] },
    { kind: 'chain', on: 'forecastle', points: [[87.1, 0.95], [90.4, 0.4]] },
  ],
  leftOut: [
    { what: 'the two twin mounts of the design on round seats on the centre line, the after one with a director beside it, on the after house at 30.2 and 36.5', at: [28.5, 38.0, -1.5, 1.5], source: bofors },
    { what: 'the arc round A turret marking her training limits (60 and 90 degrees), a construction line', at: [77, 84, -3.6, 3.6], source: 'the plan itself: a drawn line, not a fitting' },
    { what: 'the boats swung out on davits at 20.7 to 23.9 (port) and 70 to 73 (both sides), the accommodation ladders and the booms drawn out over her side', at: [20, 74, -5.9, 5.9], source: 'the record draws what stands inside her hull; the plan draws them swung out, as they were in harbour' },
  ],
}
