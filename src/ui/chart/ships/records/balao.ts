import type { Part, ShipRecord } from '../record.ts'

/**
 * The Balao class, from Sand Lance's (SS-381) booklet of general plans, Portsmouth Navy Yard, July 1943
 * (`art/plans/README.md`): the main deck plate for her plan and the outboard profile for her heights, both at 1/8
 * inch to the foot. She is drawn as the fleet boats stood in 1943-44, their conning tower fairwater cut down to two
 * open platforms, a 20 mm gun on each, with the periscope shears between them, and the deck gun on the casing before
 * it.
 *
 * Her hull is her outer hull as the plan draws it, measured column by column off the plan's outline (the tracer's
 * own hull breaks on the faint line aft); the casing, the fairwater and the gun are read off the plan over a grid of
 * hundredths of her length, as simple shapes, with heights off the profile (about 11.2 pixels to the foot, the
 * waterline its D.W.L.). A first tracing: her limber holes, rails, capstans, hatches and the marker buoys are left
 * out, and her bow planes, which the plan draws rigged out and she housed on the surface.
 *
 * The Gato and Tench classes take the same record with their own deck gun (`gato`, `tench` below): the three were
 * one design outside the pressure hull, and their class data records no other difference that shows from overhead.
 */
const DECK = 8

/** The deck gun's part, as the plan draws Sand Lance's 4-inch on the casing before the fairwater. */
const deckGun = { kind: 'gun', x: 70, y: 0, r: 0.6, dir: 0, length: 5, z: 12 } as const

