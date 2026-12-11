import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Oyodo, from NH 86298, "OYODO (Japanese light cruiser, 1942-1945)": a plan and elevation of her (and an exploded
 * view of her superstructure, not used) photographed by the Naval History and Heritage Command, its maker unknown;
 * public domain as the NHHC holds it (Wikimedia Commons; `art/plans/README.md`).
 *
 * The drawing is of her after her refit at Yokosuka of March 1944 as the Combined Fleet's flagship, not as completed,
 * though NHHC's title gives her service dates only: its catapult is about 19 m long (9.5 to 19.2 hundredths of her
 * length), the standard catapult that replaced her 44.5 m one in that refit (Wikipedia (Japanese), "大淀 (軽巡洋艦)",
 * after 鈴木範樹, "軽巡『大淀』に装備された航空兵装", and 世界の艦船's 近代巡洋艦史), and it draws twelve triple 25 mm
 * mounts, her count after that refit (combinedfleet.com, "IJN Oyodo: Tabular Record of Movement": six triples and
 * eleven singles added, 47 barrels), where she was completed with six. The hangar is drawn as it stood, its outside
 * unchanged when it became the staff's quarters. The Imperial Navy's own outboard profile of her as completed (National
 * Diet Library, CPD-1 reel R05, frames 101-102) draws the long catapult reaching from near her stern to the hangar.
 * So `oyodo1944` below is the drawing as traced, and her record as completed (`oyodo`) is put together from it.
 *
 * A clean line drawing with a 50 m scale bar (27.7 pixels to the metre; she is 5,385 pixels long, 192 m). Her hull is
 * the tracer's outline of the plan (`scripts/tracePlan.ts`), the side fittings that stand out over it taken off;
 * every other outline and station is read off the plan at its full size over a grid of hundredths of her length:
 * the turrets from their houses' outlines and where their barrels end, the hangar's outline, the funnel's mouth and
 * casing, the twin 10 cm mounts' sponsons, the triple 25 mm mounts, the bridge level by level from the outlines the
 * plan draws one inside another. Heights are from the drawing's elevation, cut to the plan's columns, above her
 * waterline (the foot of her boot-topping) at the same scale, 8.55 pixels to the foot. The eleven single 25 mm of
 * 1944 are not drawn: the drawing doesn't show them. Her radar is her own (`sensors`), not drawn.
 *
 * The drawing gives her decks no finish, so they follow the practice of the other Imperial Navy cruisers (`LINOLEUM`).
 */

/** A gun house tapered at its front, as the plan draws hers: back, front, half its breadth. */
function house(back: number, front: number, half: number): Point[] {
  return [[back, 0], [back, half], [front - 0.6, half], [front, half * 0.55], [front, 0]]
}

function turret(back: number, front: number, half: number, centre: number, muzzle: number, z0: number, barbetteZ: number, z: number, barrelZ: number): Part {
  return { kind: 'turret', dir: 0, half: house(back, front, half), barbette: [centre, 1.4], barrels: [-0.85, 0, 0.85], muzzle, z0, barbetteZ, z, barrelZ, barrelWidth: 0.22 }
}

/** A triple 25 mm mount, its barrels forward, as the plan draws them; mirrored to port. */
function triple(x: number, y: number, z0: number, z: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 0.6, z0, z: z0 + 2, mirror: true },
    { kind: 'mount', rect: [x - 0.45, x + 0.3, y - 0.45, y + 0.45], dir: 0, barrels: [[x + 0.3, y - 0.3], [x + 0.3, y], [x + 0.3, y + 0.3]], length: 0.9, z, mirror: true },
  ]
}

/** A twin 10 cm mount on its sponson, its barrels forward to where the plan ends them; mirrored to port. */
function twin(x: number, y: number, muzzle: number): Part[] {
  return [
    { kind: 'tub', x, y, r: 1.53, z0: 15, z: 24, mirror: true },
    { kind: 'mount', rect: [x - 0.9, x + 0.9, y - 0.75, y + 0.75], dir: 0, barrels: [[x + 0.9, y - 0.3], [x + 0.9, y + 0.3]], length: Math.round((muzzle - x - 0.9) * 100) / 100, z: 30, mirror: true },
  ]
}

