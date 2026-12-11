import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Tromp, from the Nederlandsche Vereenigde Scheepsbouw-Bureaux's "Hr.Ms. Tromp, Bak- en tentdek en hooger gelegen
 * dekken", 1:50 (drawing Z116, archive no. 11356A, August 1939), and the same office's "Bovendek" of her deck plans
 * (1:100) and outboard profile, "Buitenaanzicht" (Z114): Nationaal Archief, Den Haag, Ministerie van Marine:
 * Bouwtekeningen (4.MST), inv. nrs. 3577, 3575 and 3573, public domain (the user's decision, 11 December 2026;
 * `art/plans/README.md`). Each sheet is photographed in parts; the parts were laid in register on the sheet's own
 * lines and joined. The forecastle and tentdek sheet doesn't draw her quarterdeck or the main deck of her waist, so
 * those are laid in from the upper deck plan, scaled to it and set in register by the frame numbers both print on
 * her centre line (within about 0.3 hundredths of her length, checked at her bow, her funnel casing and the waist
 * house).
 *
 * Her hull is measured off the composite plan station by station; her decks, houses, turrets, funnel, boats and
 * fittings are read off it over a grid of hundredths of her length. Each level of her bridge is read off its own
 * inset on the same 1:50 sheet (Onderbrugdek, Brugdek, Vuurleidingdek, Top Comm. Toren, Zoeklichtbordes aan
 * voormast), set in register by her foremast and her B gun, which each inset draws. Heights are read by hand off the
 * outboard profile at the plan's scale, 9.9 pixels to the foot above its waterline (the foot of her boot-topping).
 *
 * The decks are as the sheets mark them: the upper deck plan hatches her quarterdeck and waist as planked (abaft
 * the stern capstan's steel platform); the forecastle and tentdek sheet hatches nothing, so the forecastle, the
 * tentdek and the waist house's top between them, all one level 20 feet up, are steel, as are the levels above.
 *
 * The sheets are of August 1939, a year after she was completed. She fought at Badung Strait on the night of 19/20
 * February 1942 in this fit so far as her written record says: two twin 40 mm aft on the tentdek, two twin 12.7 mm
 * on the fire control deck's wings and her Fokker C.XI-W on the waist house, as the sheets draw them. The 20 mm
 * Oerlikons and US 75 mm guns she was given are recorded without dates (Wikipedia, "HNLMS Tromp (1937)") and came
 * with her refits after the damage of that night, so none are drawn.
 *
 * Tier: a first tracing reaching for full ("Tracing tiers", tier 2): every level of her bridge is a part of its own
 * from its inset, and her boats, tubes and deck fittings are drawn, but the shapes are read over the grid rather than
 * taken from the tracer's faces, and her small fittings (ladders, ventilators, lockers, davits) are not drawn.
 */

/** A gun house as the plan draws them: flat at the face the barrels leave, its back corners cut off. */
function house(face: number, back: number, half: number): Point[] {
  const d = back > face ? 1 : -1
  const pts: Point[] = [[face, 0], [face, half], [back - d * 0.45, half], [back - d * 0.1, half * 0.62], [back, half * 0.4], [back, 0]]
  return d === 1 ? pts : pts.reverse()
}

/** Her hull, measured off the composite plan (`tromp-nlna-1939.png`); her sister Jacob van Heemskerck's too. */
export const TROMP_HULL: Point[] = [
  [0, 0], [0.5, 1.3], [1, 1.87], [2, 2.45], [3, 2.82], [4, 3.05], [6, 3.34], [8, 3.5], [10, 3.7], [12, 3.85], [15, 4.0], [18, 4.12], [22, 4.24], [26, 4.38],
  [30, 4.4], [36, 4.4], [40, 4.4], [44, 4.45], [46, 4.55], [50, 4.59], [62, 4.59], [66, 4.56], [70, 4.52], [74, 4.47], [78, 4.38], [80, 4.27], [83, 4.1],
  [86, 3.95], [89, 3.55], [92, 3.02], [94, 2.54], [96, 1.91], [98, 1.2], [99, 0.73], [100, 0],
]

/** Her decks, as the sheets draw them; Jacob van Heemskerck's too, whose deck plan of March 1940 (inv. 3493) draws the same forecastle, tentdek and waist. */
export const TROMP_DECKS: Part[] = [
  // The upper deck, 12.5 feet up (the profile): the steel platform round the stern capstan and anchor, then the
  // planking of the quarterdeck and the waist, as the upper deck plan hatches them.
  { kind: 'deck', id: 'stern', surface: 'steel', z0: 10, z: 12.5, hull: { from: 0, to: 7.1, inset: 0.1 } },
  { kind: 'deck', id: 'upperDeck', surface: 'planking', z0: 10, z: 12.5, hull: { from: 7.1, to: 46, inset: 0.1 } },
  // The tentdek and the forecastle, one level 20 feet up (the profile), joined over the waist by the narrow house
  // the aircraft stands on: the tentdek's round after end, its sides running in to the house at 29.2 and out again
  // to the forecastle's sides at 45.
  {
    kind: 'deck',
    id: 'forecastle',
    surface: 'steel',
    z0: 12.5,
    z: 20,
    half: [
      [17.5, 0], [17.6, 1.3], [17.9, 2.2], [18.4, 2.9], [19.2, 3.5], [20.3, 3.95], [21.5, 4.18], [23, 4.25], [26, 4.36], [29.2, 4.38], [35.9, 1.33], [38.65, 1.33],
      [45.0, 4.5], [50, 4.57], [62, 4.57], [66, 4.54], [70, 4.5], [74, 4.45], [78, 4.36], [80, 4.25], [83, 4.08], [86, 3.93], [89, 3.53], [92, 3.0], [94, 2.52],
      [96, 1.89], [98, 1.18], [99, 0.71], [99.9, 0],
    ],
  },
]

export const tromp: ShipRecord = {
  name: 'Tromp',
  asOf: 'February 1942: her deck plans and profile of August 1939, her fit unchanged to Badung Strait',
  planLengthFt: 433.1,
  hull: TROMP_HULL,
  hullZ: 12.5,
  parts: [
    ...TROMP_DECKS,
    // The quarterdeck's fittings: the stern capstan, the bollards and the hatch forward of Y.
    { kind: 'block', circle: [6.05, 0, 0.3], z0: 12.5, z: 14, colour: 'upperLight' },
    { kind: 'dots', on: 'stern', at: [[4.6, -1.6], [5.4, -1.6], [4.6, 1.55], [5.4, 1.55]], r: 0.2 },
    { kind: 'dots', on: 'upperDeck', at: [[11.9, -3.3], [12.7, -3.3], [11.9, 3.3], [12.7, 3.3]], r: 0.2 },
    { kind: 'block', rect: [8.2, 9.1, -0.9, 0.8], z0: 12.5, z: 14, colour: 'steel' },
    // Y turret on the quarterdeck, trained aft: the upper deck plan draws its seat (14.5 to 17.5), the profile its
    // house (13.9 to 16.9, 19.9 feet up) and barrels (to 10.4, 17.2 feet up).
    { kind: 'turret', dir: 180, half: house(13.9, 16.9, 1.25), barbette: [15.5, 1.1], barrels: [-0.33, 0.33], muzzle: 10.4, z0: 12.5, barbetteZ: 12.5, z: 19.9, barrelZ: 17.2 },
    // The tentdek's after end: the two twin 40 mm (the sheet's "40 m/m dubbel mitrailleur"), trained aft, 25 feet
    // to their tops (the profile); the rangefinder on its pedestal on the centre line ("afstandmeter 4 m"), its arms
    // 31 feet up; the boats in their chocks either side.
    { kind: 'mount', rect: [19.9, 21.5, -2.85, -0.9], dir: 180, barrels: [[19.9, -2.05], [19.9, -1.7]], length: 1.3, z: 25, mirror: true },
    { kind: 'block', rect: [27.9, 29.4, -0.6, 0.6], z0: 20, z: 28, colour: 'upper', receives: true },
    { kind: 'block', rect: [27.3, 30.3, -0.15, 0.15], z0: 29.5, z: 31, colour: 'upperLight' },
    { kind: 'block', capsule: [23.4, 27.0, -3.6, -2.05], z0: 20, z: 23.5, colour: 'boat', mirror: true },
    // The engine room skylight and the searchlight tower at the tentdek's forward end.
    { kind: 'block', rect: [30.0, 33.75, -1.05, 1.05], z0: 20, z: 23, colour: 'steel' },
    { kind: 'block', circle: [34.3, 0, 0.7], z0: 20, z: 32.5, colour: 'upper', receives: true },
    { kind: 'searchlight', x: 34.3, y: 0, r: 0.35, z: 34 },
    // The two triple torpedo tube mounts on the waist's main deck (the upper deck plan's "drieling
    // torpedolanceerbuis voor torpedo's van 53,34 c/m"), trained fore and aft, on their round seats.
    { kind: 'block', circle: [38.87, -3.1, 1.3], z0: 12.5, z: 13.5, colour: 'steel', mirror: true },
    { kind: 'block', capsule: [36.3, 42.4, -3.75, -3.4], z0: 14, z: 16.7, colour: 'upper', mirror: true },
    { kind: 'block', capsule: [36.3, 42.4, -3.28, -2.93], z0: 14, z: 16.7, colour: 'upper', mirror: true },
    { kind: 'block', capsule: [36.3, 42.4, -2.81, -2.46], z0: 14, z: 16.7, colour: 'upper', mirror: true },
    // The waist house: the boat ("Sloep B II") under the Fokker C.XI-W, as the sheet draws them.
    { kind: 'block', capsule: [36.0, 43.6, -0.85, 0.85], z0: 20, z: 25, colour: 'boat' },
    { kind: 'aircraft', spanM: 13, at: [[39.6, 0]], z: 30 },
    // Forward of the waist: the boiler room skylight, the derrick's two legs either side of it with its booms stowed
    // forward, the bitts and the big boats in four rows.
    { kind: 'block', rect: [44.2, 48.07, -1.05, 1.05], z0: 20, z: 23, colour: 'steel' },
    { kind: 'mast', x: 46.6, y: 0, legs: [[46.6, -2.55], [46.6, 2.55]], z: 70, platform: 0.3, platformZ: 43 },
    { kind: 'jib', from: [46.6, -2.55], to: [53.3, -1.4], z: 45, width: 0.2 },
    { kind: 'jib', from: [46.6, 2.55], to: [53.3, 1.4], z: 45, width: 0.2 },
    { kind: 'block', capsule: [49.85, 55.95, -4.4, -2.9], z0: 20, z: 24.5, colour: 'boat', mirror: true },
    { kind: 'block', capsule: [49.85, 55.95, -2.2, -0.6], z0: 20, z: 24.5, colour: 'boat', mirror: true },
    // The funnel on its casing, 49 feet to its raked top (the profile), and the searchlight platforms abaft it, 35 feet
    // up, with the 120 cm searchlights ("Z.L. 1200").
    { kind: 'block', rect: [57.0, 65.8, -2.25, 2.25], z0: 20, z: 26, colour: 'steel', receives: true },
    { kind: 'funnel', oval: [58.5, 64.56, -1.75, 1.75], z: 49 },
    { kind: 'block', capsule: [55.3, 57.6, -2.9, -0.8], z0: 26, z: 35, colour: 'steel', mirror: true, receives: true },
    { kind: 'searchlight', x: 56.3, y: -1.85, r: 0.5, z: 38, mirror: true },
    // The two 28-foot boats either side of the funnel casing: the motor boat to port, the commander's boat to
    // starboard.
    { kind: 'block', capsule: [59.2, 65.7, -4.2, -2.6], z0: 20, z: 24, colour: 'boat' },
    { kind: 'block', capsule: [59.2, 65.5, 2.6, 4.4], z0: 20, z: 24, colour: 'boat' },
    // The forward superstructure, level by level. The house on the forecastle (20 to 27.5 feet), its front rounded.
    { kind: 'block', id: 'fwdHouse', half: [[67.2, 0], [67.2, 2.9], [79.6, 2.9], [80.3, 2.5], [80.9, 1.6], [81.2, 0]], z0: 20, z: 27.5, colour: 'steel', receives: true },
    // The Onderbrugdek, 27.5 feet up: broader than the house under it, out almost to her sides, its rounded front
    // round B gun (its inset).
    {
      kind: 'block',
      id: 'onderbrugdek',
      half: [[65.9, 0], [65.9, 4.37], [76.3, 4.37], [77.3, 4.0], [78.47, 3.65], [79.6, 3.1], [80.4, 2.4], [81.0, 1.5], [81.3, 0.6], [81.3, 0]],
      z0: 26.5,
      z: 27.5,
      colour: 'steel',
      receives: true,
    },
    // B gun on it, trained forward (its house from the inset, its heights from the profile).
    { kind: 'turret', dir: 0, half: house(79.6, 76.4, 1.25), barbette: [78.47, 1.0], barrels: [-0.34, 0.34], muzzle: 83.4, z0: 27.5, barbetteZ: 27.5, z: 36.3, barrelZ: 33.1 },
    // The officers' cabins on the Onderbrugdek, 27.5 to 35 feet, their front rounded.
    { kind: 'block', id: 'cabins', half: [[66.7, 0], [66.7, 3.0], [74.4, 3.0], [75.3, 2.6], [75.9, 1.8], [76.4, 0.9], [76.4, 0]], z0: 27.5, z: 35, colour: 'upper', receives: true },
    // The Brugdek, 35 feet up (its inset): its pointed after end round the foremast, its broad rounded front, and on
    // it the chart house and wheelhouse (35 to 42 feet), the round night signalling platforms either side and the
    // house round the mast carrying the fire control deck's after end.
    {
      kind: 'block',
      id: 'brugdek',
      half: [[65.76, 0], [66.7, 2.75], [67.68, 2.8], [67.68, 4.5], [68.57, 4.57], [70.23, 4.63], [72.1, 4.37], [73.66, 3.64], [74.7, 2.7], [75.22, 1.98], [75.64, 1.35], [75.69, 0]],
      z0: 34,
      z: 35,
      colour: 'steel',
      receives: true,
    },
    { kind: 'block', id: 'chartHouse', half: [[69.1, 0], [69.1, 1.4], [69.6, 1.93], [74.9, 1.93], [75.6, 1.2], [75.6, 0]], z0: 35, z: 41.2, colour: 'upper', receives: true },
    { kind: 'block', rect: [65.9, 69.1, -1.3, 1.3], z0: 35, z: 41.2, colour: 'upper', receives: true },
    { kind: 'tub', x: 70.65, y: -3.4, r: 0.68, z0: 35, z: 36.5, mirror: true },
    // The Vuurleidingdek, 42.2 feet up (its inset): round the mast aft, the rounded wings with the twin 12.7 mm machine
    // guns and the narrow walkways out to her sides, and forward of them the deck round the command tower.
    { kind: 'block', id: 'vuurleidingdek', half: [[65.8, 0], [65.8, 0.45], [66.7, 1.34], [68.5, 1.34], [68.5, 1.94], [75.0, 1.94], [75.7, 1.39], [75.7, 0]], z0: 41.2, z: 42.2, colour: 'steel', receives: true },
    { kind: 'block', circle: [69.7, -2.0, 1.2], z0: 41.2, z: 42.2, colour: 'steel', mirror: true, receives: true },
    { kind: 'block', rect: [69.35, 70.05, -4.0, -2.6], z0: 41.2, z: 42.2, colour: 'steel', mirror: true },
    { kind: 'mount', rect: [69.1, 69.7, -2.3, -1.8], dir: 0, barrels: [[69.7, -2.15], [69.7, -1.95]], length: 1.0, z: 44, mirror: true },
    // The command tower, 42.2 to 49.7 feet, and on its top (the Top Comm. Toren inset) the 6 m rangefinder across
    // her, 51.5 to 53 feet up.
    { kind: 'block', id: 'commandTower', oval: [72.24, 74.8, -1.05, 1.05], z0: 42.2, z: 49.7, colour: 'upper', receives: true },
    { kind: 'block', circle: [72.9, 0, 0.6], z0: 49.7, z: 51.3, colour: 'upperLight' },
    { kind: 'block', rect: [72.75, 73.05, -2.3, 2.3], z0: 51.5, z: 53, colour: 'upperLight' },
    // The foremast, 98.5 feet to its truck, and the searchlight platform on it, 76 feet up (its inset; the 120 cm
    // searchlight forward of the mast).
    { kind: 'mast', x: 66.7, y: 0, legs: [], z: 98.5, platform: 0.3, platformZ: 90 },
    { kind: 'block', capsule: [65.5, 69.4, -1.3, 1.3], z0: 75, z: 76.5, colour: 'steel', receives: true },
    { kind: 'searchlight', x: 67.85, y: 0, r: 0.5, z: 80 },
    // A gun on the forecastle, trained forward, and the breakwater curved round before it.
    { kind: 'turret', dir: 0, half: house(85.4, 82.26, 1.24), barbette: [84.36, 1.0], barrels: [-0.38, 0.38], muzzle: 89.0, z0: 20, barbetteZ: 20, z: 29, barrelZ: 26.2 },
    {
      kind: 'block',
      poly: [[84.8, -3.05], [86.1, -2.35], [86.85, -1.3], [87.15, 0], [86.85, 1.3], [86.1, 2.35], [84.8, 3.05], [84.7, 2.92], [85.95, 2.25], [86.68, 1.25], [86.98, 0], [86.68, -1.25], [85.95, -2.25], [84.7, -2.92]],
      z0: 20,
      z: 23,
      colour: 'steel',
    },
    // The forecastle's fittings: the bollards, the two capstans with their cables running forward to the hawse pipes.
    { kind: 'dots', on: 'forecastle', at: [[82.4, -3.57], [82.9, -3.57], [82.4, 3.57], [82.9, 3.57], [91.75, -2.5], [92.3, -2.5], [91.75, 2.45], [92.3, 2.45]], r: 0.2 },
    { kind: 'block', circle: [90.5, -0.87, 0.5], z0: 20, z: 21.5, colour: 'upperLight', mirror: true },
    { kind: 'chain', on: 'forecastle', points: [[90.95, -0.8], [95.3, -0.4]] },
    { kind: 'chain', on: 'forecastle', points: [[90.95, 0.8], [95.3, 0.4]] },
  ],
  leftOut: [
    { what: 'the boats swung out on their davits abreast the tentdek (23 to 27) and the accommodation ladders, painted out of the plan', at: [22.5, 28, -5.9, 5.9], source: 'the record draws what stands inside her hull; the plan draws them swung out, as they were in harbour' },
    { what: 'the arcs round each turret and A gun marking their training limits, construction lines', at: [8, 90, -4.5, 4.5], source: 'the plan itself: drawn lines, not fittings' },
  ],
}
