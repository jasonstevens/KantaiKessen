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
  /**
   * Where her overhead is a photograph corrected to a plan (`art/plans/README.md`): what is read off it. Those parts
   * are the plan's own and carry no `offPlan`; the rest stay as her written record has them, and say so.
   */
  photo?: PhotoFigures
  /**
   * Where a square-on photograph of her side fixes her island along her and its heights better than the written
   * record: what it is (`source`, which the island's parts name as theirs) and the island's heights above the
   * flight deck, in feet: its lower block, its upper bridge, and its mast.
   */
  broadside?: { source: string; islandZ: [number, number, number] }
  /** What the funnels' places are read from, where not from her written record (a photograph of her side). */
  funnelSource?: string
  /**
   * Her hull's half breadths, stern to bow, where a better source than the type's outline is found (a sister's or
   * near-sister's tracing), and what it is; the hull's parts name it as theirs.
   */
  hull?: { points: Point[]; source: string }
  /** Where the island's breadth across her is known otherwise than inboard of the deck's edge: from y to y. Its source is the island's (`broadside`). */
  islandY?: [number, number]
  /** What her gun mounts' stations are read from, where not from her written record. */
  mountSource?: string
  /** What every part with no other source is marked with, where not the default (a sister's design, say). */
  mark?: OffPlan
}

/** What a corrected photograph of her gives: each optional, read off the photo where it shows it. */
export interface PhotoFigures {
  /** The record's `asOf`. */
  asOf: string
  /** The starboard half of the flight deck's outline, stern to bow, as the photo shows it; mirrored to port. */
  deck?: Point[]
  /** Where the record draws the deck otherwise than the photo shows it, and why: the deck then carries it. */
  deckOffPlan?: OffPlan
  /** The island's breadth across her, from y to y, where it stands out over the deck's edge. */
  islandY?: [number, number]
  /** Heights above the flight deck, in feet: the island's lower block, its upper bridge, and its mast. */
  islandZ?: [number, number, number]
  /** Lines the photo shows painted across the deck: station, and the half breadth they reach. */
  lines?: Array<[number, number]>
  /** The hinomaru painted on the deck: centre station and radius. */
  ring?: [number, number]
  /** Stations of the long stripes, besides the centre line, at y and -y. */
  stripes?: { from: number; to: number; y: number }
}

const HULL: Point[] = [[0, 0], [0.5, 0.4], [2, 0.65], [5, 0.82], [10, 0.93], [20, 1], [65, 1], [75, 0.92], [82, 0.8], [88, 0.63], [92, 0.48], [96, 0.28], [98.5, 0.12], [100, 0]]

