import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * The Java class (Java and Sumatra), from the Navy's "Hr.Ms. Java en Sumatra, Algemeen plan (na verbouwing)", scale
 * 1:200: her top view and starboard profile after her refit of the 1930s, on one sheet ("No. 44", copied at the
 * Marine-Etablissement Soerabaja; undated): Nationaal Archief, Den Haag, Ministerie van Marine: Bouwtekeningen
 * (4.MST), inv. 3529, public domain (the user's decision, 11 December 2026; `art/plans/README.md`). The sheet is
 * photographed whole; the archive's 5,000-pixel copy draws her 4,009 pixels long, 25.8 to the metre.
 *
 * Her hull is the top view's outline measured station by station off its pixels, either side of its printed centre
 * line; the guns, the deckhouses, the bridge, the funnels, the searchlight tower, the boats and the deck fittings are
 * read off it over a grid of hundredths of her length, as simple shapes. Heights are read by hand off the sheet's
 * profile, at the same scale, above its waterline. Her ten 15 cm guns stand in open shields, each drawn as the plan
 * draws it, trained fore or aft.
 *
 * The sheet shows her after the refit (Java 1935-37), with her mainmast cut down to a searchlight tower and the anti-
 * aircraft platform aft, which is how she was until she was lost in the Java Sea on 27 February 1942. The builder's
 * 1:50 deck plans (inv. 3532-3534, Vlissingen, 1925) show her as completed, before the refit, and were not used for
 * the record. The plan, of both ships, draws six single-barrelled mounts round the after platform's director and one
 * on the round seat at the platform's after end: Sumatra's fit, whose refit of 1938 gave her six single 40 mm
 * (Navypedia; netherlandsnavy.nl), and her record (`sumatra.ts`) has them as drawn. Java had four twin 40 mm No. 3
 * (two from 1935, two more in 1938: Navypedia; netherlandsnavy.nl, "4 x 2"; Kevin Denlay's survey of her wreck, on
 * netherlandsnavy.nl, finds "four of these weapons situated in a cluster" at the after station), so this record draws
 * four twin mounts on the platform, at its corners where the plan has mounts, `offPlan`; their exact seats are
 * estimated, and the plan's middle pair and its round seat's mount are left out.
 *
 * So this is a first tracing ("Tracing tiers", tier 2): her hull is measured off the plan, but the bridge's levels,
 * the funnels and the mounts are simple shapes read over the grid, and the small deck fittings are not drawn. The
 * sheet doesn't label her decks' finish, so her main decks are planked and the levels above them steel.
 */

/** A shield open at the back, square at the front, for a single gun on the centre line. */
function shield(face: number, back: number, half: number): Point[] {
  const d = back > face ? 1 : -1
  const pts: Point[] = [[face, 0], [face, half], [back, half], [back, 0]]
  return d === 1 ? pts : pts.reverse()
}

/** A single 15 cm gun in its shield abreast, trained fore (0) or aft (180), at the plan's station; mirrored to port. */
function sideGun(x0: number, x1: number, dir: 0 | 180, length: number): Part {
  const face = dir === 0 ? x1 : x0
  return { kind: 'mount', rect: [x0, x1, 3.25, 4.5], dir, barrels: [[face, 3.85]], length, z: 26, mirror: true }
}

/** A 40 mm mount on the after platform, as the plan draws them. */
function aa(x: number, y: number, dir: 0 | 180): Part {
  return { kind: 'mount', rect: [x - 0.35, x + 0.35, y - 0.3, y + 0.3], dir, barrels: [[dir === 0 ? x + 0.35 : x - 0.35, y]], length: 0.8, z: 32, mirror: y !== 0 }
}

/** The seven single-barrelled mounts on the after platform as the plan draws them: Sumatra's (`sumatra.ts`). */
export const PLAN_AA: readonly Part[] = [aa(25.15, 0, 0), aa(25.8, 1.6, 180), aa(28.8, 1.6, 180), aa(31.84, 1.6, 180)]

const TWINS = 'her written record: four twin 40 mm Bofors No. 3 (Navypedia, two in 1935 and two in 1938; netherlandsnavy.nl, "8 x 40 mm Bofors No. 3 (4 x 2)"), "four of these weapons situated in a cluster" at the after station (Kevin Denlay\'s survey of her wreck, netherlandsnavy.nl); drawn at the platform\'s corners where the plan, drawing Sumatra\'s single mounts, has mounts, their exact seats estimated'

/** A twin 40 mm Bofors No. 3 on the after platform, trained aft, at x on the starboard side, mirrored to port. */
function twinAA(x: number): Part {
  return { kind: 'mount', offPlan: { plan: 'differs', source: TWINS, drawn: 'a single-barrelled mount', what: 'twin 40 mm Bofors' }, rect: [x - 0.45, x + 0.45, 1.15, 2.05], dir: 180, barrels: [[x - 0.45, 1.4], [x - 0.45, 1.8]], length: 0.8, z: 32, mirror: true }
}

export const java: ShipRecord = {
  name: 'Java class',
  asOf: 'Java after her refit of 1937-38, as in 1941-42',
  planLengthFt: 509.5,
  hull: [
    [0, 0.3], [0.5, 1.0], [1, 1.38], [2, 1.82], [3, 2.08], [4, 2.3], [6, 2.7], [8, 3.05], [10, 3.35], [12, 3.62], [14, 3.85], [16, 4.0], [18, 4.12], [20, 4.23],
    [22, 4.36], [26, 4.57], [30, 4.75], [34, 4.87], [38, 4.92], [54, 4.92], [62, 4.85], [66, 4.75], [70, 4.62], [74, 4.5], [78, 4.35], [82, 4.13], [86, 3.8],
    [88, 3.59], [90, 3.33], [92, 3.01], [94, 2.61], [96, 2.06], [97, 1.7], [98, 1.26], [99, 0.73], [99.5, 0.41], [100, 0],
  ],
  hullZ: 12.5,
  parts: [
    // The quarterdeck, 12.5 feet up (the profile), and the upper deck forward of its V-shaped break (17 on the centre
    // line, her sides at 20), 19.5 feet up amidships, rising to 30 at the stem. Both planked.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 10, z: 12.5, hull: { from: 0, to: 21, inset: 0.1 } },
    {
      kind: 'deck',
      id: 'upper',
      surface: 'planking',
      z0: 12.5,
      z: 20,
      half: [[17.0, 0], [17.0, 1.45], [20.0, 4.13], [22, 4.26], [26, 4.47], [30, 4.65], [34, 4.77], [38, 4.82], [54, 4.82], [62, 4.75], [66, 4.65], [70, 4.52], [74, 4.4], [78, 4.25], [82, 4.03], [86, 3.7], [88, 3.49], [90, 3.23], [92, 2.91], [94, 2.51], [96, 1.96], [97, 1.6], [98, 1.16], [99, 0.63], [99.6, 0]],
    },
    // The quarterdeck's capstan and bollards.
    { kind: 'block', circle: [7.4, 0.45, 0.45], z0: 12.5, z: 14, colour: 'upperLight' },
    { kind: 'dots', on: 'quarterdeck', at: [[9.2, -1.6], [9.7, -1.6], [10.4, 1.0], [10.9, 1.0]], r: 0.18 },
    // The main battery: ten single 15 cm guns in open shields. 10 on the quarterdeck and 9 on the upper deck, trained
    // aft; 7 and 8, 5 and 6 abreast, trained aft; 3 and 4 abreast the bridge, trained forward; 2 on the forward
    // deckhouse, firing over 1 on the forecastle. Each shield and barrel as the plan draws them, heights from the profile.
    { kind: 'turret', dir: 180, half: shield(15.0, 16.9, 0.67), barbette: [15.9, 0.7], barrels: [0], muzzle: 12.0, z0: 12.5, barbetteZ: 12.5, z: 19, barrelZ: 15.6 },
    { kind: 'turret', dir: 180, half: shield(22.3, 23.86, 0.71), barbette: [23.0, 0.7], barrels: [0], muzzle: 19.37, z0: 19.5, barbetteZ: 19.5, z: 26.9, barrelZ: 23.5 },
    sideGun(33.9, 34.9, 180, 3.55),
    sideGun(50.9, 52.25, 180, 3.3),
    sideGun(64.1, 65.6, 0, 2.95),
    { kind: 'turret', dir: 0, half: shield(79.0, 77.6, 0.7), barbette: [78.3, 0.7], barrels: [0], muzzle: 82.2, z0: 35, barbetteZ: 35, z: 41.5, barrelZ: 38.5 },
    { kind: 'turret', dir: 0, half: shield(86.6, 85.0, 0.7), barbette: [85.8, 0.7], barrels: [0], muzzle: 89.6, z0: 25, barbetteZ: 25, z: 32.7, barrelZ: 29.6 },
    // The skylight and ventilators on the quarterdeck and abaft the after platform.
    { kind: 'block', rect: [17.8, 19.0, -0.75, 0.75], z0: 12.5, z: 14.5, colour: 'steel' },
    { kind: 'block', rect: [20.9, 21.7, -0.6, 0.6], z0: 19.5, z: 21.5, colour: 'steel' },
    // The after anti-aircraft platform, 28.5 feet up, its chamfered outline as the plan draws it, with the round seat
    // before it; on it the mounts round their director.
    { kind: 'block', id: 'aaPlatform', half: [[25.1, 0], [25.1, 1.4], [26.6, 2.77], [31.3, 2.77], [32.5, 1.65], [32.5, 0]], z0: 19.5, z: 28.5, colour: 'steel', receives: true },
    { kind: 'block', capsule: [24.5, 25.8, -0.85, 0.85], z0: 19.5, z: 28.5, colour: 'steel', receives: true },
    { kind: 'block', rect: [26.35, 27.4, -0.55, 0.55], z0: 28.5, z: 34, colour: 'upper' },
    { kind: 'block', circle: [26.9, 0, 0.42], z0: 34, z: 40.7, colour: 'upperLight' },
    twinAA(26.0),
    twinAA(31.6),
    // The houses on the centre line amidships, with their skylights, from the after platform to the searchlight tower.
    { kind: 'block', rect: [34.7, 35.8, -0.95, 0.95], z0: 19.5, z: 26, colour: 'steel', receives: true },
    { kind: 'block', rect: [35.8, 37.4, -0.9, 0.9], z0: 19.5, z: 22, colour: 'steel' },
    { kind: 'block', rect: [38.0, 40.6, -0.9, 0.9], z0: 19.5, z: 26, colour: 'steel', receives: true },
    { kind: 'block', rect: [41.3, 43.0, -0.9, 0.9], z0: 19.5, z: 22, colour: 'steel' },
    { kind: 'block', rect: [43.0, 44.0, -0.9, 0.9], z0: 19.5, z: 26, colour: 'steel', receives: true },
    // Her four boats amidships, two a side.
    { kind: 'block', capsule: [37.3, 43.2, -4.0, -2.85], z0: 21, z: 27, colour: 'boat' },
    { kind: 'block', capsule: [36.0, 42.5, -2.75, -1.05], z0: 21, z: 27.5, colour: 'boat' },
    { kind: 'block', capsule: [35.6, 42.3, 1.17, 2.77], z0: 21, z: 27.5, colour: 'boat' },
    { kind: 'block', capsule: [36.7, 43.3, 3.5, 4.6], z0: 21, z: 27, colour: 'boat' },
    // The searchlight tower that took the mainmast's place: its column, its two round platforms side by side 47 feet
    // up with their searchlights, the pole above, and the crane's jib stowed aft over the boats.
    { kind: 'block', circle: [45.35, 0, 0.45], z0: 19.5, z: 47, colour: 'upper' },
    { kind: 'tub', x: 45.3, y: 0.88, r: 0.92, z0: 44, z: 47, mirror: true },
    { kind: 'searchlight', x: 45.3, y: 0.88, r: 0.45, z: 50, mirror: true },
    { kind: 'mast', x: 45.37, y: 0, legs: [], z: 87, platform: 0.3, platformZ: 68 },
    { kind: 'jib', from: [45.2, 0.1], to: [38.8, 2.05], z: 60, width: 0.2 },
    // The after funnel, with the louvred casings before and abaft it, and the searchlight platform on its fore side.
    { kind: 'block', rect: [48.0, 49.8, -1.15, 1.15], z0: 19.5, z: 32, colour: 'upper' },
    { kind: 'funnel', oval: [49.8, 54.37, -1.47, 1.47], z: 66.6 },
    { kind: 'block', rect: [54.37, 56.0, -1.5, 1.5], z0: 19.5, z: 32, colour: 'upper' },
    // Her two Fokker C.XI-W side by side on the deck between the funnels, their wings overlapping on the plan.
    { kind: 'aircraft', spanM: 13, at: [[58.2, -3.6], [58.2, 3.6]], z: 24 },
    // The forward funnel, and the platform round it, 56 feet up, with its machine guns, three a side.
    { kind: 'funnel', oval: [62.5, 67.4, -1.3, 1.3], z: 66.6 },
    { kind: 'block', id: 'mgPlatform', half: [[61.4, 0], [61.4, 4.0], [62.0, 4.55], [62.6, 4.3], [67.0, 2.2], [67.0, 0]], z0: 52, z: 56, colour: 'steel', receives: true },
    { kind: 'mount', rect: [61.8, 62.2, 4.2, 4.6], dir: 90, barrels: [[62.0, 4.6]], length: 0.6, z: 58, mirror: true },
    { kind: 'mount', rect: [63.4, 63.8, 3.25, 3.65], dir: 90, barrels: [[63.6, 3.65]], length: 0.6, z: 58, mirror: true },
    { kind: 'mount', rect: [65.0, 65.4, 2.3, 2.7], dir: 90, barrels: [[65.2, 2.7]], length: 0.6, z: 58, mirror: true },
    // The bridge: the house and bridge deck, 44 feet up, its wings out to her sides at 73.3 to 74, the upper bridge
    // 55 feet up, the round director with its rangefinder, and the foremast's column with its control top.
    { kind: 'block', id: 'bridge', half: [[66.6, 0], [66.6, 2.4], [71.0, 2.4], [73.3, 4.4], [74.0, 4.4], [74.0, 2.77], [75.36, 2.77], [76.48, 1.71], [76.48, 0]], z0: 19.5, z: 44, colour: 'steel', receives: true },
    { kind: 'block', id: 'upperBridge', rect: [66.8, 71.5, -1.6, 1.6], z0: 44, z: 55, colour: 'steel', receives: true },
    { kind: 'block', circle: [73.64, 0, 1.31], z0: 44, z: 48, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [72.8, 73.05, -1.35, 1.35], z0: 48, z: 49.5, colour: 'upperLight' },
    { kind: 'block', circle: [69.6, 0, 0.6], z0: 55, z: 86, colour: 'upper' },
    { kind: 'block', oval: [68.6, 71.2, -0.95, 0.95], z0: 86, z: 91.5, colour: 'upperLight', receives: true },
    { kind: 'mast', x: 69.4, y: 0, legs: [], z: 102, platform: 0.2, platformZ: 95 },
    // The forward deckhouse, 35 feet up, its rounded fore end as the plan draws it.
    { kind: 'block', id: 'fwdHouse', half: [[75.3, 0], [75.3, 2.52], [83.3, 2.52], [84.0, 1.8], [84.0, 0]], z0: 19.5, z: 35, colour: 'steel', receives: true },
    // The forecastle's capstans, the cables to the hawse pipes, and the bollards.
    { kind: 'block', rect: [88.2, 89.4, 0.45, 1.55], z0: 25, z: 26, colour: 'steel', mirror: true },
    { kind: 'block', circle: [88.8, 1.0, 0.45], z0: 26, z: 27.5, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'upper', points: [[89.4, -0.95], [96.6, -0.42]] },
    { kind: 'chain', on: 'upper', points: [[89.4, 0.95], [96.6, 0.42]] },
    { kind: 'dots', on: 'upper', at: [[85.85, -3.3], [86.3, -3.3], [85.85, 3.3], [86.3, 3.3], [91.0, -2.2], [91.5, -2.2], [91.0, 2.2], [91.5, 2.2]], r: 0.18 },
  ],
  leftOut: [
    { what: 'a single-barrelled mount on the round seat at the after platform\'s after end, and one each side amidships on the platform (Sumatra\'s six single 40 mm and her seventh mount)', at: [24.7, 29.3, -2, 2], source: TWINS },
    { what: 'the boats on davits swung out over her sides (at 13 to 16, 47 to 53) and the accommodation ladders', at: [12, 56, -6.6, 6.6], source: 'the record draws what stands inside her hull; the plan draws them swung out, as in harbour' },
    { what: 'the lines drawn out over her sides to 6.4 from 59 to 68, from the bridge wings aft (the sweep of booms or awning stanchions, not identified in the profile)', at: [59, 68, -6.5, 6.5], source: 'the sheet\'s profile, which draws nothing standing there' },
  ],
}
