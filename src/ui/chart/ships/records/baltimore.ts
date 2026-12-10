import type { Part, ShipRecord } from '../record.ts'

/**
 * The Baltimore class, from Boston's and Canberra's rigging plan (Bethlehem Steel's Fore River yard, Quincy, 19
 * December 1947; "CA69-70"), a builder's sheet of the US Navy's general plans for the class, public domain, on the
 * Internet Archive (`art/plans/README.md`). Its plan view draws her decks in black line at about 7.5 pixels to the
 * foot as cut: the hull's edge, the three triple 8-inch turrets, six twin 5-inch mounts, twelve quadruple 40 mm
 * mounts each in the circle of its shield, the round tubs of her smaller guns, the 40 mm directors, the two
 * funnels' tops, the outlines of the superstructure's levels and the bridge, the catapults, the cranes and the
 * hangar hatch at the stern, and the anchor gear on the forecastle; its side view, in register with it, gives the
 * heights. The sheet is of 1947, but Boston and Canberra were not refitted between the end of the war and their
 * laying up in 1946-47, so it draws them as they served in 1944-45: a fit the class's first ships had from 1943.
 *
 * Her outline is the plan's deck edge, measured off its pixels station by station from the port side (the clean
 * one) and mirrored; every part is read off the plan over a grid of hundredths of her length. The rigging the sheet
 * is for (stays, aerials, their labels) crosses the superstructure, so the bridge's levels are taken from the
 * outlines that run on unbroken either side of it and are simpler than the ship's: the second level and the flag
 * bridge are read with doubt, and the record is short of a full tracing there. The sheet's boats (her motor
 * whaleboats amidships, under the raised 40 mm mounts), its small deck fittings and its stays and aerials are not
 * drawn. Heights are from the side view, by hand, above a waterline at her 24-foot draught (6 feet 2 inches below
 * the sheet's datum line), and from the heights it writes for the bridge's levels above the base line.
 */

/** A twin 5-inch mount: its gun house from x to x and y to y, trained ahead (0) or astern (180). */
function twin(x0: number, x1: number, y0: number, y1: number, dir: 0 | 180, muzzle: number, z: number, mirror: boolean): Part {
  const face = dir === 0 ? x1 : x0
  const middle = Math.round(((y0 + y1) / 2) * 100) / 100
  return { kind: 'mount', rect: [x0, x1, y0, y1], dir, barrels: [[face, middle - 0.53], [face, middle + 0.53]], length: Math.round(Math.abs(muzzle - face) * 100) / 100, z, mirror }
}

/**
 * A quadruple 40 mm mount on the round foundation the plan draws round it, of radius r, from z0 to z feet, trained
 * ahead or astern as drawn, its two pairs of barrels reaching to `muzzle`.
 */
function quad(x: number, y: number, r: number, z0: number, z: number, dir: 0 | 180, muzzle: number, mirror = true): Part[] {
  const face = dir === 0 ? x + 0.4 : x - 0.4
  const length = Math.round(Math.abs(muzzle - face) * 100) / 100
  return [
    { kind: 'block', circle: [x, y, r], z0, z, colour: 'steel', receives: true, mirror },
    { kind: 'mount', rect: [x - 0.4, x + 0.4, y - 0.55, y + 0.55], dir, barrels: [[face, y - 0.42], [face, y - 0.3], [face, y + 0.3], [face, y + 0.42]], length, z: z + 3, mirror },
  ]
}

/** A round tub with its gun, the plan drawing one barrel, trained ahead or astern. */
function tubGun(x: number, y: number, r: number, deck: number, dir: 0 | 180, mirror = true): Part[] {
  return [
    { kind: 'tub', x, y, r, z0: deck, z: deck + 3.5, mirror },
    { kind: 'gun', x, y, r: 0.14, dir, length: Math.round((r + 0.15) * 100) / 100, z: deck + 4.5, mirror },
  ]
}

/** A 40 mm director: a round pedestal, at x, y on a deck `deck` feet up. */
function director(x: number, y: number, r: number, deck: number, mirror = false): Part {
  return { kind: 'block', circle: [x, y, r], z0: deck, z: deck + 6, colour: 'upperLight', mirror }
}

/** Her main deck at the side, and the top of the superstructure's first level, in feet above the waterline. */
const MAIN = 21
const LEVEL01 = 29.5

