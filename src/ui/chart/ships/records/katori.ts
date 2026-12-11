import type { OffPlan, Part, ShipRecord } from '../record.ts'
import { LINOLEUM } from './kuma.ts'

/**
 * The Katori class, from the shaded plan of the "Katori class—CL18-20" in ONI 41-42 of April 1943 ("officially rated
 * as training cruisers"; page 169 of the Internet Archive's 600 dpi scans; public domain, a US Navy work;
 * `art/plans/README.md`), which shows Katori, Kashima and Kashii as one class in their fit as completed: a twin
 * 14 cm turret at each end, the twin 12.7 cm mount on the after house firing over the after turret, the catapult on
 * the centre line abaft the one funnel, a twin torpedo mount a side in the well before the bridge, and twin 25 mm
 * mounts in tubs at the after house's corners, beside the searchlight platform and on the bridge's wings. Her hull
 * is the plan's own outline by `scripts/tracePlan.ts`; her turrets, mounts, funnel, catapult, tubes and the outlines
 * of her houses and bridge levels are read off the plan over a grid of hundredths of her length, and her heights
 * off the sheet's side view against its rules every 15 feet (11.02 pixels to a foot; 454 feet overall to the
 * sheet's stated 452).
 *
 * A first tracing ("Tracing tiers", tier 2): the bridge is three levels with its two round towers rather than every
 * platform, and the mainmast's derrick, the ventilators, the bollards and the small fittings on her decks are left
 * out; the shadows the plan casts to port (the catapult's among them) are not read as parts.
 *
 * The plan's tones don't tell the decks apart: the side view gives her upper deck 15.5 feet above the water from
 * the stern to the torpedo well, and the forecastle 23 feet from the well to the bow.
 *
 * The Second Demobilization Bureau's sheet of Kashima in 1945 ("Japanese Naval Vessels at the End of War", 1947,
 * page 13; National Diet Library, CPD-1 reel R01, frame 45) is a profile only, of her later fit as an escort
 * flagship (tubes off, three twin 12.7 cm), so it is not traced; it is a source for the escort fit below.
 *
 * The sheet draws six twin 25 mm tubs, where the class had two as completed and four from 1942 (the class data says
 * from what), so the record is each fit's (at the end of this file): the sheet with the tubs that fit had, the rest
 * left out, and for the escort flagships the 12.7 cm and triple 25 mm their conversions added, marked.
 */

/** A twin 25 mm mount in its tub, at x, y; on both sides. */
function tub(x: number, y: number, r: number, z0: number, z: number): Part[] {
  return [
    { kind: 'tub', x, y, r, z0, z, mirror: true },
    { kind: 'mount', rect: [x - 0.3, x + 0.3, y - 0.3, y + 0.3], dir: 0, barrels: [[x + 0.3, y - 0.12], [x + 0.3, y + 0.12]], length: 1.1, z: z + 3, mirror: true },
  ]
}