export const balao: ShipRecord = {
  name: 'Balao class',
  asOf: 'as in the booklet of general plans of July 1943 (Sand Lance)',
  planLengthFt: 311.75,
  hull: [[0, 0.1], [0.3, 0.22], [0.6, 0.36], [1, 0.52], [1.5, 0.69], [2, 0.85], [3, 1.08], [4, 1.25], [5, 1.35], [7, 1.58], [10, 1.9], [13, 2.2], [16, 2.48], [20, 2.85], [25, 3.27], [30, 3.64], [35, 3.96], [40, 4.2], [45, 4.35], [50, 4.4], [55, 4.35], [60, 4.15], [65, 3.85], [70, 3.45], [75, 3.0], [80, 2.55], [84, 2.32], [88, 2.01], [91, 1.69], [94, 1.3], [96, 1], [97.5, 0.75], [98.5, 0.56], [99.3, 0.35], [100, 0]],
  hullZ: 4,
  parts: [
    // The casing, flared at the deck gun.
    { kind: 'deck', id: 'casing', surface: 'planking', z0: 4, z: DECK, half: [[7.6, 0], [10, 0.75], [15, 1.3], [20, 1.8], [25, 2.05], [30, 2.25], [40, 2.27], [50, 2.3], [55, 2.45], [60, 2.58], [66.8, 2.6], [70, 3.1], [71.6, 2.6], [75, 2.6], [78, 2.3], [80, 2.07], [85, 1.78], [90, 1.33], [95, 0.75], [98, 0.34], [99.6, 0]] },
    // The fairwater, its after (cigarette deck) and forward platforms, the bridge between them and the shears.
    { kind: 'block', id: 'fairwater', half: [[56.3, 0], [58, 0.9], [60.2, 1.5], [64.8, 1.5], [65.6, 1.2], [66, 0.7], [66.2, 0]], z0: DECK, z: 14, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', capsule: [59.8, 64, -1.1, 1.1], z0: 14, z: 18.7, colour: 'upper', receives: true },
    { kind: 'block', rect: [60, 62.4, -0.45, 0.45], z0: 18.7, z: 31, colour: 'upperLight' },
    { kind: 'mast', x: 60.6, y: 0, legs: [], z: 45, platform: 0.15, platformZ: 31 },
    { kind: 'mast', x: 61.8, y: 0, legs: [], z: 45, platform: 0.15, platformZ: 31 },
    // The two 20 mm guns, on the platforms.
    { kind: 'gun', x: 57.2, y: 0, r: 0.25, dir: 180, length: 2, z: 16 },
    { kind: 'gun', x: 65.3, y: 0, r: 0.25, dir: 0, length: 2, z: 16 },
    // The 4-inch deck gun.
    deckGun,
  ],
}

/** Balao's record with another deck gun in the 4-inch's place, from a sister class's own data. */
function withDeckGun(name: string, asOf: string, gun: Part, what: string): ShipRecord {
  return {
    ...balao,
    name,
    asOf,
    parts: balao.parts.map(part => (part === deckGun ? { ...gun, offPlan: { plan: 'differs', what, drawn: 'a 4-inch gun', source: `her class's data (\`src/data/classes/\`): ${what}` } } as Part : part)),
  }
}

/** The Gato class: Balao's record with her 3-inch/50 deck gun. */
export const gato = withDeckGun('Gato class', "Balao's record of July 1943, with the Gato class's 3-inch gun", { kind: 'gun', x: 70, y: 0, r: 0.5, dir: 0, length: 4, z: 11.5 }, '3-inch/50 deck gun')

const JOHNSTON = 'D. L. Johnston, "A Visual Guide to the U.S. Fleet Submarines, Part One: Gato Class" (2010), Mods 1 and 2'

/**
 * The Gato class as she went to war, to the end of 1942: Balao's record with her conning tower fairwater whole, its
 * plating carried up round the bridge and the cigarette deck abaft it (Johnston's Mods 1 and 2: the cigarette deck's
 * plating came off from April 1942, the bridge's not on a wide scale until late 1942), so no 20 mm guns on open
 * platforms; and her 3-inch gun in its normal place then, on the casing abaft the fairwater, its station as the
 * Sargo class's booklet (Sealion's) sets it behind the fairwater's after end, so the casing has no flare forward for
 * it. No plan of a Gato in this fit was found, so every change is marked.
 */
export const gato1942: ShipRecord = {
  ...balao,
  name: 'Gato class',
  asOf: "Balao's record of July 1943, with the Gato class's whole fairwater and 3-inch gun aft of 1942",
  parts: [
    ...balao.parts.flatMap((part): Part[] => {
      if (part === deckGun) return []
      if (part.kind === 'gun') return []
      if (part.kind === 'deck' && part.half) return [{ ...part, half: part.half.filter(([x]) => x !== 70) }]
      if (part.kind === 'block' && part.id === 'fairwater') return [{ ...part, z: 18.7, offPlan: { plan: 'differs', what: 'the fairwater whole, plated up round the bridge and the cigarette deck', drawn: 'cut down to open platforms', source: JOHNSTON } }]
      return [part]
    }),
    { kind: 'block', circle: [52.6, 0, 0.9], z0: DECK, z: DECK + 1, colour: 'steel', receives: true, offPlan: { plan: 'differs', what: 'the 3-inch gun abaft the fairwater', drawn: 'the deck gun before it', source: `${JOHNSTON}: "the normal position of the 3-inch/50 cal deck gun" aft; the station Sealion's booklet's (\`src/data/classes/sargo.json\`)` } },
    { kind: 'gun', x: 52.6, y: 0, r: 0.5, dir: 180, length: 4, z: 11.5, offPlan: { plan: 'differs', what: 'the 3-inch gun abaft the fairwater', drawn: 'the deck gun before it', source: `${JOHNSTON}: "the normal position of the 3-inch/50 cal deck gun" aft` } },
  ],
}

/** The Tench class: Balao's record with her 5-inch/25 deck gun. */
export const tench = withDeckGun('Tench class', "Balao's record of July 1943, with the Tench class's 5-inch gun", { kind: 'gun', x: 70, y: 0, r: 0.75, dir: 0, length: 3.4, z: 12.5 }, '5-inch/25 deck gun')
