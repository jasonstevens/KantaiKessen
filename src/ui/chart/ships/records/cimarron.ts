import type { Part, Point, ShipRecord } from '../record.ts'

/** A 5-inch/38 in its enclosed single mount, on its own deck or platform at `z0`, trained fore (0) or aft (180). */
function fiveInch(x: number, z0: number, dir: 0 | 180, offPlan?: Part['offPlan']): Part[] {
  return [
    { kind: 'block', circle: [x, 0, 1.15], z0, z: z0 + 9, colour: 'upper', receives: true, ...(offPlan && { offPlan }) },
    { kind: 'gun', x, y: 0, r: 0.35, dir, length: 3.2, z: z0 + 6, ...(offPlan && { offPlan }) },
  ]
}

/** Her main deck's height amidships, and the poop's and forecastle's, in feet above the waterline. */
const MAIN = 9
const POOP = 19.5
const FORECASTLE = 22

/** The two 5-inch guns forward and the two aft, as the plan draws them: one array a gun. */
const GUN_A = fiveInch(84.1, 29, 0)
const GUN_B = fiveInch(88.9, FORECASTLE, 0)
const GUN_C = fiveInch(8.35, 38, 180)
const GUN_D = fiveInch(25.5, 34, 0)

/**
 * The Cimarron class, from Cimarron's (AO-22) general arrangement, Philadelphia Navy Yard, 2 November 1939 (US Navy,
 * public domain; the National Archives' scan, from the Internet Archive; `art/plans/README.md`): blueprints of her
 * main deck (sheet 3), of her forecastle, poop and the decks above them (sheet 2), and her inboard profile (sheet 1).
 * Her hull is the main deck plan's outline by `scripts/tracePlan.ts`, the bulwark stubs it draws over her side at
 * the forecastle taken off. The poop's, bridge deck's and forecastle's ends, the pump house and the house under the
 * forward gun platform are read off the main deck plan over a grid of hundredths of her length; the levels above
 * them off sheet 2's separate deck plans, each laid on the main deck by the end it shares with it (the poop's front,
 * the bridge's front, the forecastle's break), as simple shapes; the funnel, masts and guns stand where the inboard
 * profile draws them, which lies in register with the main deck plan amidships and at the pump house. Heights are
 * the profile's (5.88 pixels of its scan to the foot, the guns' axes as it writes them above the base line), less her
 * full-load draught of 32 feet.
 *
 * Her battery is the profile's four 5-inch/38: two forward, the after one on a platform over a house before the
 * forecastle and firing over the other on the forecastle, and two aft, one on the poop house's top abaft the funnel
 * trained aft, one on a platform at the house's fore end. A first tracing: her tank deck's hatches and valves, her
 * boats and booms, rails, ventilators and the sheer of her decks (flat here) are left out, and the 40 mm and 20 mm
 * guns of 1942-45 (her class's data), which the plan of 1939 doesn't draw.
 */
export const cimarron: ShipRecord = {
  name: 'Cimarron class',
  asOf: 'as in her general arrangement of November 1939',
  planLengthFt: 553,
  hull: [[0, 0.4], [0.6, 1.81], [1, 2.1], [1.5, 2.75], [2, 3.15], [3, 3.72], [4, 4.12], [5, 4.42], [7, 4.92], [10, 5.53], [13, 5.94], [16, 6.24], [20, 6.5], [25, 6.66], [30, 6.8], [35, 6.88], [40, 6.9], [50, 6.9], [60, 6.9], [65, 6.88], [70, 6.83], [75, 6.39], [78, 5.95], [80, 5.62], [82, 5.23], [84, 4.9], [86, 4.36], [88, 4.0], [90, 3.62], [92, 3.2], [94, 2.65], [95, 2.2], [96, 1.92], [97, 1.73], [98, 1.5], [99, 1.2], [99.5, 0.9], [100, 0]],
  hullZ: MAIN - 4,
  parts: [
    // The main deck, the poop over her engines and the forecastle.
    { kind: 'deck', id: 'main', surface: 'steel', z0: MAIN - 4, z: MAIN, hull: { from: 0, to: 100, inset: 0.1 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: MAIN, z: POOP, half: [[0.3, 0], [0.3, 0.6], [1, 2.0], [2, 3.05], [4, 4.02], [7, 4.82], [10, 5.43], [16, 6.14], [20, 6.4], [24.8, 6.55], [25.3, 4], [25.7, 0]] },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: MAIN, z: FORECASTLE, hull: { from: 88, to: 100, inset: 0.1 } },
    // The pump house before the poop, and the house under the forward gun platform.
    { kind: 'block', rect: [27.5, 29.1, -1.7, 1.7], z0: MAIN, z: MAIN + 9, colour: 'upper', receives: true },
    { kind: 'block', rect: [82.4, 88, -1.65, 1.65], z0: MAIN, z: 29, colour: 'upper', receives: true },
    // The poop house in two tiers (the superstructure deck and the house top), the funnel through them, and the
    // after gun platform at the house's fore end.
    { kind: 'block', half: [[7.9, 0], [7.9, 4.5], [10, 5.5], [25, 5.6], [25, 0]], z0: POOP, z: 27, colour: 'upper', receives: true },
    { kind: 'block', half: [[8, 0], [8, 3.6], [9.8, 5.0], [23.5, 5.0], [23.5, 0]], z0: 27, z: 38, colour: 'upper', receives: true },
    { kind: 'block', circle: [25.5, 0, 2.1], z0: 27, z: 34, colour: 'steel', receives: true },
    { kind: 'funnel', oval: [10.8, 14.8, -1.9, 1.9], z: 70.7, blackTop: true },
    // The bridge deck, full breadth, and the bridge on it: the house under the upper bridge deck, the house on it,
    // the navigating bridge deck with its wings, and the pilot house.
    { kind: 'block', rect: [59.7, 67.4, -6.8, 6.8], z0: MAIN, z: 17, colour: 'upper', receives: true },
    { kind: 'block', half: [[59.6, 0], [59.6, 6.4], [66.8, 6.6], [67.4, 5.0], [67.4, 0]], z0: 17, z: 25, colour: 'upper', receives: true },
    { kind: 'block', rect: [60.6, 66.4, -2.8, 2.8], z0: 25, z: 32, colour: 'upper', receives: true },
    { kind: 'block', half: [[60.8, 0], [60.8, 3.2], [65.3, 3.2], [65.5, 6.85], [67, 6.85], [67.4, 5], [67.4, 0]], z0: 32, z: 33, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [60.8, 65.5, -2.7, 2.7], z0: 33, z: 40.6, colour: 'upperLight', receives: true },
    // The catwalk on the centre line, from the poop to the bridge and on to the forecastle.
    { kind: 'block', rect: [25.7, 59.7, -0.36, 0.36], z0: 16, z: 17, colour: 'upperLight' },
    { kind: 'block', rect: [67.4, 88, -0.36, 0.36], z0: 16, z: 17, colour: 'upperLight' },
    // The mainmast and the cargo mast on the tank deck, and the foremast.
    { kind: 'mast', x: 41, y: 0, legs: [], z: 70.4, platform: 0.5, platformZ: 58.5 },
    { kind: 'mast', x: 52, y: 0, legs: [], z: 52.5, platform: 0.4, platformZ: 50 },
    { kind: 'mast', x: 79.1, y: 0, legs: [], z: 70, platform: 0.5, platformZ: 60 },
    // The 5-inch guns.
    ...GUN_A,
    ...GUN_B,
    ...GUN_C,
    ...GUN_D,
  ],
}