/** The sheet as traced: six twin 25 mm tubs, two a side at the after house, the searchlight platform and the bridge. */
const sheet: ShipRecord = {
  name: 'Katori class',
  asOf: 'as completed, in the manual of April 1943',
  planLengthFt: 452,
  hull: [[0, 0], [1, 2.15], [2, 2.81], [3, 3.2], [4, 3.5], [6, 3.93], [8, 4.23], [12, 4.69], [16, 5.03], [19, 5.21], [25, 5.45], [29, 5.51], [59, 5.61], [66, 5.56], [68, 5.51], [73, 5.27], [78, 4.87], [84, 4.15], [89, 3.37], [91, 3], [93, 2.57], [96, 1.85], [98, 1.24], [99, 0.89], [100, 0]],
  hullZ: 14.5,
  parts: [
    // The upper deck from end to end; the forecastle from the torpedo well to the bow, bare steel forward of the
    // breakwater, with the capstans and their cables.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 14.5, z: 15.5, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'forecastle', surface: 'linoleum', z0: 15.5, z: 23, hull: { from: 60, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 23, z: 23.05, hull: { from: 85.8, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'block', circle: [87.6, -1.1, 0.45], z0: 23, z: 24.5, colour: 'steel', mirror: true },
    { kind: 'chain', on: 'bow', points: [[88.5, -1.15], [94.8, -1.35]] },
    { kind: 'chain', on: 'bow', points: [[88.5, 1.15], [94.8, 1.35]] },
    // The locker on the quarterdeck and the ventilators abreast the after turret.
    { kind: 'block', rect: [13.8, 14.9, -0.25, 0.4], z0: 15.5, z: 18, colour: 'upper' },
    { kind: 'block', circle: [16, -2.2, 0.45], z0: 15.5, z: 19.5, colour: 'upper', mirror: true },
    // The after turret, trained aft.
    { kind: 'turret', dir: 180, half: [[18.4, 0], [18.45, 1.1], [18.8, 1.45], [21.9, 1.5], [22.3, 1.2], [22.3, 0]], barbette: [20.6, 1.3], barrels: [-0.4, 0.4], muzzle: 15.2, z0: 15.5, barbetteZ: 17, z: 24, barrelZ: 21, barrelWidth: 0.2 },
    // The after house, 24 feet, with its 25 mm tubs at its forward corners; the twin 12.7 cm mount on it, trained
    // aft over the turret; the after control tower, 40 feet, with its directors; and the mainmast.
    { kind: 'block', id: 'afterHouse', half: [[23.2, 0], [23.2, 2.9], [26.8, 4.5], [34.5, 4.8], [34.5, 0]], z0: 15.5, z: 24, colour: 'upper', receives: true },
    ...tub(29.2, 4.6, 1.3, 24, 27),
    { kind: 'mount', rect: [26.4, 27.8, -0.65, 0.65], dir: 180, barrels: [[26.4, -0.25], [26.4, 0.25]], length: 3.2, z: 33 },
    { kind: 'block', circle: [28.8, 0, 0.65], z0: 24, z: 46, colour: 'upperLight' },
    { kind: 'block', id: 'afterTower', half: [[29.2, 0], [29.2, 1.6], [30, 2.5], [32, 2.5], [32.8, 1.6], [32.8, 0]], z0: 24, z: 40, colour: 'upper', receives: true },
    { kind: 'block', circle: [30.6, 0, 0.65], z0: 40, z: 55, colour: 'upperLight' },
    { kind: 'mast', x: 32.7, y: 0, legs: [[33.6, -1], [33.6, 1]], z: 100, platform: 0.5, platformZ: 76 },
    // The catapult on its pedestal, on the centre line, and the funnel.
    { kind: 'block', circle: [43.1, 0.1, 1.1], z0: 15.5, z: 27, colour: 'upper' },
    { kind: 'catapult', x0: 37.8, x1: 51.5, y: 0.1, width: 0.9, z: 30 },
    { kind: 'funnel', oval: [53.2, 56.4, -1, 1], z: 56, grating: true },
    // A twin torpedo mount a side in the well before the bridge.
    { kind: 'mount', rect: [55.2, 57.4, 3.4, 5], dir: 0, barrels: [[57.4, 3.9], [57.4, 4.5]], length: 2.8, z: 20, mirror: true },
    // The searchlight platform before the bridge, 30 feet, its 25 mm tubs at its ends.
    { kind: 'deck', id: 'lights', surface: 'steel', z0: 29, z: 30, half: [[60.8, 0], [60.8, 3.8], [62, 4.6], [63.8, 4.6], [63.8, 0]] },
    ...tub(62.2, 4.7, 1, 30, 32),
    { kind: 'block', circle: [62, 0, 0.35], z0: 30, z: 41, colour: 'upper' },
    { kind: 'searchlight', x: 62, y: 0, r: 0.55, z: 44 },
    // The bridge: the house, 38 feet; the bridge, 47 feet, with its wings' 25 mm tubs; the pilot house, 54 feet;
    // and on it the round rangefinder tower, 66 feet, and the round top, 62. The foremast stands at its back.
    { kind: 'block', id: 'bridge1', half: [[63.8, 0], [63.8, 3.5], [73.8, 3.6], [75.9, 2.6], [75.9, 0]], z0: 23, z: 38, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[66, 0], [66, 3.3], [72, 3.3], [73.6, 1.6], [73.6, 0]], z0: 38, z: 47, colour: 'upperLight', receives: true },
    ...tub(70.3, 4.6, 1.2, 37, 41),
    { kind: 'block', id: 'bridge3', half: [[66.5, 0], [66.5, 2.2], [72.8, 2.2], [73.3, 1.2], [73.3, 0]], z0: 47, z: 54, colour: 'upper', receives: true },
    { kind: 'block', circle: [68.6, 0, 0.8], z0: 54, z: 66, colour: 'upperLight' },
    { kind: 'block', circle: [71.35, 0.1, 1.05], z0: 54, z: 62, colour: 'upperLight' },
    { kind: 'mast', x: 65.8, y: 0, legs: [[64.6, -1], [64.6, 1]], z: 105, platform: 0.5, platformZ: 69 },
    // The forward turret.
    { kind: 'turret', dir: 0, half: [[79.6, 0], [79.6, 1.2], [80, 1.5], [83, 1.5], [83.4, 1.1], [83.45, 0]], barbette: [81.3, 1.3], barrels: [-0.4, 0.4], muzzle: 86, z0: 23, barbetteZ: 24.5, z: 31.5, barrelZ: 28.5, barrelWidth: 0.2 },
  ],
}

// Her fits. The class's 25 mm as completed were two twins on the shelter deck abreast the bridge (Wikipedia
// (Japanese), "香取型練習巡洋艦", after 東・石橋 1980, p. 48): the sheet's bridge-wing pair. Two more twins came in
// August 1942 forward of the bridge (Katori's record of movement), in the saluting guns' place (Kashima's): the
// searchlight platform's pair, before the bridge. Kashii had these four from completion. The sheet's pair at the
// after house's corners is not in any fit's written record before the escort conversions put triples there.

