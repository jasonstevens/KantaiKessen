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
  /** Linoleum laid on a steel deck: the Japanese ships' superstructure decks. */
  linoleum: string
  /** Aircraft on deck. */
  aircraft: string
  /** The canvas bags round the roots of her heavy guns. */
  bag: string
}

export type Surface = 'flight' | 'linoleum' | 'planking' | 'steel'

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

/**
 * Where a part is not as the ship's plan draws it, and what it is taken from instead (`art/plans/README.md`, "Where
 * the record departs from the plan"). A plan is a source like any other, and a recognition manual's is often wrong
 * (Shokaku's draws one funnel where she had two), so where the written record or a photograph says otherwise the
 * record follows them, and says so here. The gallery marks each such part on her picture and lists it, by `what`
 * if it is given (a funnel drawn as a block, say) and otherwise by its kind.
 */
export type OffPlan =
  /** The plan doesn't draw it: taken from `source`. */
  | { plan: 'added'; source: string; what?: string }
  /** The plan draws it otherwise, as `drawn` says: taken from `source`. */
  | { plan: 'differs'; source: string; drawn: string; what?: string }

/** Something the plan draws that the record leaves out, because another source says it wasn't there. */
export interface LeftOut {
  /** What the plan draws, and where it is: from x, to x, from y, to y. */
  what: string
  at: [number, number, number, number]
  /** What says otherwise. */
  source: string
}

interface Common {
  /** Not as the ship's plan draws it: left out unless extras are asked for. */
  offPlan?: OffPlan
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
  /**
   * A lift: its middle, its length along her and its width across. `poly` gives an outline other than a rectangle,
   * as the plan draws it (Ryuho's after lift, its after corners cut off), within the rectangle the others bound.
   */
  | (Common & { kind: 'lift'; on: string; x: number; y: number; length: number; width: number; poly?: Point[] })
  /** A line painted across a deck, from one point to the other. */
  | (Common & { kind: 'line'; on: string; points: [Point, Point] })
  /** A ring painted on a deck: its centre and radius. */
  | (Common & { kind: 'ring'; on: string; circle: [number, number, number] })
  | (Common & { kind: 'stripes'; on: string; from: number; to: number; y: number[] })
  | (Common & { kind: 'track'; on: string; from: number; to: number; y: number })
  /**
   * Arrester wires across a deck: `count` of them evenly from `from` to `to`, or, where a plan draws them unevenly,
   * one at each station of `at` (which `from` and `to` then span).
   */
  | (Common & { kind: 'wires'; on: string; from: number; to: number; count: number; halfWidth: number; at?: number[] })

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
  /**
   * A gun house from its starboard half outline, x rising, the end it faces first or last by `dir`: the whole of the
   * house as the plan draws it, its sloped side and front plates included, not only its flat roof. `ports` is where
   * the barrels leave it, where that is not its end (a sloped front plate reaching forward of the guns). `hoods` are
   * the hoods on its roof (rangefinder or sighting hoods), each from x to x and y to y on the starboard side and
   * drawn again to port; without them a likeness is drawn with a pair at its sides near the rear. `y` is its centre
   * line where that is not hers, a wing turret's, its half outline, barrels and hoods then measured from it.
   */
  | (Common & { kind: 'turret'; dir: 0 | 180; y?: number; half: Point[]; barbette: [number, number]; barrels: number[]; muzzle: number; z0?: number; barbetteZ: number; z: number; barrelZ: number; barrelWidth?: number; ports?: number; hoods?: [number, number, number, number][] })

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
  /** What her plan draws that the record leaves out, each with the source that says it wasn't there. */
  leftOut?: LeftOut[]
}
