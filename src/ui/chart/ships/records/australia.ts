import type { Part, ShipRecord } from '../record.ts'

/**
 * HMAS Australia as she was from her refit of October 1942 to her refit of early 1944, from John Brown's "as fitted"
 * general arrangement of 1928 (National Archives of Australia, series MP551/1, public domain; the Internet Archive's
 * copy of the set, `art/plans/README.md`). The plan is the bridges and superstructure sheet (114A/11), a line drawing
 * at an eighth of an inch to the foot: her hull's outline, the shelter deck and the after superstructure, X and B
 * turrets, the funnels and the bridge's foot are taken from it at its stations, the hull by `scripts/tracePlan.ts`,
 * the rest read off it over a grid of hundredths of her length. A and Y turrets stand on the upper deck, which that
 * sheet doesn't draw: they are read off the upper deck sheet (114A/10) of the same set, set in register by her ends.
 * The bridge's upper levels are laid out from the sheet's own insets of them (lower and upper bridge, compass
 * platform, fire control), placed by eye over the bridge's foot. Heights are read by hand off her profile of the same
 * set (114A/193), a blueprint drawn after her catapult of 1935-39 was fitted, against her 630 feet overall and a
 * draught of 21 feet.
 *
 * The plan is of 1928, so what changed by late 1942 is marked `offPlan`, each with its source: her twin 4-inch mounts
 * in place of the single guns, her rotating catapult with its turntable, crane and Walrus, and her two eight-barrelled
 * pom-poms. Her pole masts are as the profile draws them; their heights are from the US Navy's photograph of her of
 * 31 August 1942 (80-G-12107), a near square-on port broadside, against her funnels' 80 feet. That photograph was
 * taken before the pom-poms were fitted. Her lockers, ladders, ventilators, paravanes, Carley floats and the small
 * fittings the sheet draws are not drawn; her single 2-pounders and 0.5-inch machine guns stood in places no source
 * found gives, and her radar is too small to draw at this scale. A first tracing of a builder's plan, short of a full
 * tracing in the bridge's upper levels and the small fittings.
 */
const refit = 'her written record: four twin 4-inch Mark XVI mounts in place of the four single 4-inch guns, in her refit at Cockatoo Island, 1938-39 (Gillett, via Wikipedia, "HMAS Australia (D84)"; Navypedia has December 1940); they are drawn on the single guns\' platforms, their exact seats not being drawn in any source found'
const catapult = 'her profile of the same set (NAA MP551/1, 114A/193), which draws the rotating E-IV-H catapult and its crane on the catapult support abaft her third funnel; and the US Navy\'s photograph of her of 31 August 1942 (80-G-12107), which shows the catapult on its round turntable with her Walrus on it'
const pomPoms = 'her written record: two eight-barrelled pom-poms in place of her quadruple one, October 1942 (Navypedia, Kent class); their place on her is estimated, on the platforms abreast her forward funnel, no plan of them being found'

/** A twin 4-inch mount trained abeam at x on the starboard side, mirrored to port. */
function twin(x: number): Part {
  return {
    kind: 'mount',
    offPlan: { plan: 'differs', source: refit, drawn: 'a single 4-inch gun on the shelter deck', what: 'twin 4-inch mount' },
    rect: [x - 0.55, x + 0.55, 3.75, 4.75],
    dir: 90,
    barrels: [[x - 0.2, 4.75], [x + 0.2, 4.75]],
    length: 1.9,
    z: 40,
    mirror: true,
  }
}

