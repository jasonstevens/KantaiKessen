import type { OffPlan, Part, Point, ShipRecord } from '../record.ts'

/**
 * The Agano class, from the Imperial Navy's own general arrangement of Yahagi as completed: "軍艦矢矧一般艤装圖 1/5
 * (船外側面 上部平面 諸甲板平面)", scale 1/100 (ND-50-1007.7, NavTechJap Encl. 158; pencilled "Also for Sakawa"), as
 * the US Naval Technical Mission's captured plans were filmed and the National Diet Library holds them (CPD-1 reel R04,
 * frames 202 and 204, the darker exposures of the sheet's fore and after halves; public domain;
 * `art/plans/README.md`). Yahagi as completed, December 1943. The class's light guns differed ship by ship and refit by
 * refit, so the record is each fit's (at the end of this file): the plan with that fit's 25 mm and 13.2 mm, each
 * mount the plan doesn't draw marked, each it draws and the fit lacked left out.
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

/** A triple 25 mm mount on its round tub, trained outboard; `offPlan` where the plan doesn't draw it so. */
function triple(x: number, y: number, offPlan?: OffPlan): Part[] {
  const s = y < 0 ? -1 : 1
  const mark = offPlan ? { offPlan } : {}
  return [
    { kind: 'tub', x, y, r: 1.0, z0: 16, z: 24, ...mark },
    { kind: 'mount', rect: [x - 0.45, x + 0.45, y - 0.4, y + 0.4], dir: s * 90, barrels: [[x - 0.3, y + s * 0.4], [x, y + s * 0.4], [x + 0.3, y + s * 0.4]], length: 1.1, z: 26, ...mark },
  ]
}

/** A twin 25 mm mount (or 13.2 mm machine gun, `small`) on its round tub, trained outboard. */
function twin(x: number, y: number, offPlan: OffPlan, small = false): Part[] {
  const s = y < 0 ? -1 : 1
  const r = small ? 0.6 : 0.8
  return [
    { kind: 'tub', x, y, r, z0: 16, z: 24, offPlan },
    { kind: 'mount', rect: [x - 0.35, x + 0.35, y - 0.35, y + 0.35], dir: s * 90, barrels: [[x - 0.15, y + s * 0.35], [x + 0.15, y + s * 0.35]], length: small ? 0.7 : 1.0, z: 26, offPlan },
  ]
}

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`), and as the other light cruisers' records lay it (`nagara.ts`): brown linoleum, with bare steel round the anchor gear. Her general arrangement labels her decks, but the labels can't be read on the National Diet Library's film"

/** Her general arrangement as traced: Yahagi as completed, the mounts abreast the funnel as the plan draws them. */
const plan: ShipRecord = {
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

// Her fits through the war. The general arrangement is Yahagi's as completed, and the class's light guns changed ship
// by ship and refit by refit (the class data, `src/data/classes/agano*.json` and `yahagi*.json`, says what each fit
// carried and from what), so each fit below is the plan with its light guns as that fit had them, every one the plan
// doesn't draw so marked. What the plan draws that a fit didn't have is left out and listed.

const LACROIX = 'E. Lacroix and L. Wells, Japanese Cruisers of the Pacific War (1997), as Wikipedia (Japanese), "阿賀野型軽巡洋艦" and the ships\' articles give them'
const BRIDGE_TRIPLES = `the class's two triple 25 mm as built, on sponsons in front of the bridge, one a side (Wikipedia, "Japanese cruiser Noshiro", after M. Stille, Imperial Japanese Navy Light Cruisers 1941-45, pp. 34-39; Wikipedia (Japanese), "阿賀野型軽巡洋艦"); the film is too faint there to show them, and their station is estimated`
const MG = `two twin 13.2 mm machine guns on the structure just forward of the mainmast, one a side (${LACROIX}, p. 571); their station is estimated`
const AGANO_1943 = `Agano's refit at Kure of June 1943: her 13.2 mm exchanged for twin 25 mm in their places, and two triple 25 mm added at the after end of the flying deck, a side (${LACROIX}, p. 594; combinedfleet.com, "IJN Agano: Tabular Record of Movement"); their stations are estimated`
const YAHAGI_TWINS = `Yahagi as completed carried two triple and four twin 25 mm (${LACROIX}, p. 572; Navypedia, "AGANO light cruisers"): the four mounts the plan draws abreast the funnel are taken as the twins. The film shows their tubs but not their barrels`
const EARLY_1944 = `the early 1944 refits, Yahagi's at Kure and Noshiro's at Yokosuka: eight triple 25 mm in all (combinedfleet.com, "IJN Yahagi" and "IJN Noshiro: Tabular Record of Movement"); the plan's four mounts abreast the funnel taken as triples by then, and two triples at the after end of the flying deck as Agano's of 1943 (Noshiro's four added ones stood at the flying deck's corners, Wikipedia (Japanese), "阿賀野型軽巡洋艦"); stations estimated`

/** The four mounts the plan draws abreast the funnel. */
function isFunnelMount(p: Part): boolean {
  return (p.kind === 'tub' && (p.x === 53.66 || p.x === 48.5)) || (p.kind === 'mount' && (p.rect?.[0] === 53.66 - 0.45 || p.rect?.[0] === 48.5 - 0.45))
}

