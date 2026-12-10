/**
 * A ship as she is drawn from overhead: her hull and every part that stands on it, each with its height.
 *
 * Every position is a percentage of the ship's length: x from the stern (0) to the bow (100), y from the centre
 * line, positive to starboard. Heights (z) are feet above the waterline. A traced ship's record is read off her
 * plan (`art/plans/README.md`); any other ship's is made from her class's data (`generated.ts`).
 */
export type Point = [number, number]

/** The paints a ship is drawn in. */
export interface ShipColours {
  /** Her side, seen as the edge of the hull. */
  side: string
  /** Turrets, bridge, deckhouses and mounts. */
  upper: string
  /** Her planked or painted weather decks. */
  deck: string
  /** Decks of bare or painted steel. */
  steel: string
  /** A carrier's flight deck. */
  flight: string
  /** Aircraft on deck. */
  aircraft: string
  /** The canvas bags round the roots of her heavy guns. */
  bag: string
}

export type Surface = 'flight' | 'planking' | 'steel'

/** One of several ways to give an outline. */
interface Shape {
  /** The starboard half of a shape that is the same on both sides. */
  half?: Point[]
  poly?: Point[]
  /** From x, to x, from y, to y. */
  rect?: [number, number, number, number]
  /** Centre x, centre y, radius. */
  circle?: [number, number, number]
  /** A rectangle with rounded ends: from x, to x, from y, to y. */
  capsule?: [number, number, number, number]
  /** An oval filling a box, squarer than an ellipse, as a funnel's casing is drawn: from x, to x, from y, to y. */
  oval?: [number, number, number, number]
}

interface Common {
  /** Not on the ship's plan: left out unless extras are asked for. */
  fromPlan?: false
}

interface Mirrored extends Common {
  /** Drawn again on the port side. */
  mirror?: boolean
}

/** Something drawn on a deck's surface, by the deck's `id`. One per line, in name order. */
export type Decor =
  | (Common & { kind: 'chain'; on: string; points: [Point, Point] })
  | (Common & { kind: 'dots'; on: string; at: Point[]; r: number; light?: boolean })
  | (Common & { kind: 'hatch'; on: string; rect: [number, number, number, number] })
  | (Common & { kind: 'lift'; on: string; x: number; y: number; length: number; width: number })
  /** A line painted across a deck, from one point to the other. */
  | (Common & { kind: 'line'; on: string; points: [Point, Point] })
  /** A ring painted on a deck: its centre and radius. */
  | (Common & { kind: 'ring'; on: string; circle: [number, number, number] })
  | (Common & { kind: 'stripes'; on: string; from: number; to: number; y: number[] })
  | (Common & { kind: 'track'; on: string; from: number; to: number; y: number })
  | (Common & { kind: 'wires'; on: string; from: number; to: number; count: number; halfWidth: number })

/**
 * A funnel's grating as its plan prints it, traced (`scripts/tracePlan.ts`, its gratings): the oval mouth it fills,
 * and the dark cells between its bars, each column from x to x and each row from y to y. Its bars run on across the
 * whole mouth at the same spacing, so the cells round its edge are cut off by the mouth as the plan draws them.
 * `true` instead stands for a grating of no traced pattern.
 */
export interface Grating {
  mouth: [number, number, number, number]
  columns: [number, number][]
  rows: [number, number][]
}

/** One per line, in name order. */
export type Part =
  | Decor
  | (Common & { kind: 'aircraft'; spanM: number; at: Point[]; z: number })
  | (Mirrored & Shape & { kind: 'block'; id?: string; z0?: number; z: number; colour: 'boat' | 'deck' | 'steel' | 'upper' | 'upperLight'; wall?: number; receives?: boolean })
  | (Mirrored & { kind: 'casemate'; x: number; y: number; dir: number; length: number; r?: number; z0: number; z: number })
  | (Common & { kind: 'catapult'; x0: number; x1: number; y: number; width: number; z: number })
  | (Common & { kind: 'deck'; id: string; surface: Surface; z0: number; z: number; half?: Point[]; poly?: Point[]; hull?: { from: number; to: number; inset: number } })
  | (Mirrored & Shape & { kind: 'funnel'; z: number; grating?: boolean | Grating; blackTop?: boolean; uptakes?: number })
  | (Mirrored & { kind: 'gun'; x: number; y: number; r?: number; dir: number; length: number; z: number })
  | (Common & { kind: 'jib'; from: Point; to: Point; z: number; width?: number; light?: boolean; casts?: boolean })
  | (Common & { kind: 'mast'; x: number; y: number; legs: Point[]; z: number; platform: number; platformZ: number })
  | (Mirrored & { kind: 'mount'; rect: [number, number, number, number]; dir: number; barrels: Point[]; length: number; z: number })
  | (Mirrored & { kind: 'searchlight'; x: number; y: number; r: number; z: number })
  | (Mirrored & { kind: 'tub'; x: number; y: number; r: number; z0: number; z: number })
  | (Common & { kind: 'turret'; dir: 0 | 180; half: Point[]; barbette: [number, number]; barrels: number[]; muzzle: number; z0?: number; barbetteZ: number; z: number; barrelZ: number; barrelWidth?: number })

export interface ShipRecord {
  name: string
  /** The state of the ship the record shows. */
  asOf: string
  /** The length the record's hundred units stand for, in feet. */
  planLengthFt: number
  /** Half her breadth at the waterline at each station, stern to bow. */
  hull: Point[]
  /** The height of her side. */
  hullZ: number
  parts: Part[]
}