const AFTER_PAIR = 'the class\'s written record: two twin 25 mm as completed, four from 1942, none at the after house before the escort conversions (Wikipedia (Japanese), "香取型練習巡洋艦", after 東・石橋 1980, p. 48; combinedfleet.com\'s tabular records of movement of Katori, Kashima and Kashii; Navypedia, "KATORI training cruisers")'
const ESCORT = 'the escort flagships\' conversions (Kashii\'s of April 1944, Kashima\'s of January 1945): the tubes off and a twin 12.7 cm a side in their place, four triple 25 mm on the upper deck abreast the catapult and on the superstructure abreast the mainmast (Wikipedia (Japanese), "香取型練習巡洋艦"; combinedfleet.com\'s tabular records of movement of Kashii and Kashima; the Second Demobilization Bureau\'s sheet of Kashima, 1947, page 13, which draws the 12.7 cm abreast the funnel); stations estimated'

/** A tub of the sheet's, by its station. */
function isTubAt(x: number): (p: Part) => boolean {
  return (p) => (p.kind === 'tub' && p.x === x) || (p.kind === 'mount' && p.rect[0] === x - 0.3)
}
const isAfterPair = isTubAt(29.2)
const isLightsPair = isTubAt(62.2)
const isTubes = (p: Part) => p.kind === 'mount' && p.rect[0] === 55.2

const afterPairOff = { what: 'the twin 25 mm tubs at the after house\'s forward corners, a side', at: [27.8, 30.6, -5.9, 5.9] as [number, number, number, number] }

/** Katori and Kashima as completed: the two twins on the bridge wings. */
export const katori: ShipRecord = {
  ...sheet,
  asOf: 'Katori and Kashima as completed, 1940, to August 1942: the manual of April 1943 with two twin 25 mm',
  parts: sheet.parts.filter((p) => !isAfterPair(p) && !isLightsPair(p)),
  leftOut: [
    { ...afterPairOff, source: AFTER_PAIR },
    { what: 'the twin 25 mm tubs at the searchlight platform\'s ends, a side', at: [61, 63.4, -5.8, 5.8], source: `${AFTER_PAIR}: these two came in August 1942` },
  ],
}

/** Kashii as completed, Katori and Kashima from August 1942: four twins, on the bridge wings and before the bridge. */
export const katori1942: ShipRecord = {
  ...sheet,
  name: 'Katori class (1942)',
  asOf: 'Kashii as completed, and Katori and Kashima from August 1942: the manual of April 1943 with four twin 25 mm',
  parts: sheet.parts.filter((p) => !isAfterPair(p)),
  leftOut: [{ ...afterPairOff, source: AFTER_PAIR }],
}

/** A triple 25 mm mount in its tub, trained outboard, both sides. */
function triple(x: number, y: number, r: number, z0: number, z: number, offPlan: OffPlan): Part[] {
  return [
    { kind: 'tub', x, y, r, z0, z, mirror: true, offPlan },
    { kind: 'mount', rect: [x - 0.4, x + 0.4, y - 0.35, y + 0.35], dir: 90, barrels: [[x - 0.25, y + 0.35], [x, y + 0.35], [x + 0.25, y + 0.35]], length: 1.1, z: z + 3, mirror: true, offPlan },
  ]
}

/**
 * The escort flagships, Kashii from April 1944 and Kashima from January 1945: three twin 12.7 cm, four triple and
 * four twin 25 mm. Their single 25 mm (ten, then eighteen in Kashima) are not placed: no source found gives their
 * stations.
 */
export const katoriEscort: ShipRecord = {
  ...sheet,
  name: 'Katori class (escort flagship)',
  asOf: 'Kashii from April 1944 and Kashima from January 1945, as escort flagships: the manual of April 1943 with the conversions\' guns (the single 25 mm are not placed: no source found gives their stations)',
  parts: [
    ...sheet.parts.filter((p) => !isAfterPair(p) && !isTubes(p)),
    { kind: 'mount', rect: [55.2, 56.6, 3.6, 4.8], dir: 0, barrels: [[56.6, 3.95], [56.6, 4.45]], length: 2.4, z: 20, mirror: true, offPlan: { plan: 'differs', drawn: 'a twin torpedo mount', source: ESCORT, what: 'twin 12.7 cm mount' } },
    ...triple(29.2, 4.6, 1.3, 24, 27, { plan: 'differs', drawn: 'a twin 25 mm tub', source: ESCORT, what: 'triple 25 mm mount' }),
    ...triple(44.5, 3.6, 1.1, 15.5, 17.5, { plan: 'added', source: ESCORT, what: 'triple 25 mm mount' }),
  ],
}