export function carrierFromRecord(figures: CarrierFigures): ShipRecord {
  const { beam, deck, sideZ, deckZ, island, photo } = figures
  /** Parts her corrected photograph doesn't show, if she has one, stay as her written record has them. */
  const mark: OffPlan = figures.mark ?? (photo ? { plan: 'added', source: 'her written record: her corrected photograph does not show it' } : RECORD)
  const side = island.side === 'starboard' ? 1 : -1
  const inner = side * (deck.half - 1.7)
  const outer = side * (deck.half + 0.2)
  const islandY = (inset: number): [number, number] => (side === 1 ? [inner + inset, outer - inset] : [outer + inset, inner - inset])
  const funnelMark: OffPlan = figures.funnelSource ? { plan: 'added', source: figures.funnelSource } : mark
  const mountMark: OffPlan = figures.mountSource ? { plan: 'added', source: figures.mountSource } : mark
  const hullMark: OffPlan = figures.hull ? { plan: 'added', source: figures.hull.source } : mark
  const parts: Part[] = [
    { kind: 'deck', id: 'upper', surface: 'steel', offPlan: hullMark, z0: sideZ - 4, z: sideZ, hull: { from: 0.5, to: 100, inset: 0.1 } },
    { kind: 'block', offPlan: mark, half: [[deck.from + 6, 0], [deck.from + 6, beam * 0.95], [78, beam * 0.95], [deck.to - 5, beam * 0.5], [deck.to - 5, 0]], z0: sideZ, z: deckZ - 4, colour: 'upper' },
  ]
  for (const x of figures.casemates) parts.push({ kind: 'casemate', offPlan: mark, x, y: beam * 0.95, dir: 120, length: 1.4, r: 0.4, z0: sideZ - 14, z: sideZ - 6, mirror: true })
  for (const x of figures.mounts) {
    const dir = x < 50 ? 180 : 0
    const y = deck.half + 0.75
    const muzzle = dir === 0 ? x + 0.6 : x - 0.6
    parts.push({ kind: 'block', offPlan: mountMark, circle: [x, y, 1.25], z0: Math.min(sideZ, deckZ - 16), z: deckZ - 14, colour: 'steel', receives: true, mirror: true })
    parts.push({ kind: 'mount', offPlan: mountMark, rect: [x - 0.6, x + 0.6, y - 0.55, y + 0.55], dir, barrels: [[muzzle, y - 0.25], [muzzle, y + 0.25]], length: 1.1, z: deckZ - 4, mirror: true })
  }
  for (const [from, to] of figures.funnels) parts.push({ kind: 'funnel', offPlan: funnelMark, capsule: [from, to, deck.half - 0.2, deck.half + 1.6], z: deckZ - 6 })
  if (photo?.deck) {
    parts.push({ kind: 'deck', id: 'flight', surface: 'flight', ...(photo.deckOffPlan ? { offPlan: photo.deckOffPlan } : {}), z0: deckZ - 4, z: deckZ, half: photo.deck })
  } else parts.push({
    kind: 'deck',
    id: 'flight',
    surface: 'flight',
    offPlan: mark,
    z0: deckZ - 4,
    z: deckZ,
    poly: [[deck.from, -deck.aft], [deck.from + 7, -deck.half], [72, -deck.half], [deck.to - 6, -deck.fore], [deck.to, -deck.fore * 0.9], [deck.to, deck.fore * 0.9], [deck.to - 6, deck.fore], [72, deck.half], [deck.from + 7, deck.half], [deck.from, deck.aft]],
  })
  if (photo?.stripes) parts.push({ kind: 'stripes', on: 'flight', from: photo.stripes.from, to: photo.stripes.to, y: [-photo.stripes.y, 0, photo.stripes.y] })
  else parts.push({ kind: 'stripes', on: 'flight', offPlan: mark, from: deck.from + 0.5, to: deck.to - 0.5, y: [0] })
  for (const [x, half] of photo?.lines ?? []) parts.push({ kind: 'line', on: 'flight', points: [[x, -half], [x, half]] })
  if (photo?.ring) parts.push({ kind: 'ring', on: 'flight', circle: [photo.ring[0], 0, photo.ring[1]] })
  for (const lift of figures.lifts) parts.push({ kind: 'lift', on: 'flight', offPlan: mark, x: lift.x, y: 0, length: lift.length, width: lift.width })
  parts.push({ kind: 'wires', on: 'flight', offPlan: mark, from: deck.from + 9, to: deck.from + 36, count: 9, halfWidth: deck.half - 1 })
  const across = photo?.islandY ?? figures.islandY
  const [low0, low1] = across ?? islandY(0)
  const [high0, high1] = across ? [low0 + 0.2, low1 - 0.2] : islandY(0.2)
  const middle = (island.from + island.to) / 2
  const broadside = figures.broadside
  const [lowZ, highZ, mastZ] = photo?.islandZ ?? broadside?.islandZ ?? [12, 24, 50]
  const sideMark: OffPlan | undefined = broadside ? { plan: 'added', source: broadside.source } : undefined
  const islandMark = photo?.islandY ? {} : { offPlan: sideMark ?? mark }
  const heightMark = photo?.islandZ ? {} : { offPlan: sideMark ?? mark }
  parts.push({ kind: 'block', id: 'island', ...islandMark, rect: [island.from, island.to, low0, low1], z0: deckZ, z: deckZ + lowZ, colour: 'upper', receives: true })
  parts.push({ kind: 'block', ...islandMark, rect: [middle - 1.2, island.to - 0.4, high0, high1], z0: deckZ + lowZ, z: deckZ + highZ, colour: 'upperLight', receives: true })
  parts.push({ kind: 'mast', ...heightMark, x: island.from + 0.6, y: (low0 + low1) / 2, legs: [], z: deckZ + mastZ, platform: 0.3, platformZ: deckZ + highZ + (mastZ - highZ) / 2 })
  return {
    name: figures.name,
    asOf: photo?.asOf ?? 'put together from the written record for December 1941, not traced from a plan',
    planLengthFt: figures.lengthFt,
    hull: figures.hull?.points ?? HULL.map(([x, breadth]): Point => [x, breadth * beam]),
    hullZ: sideZ - 4,
    parts,
  }
}