export const australia: ShipRecord = {
  name: 'Kent class (Australia)',
  asOf: 'October 1942 to January 1944',
  planLengthFt: 630,
  hull: [[0, 0.19], [0.5, 0.56], [2.25, 1.19], [4.5, 1.87], [8.5, 2.85], [10, 3.15], [13.25, 3.67], [15.5, 3.96], [18, 4.21], [21.75, 4.51], [24, 4.66], [28, 4.89], [32, 5.09], [36, 5.21], [40, 5.34], [45, 5.4], [50, 5.43], [52, 5.45], [56, 5.39], [59, 5.3], [63, 5.13], [66, 5.01], [68, 4.88], [72.25, 4.64], [76, 4.36], [78, 4.25], [81, 4.01], [85.75, 3.58], [88.25, 3.29], [90.75, 2.92], [92, 2.7], [94.75, 2.1], [96.5, 1.6], [97.75, 1.18], [99.5, 0.42], [100, 0]],
  hullZ: 25,
  parts: [
    // Her flush upper deck, planked, from end to end.
    { kind: 'deck', id: 'upper', surface: 'planking', z0: 22, z: 25, hull: { from: 0, to: 100, inset: 0.1 } },
    // The shelter deck: the octagon round X turret and the narrow after superstructure forward of it; amidships, from
    // the catapult support to the after funnel, the full width of her with the gun platforms at its sides; and forward,
    // round the bridge and B turret.
    { kind: 'deck', id: 'aft', surface: 'steel', z0: 25, z: 34, half: [[21, 0], [21, 1.6], [23.1, 3.17], [25.1, 3.17], [27.2, 1.75], [27.2, 1.42], [36.8, 1.42], [36.8, 0]] },
    { kind: 'deck', id: 'midships', surface: 'steel', z0: 25, z: 35, half: [[38, 0], [38, 1.45], [42.4, 1.45], [41.75, 5.25], [50.4, 5.3], [50.4, 0]] },
    { kind: 'deck', id: 'fore', surface: 'steel', z0: 25, z: 35.5, half: [[66.12, 0], [66.12, 2], [67.04, 3.7], [70, 3.55], [73, 3.35], [77.4, 3.1], [79.4, 1.9], [79.4, 0]] },
    // The casing the middle and forward funnels stand on, the vent abaft it, and the platforms abreast the forward
    // funnel.
    { kind: 'block', id: 'casing', rect: [53.06, 66.12, -1.4, 1.4], z0: 25, z: 35, colour: 'steel', receives: true },
    { kind: 'block', rect: [50.25, 52.1, -0.95, 0.95], z0: 25, z: 31, colour: 'upper' },
    { kind: 'block', rect: [56.45, 59.3, 2.5, 5.25], z0: 32, z: 35, colour: 'steel', receives: true, mirror: true },
    // The main battery: Y and A turrets on the upper deck (from the upper deck sheet), X and B on the shelter deck.
    { kind: 'turret', dir: 180, half: [[15, 0], [15.05, 0.95], [15.5, 1.4], [16.55, 1.55], [18, 1.55], [18.5, 1.8], [19.1, 1.8], [19.65, 1.2], [19.7, 0]], barbette: [16.55, 1.45], barrels: [-0.6, 0.6], muzzle: 12, z0: 25, barbetteZ: 27, z: 36, barrelZ: 31, barrelWidth: 0.28 },
    { kind: 'turret', dir: 180, half: [[22.56, 0], [22.6, 1], [23, 1.45], [24.25, 1.62], [25.6, 1.6], [26, 1.75], [26.5, 1.75], [27, 1.4], [27.1, 0]], barbette: [24.25, 1.62], barrels: [-0.56, 0.56], muzzle: 19.44, z0: 34, barbetteZ: 36, z: 45.5, barrelZ: 41, barrelWidth: 0.3 },
    { kind: 'turret', dir: 0, half: [[73.3, 0], [73.35, 1], [73.9, 1.45], [73.9, 1.9], [74.6, 1.9], [74.6, 1.6], [76.2, 1.62], [77.5, 1.45], [77.9, 1], [77.95, 0]], barbette: [76.2, 1.62], barrels: [-0.56, 0.56], muzzle: 80.95, z0: 35.5, barbetteZ: 37, z: 46, barrelZ: 41.5, barrelWidth: 0.3 },
    { kind: 'turret', dir: 0, half: [[80.6, 0], [80.65, 1], [81.1, 1.45], [81.1, 1.8], [81.85, 1.8], [81.85, 1.6], [83.5, 1.6], [84.7, 1.3], [85.1, 0.9], [85.15, 0]], barbette: [83.5, 1.6], barrels: [-0.56, 0.56], muzzle: 88.2, z0: 27, barbetteZ: 29, z: 37, barrelZ: 32, barrelWidth: 0.3 },
    // The after superstructure: the after control and its director, the boats on it, and the pole mainmast.
    { kind: 'block', rect: [33, 36.5, -1.1, 1.1], z0: 34, z: 42, colour: 'upper', receives: true },
    { kind: 'block', circle: [35.1, 0, 0.75], z0: 42, z: 57, colour: 'upperLight' },
    { kind: 'block', rect: [36.2, 38.5, 1.55, 2.15], z0: 33, z: 37, colour: 'boat', mirror: true },
    { kind: 'mast', x: 30.6, y: 0, legs: [], z: 105, platform: 0.3, platformZ: 80 },
    // The catapult on its turntable over the catapult support, its crane, and her Walrus.
    { kind: 'block', offPlan: { plan: 'added', source: catapult, what: 'catapult\'s turntable' }, circle: [42.3, 0, 1.1], z0: 35, z: 43, colour: 'steel', receives: true },
    { kind: 'catapult', offPlan: { plan: 'added', source: catapult }, x0: 37.6, x1: 46.4, y: 0, width: 0.45, z: 47 },
    { kind: 'jib', offPlan: { plan: 'added', source: catapult, what: 'crane' }, from: [39.2, 0], to: [44.6, 0], z: 85, width: 0.2 },
    { kind: 'aircraft', offPlan: { plan: 'added', source: catapult, what: 'Walrus' }, spanM: 13.97, at: [[42.6, 0]], z: 52 },
    // The four twin 4-inch mounts and the two eight-barrelled pom-poms.
    twin(43.4),
    twin(49),
    { kind: 'tub', offPlan: { plan: 'added', source: pomPoms, what: 'pom-pom\'s tub' }, x: 57.9, y: 3.9, r: 0.9, z0: 35, z: 37, mirror: true },
    {
      kind: 'mount',
      offPlan: { plan: 'added', source: pomPoms, what: 'eight-barrelled pom-pom' },
      rect: [57.3, 58.5, 3.4, 4.4],
      dir: 90,
      barrels: [[57.45, 4.4], [57.75, 4.4], [58.05, 4.4], [58.35, 4.4]],
      length: 0.5,
      z: 40,
      mirror: true,
    },
    // The three funnels, the middle one the widest, the after one round.
    { kind: 'funnel', oval: [47.6, 49.9, -1.3, 1.3], z: 80, grating: true },
    { kind: 'funnel', oval: [53.06, 56.2, -1.35, 1.35], z: 81, grating: true },
    { kind: 'funnel', oval: [59.56, 61.6, -1.17, 1.17], z: 81, grating: true },
    // The bridge: its house on the shelter deck, the lower and upper bridges, the compass platform, the fire control
    // tower and the director on it; and the pole foremast abaft it.
    { kind: 'block', id: 'bridge1', half: [[66.2, 0], [66.2, 1.9], [70.6, 1.9], [71.2, 1.2], [71.2, 0]], z0: 35.5, z: 41, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[67.2, 0], [67.3, 1.6], [68.2, 2.6], [70.2, 2.6], [70.6, 1.4], [70.6, 0]], z0: 41, z: 47, colour: 'upper', receives: true },
    { kind: 'block', id: 'compass', half: [[68.6, 0], [68.6, 1.6], [70.4, 1.6], [70.7, 0.9], [70.7, 0]], z0: 47, z: 56, colour: 'upper', receives: true },
    { kind: 'block', rect: [67.4, 69.7, -0.9, 0.9], z0: 56, z: 66, colour: 'upper', receives: true },
    { kind: 'block', circle: [68.5, 0, 0.8], z0: 66, z: 73, colour: 'upperLight' },
    { kind: 'mast', x: 66.2, y: 0, legs: [], z: 140, platform: 0.4, platformZ: 100 },
  ],
}
