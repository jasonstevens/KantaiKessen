import type { OffPlan, Part, Point, ShipRecord } from '../record.ts'

/**
 * Hood as she stood in May 1941, her last fit, from the plan of her shelter, forecastle and upper decks in M. W.
 * Burgess, Warships To-day (1936), fig. 28, a line drawing on Wikimedia Commons (public domain in the UK), and
 * Emoscopes' (Andrew Arthur's) profile of her in 1921 (Wikimedia Commons, CC BY 2.5) for her heights
 * (`art/plans/README.md`). The plan was straightened so her centre line is level and used at its full size, 4.96
 * pixels to the foot; every outline and station here is measured off its lines over a grid of hundredths of her
 * length, and every height off the profile, enlarged twofold and cut at the foot of her boot-topping (5.03 pixels to
 * the foot). The plan draws her as completed: her twelve 5.5-inch guns, her single 4-inch high-angle guns, and none
 * of the light guns and directors of her refits of 1929 to 1941.
 *
 * Her fit of May 1941 is drawn on it, each part marked `offPlan`, and the 5.5-inch and single 4-inch guns landed by
 * then are listed in `leftOut`. Amidships it is placed from the Admiralty's own plan of her shelter deck as altered to
 * June 1940 (`PLAN_1940`), read off photographs of parts of it: the shelter deck out to her sides from the mainmast to
 * the bridge, the forward twin 4-inch mountings P1, S1, P2 and S2, the pom-poms of 1931 between the funnels, the four
 * UP projectors on the shelter deck and the boats between the mainmast and the after funnel; each to about half a
 * hundredth of her length, its stations counted off the plan's frame numbers. The UP projector on B turret is placed
 * from photographs of her in 1941. The after twin 4-inch mountings (P3, S3 and "Number 4"), the third pom-pom and the
 * four quadruple 0.5-inch guns are placed only by the deck and the part of the ship her written record gives (the
 * H.M.S. Hood Association's pages), no plan or photograph found showing them, so their stations are estimated and
 * marked so. Her bridge and spotting top are drawn as the profile of 1921 has them, not as rebuilt in the 1930s, no
 * plan or overhead photograph of the rebuilt bridge being found. The Oerlikons her class's data gives her (in the
 * what-if that keeps her, after the Denmark Strait) are left out, as she had none in May 1941.
 */

const BURGESS = 'M. W. Burgess, Warships To-day (1936), fig. 28'
const HOOD_SECONDARY = 'H.M.S. Hood Association, "Secondary/Dual Purpose Guns" (hmshood.org.uk/ship/secondary.htm, read 12 December 2026)'
const HOOD_AA = 'H.M.S. Hood Association, "Anti-Aircraft Armament" (hmshood.org.uk/ship/aaa.htm, read 12 December 2026)'
const HOOD_RADAR = 'H.M.S. Hood Association, "Type 284 Gunnery Radar" (hmshood.org.uk/ship/radar.htm, read 12 December 2026)'
/**
 * The Admiralty's plan of her shelter deck (John Brown and Company for the Admiralty, 1:96, its shelter deck altered
 * to June 1940; probably the National Maritime Museum's NPB3896, the sheet it lists with the conning tower platform), as
 * photographed by E. Foeth in "Boats & Launches of HMS Hood, 1941", On the Slipway (ontheslipway.com, 2022, figures
 * ShipsBoats_02 to _04; read 13 December 2026). A Crown artistic work of 1924-40: under the Copyright, Designs and
 * Patents Act 1988, schedule 1, paragraph 41(2)(b), its Crown copyright ran 50 years from its making (Copyright Act
 * 1956, section 39), published or not, so it ended in 1990 and the plan is in the public domain in the UK. The
 * photographs are not traced; stations are read off them against the plan's frame numbers (2 feet apart, frame 204 at
 * x 49.8) and checked against the funnels and the round platforms between them, which fall where this record's do.
 */