/**
 * Cimarron's record for a sister class built on a Maritime Commission tanker's hull, at her own length and beam
 * (each a share of her length, so her breadth is scaled to her own), with her own battery from her class's data: the
 * 5-inch aft kept, the three others taken off, and her 3-inch guns placed in pairs on the forecastle and at the poop
 * house's fore end, which no plan of hers places.
 */
function sister(name: string, lengthFt: number, beamShare: number, source: string): ShipRecord {
  const scale = beamShare / (22.9 / 168.6)
  const off = (where: string): Part['offPlan'] => ({ plan: 'added', what: `3-inch/50 ${where}`, source: `${source}; its station judged` })
  const threeInch = (x: number, y: number, z0: number, where: string): Part[] => [
    { kind: 'tub', x, y, r: 0.9, z0, z: z0 + 3, mirror: true, offPlan: off(where) },
    { kind: 'gun', x, y, r: 0.3, dir: x > 50 ? 20 : 160, length: 2, z: z0 + 6, mirror: true, offPlan: off(where) },
  ]
  const dropped = new Set<Part>([...GUN_A, ...GUN_B, ...GUN_D])
  const scaleY = (point: Point): Point => [point[0], Math.round(point[1] * scale * 100) / 100]
  return {
    ...cimarron,
    name,
    asOf: `Cimarron's record of November 1939, at ${name.replace(' class', '')}'s own length and beam, with her own guns`,
    planLengthFt: lengthFt,
    hull: cimarron.hull.map(scaleY),
    parts: [
      ...cimarron.parts.filter(part => !dropped.has(part)).map((part): Part => {
        if (part.kind === 'block' && part.rect) return { ...part, rect: [part.rect[0], part.rect[1], part.rect[2] * scale, part.rect[3] * scale] }
        if ((part.kind === 'block' || part.kind === 'deck') && part.half) return { ...part, half: part.half.map(scaleY) }
        return part
      }),
      ...threeInch(93, 1.6, FORECASTLE, 'on the forecastle'),
      ...threeInch(24, 4.4, 27, 'at the poop house\'s fore end'),
    ],
    leftOut: [
      { what: 'two 5-inch/38 forward', at: [82.4, 90, -2, 2], source: `${source}: one 5-inch/38` },
      { what: 'the 5-inch/38 at the poop house\'s fore end', at: [23.4, 27.6, -2.1, 2.1], source: `${source}: one 5-inch/38` },
    ],
  }
}

/** The Kennebec class, the Maritime Commission's T2 tanker taken over: Cimarron's record at her length and beam. */
export const kennebec = sister('Kennebec class', 501.6, 20.7 / 152.9, "her class's data (`src/data/classes/kennebec.json`): one 5-inch/38 and four 3-inch/50")

/** The Suamico class, the T2-SE-A1 tanker taken over: Cimarron's record at her length and beam. */
export const suamico = sister('Suamico class', 523.6, 20.7 / 159.6, "her class's data (`src/data/classes/suamico.json`): one 5-inch/38 and four 3-inch/50")
