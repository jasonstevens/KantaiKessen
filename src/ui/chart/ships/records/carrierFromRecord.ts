import type { OffPlan, Part, Point, ShipRecord } from '../record.ts'

/**
 * A carrier put together from the written record, for one no plan could be found for: her flight deck to its
 * recorded length and width, her island on its recorded side, her funnels, lifts and gun mounts in about their
 * recorded places. Nothing here is traced, and every part says so (`offPlan`); a record made this way
 * is to be replaced by a tracing when a plan turns up (`art/plans/README.md`, "No plan").
 */
/** Every part of such a record: there is no plan, so all of it is taken from her written record. */
const RECORD: OffPlan = { plan: 'added', source: 'her written record: no plan of her was found' }

export interface CarrierFigures {
  name: string
  lengthFt: number
  /** Half her beam at the waterline, in hundredths of her length, as every distance here. */
  beam: number
  /** The flight deck: where it starts and ends, half its width amidships, at its after end and at its fore end. */
  deck: { from: number; to: number; half: number; aft: number; fore: number }
  /** Heights in feet above the water: her side, and the flight deck. */
  sideZ: number
  deckZ: number
  island: { from: number; to: number; side: 'port' | 'starboard' }
  /** Each funnel's fore and aft ends; they turn out and down over the starboard side. */
  funnels: Array<[number, number]>
  lifts: Array<{ x: number; length: number; width: number }>
  /** Stations of the twin heavy anti-aircraft mounts, the same on both sides. */
  mounts: number[]
  /** Stations of the 8-inch casemates low in her sides aft, the same on both sides. */
  casemates: number[]
}

const HULL: Point[] = [[0, 0], [0.5, 0.4], [2, 0.65], [5, 0.82], [10, 0.93], [20, 1], [65, 1], [75, 0.92], [82, 0.8], [88, 0.63], [92, 0.48], [96, 0.28], [98.5, 0.12], [100, 0]]

export function carrierFromRecord(figures: CarrierFigures): ShipRecord {
  const { beam, deck, sideZ, deckZ, island } = figures
  const side = island.side === 'starboard' ? 1 : -1
  const inner = side * (deck.half - 1.7)
  const outer = side * (deck.half + 0.2)
  const islandY = (inset: number): [number, number] => (side === 1 ? [inner + inset, outer - inset] : [outer + inset, inner - inset])
  const parts: Part[] = [
    { kind: 'deck', id: 'upper', surface: 'steel', offPlan: RECORD, z0: sideZ - 4, z: sideZ, hull: { from: 0.5, to: 100, inset: 0.1 } },
    { kind: 'block', offPlan: RECORD, half: [[deck.from + 6, 0], [deck.from + 6, beam * 0.95], [78, beam * 0.95], [deck.to - 5, beam * 0.5], [deck.to - 5, 0]], z0: sideZ, z: deckZ - 4, colour: 'upper' },
  ]
  for (const x of figures.casemates) parts.push({ kind: 'casemate', offPlan: RECORD, x, y: beam * 0.95, dir: 120, length: 1.4, r: 0.4, z0: sideZ - 14, z: sideZ - 6, mirror: true })
  for (const x of figures.mounts) {
    const dir = x < 50 ? 180 : 0
    const y = deck.half + 0.75
    const muzzle = dir === 0 ? x + 0.6 : x - 0.6
    parts.push({ kind: 'block', offPlan: RECORD, circle: [x, y, 1.25], z0: sideZ, z: deckZ - 14, colour: 'steel', receives: true, mirror: true })
    parts.push({ kind: 'mount', offPlan: RECORD, rect: [x - 0.6, x + 0.6, y - 0.55, y + 0.55], dir, barrels: [[muzzle, y - 0.25], [muzzle, y + 0.25]], length: 1.1, z: deckZ - 4, mirror: true })
  }
  for (const [from, to] of figures.funnels) parts.push({ kind: 'funnel', offPlan: RECORD, capsule: [from, to, deck.half - 0.2, deck.half + 1.6], z: deckZ - 6 })
  parts.push({
    kind: 'deck',
    id: 'flight',
    surface: 'flight',
    offPlan: RECORD,
    z0: deckZ - 4,
    z: deckZ,
    poly: [[deck.from, -deck.aft], [deck.from + 7, -deck.half], [72, -deck.half], [deck.to - 6, -deck.fore], [deck.to, -deck.fore * 0.9], [deck.to, deck.fore * 0.9], [deck.to - 6, deck.fore], [72, deck.half], [deck.from + 7, deck.half], [deck.from, deck.aft]],
  })
  parts.push({ kind: 'stripes', on: 'flight', offPlan: RECORD, from: deck.from + 0.5, to: deck.to - 0.5, y: [0] })
  for (const lift of figures.lifts) parts.push({ kind: 'lift', on: 'flight', offPlan: RECORD, x: lift.x, y: 0, length: lift.length, width: lift.width })
  parts.push({ kind: 'wires', on: 'flight', offPlan: RECORD, from: deck.from + 9, to: deck.from + 36, count: 9, halfWidth: deck.half - 1 })
  const [low0, low1] = islandY(0)
  const [high0, high1] = islandY(0.2)
  const middle = (island.from + island.to) / 2
  parts.push({ kind: 'block', id: 'island', offPlan: RECORD, rect: [island.from, island.to, low0, low1], z0: deckZ, z: deckZ + 12, colour: 'upper', receives: true })
  parts.push({ kind: 'block', offPlan: RECORD, rect: [middle - 1.2, island.to - 0.4, high0, high1], z0: deckZ + 12, z: deckZ + 24, colour: 'upperLight', receives: true })
  parts.push({ kind: 'mast', offPlan: RECORD, x: island.from + 0.6, y: (low0 + low1) / 2, legs: [], z: deckZ + 50, platform: 0.3, platformZ: deckZ + 34 })
  return {
    name: figures.name,
    asOf: 'put together from the written record for December 1941, not traced from a plan',
    planLengthFt: figures.lengthFt,
    hull: HULL.map(([x, breadth]): Point => [x, breadth * beam]),
    hullZ: sideZ - 4,
    parts,
  }
}