const PLAN_1940 = 'the Admiralty plan of her shelter deck as altered to June 1940 (probably National Maritime Museum NPB3896), read off E. Foeth\'s photographs of it in "Boats & Launches of HMS Hood, 1941", On the Slipway (2022)'
const ENQUIRY = 'evidence of A.B. R. E. Tilburn to the Board of Enquiry, 1941 (TNA ADM 116/4351, pp. 356-380, transcribed at hmshood.org.uk/reference/official/adm116/adm116-4351_Hood.htm, read 13 December 2026): "just before the port forward U.P. mounting", "the midship U.P."'

/** A part added to the plan from her written record, at a station estimated within what the record says. */
function estimated(what: string, source: string): OffPlan {
  return { plan: 'added', what, source: `${source}; its station estimated, no source found giving it` }
}

/** A part added to the plan of 1920 where the plan of 1940 places it. */
function placed(what: string, more?: string): OffPlan {
  return { plan: 'added', what, source: more ? `${PLAN_1940}; ${more}` : PLAN_1940 }
}

/**
 * One of her 15-inch twin turrets as the plan draws them all: a long house with a flat face and chamfered corners,
 * its sides nearly straight and its back tapering behind the barbette; from its face `face` to its back `back`.
 */
function turretHalf(face: number, back: number): Point[] {
  const dir = back > face ? 1 : -1
  const length = Math.abs(back - face)
  const steps: Point[] = [[0, 0], [0, 0.95], [0.3, 1.3], [1.0, 1.52], [2.6, 1.52], [length - 0.5, 1.42], [length - 0.12, 0.9], [length, 0.45], [length, 0]]
  return steps.map(([dx, y]): Point => [Math.round((face + dir * dx) * 100) / 100, y])
}

/** The 30-foot rangefinder across the back of a turret, its hoods out either side of the house. */
function rangefinder(x0: number, x1: number, z: number): Part {
  return { kind: 'block', rect: [x0, x1, -2.0, 2.0], z0: z - 3, z, colour: 'upper' }
}

/** One of her twin 4-inch Mark XIX mountings in its splinter shield, trained `dir`. */
function fourInch(x: number, y: number, dir: 0 | 180, z0: number, mirror: boolean, offPlan: OffPlan, r = 0.95): Part[] {
  const face = dir === 0 ? x + 0.5 : x - 0.5
  return [
    { kind: 'tub', x, y, r, z0, z: z0 + 3, mirror, offPlan },
    { kind: 'mount', rect: [x - 0.5, x + 0.5, y - 0.45, y + 0.45], dir, barrels: [[face, y - 0.18], [face, y + 0.18]], length: 2.0, z: z0 + 6, mirror, offPlan },
  ]
}

/** An eight-barrelled pom-pom in its tub, trained `dir`. */
function pomPom(x: number, y: number, dir: 0 | 180, z0: number, mirror: boolean, offPlan: OffPlan, r = 1.0): Part[] {
  const face = dir === 0 ? x + 0.45 : x - 0.45
  return [
    { kind: 'tub', x, y, r, z0, z: z0 + 3, mirror, offPlan },
    { kind: 'mount', rect: [x - 0.45, x + 0.45, y - 0.6, y + 0.6], dir, barrels: [-0.45, -0.15, 0.15, 0.45].map((d): Point => [face, y + d]), length: 0.55, z: z0 + 5, mirror, offPlan },
  ]
}

/** A boat in her crutches, as the plan draws them: from x to x, from y to y. */
function boat(x0: number, x1: number, y0: number, y1: number, offPlan?: OffPlan): Part {
  return { kind: 'block', oval: [x0, x1, y0, y1], z0: 33, z: 38, colour: 'boat', offPlan }
}

/** A UP (unrotated projectile) projector of 1940 in its round splinter shield, its box of twenty tubes inside. */
function upProjector(x: number, y: number, z0: number, mirror: boolean, offPlan: OffPlan): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.62, z0, z: z0 + 3.5, mirror, offPlan },
    { kind: 'block', rect: [x - 0.3, x + 0.3, y - 0.25, y + 0.25], z0, z: z0 + 5, colour: 'upperLight', mirror, offPlan },
  ]
}