export const baltimore: ShipRecord = {
  name: 'Baltimore class',
  asOf: '1944 to 1945, as the rigging plan of Boston and Canberra (1947) draws them',
  planLengthFt: 673.4,
  hull: [[0, 0], [0.05, 1.0], [0.15, 1.6], [0.35, 2.4], [0.66, 3.3], [1.3, 3.62], [3, 3.68], [6, 3.85], [8, 3.99], [10, 4.11], [12, 4.24], [14, 4.34], [16, 4.48], [18, 4.53], [20, 4.62], [22, 4.77], [25, 4.91], [30, 5.06], [33, 5.13], [36, 5.11], [40, 5.17], [44, 5.17], [48, 5.12], [52, 5.04], [56, 4.94], [60, 4.77], [63, 4.61], [66, 4.45], [69, 4.25], [72, 4.02], [75, 3.77], [78, 3.51], [81, 3.24], [84, 2.98], [87, 2.69], [90, 2.37], [92, 2.3], [94, 2.03], [96, 1.69], [97, 1.47], [98, 1.23], [99, 0.94], [99.5, 0.72], [100, 0]],
  hullZ: MAIN,
  parts: [
    // Her flush main deck: planked from the after end of the catapults (15.4) to the forecastle's "end of wood deck"
    // (85.95), steel aft of it over the hangar and forward of it on the forecastle.
    { kind: 'deck', id: 'quarterdeck', surface: 'steel', z0: MAIN, z: MAIN + 1, hull: { from: 0, to: 15.4, inset: 0.1 } },
    { kind: 'deck', id: 'main', surface: 'planking', z0: MAIN, z: MAIN + 1, hull: { from: 15.4, to: 85.95, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: MAIN, z: MAIN + 1, hull: { from: 85.95, to: 100, inset: 0.1 } },
    // The hangar's two hatches in the quarterdeck, the catapults a side on it, each on its turntable, and the two
    // aircraft cranes at the stern: the port crane's jib raised, reaching forward, the starboard one's stowed along
    // the deck, as drawn.
    { kind: 'hatch', on: 'quarterdeck', rect: [2.9, 8.7, -1.33, 1.38] },
    { kind: 'hatch', on: 'quarterdeck', rect: [8.8, 14.75, -1.33, 1.38] },
    { kind: 'catapult', x0: 6.2, x1: 16.7, y: -3.25, width: 0.4, z: 25 },
    { kind: 'catapult', x0: 6.2, x1: 16.7, y: 3.25, width: 0.4, z: 25 },
    { kind: 'tub', x: 11.4, y: 3.25, r: 0.7, z0: MAIN, z: 24, mirror: true },
    { kind: 'block', circle: [2.0, 2.8, 0.35], z0: MAIN, z: 50, colour: 'upper', mirror: true },
    { kind: 'jib', from: [2.0, -2.8], to: [7.1, -2.85], z: 51, width: 0.25 },
    { kind: 'jib', from: [2.0, 2.8], to: [10.0, 1.7], z: 30, width: 0.25 },
    // The main battery: three triple 8-inch turrets, each house with its sloped face; the after turret's rangefinder
    // hoods at its back corners.
    { kind: 'turret', dir: 180, half: [[20.2, 0], [20.2, 1.22], [21.0, 1.73], [24.07, 1.75], [24.07, 2.08], [24.85, 2.08], [24.85, 0]], barbette: [22.7, 1.6], barrels: [-0.87, 0, 0.87], muzzle: 16.86, z0: MAIN, barbetteZ: 23.5, z: 30.5, barrelZ: 27 },
    { kind: 'turret', dir: 0, half: [[68.76, 0], [68.76, 1.75], [72.47, 1.75], [73.42, 1.2], [73.42, 0]], barbette: [71.0, 1.6], barrels: [-0.87, 0, 0.87], muzzle: 76.76, z0: MAIN, barbetteZ: 31, z: 40.5, barrelZ: 36.5 },
    { kind: 'turret', dir: 0, half: [[75.27, 0], [75.27, 1.75], [79.0, 1.75], [79.94, 1.2], [79.94, 0]], barbette: [77.6, 1.6], barrels: [-0.87, 0, 0.87], muzzle: 83.28, z0: MAIN, barbetteZ: 23.5, z: 30.5, barrelZ: 27 },
    // The superstructure's first level (01, 29.5 feet): the after house, round at its after end; the narrower house
    // amidships under the funnels; and the forward house under the bridge, widening to carry the forward 5-inch
    // mounts and pointed ahead over the second turret.
    { kind: 'block', id: 'afterHouse', half: [[30.6, 0], [30.65, 0.55], [30.9, 0.85], [31.3, 1.07], [37.5, 1.07], [37.5, 0]], z0: MAIN, z: LEVEL01, colour: 'upper', receives: true },
    { kind: 'block', id: 'midHouse', half: [[37.5, 0], [37.5, 1.75], [54.6, 1.75], [54.6, 0]], z0: MAIN, z: LEVEL01, colour: 'upper', receives: true },
    { kind: 'block', id: 'forwardHouse', half: [[54.6, 0], [54.6, 2.7], [57.0, 2.7], [57.0, 4.3], [60.6, 4.3], [61.3, 3.4], [62.7, 3.2], [66.6, 1.57], [67.6, 1.3], [68.12, 0.83], [68.12, 0]], z0: MAIN, z: LEVEL01, colour: 'upper', receives: true },
    // The after tower: its middle level (32.9 feet; 56 feet 8 inches above the base line, as the sheet gives it), the
    // main battery control station (42.4) and the air defence station (49.0) as platforms round the tower, and the
    // main battery director on top (57.6); and abaft it the 5-inch director on its own tower, to 67 feet.
    { kind: 'block', half: [[30.9, 0], [31.0, 0.8], [31.6, 1.3], [33.7, 1.37], [34.6, 1.07], [34.6, 0]], z0: LEVEL01, z: 32.9, colour: 'steel', receives: true },
    { kind: 'block', circle: [32.69, 0, 0.85], z0: 32.9, z: 57.6, colour: 'upper', receives: true },
    { kind: 'block', oval: [30.9, 34.4, -1.3, 1.3], z0: 41.4, z: 42.4, colour: 'steel', receives: true },
    { kind: 'block', circle: [32.69, 0, 1.43], z0: 48, z: 49, colour: 'steel', receives: true },
    { kind: 'block', rect: [32.2, 33.2, -0.7, 0.7], z0: 57.6, z: 63, colour: 'upperLight' },
    { kind: 'block', rect: [32.45, 32.95, -1.1, 1.1], z0: 59.5, z: 61.5, colour: 'upperLight' },
    { kind: 'block', half: [[33.6, 0], [33.6, 0.92], [36.6, 0.92], [37.0, 0.5], [37.0, 0]], z0: LEVEL01, z: 58, colour: 'upper', receives: true },
    { kind: 'block', rect: [35.0, 36.6, -0.8, 0.8], z0: 58, z: 67, colour: 'upperLight' },
    // The mainmast, its radar platform at 90.4 feet and its topmast to 115.5.
    { kind: 'mast', x: 39.4, y: 0, legs: [], z: 115.5, platform: 0.6, platformZ: 90.4 },
    // The after funnel, the searchlight platform round it (51.7 feet) and its two searchlights; the forward funnel.
    { kind: 'block', half: [[41.1, 0], [41.1, 2.4], [43.8, 2.4], [43.8, 0]], z0: 50.7, z: 51.7, colour: 'steel', receives: true },
    { kind: 'searchlight', x: 42.53, y: 1.53, r: 0.4, z: 54, mirror: true },
    { kind: 'funnel', oval: [40.6, 43.05, -0.82, 0.81], z: 75 },
    { kind: 'funnel', oval: [49.85, 52.37, -1.05, 1.05], z: 76 },
    // The bridge, at the levels the sheet names above the base line: the second level (34.5 feet), the flag bridge
    // (65 feet 5 inches, 41.6 above the waterline), the navigating bridge (72 feet 11 inches, 49.1), the forward main
    // battery fire control station (80 feet 5 inches, 56.7) and the air defence station (87 feet 3 inches, 63.5),
    // with the director on top; and the foremast, to 109.9 feet, its radar platform at 100.
    { kind: 'block', half: [[53.0, 0], [53.0, 2.3], [62.0, 2.3], [63.4, 1.5], [63.4, 0]], z0: LEVEL01, z: 34.5, colour: 'upper', receives: true },
    { kind: 'block', half: [[54.6, 0], [54.6, 2.7], [56.0, 2.7], [56.0, 2.0], [61.6, 2.0], [62.3, 1.6], [62.3, 0]], z0: 34.5, z: 41.6, colour: 'upper', receives: true },
    { kind: 'block', half: [[55.3, 0], [55.3, 1.75], [61.3, 1.75], [62.33, 0.9], [62.33, 0]], z0: 41.6, z: 49.1, colour: 'upper', receives: true },
    { kind: 'block', half: [[57.0, 0], [57.0, 1.3], [61.0, 1.3], [61.75, 0.8], [61.75, 0]], z0: 49.1, z: 56.7, colour: 'upper', receives: true },
    { kind: 'block', circle: [60.35, 0, 1.2], z0: 56.7, z: 63.5, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [59.9, 61.0, -0.6, 0.6], z0: 63.5, z: 70, colour: 'upperLight' },
    { kind: 'block', rect: [60.06, 60.62, -0.89, 0.89], z0: 66, z: 68, colour: 'upperLight' },
    { kind: 'mast', x: 53.46, y: 0, legs: [], z: 109.9, platform: 0.7, platformZ: 100 },
    // Six twin 5-inch mounts: one on the centre line at either end of the superstructure, on the round foundation the
    // plan draws (the forward one raised a level), firing over the turrets; two a side abaft the after tower on
    // their foundations, trained astern; and two a side on the forward house, trained ahead.
    { kind: 'block', circle: [28.8, 0, 1.77], z0: MAIN, z: LEVEL01, colour: 'steel', receives: true },
    twin(27.5, 30.1, -1.12, 1.12, 180, 26.45, 37, false),
    { kind: 'block', oval: [63.4, 66.4, -1.6, 1.6], z0: LEVEL01, z: 33.5, colour: 'steel', receives: true },
    twin(63.7, 66.06, -1.12, 1.12, 0, 67.13, 45.5, false),
    { kind: 'block', circle: [35.17, -3.72, 1.6], z0: MAIN, z: LEVEL01, colour: 'steel', receives: true, mirror: true },
    twin(34.3, 36.7, -4.95, -2.95, 180, 33.06, 37.5, true),
    twin(57.5, 59.9, -4.6, -2.6, 0, 61.03, 37.5, true),
    // Twelve quadruple 40 mm mounts, each in the circle of its shield as the plan draws it: one on the stern (to port,
    // as drawn), two pairs about the after superstructure, a pair raised over the boats amidships, a pair beside the
    // forward funnel, a pair either side of the second turret and one in the bow.
    ...quad(0.85, -0.8, 0.8, MAIN, 25, 180, 0.15, false),
    ...quad(30.95, -3.57, 1.33, MAIN, LEVEL01, 180, 29.75),
    ...quad(41.13, -3.8, 1.32, MAIN, LEVEL01, 180, 39.94),
    ...quad(47.08, -3.54, 1.3, 30, 37, 180, 45.82),
    ...quad(53.0, -3.74, 1.15, MAIN, LEVEL01, 0, 54.4),
    ...quad(68.5, -2.94, 1.35, MAIN, 24.7, 0, 69.7),
    ...quad(86.42, 0, 1.26, 23.5, 26.5, 0, 87.54, false),
    // The 40 mm directors, each on its pedestal.
    director(2.3, -1.0, 0.4, MAIN),
    director(32.8, 1.96, 0.45, LEVEL01, true),
    director(55.68, 2.4, 0.35, LEVEL01, true),
    director(92.72, 0, 0.37, 23.5),
    // Her 20 mm guns: those in round tubs along her sides, one barrel drawn in each, and the single guns on the after
    // tower, the bridge and the forward house.
    ...tubGun(17.3, -3.9, 0.72, MAIN, 180),
    ...tubGun(44.04, -4.53, 0.72, MAIN, 180),
    ...tubGun(50.58, -4.51, 0.72, MAIN, 0),
    ...tubGun(63.28, -2.59, 0.72, LEVEL01, 0),
    ...tubGun(31.26, 0, 0.18, 45, 180, false),
    ...tubGun(61.8, -1.76, 0.17, 41.6, 0),
    ...tubGun(62.95, 0, 0.2, LEVEL01, 0, false),
    ...tubGun(67.37, -0.75, 0.17, LEVEL01, 0),
    // The anchor gear on the forecastle: the bucket vents beside the bow mount, the wildcats and the capstans, and the
    // bitts forward of them.
    { kind: 'tub', x: 86.42, y: 1.66, r: 0.35, z0: MAIN, z: 25, mirror: true },
    { kind: 'tub', x: 89.09, y: 0.6, r: 0.3, z0: MAIN, z: 23.5, mirror: true },
    { kind: 'tub', x: 89.09, y: 1.42, r: 0.22, z0: MAIN, z: 23.5, mirror: true },
    { kind: 'tub', x: 91.95, y: 1.7, r: 0.12, z0: MAIN, z: 24, mirror: true },
    { kind: 'tub', x: 92.4, y: 1.7, r: 0.12, z0: MAIN, z: 24, mirror: true },
  ],
}