const LINOLEUM =
  "the Imperial Navy's practice for her cruisers' weather decks and superstructure decks, as Alexpl's colour drawing of the heavy cruiser Suzuya in 1944 shows it (Wikimedia Commons, CC BY-SA 3.0; `mogami-aircraft-cruiser.ts`), and as the other light cruisers' records lay it (`nagara.ts`): brown linoleum, with bare steel round the anchor gear and at her stern. NH 86298 gives her decks no finish"

export const oyodo1944: ShipRecord = {
  name: 'Oyodo (1944)',
  asOf: 'after her refit at Yokosuka, March 1944, from NH 86298',
  planLengthFt: 630,
  hull: [
    [0, 0], [0.5, 1.0], [2, 1.89], [4, 2.4], [6, 2.75], [8, 3.0], [10, 3.21], [14, 3.53], [18, 3.76], [30, 4.14], [38, 4.23], [46, 4.25], [56, 4.19], [60, 4.14], [66, 4.04],
    [70, 3.93], [76, 3.66], [84, 3.21], [88, 2.91], [92, 2.54], [94, 2.3], [96, 1.98], [98, 1.44], [99.5, 0.6], [100, 0],
  ],
  hullZ: 15,
  leftOut: [
    {
      what: 'the boats, drawn dashed abreast the funnel and the forward 10 cm mounts, and the davits at her sides',
      at: [46, 62, -4.6, 4.6],
      source: 'the drawing draws the boats only as dashed outlines, swung in under the mounts; their stowage is not drawn plainly enough to place them',
    },
  ],
  parts: [
    // Her weather deck, flush from end to end, 15 feet up amidships (the elevation), its sheer rising to 23 feet at
    // the stem; bare steel forward of the breakwater and at her stern round the crane.
    { kind: 'deck', id: 'upper', surface: 'linoleum', z0: 12, z: 15, hull: { from: 0, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM } },
    { kind: 'deck', id: 'stern', surface: 'steel', z0: 12, z: 15.05, hull: { from: 0, to: 5.4, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    { kind: 'deck', id: 'bow', surface: 'steel', z0: 12, z: 15.05, hull: { from: 88.3, to: 100, inset: 0.1 }, offPlan: { plan: 'added', what: 'its bare steel', source: LINOLEUM } },
    // The stern: the aircraft crane, its jib raised (the elevation: its head 45 feet up), and the bollards.
    { kind: 'jib', from: [0.4, 0], to: [1.5, 0], z: 45 },
    { kind: 'dots', on: 'stern', at: [[4.54, -2.45], [5.0, -2.45], [4.54, 2.45], [5.0, 2.45]], r: 0.2 },
    // The deckhouse at the catapult's after end, 19 feet up, with a triple 25 mm mount a side.
    { kind: 'block', id: 'afterHouse', half: [[5.47, 0], [5.47, 1.55], [6.9, 2.0], [7.2, 2.98], [8.8, 2.98], [9.37, 2.4], [9.37, 0]], z0: 15, z: 19.3, colour: 'upper', receives: true },
    ...triple(8.17, 2.08, 19.3, 22),
    // The catapult, 19 units long on the centre line, on its turntable (the plan's circle), 24 feet up.
    { kind: 'block', circle: [13.09, 0, 0.75], z0: 15, z: 22, colour: 'steel' },
    { kind: 'catapult', x0: 9.47, x1: 19.23, y: 0, width: 0.74, z: 24 },
    // The low house between the catapult and the hangar.
    { kind: 'block', rect: [19.42, 25.37, -1.34, 1.34], z0: 15, z: 18, colour: 'upper', receives: true },
    // A triple 25 mm mount a side on the deck abaft the hangar.
    ...triple(28.25, 2.79, 15, 18),
    // The hangar, its roof 38 feet up, its forward end chamfered; the crane at its after end with its jib lying aft
    // along her starboard side.
    {
      kind: 'deck',
      id: 'hangar',
      surface: 'linoleum',
      z0: 15,
      z: 37.7,
      half: [[30.77, 0], [30.77, 3.53], [41.46, 3.53], [43.13, 2.9], [44.53, 1.45], [44.53, 0]],
      offPlan: { plan: 'added', what: 'its linoleum', source: LINOLEUM },
    },
    { kind: 'jib', from: [30.39, 3.83], to: [19.88, 3.0], z: 30 },
    // Six triple 25 mm mounts on the hangar's roof, three a side.
    ...triple(31.97, 1.81, 37.7, 40),
    ...triple(37.27, 1.81, 37.7, 40),
    ...triple(42.02, 1.81, 37.7, 40),
    // The mainmast's lattice on the hangar's roof, and the two directors fore and aft of it.
    { kind: 'mast', x: 33.18, y: 0, legs: [[32.5, -0.6], [32.5, 0.6], [33.9, -0.6], [33.9, 0.6]], z: 93.6, platform: 0.3, platformZ: 80 },
    { kind: 'block', circle: [31.79, 0, 0.6], z0: 37.7, z: 50, colour: 'upperLight' },
    { kind: 'block', circle: [40.9, 0, 0.75], z0: 37.7, z: 50, colour: 'upperLight' },
    // The searchlight tower between the hangar and the funnel, its lamp 60 feet up.
    { kind: 'block', rect: [44.81, 47.97, -1.2, 1.2], z0: 15, z: 34, colour: 'upper', receives: true },
    { kind: 'mast', x: 46.4, y: 0, legs: [[45.8, -0.5], [45.8, 0.5], [47.0, -0.5], [47.0, 0.5]], z: 56, platform: 0.5, platformZ: 56 },
    { kind: 'searchlight', x: 46.4, y: 0, r: 0.5, z: 59 },
    // The twin 10 cm mounts on their sponsons, two a side, abreast the funnel and the bridge.
    ...twin(46.85, 3.12, 49.55),
    ...twin(57.08, 3.12, 59.13),
    // The single funnel: its casing raked aft from the deck and its mouth, with its grating, 56 feet up.
    { kind: 'block', rect: [48.71, 54.5, -1.25, 1.25], z0: 15, z: 50, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [51.13, 53.55, -1.06, 1.06], z: 56, grating: true },
    // The foremast's lattice abaft the bridge.
    { kind: 'mast', x: 56.62, y: 0, legs: [[56.0, -0.6], [56.0, 0.6], [57.2, -0.6], [57.2, 0.6]], z: 91, platform: 0.3, platformZ: 85 },
    // The bridge level by level: the house from the funnel forward to the second turret, with its forward part
    // widened and tapered; the level with its wings; the compass bridge; the two levels above it; the rangefinder.
    { kind: 'block', id: 'bridge0', half: [[57.64, 0], [57.64, 1.58], [63.6, 1.58], [64.43, 2.42], [67.4, 2.42], [68.33, 0.9], [68.33, 0]], z0: 15, z: 35, colour: 'upper', receives: true },
    ...triple(66.2, 1.62, 35, 37.5),
    { kind: 'block', id: 'bridge1', half: [[58.48, 0], [58.48, 2.0], [59.69, 2.42], [60.99, 2.42], [62.2, 2.0], [63.6, 1.4], [63.6, 0]], z0: 35, z: 42, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 63.0, y: 2.4, r: 0.4, z: 44, mirror: true },
    { kind: 'block', id: 'bridge2', half: [[59.41, 0], [59.41, 1.49], [62.2, 1.49], [62.85, 0.9], [62.85, 0]], z0: 42, z: 52.6, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge3', half: [[59.5, 0], [59.5, 1.12], [61.73, 1.12], [61.73, 0]], z0: 52.6, z: 62, colour: 'upperLight', receives: true },
    { kind: 'block', id: 'bridge4', half: [[59.87, 0], [59.87, 0.84], [61.45, 0.84], [61.45, 0]], z0: 62, z: 69, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [60.62, 0, 0.6], z0: 69, z: 77, colour: 'upperLight' },
    // The main battery: two triple 15.5 cm turrets forward, the second firing over the first from its raised
    // barbette; each house as the plan draws it, its barrels to where the plan ends them.
    turret(74.75, 78.75, 1.49, 76.6, 81.45, 15, 15, 26.7, 24),
    turret(69.45, 72.8, 1.95, 71.0, 76.7, 15, 23, 34.5, 29),
    // The forecastle: the breakwater, the windlass's plate with its two cable lifters, the cables to the hawse
    // pipes, and the bollards.
    { kind: 'line', on: 'bow', points: [[88.33, -2.79], [88.33, 2.79]] },
    { kind: 'block', rect: [88.8, 92.42, -1.21, 1.21], z0: 15, z: 15.6, colour: 'steel', receives: true },
    { kind: 'block', circle: [89.17, 0.46, 0.37], z0: 15.6, z: 16.6, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'bow', points: [[89.6, -0.46], [96.7, -1.16]] },
    { kind: 'chain', on: 'bow', points: [[89.6, 0.46], [96.7, 1.16]] },
    { kind: 'dots', on: 'bow', at: [[93.6, -2.33], [94.0, -2.33], [93.6, 2.33], [94.0, 2.33], [97.4, -0.1], [97.85, -0.1]], r: 0.18 },
  ],
}

const CATAPULT_1943 = 'her catapult as completed, 44.5 m long on the centre line of her quarterdeck (Wikipedia (Japanese), "大淀 (軽巡洋艦)", after 世界の艦船\'s 近代巡洋艦史 and 鈴木範樹, "軽巡『大淀』に装備された航空兵装"), reaching from near her stern to the hangar as the Imperial Navy\'s outboard profile of her as completed draws it (National Diet Library, CPD-1 reel R05, frame 102); its after end placed so it stops short of the hangar'
const REFIT_1944 = 'her refit at Yokosuka of March 1944, which replaced the long catapult with a standard one and added six triple and eleven single 25 mm (combinedfleet.com, "IJN Oyodo: Tabular Record of Movement"; Wikipedia (Japanese), "大淀 (軽巡洋艦)")'

/** What the 1944 refit put on her quarterdeck: the short catapult, its turntable, the deckhouses fore and aft of it with their 25 mm. */
function isQuarterdeck1944(p: Part): boolean {
  if (p.kind === 'catapult') return true
  if (p.kind === 'block' && (p.id === 'afterHouse' || p.circle?.[0] === 13.09 || p.rect?.[0] === 19.42)) return true
  return (p.kind === 'tub' || p.kind === 'mount') && ((p.kind === 'tub' ? p.x : p.rect[0] + 0.45) === 8.17)
}

/** The six triple 25 mm on the hangar's roof. */
function isHangarRoofMount(p: Part): boolean {
  const x = p.kind === 'tub' ? p.x : p.kind === 'mount' ? p.rect[0] + 0.45 : undefined
  return x !== undefined && [31.97, 37.27, 42.02].some((each) => Math.abs(each - x) < 0.01)
}

const roofOff = { what: 'the six triple 25 mm mounts on the hangar\'s roof, three a side', at: [31.2, 42.8, -2.5, 2.5] as [number, number, number, number] }

/**
 * Oyodo as completed, February 1943, put together from the 1944 drawing: the long catapult in place of the short one
 * and its deckhouses, and six triple 25 mm, her number as completed (her record of movement; Lacroix and Wells p. 627;
 * Navypedia). Which six of the drawing's twelve she had then no source found says: the six on the hangar's roof are
 * left out, judging the roof the likeliest place for mounts added later, and the after deckhouse's pair goes with
 * the 1944 catapult; that leaves four of her six drawn, the pairs abaft the hangar and on the bridge (UNSURE).
 */
export const oyodo: ShipRecord = {
  ...oyodo1944,
  name: 'Oyodo',
  asOf: 'as completed in February 1943: put together from NH 86298 (her 1944 fit) with the long catapult and six triple 25 mm',
  parts: [
    ...oyodo1944.parts.filter((p) => !isQuarterdeck1944(p) && !isHangarRoofMount(p)),
    { kind: 'catapult', x0: 7.2, x1: 30.4, y: 0, width: 0.74, z: 22, offPlan: { plan: 'differs', drawn: 'the standard catapult of 1944, 9.47 to 19.23, on its turntable, with deckhouses fore and aft', source: CATAPULT_1943 } },
  ],
  leftOut: [
    ...(oyodo1944.leftOut ?? []),
    { what: 'the short catapult, its turntable and the deckhouses fore and aft of it, with the triple 25 mm a side on the after one', at: [5.4, 25.4, -3.1, 3.1], source: REFIT_1944 },
    { ...roofOff, source: `${REFIT_1944}: six of the drawing's twelve triples were added then; the roof's six are taken as those (UNSURE: no source found places them)` },
  ],
}