export const hood: ShipRecord = {
  name: 'Hood',
  asOf: 'May 1941',
  planLengthFt: 860.6,
  // The plan's outline, the edge of her decks: the tracer's outline, the mean of her two sides. It steps out at 34,
  // where the shelter deck's sides stand a little outboard of the forecastle's.
  hull: [
    [0, 0], [0.25, 0.2], [0.5, 0.47], [1.25, 0.88], [2, 1.2], [3, 1.56], [4, 1.86], [5.25, 2.17], [6.75, 2.48], [9.75, 3.03], [12, 3.4], [14.75, 3.78],
    [18, 4.16], [25, 4.78], [25.75, 4.8], [30, 5.09], [33.5, 5.26], [34, 5.38], [34.25, 5.5], [34.5, 5.53], [37.25, 5.64], [40.25, 5.69], [45.75, 5.69],
    [46.25, 5.72], [50.75, 5.67], [54.5, 5.55], [57.5, 5.48], [62.5, 5.21], [69, 4.78], [70.5, 4.64], [71.5, 4.57], [76.25, 4.2], [77.75, 4.07],
    [81.25, 3.76], [83, 3.57], [85, 3.26], [89, 2.63], [92.25, 2.01], [94.5, 1.55], [96, 1.22], [97.75, 0.8], [98.25, 0.6], [99.25, 0.3], [99.75, 0.17],
    [100, 0],
  ],
  // Her side at the quarterdeck, 16 feet up in the profile.
  hullZ: 16,
  parts: [
    // The upper deck aft, her low quarterdeck, from the stern to where the shelter deck's sides meet hers at 34:
    // 18 feet up at the stern, 16 by the turrets.
    { kind: 'deck', id: 'quarterdeck', surface: 'planking', z0: 14, z: 16.5, hull: { from: 0, to: 34, inset: 0.05 } },
    // The forecastle deck, from the shelter deck's end to the stem, 23 feet up abreast the bridge and rising to 30 at
    // the stem; it is open to the sky only outboard of the shelter deck amidships and forward of the bridge.
    { kind: 'deck', id: 'forecastle', surface: 'planking', z0: 16, z: 24, hull: { from: 33.5, to: 100, inset: 0.05 } },
    // Y and X turrets, trained aft, X superfiring with its barrels over Y's roof. Heights from the profile: Y's house
    // from 19 to 28 feet, its barrels 23; X's from 29 to 38.6, its barrels 33.5.
    { kind: 'turret', dir: 180, half: turretHalf(14.5, 18.45), barbette: [15.8, 1.81], barrels: [-0.5, 0.5], muzzle: 10.25, z0: 16.5, barbetteZ: 19.1, z: 28.3, barrelZ: 23.2, barrelWidth: 0.3 },
    rangefinder(17.5, 18.0, 30),
    { kind: 'turret', dir: 180, half: turretHalf(20.74, 24.97), barbette: [21.93, 1.81], barrels: [-0.5, 0.5], muzzle: 16.35, z0: 16.5, barbetteZ: 29.1, z: 38.6, barrelZ: 33.4, barrelWidth: 0.3 },
    rangefinder(23.5, 24.1, 40),
    // The shelter deck: pointed aft at 25.3, out to her sides at 34, and full breadth from there to the bridge,
    // narrowing into it; 35 feet up aft and 33 amidships. The plan of 1920 cuts it back to 3.75 either side of the
    // centre line abreast the boats, where the 5.5-inch guns stood on the forecastle deck outboard of it; it was
    // widened over them in 1938, and the plan of 1940 draws it out to her sides there, the UP projectors at its edge.
    {
      kind: 'block',
      id: 'shelter',
      half: [[25.3, 0], [25.3, 0.6], [33.8, 5.3], [34.0, 5.5], [39.3, 5.55], [46.25, 5.6], [54.3, 5.5], [59.3, 5.4], [61.2, 3.2], [61.2, 0]],
      z0: 24,
      z: 34,
      colour: 'steel',
      receives: true,
      offPlan: { plan: 'differs', what: 'the shelter deck abreast the boats', drawn: 'cut back to 3.75 either side of the centre line from 40 to 53.3', source: `${PLAN_1940}, which draws it out to her sides there; E. Foeth, "Shelterdeck, part III", On the Slipway (2022): "widened in 1938"` },
    },
    // The twin 4-inch mounting at the very end of the shelter deck on the centre line ("Number 4"), where the plan
    // draws her two single 4-inch high-angle guns, trained aft.
    ...fourInch(26.9, 0, 180, 34, false, { plan: 'added', what: 'the twin 4-inch mounting "Number 4"', source: `${HOOD_SECONDARY}: "one at the very end of the Shelter Deck on the centreline"; drawn where the plan of 1920 draws the single guns there` }),
    // The third pom-pom on its bandstand on the rear shelter deck, forward of it.
    { kind: 'block', circle: [28.9, 0, 1.1], z0: 34, z: 37, colour: 'steel', offPlan: estimated("the third pom-pom's bandstand on the rear shelter deck", HOOD_AA) },
    ...pomPom(28.9, 0, 180, 37, false, estimated('the third pom-pom, on the rear shelter deck', HOOD_AA)),
    // The torpedo control tower, an oval with the revolving hood of its 15-foot rangefinder across it, 45 feet up.
    { kind: 'block', oval: [29.85, 31.55, -0.6, 0.6], z0: 34, z: 44.6, colour: 'upper', receives: true },
    { kind: 'block', rect: [30.9, 31.2, -1.0, 1.0], z0: 42, z: 45.8, colour: 'upperLight' },
    // The after superstructure, rounded and pointed aft, its house 43 feet up; on it the tower that carried her
    // after high-angle rangefinder (as built) and the 36-inch searchlights on top, 63 to 67 feet.
    { kind: 'block', id: 'afterHouse', half: [[32.9, 0], [32.9, 0.5], [33.5, 0.9], [36.1, 1.45], [36.6, 1.1], [36.6, 0]], z0: 34, z: 42.6, colour: 'upper', receives: true },
    { kind: 'block', rect: [34.4, 36.5, -1.0, 1.0], z0: 42.6, z: 63, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 35.0, y: 0.55, r: 0.35, z: 66, mirror: true },
    // Her after high-angle director (HACS Mark III*) atop the after superstructure, on the searchlight platform where
    // a Mark I stood from 1931.
    { kind: 'block', circle: [35.9, 0, 0.55], z0: 63, z: 67, colour: 'upperLight', offPlan: { plan: 'added', what: 'the high-angle director atop the after superstructure', source: `${HOOD_SECONDARY}: "one atop After Superstructure"; Wikipedia, "HMS Hood", after A. Raven and J. Roberts, British Battleships of World War Two (1976), pp. 189-195: a Mark I on the rear searchlight platform in 1929-31, replaced by a Mark III in 1939` } },
    // Two of her four quadruple 0.5-inch guns, abreast the after superstructure.
    { kind: 'gun', x: 34.6, y: 2.3, r: 0.3, dir: 180, length: 0.45, z: 36, mirror: true, offPlan: estimated('quadruple 0.5-inch guns M3 and M4, abreast the rear superstructure', HOOD_AA) },
    // The twin 4-inch mountings P3 and S3, where the plan draws her single 4-inch high-angle guns either side of the
    // shelter deck aft.
    ...fourInch(36.8, 4.15, 0, 34, true, estimated('the twin 4-inch mountings P3 and S3 on the shelter deck', HOOD_SECONDARY), 1.0),
    // The mainmast, a tripod, its legs aft; its starfish 96 feet up. Her topmast was struck by May 1941, the Type 279M
    // air warning aerial standing on the mast's head.
    {
      kind: 'mast',
      x: 39.1,
      y: 0,
      legs: [[37.5, -1.35], [37.5, 1.35]],
      z: 108,
      platform: 1.3,
      platformZ: 96,
      offPlan: { plan: 'differs', what: "the mainmast's head", drawn: 'her topmast to 141 feet', source: `${HOOD_RADAR}: the Type 279M aerial "located high above her main mast"; the photograph of her from a Walrus of Prince of Wales on 24 May 1941 (Wikimedia Commons, public domain), which shows the mast with no topmast; its height estimated` },
    },
    { kind: 'block', rect: [38.6, 39.6, -1.2, 1.2], z0: 108, z: 110, colour: 'upperLight', offPlan: estimated('the Type 279M air warning aerial on the mainmast head', HOOD_RADAR) },
    // The main derrick, lowered forward over the boats from the mainmast's foot.
    { kind: 'jib', from: [39.4, 0], to: [46.3, 0], z: 42, width: 0.2 },
    // The twin 4-inch mountings P2 and S2 just forward of the mainmast, in their round screens, frame 245.
    ...fourInch(40.4, 3.85, 0, 34, true, placed('the twin 4-inch mountings P2 and S2'), 1.0),
    // The UP projectors amidships ("the midship U.P."), in round shields at the shelter deck's edge, frame 237.
    ...upProjector(44.3, 5.05, 34, true, placed('the UP projectors amidships', ENQUIRY)),
    // The twin 4-inch mountings P1 and S1 abreast the after end of the after funnel, frame 204.
    ...fourInch(49.8, 4.5, 0, 34, true, placed('the twin 4-inch mountings P1 and S1'), 1.0),
    // Her boats on the shelter deck as the plan of 1940 stows them: four abreast between the mainmast and the after
    // funnel (to port the 50-foot steam pinnace outboard and the 45-foot motor launch, to starboard the 42-foot motor
    // launch and outboard the 35-foot motor boat that replaced the second steam pinnace in her refit of early 1941),
    // the admiral's barge and the 32-foot cutter (the gig on it) either side of the mainmast, a dinghy outboard of the
    // starboard boats and a 25-foot fast motor boat outboard abreast the after funnel to port.
    boat(41.9, 47.5, -3.75, -2.55, placed("the 50-foot steam pinnace's stowage, to port")),
    boat(41.6, 47.3, -1.8, -0.6, placed("the 45-foot motor launch's stowage")),
    boat(42.6, 47.5, 0.4, 1.6, placed("the 42-foot motor launch's stowage")),
    boat(43.4, 47.5, 2.0, 3.05, placed('the 35-foot motor boat, in the place the plan gives the starboard steam pinnace', 'P. Bucket, report of 6 March 1941, in B. Taylor, The Battlecruiser HMS Hood (2008), p. 210: "The second picket boat has been replaced by a 35-foot motor-boat"')),
    boat(37.0, 41.1, -2.9, -1.95, placed("the admiral's barge's stowage, abreast the mainmast")),
    boat(37.4, 41.1, 1.7, 2.7, placed("the 32-foot cutter's stowage, abreast the mainmast")),
    boat(44.7, 46.6, 3.95, 4.6, placed("a 16-foot dinghy's stowage")),
    boat(51.1, 53.6, -4.6, -3.85, placed('the 25-foot fast motor boat abreast the after funnel')),
    // The battery room house on the centre line and the disinfector house at the after funnel's foot.
    { kind: 'block', rect: [41.95, 43.6, -0.5, 0.5], z0: 34, z: 41, colour: 'upper', receives: true },
    { kind: 'block', rect: [48.8, 49.85, -0.8, 0.85], z0: 34, z: 41, colour: 'upper', receives: true },
    // The after funnel on its casing, its cap 81 feet up.
    { kind: 'block', rect: [49.85, 53.4, -1.32, 1.32], z0: 34, z: 42, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [50.15, 53.2, -1.05, 1.05], z: 81.2, grating: true },
    // The searchlight tower between the funnels, its sides out to the two round platforms of the 15-foot
    // rangefinders, 45 feet up; the tower over it to 59, and its four 36-inch searchlights on top.
    { kind: 'block', half: [[53.8, 0], [53.8, 1.7], [54.3, 2.4], [55.95, 2.4], [55.95, 0]], z0: 34, z: 45.4, colour: 'upper', receives: true },
    { kind: 'block', circle: [55.5, 2.12, 0.45], z0: 45.4, z: 47, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [54.0, 55.9, -1.0, 1.0], z0: 45.4, z: 59, colour: 'upper', receives: true },
    ...([[54.3, 0.65], [55.6, 0.65]] as const).map(([x, y]): Part => ({ kind: 'searchlight', x, y, r: 0.3, z: 62, mirror: true })),
    // The 27-foot whaler and the galley, abreast the searchlight tower.
    boat(54.0, 56.8, -3.3, -2.6),
    boat(53.5, 57.2, 2.8, 3.45),
    // The two pom-poms of 1931 (Pom-pom 1 to starboard, 2 to port) in their round screens on the shelter deck between
    // the funnels, frame 179, the 32-foot life cutters swung out on their davits below them.
    ...pomPom(55.6, 4.55, 0, 34, true, placed('the pom-poms fitted in 1931, between the funnels'), 1.05),
    // The forward UP projectors in round shields abreast the forward funnel ("the port forward U.P. mounting"),
    // frame 165.
    ...upProjector(58.8, 3.95, 34, true, placed('the forward UP projectors, abreast the forward funnel', ENQUIRY)),
    // The forward funnel on its casing, as large as the after one.
    { kind: 'block', rect: [57.3, 61.0, -1.32, 1.32], z0: 34, z: 42, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [57.6, 60.7, -1.05, 1.05], z: 81.2, grating: true },
    // The bridge, level by level as the profile of 1921 draws it: its broad foot narrowing forward to the conning
    // tower, 45 feet up; the level over it to 50.5; the house to 57; the admiral's bridge to 63; the compass
    // platform to 71.
    { kind: 'block', id: 'bridge1', half: [[61.2, 0], [61.2, 3.1], [62.0, 3.05], [65.8, 2.5], [68.1, 1.9], [68.1, 0]], z0: 24, z: 45, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[61.2, 0], [61.2, 2.15], [61.9, 2.35], [64.8, 1.75], [66.4, 0.6], [66.6, 0]], z0: 45, z: 50.5, colour: 'steel', receives: true },
    { kind: 'block', half: [[61.4, 0], [61.4, 1.8], [64.5, 1.5], [64.5, 0]], z0: 50.5, z: 57, colour: 'upper', receives: true },
    { kind: 'block', half: [[61.2, 0], [61.2, 1.95], [65.0, 1.6], [65.0, 0]], z0: 57, z: 63, colour: 'upper', receives: true },
    { kind: 'block', half: [[61.0, 0], [61.0, 1.6], [64.8, 1.3], [64.8, 0]], z0: 63, z: 71, colour: 'upperLight', receives: true },
    // Her two forward high-angle directors on pedestals at the after corners of the admiral's signal deck.
    { kind: 'block', circle: [61.7, 1.6, 0.5], z0: 63, z: 67, colour: 'upperLight', mirror: true, offPlan: { plan: 'added', what: "the two high-angle directors on the admiral's signal deck", source: `Wikipedia, "HMS Hood", after A. Raven and J. Roberts, British Battleships of World War Two (1976), pp. 189-195: two Mark III directors added "to the aft end of the signal platform" in 1939; ${HOOD_SECONDARY}: "two on the Admirals Signal Deck"; drawn at its after corners` } },
    // The foremast, a tripod with its legs aft: the platform 97 feet up, the spotting top 106 to 116, the director on
    // it to 124 with the aerials of her Type 284 gunnery set, and her pole to 135.
    { kind: 'mast', x: 63.2, y: 0, legs: [[62.0, -1.2], [62.0, 1.2]], z: 135, platform: 2.3, platformZ: 97 },
    { kind: 'block', rect: [61.6, 64.9, -1.5, 1.5], z0: 106, z: 116, colour: 'upper', receives: true },
    { kind: 'block', rect: [62.1, 63.5, -0.8, 0.8], z0: 116, z: 124, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [62.4, 62.8, -1.3, 1.3], z0: 124, z: 125.5, colour: 'steel', offPlan: { plan: 'added', what: 'the Type 284 aerials on the director over the spotting top', source: `${HOOD_RADAR}: "Both antennas were mounted on the rotating director hood situated above the Spotting Top"` } },
    // The conning tower, oval, 58 feet up, with the hood of its rangefinder at its after end to 64.5, and the 30-foot
    // rangefinder across it.
    { kind: 'block', oval: [66.7, 69.9, -1.25, 1.25], z0: 24, z: 58.1, colour: 'upper', receives: true },
    { kind: 'block', rect: [66.9, 67.9, -0.6, 0.6], z0: 58.1, z: 64.5, colour: 'upperLight' },
    { kind: 'block', rect: [67.1, 67.6, -1.75, 1.75], z0: 52, z: 55, colour: 'upper' },
    // Two of her quadruple 0.5-inch guns, near the conning tower.
    { kind: 'gun', x: 69.6, y: 2.0, r: 0.3, dir: 0, length: 0.45, z: 26, mirror: true, offPlan: estimated('quadruple 0.5-inch guns M1 and M2, near the conning tower', HOOD_AA) },
    // B turret over A, both trained ahead: B's house from 39.8 to 49.4 feet, its barrels 44; A's from 30 to 39, its
    // barrels 34.
    { kind: 'turret', dir: 0, half: turretHalf(74.95, 70.95), barbette: [73.37, 1.79], barrels: [-0.5, 0.5], muzzle: 78.9, z0: 24, barbetteZ: 39.8, z: 49.4, barrelZ: 44, barrelWidth: 0.3 },
    rangefinder(71.35, 71.9, 51),
    // The UP projector of 1940 on B turret's roof, to port of its guns, under its canvas cover in 1941.
    { kind: 'block', rect: [72.2, 73.2, -1.45, -0.85], z0: 49.4, z: 53.5, colour: 'upperLight', offPlan: { plan: 'added', what: "the UP projector on B turret's roof", source: `${HOOD_AA}: "One was atop "B" turret"; its place on the roof read off photographs of her in 1941 looking forward from her bridge and aft from her forecastle (E. Foeth, "Assorted pics of HMS Hood", On the Slipway, 2022, figures 17 and 18)` } },
    { kind: 'turret', dir: 0, half: turretHalf(80.27, 76.25), barbette: [78.86, 1.81], barrels: [-0.5, 0.5], muzzle: 84.28, z0: 24, barbetteZ: 29.9, z: 39, barrelZ: 34, barrelWidth: 0.3 },
    rangefinder(76.47, 77.2, 41),
    // The breakwater across the forecastle ahead of A turret.
    { kind: 'block', poly: [[79.75, -4.0], [83.15, -1.4], [83.15, 1.4], [79.75, 4.0], [79.95, 4.0], [83.35, 1.4], [83.35, -1.4], [79.95, -4.0]], z0: 25, z: 28.5, colour: 'steel' },
  ],
  leftOut: [
    { what: 'her twelve 5.5-inch guns, six a side on the forecastle deck outboard of the shelter deck and abreast the bridge', at: [40.5, 65, -5.6, 5.6], source: `${HOOD_SECONDARY}: "All 5.5" guns and mounts were completely removed in May 1940"` },
    { what: 'her single 4-inch high-angle guns, two on the centre line at the shelter deck\'s after end and one either side of it abreast the after superstructure', at: [26, 37.5, -4.7, 4.7], source: `${HOOD_SECONDARY}, and Wikipedia, "HMS Hood": the single guns removed in 1939, the twin mountings fitted in 1939-40` },
    { what: "the 5.5-inch guns' directors abreast the bridge's foot and the 3-pounder saluting guns about the bridge", at: [61, 66, -3.4, 3.4], source: `Wikipedia, "HMS Hood": the 5.5-inch control positions removed in 1932; the saluting guns too small to draw at any scale the chart shows her` },
    { what: 'her boats between the mainmast and the after funnel as stowed in 1920, the steam pinnaces outboard and the cutters abaft the boats', at: [41.5, 52.3, -3.8, 3.8], source: `${PLAN_1940}, which stows them otherwise (drawn as it does)` },
    { what: 'the life cutters swung out on their davits abreast the funnels', at: [52, 56, -6.6, 6.6], source: `painted out of the plan with everything outside her side (${BURGESS} draws them swung out); turned in, they are too small to place` },
    { what: 'the round ventilators, the officer of the quarters\' hoods, the wireless screen and the small fittings about her decks; the hawse pipes and cable gear on the forecastle', at: [30, 97, -5, 5], source: 'too small to draw at any scale the chart shows her' },
    { what: "the turrets' training arcs, the dimension marks and the labels printed over the plan", at: [8, 86, -5.7, 5.7], source: "the plan's own marks, not the ship's" },
  ],
}