const others = plan.parts.filter((p) => !isFunnelMount(p))
const funnelMountsOff = { what: 'the four mounts abreast the funnel, two a side', at: [47.4, 54.8, -4.4, 4.4] as [number, number, number, number] }

/** Agano and Noshiro as completed, 1942-43: two triple 25 mm before the bridge and two twin 13.2 mm aft. */
export const agano: ShipRecord = {
  ...plan,
  asOf: 'Agano as completed, October 1942 (and Noshiro, June 1943): drawn from Yahagi\'s general arrangement with her own light guns',
  parts: [
    ...others,
    ...triple(71.3, -2.7, { plan: 'added', source: BRIDGE_TRIPLES, what: 'triple 25 mm mount' }),
    ...triple(71.3, 2.7, { plan: 'added', source: BRIDGE_TRIPLES, what: 'triple 25 mm mount' }),
    ...twin(32.6, -1.9, { plan: 'added', source: MG, what: 'twin 13.2 mm machine gun' }, true),
    ...twin(32.6, 1.9, { plan: 'added', source: MG, what: 'twin 13.2 mm machine gun' }, true),
  ],
  leftOut: [...(plan.leftOut ?? []), { ...funnelMountsOff, source: 'Agano and Noshiro were completed without them: two triple 25 mm and two twin 13.2 mm (Wikipedia, "Japanese cruiser Agano", after Stille pp. 35-36; Navypedia, "AGANO light cruisers")' }],
}

/** Agano after her refit of June 1943: four triple and two twin 25 mm. */
export const agano1943: ShipRecord = {
  ...plan,
  name: 'Agano class (1943)',
  asOf: 'Agano after her refit at Kure, July 1943: drawn from Yahagi\'s general arrangement with her light guns as refitted',
  parts: [
    ...others,
    ...triple(71.3, -2.7, { plan: 'added', source: BRIDGE_TRIPLES, what: 'triple 25 mm mount' }),
    ...triple(71.3, 2.7, { plan: 'added', source: BRIDGE_TRIPLES, what: 'triple 25 mm mount' }),
    ...twin(32.6, -1.9, { plan: 'added', source: AGANO_1943, what: 'twin 25 mm mount' }),
    ...twin(32.6, 1.9, { plan: 'added', source: AGANO_1943, what: 'twin 25 mm mount' }),
    ...triple(36.2, -3.0, { plan: 'added', source: AGANO_1943, what: 'triple 25 mm mount' }),
    ...triple(36.2, 3.0, { plan: 'added', source: AGANO_1943, what: 'triple 25 mm mount' }),
  ],
  leftOut: [...(plan.leftOut ?? []), { ...funnelMountsOff, source: AGANO_1943 }],
}

/** Yahagi as completed, December 1943: two triple 25 mm before the bridge and the four twins abreast the funnel. */
export const yahagi: ShipRecord = {
  ...plan,
  name: 'Yahagi (as completed)',
  asOf: 'Yahagi as completed, December 1943, from her general arrangement',
  parts: [
    ...others,
    ...triple(71.3, -2.7, { plan: 'added', source: BRIDGE_TRIPLES, what: 'triple 25 mm mount' }),
    ...triple(71.3, 2.7, { plan: 'added', source: BRIDGE_TRIPLES, what: 'triple 25 mm mount' }),
    ...[53.66, 48.5].flatMap((x) => [-1, 1].flatMap((s) => twin(x, s * (x === 48.5 ? 3.2 : 3.3), { plan: 'differs', drawn: 'a triple 25 mm mount, as first read off the plan', source: YAHAGI_TWINS, what: 'twin 25 mm mount' }))),
  ],
}

/** The early 1944 fit, Yahagi from February and Noshiro from March: eight triple 25 mm; the eight singles aren't placed. */
export const aganoEarly1944: ShipRecord = {
  ...plan,
  name: 'Agano class (early 1944)',
  asOf: 'Yahagi and Noshiro after their refits of early 1944: drawn from Yahagi\'s general arrangement with eight triple 25 mm (the eight singles are not placed: no source found gives their stations)',
  parts: [
    ...plan.parts,
    ...triple(71.3, -2.7, { plan: 'added', source: BRIDGE_TRIPLES, what: 'triple 25 mm mount' }),
    ...triple(71.3, 2.7, { plan: 'added', source: BRIDGE_TRIPLES, what: 'triple 25 mm mount' }),
    ...triple(36.2, -3.0, { plan: 'added', source: EARLY_1944, what: 'triple 25 mm mount' }),
    ...triple(36.2, 3.0, { plan: 'added', source: EARLY_1944, what: 'triple 25 mm mount' }),
  ],
}

/**
 * The mid 1944 fit, Noshiro's and Yahagi's from July and Sakawa's as completed, and Yahagi's of 1945: ten triple
 * 25 mm. The two triples the refits of July 1944 added "amidships" (the records of movement) are not placed, as no
 * source found gives their stations, nor are the eighteen singles (28 in Yahagi from December 1944).
 */
export const aganoMid1944: ShipRecord = {
  ...aganoEarly1944,
  name: 'Agano class (mid 1944)',
  asOf: 'Noshiro and Yahagi after their refits of July 1944, and Sakawa as completed: drawn from Yahagi\'s general arrangement with eight of the ten triple 25 mm (the other two, added amidships, and the singles are not placed: no source found gives their stations)',
}
