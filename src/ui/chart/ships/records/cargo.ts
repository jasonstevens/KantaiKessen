import type { OffPlan, Part, Point } from '../record.ts'

/** A merchant ship's cargo gear and deck fittings, each drawn the same way in every record that has one. */

/**
 * A cargo hatch, tarpaulined inside its steel coaming, from x to x and `half` to either side of the centre line. A
 * warship's `deck` paint is her linoleum or her planking, so a merchant ship commissioned as one covers hers in `boat`.
 */
export function hatch(x0: number, x1: number, half: number, deck: number, high = 3, cover: 'boat' | 'deck' = 'deck'): Part[] {
  return [
    { kind: 'block', rect: [x0, x1, -half, half], z0: deck, z: deck + high, colour: 'steel' },
    { kind: 'block', rect: [x0 + 0.16, x1 - 0.16, 0.16 - half, half - 0.16], z0: deck + high, z: deck + high + 0.6, colour: cover },
  ]
}

/** Cargo winches at a station, one at each `y` and its fellow to port: a bed with its drum across it. */
export function winches(x: number, ys: readonly number[], deck: number): Part[] {
  return ys.flatMap((y): Part[] => [
    { kind: 'block', rect: [x - 0.42, x + 0.42, y - 0.5, y + 0.5], z0: deck, z: deck + 2, colour: 'upper', mirror: true },
    { kind: 'block', rect: [x - 0.18, x + 0.18, y - 0.64, y + 0.64], z0: deck + 2, z: deck + 3.6, colour: 'upperLight', mirror: true },
  ])
}

/** A pair of king posts, `y` to either side, joined by a bridge at their heads. */
export function kingPosts(x: number, y: number, deck: number, top: number): Part[] {
  return [
    { kind: 'block', circle: [x, y, 0.27], z0: deck, z: top, colour: 'upperLight', mirror: true },
    { kind: 'block', rect: [x - 0.17, x + 0.17, -y, y], z0: top - 4, z: top - 1, colour: 'upperLight' },
  ]
}

/** A pair of derricks lowered fore and aft from their heels to their crutches, `y0` out at the heel and `y1` at the end. */
export function derricks(from: number, to: number, y0: number, y1: number, z: number): Part[] {
  const one = (side: 1 | -1): Part => ({ kind: 'jib', from: [from, side * y0], to: [to, side * y1], z, width: 0.24, light: true })
  return [one(1), one(-1)]
}

/** Cowl ventilators, one at each point and its fellow to port. */
export function vents(at: readonly Point[], deck: number, high = 9): Part[] {
  return at.map(([x, y]): Part => ({ kind: 'block', circle: [x, y, 0.3], z0: deck, z: deck + high, colour: 'upperLight', ...(y ? { mirror: true } : {}) }))
}

/** A cargo mast on the centre line with its table, the heels of its derricks, and its shrouds left out. */
export function mast(x: number, top: number, table: number): Part {
  return { kind: 'mast', x, y: 0, legs: [], z: top, platform: 0.5, platformZ: table }
}

/** A windlass on the forecastle, with the cables running forward to the hawse pipes. */
export function windlass(x: number, on: string, deck: number, hawse: Point): Part[] {
  return [
    { kind: 'block', rect: [x - 0.5, x + 0.5, -1.1, 1.1], z0: deck, z: deck + 3, colour: 'upper' },
    { kind: 'block', rect: [x - 0.22, x + 0.22, -1.45, 1.45], z0: deck + 3, z: deck + 4.4, colour: 'upperLight' },
    { kind: 'chain', on, points: [[x + 0.5, 0.6], hawse] },
    { kind: 'chain', on, points: [[x + 0.5, -0.6], [hawse[0], -hawse[1]]] },
  ]
}

/** A tanker's flying bridge along the centre line (or `y` off it), over the pipes on her tank deck. */
export function catwalk(from: number, to: number, deck: number, z: number, y = 0, half = 0.36): Part[] {
  const posts: Part[] = []
  for (let x = from + 1; x < to; x += 3.4) posts.push({ kind: 'block', rect: [x - 0.12, x + 0.12, y - half - 0.16, y + half + 0.16], z0: deck, z: z - 0.6, colour: 'upper' })
  return [...posts, { kind: 'block', rect: [from, to, y - half, y + half], z0: z - 1, z, colour: 'upperLight' }]
}

/** The lids of a tanker's tanks: a row either side at `y`, a lid at each station. */
export function tankLids(xs: readonly number[], y: number, deck: number, r = 0.42): Part[] {
  return xs.map((x): Part => ({ kind: 'block', circle: [x, y, r], z0: deck, z: deck + 2.6, colour: 'upper', mirror: true }))
}

/** Why a tanker has lids on her tanks where her plan draws none: the photograph they are after. */
export const TANK_LIDS: OffPlan = {
  plan: 'added',
  what: 'tank lids',
  source: 'ONI 208-J (Revised), printed page 277: the photograph from overhead of a tanker of the Genyo Maru class, whose tanks have their lids in a row down either side of the flying bridge; their number and places on this ship are not shown and are judged',
}

/** A 20 mm Oerlikon in a splinter-walled tub `r` in radius, standing on `z0`, its fellow to port drawn too. */
export function oerlikon(x: number, y: number, z0: number, r = 0.95): Part[] {
  return [
    { kind: 'tub', x, y, r, z0, z: z0 + 3.5, mirror: true },
    { kind: 'gun', x, y, r: 0.24, dir: y > 0 ? 90 : 270, length: 1.05, z: z0 + 4.4, mirror: true },
  ]
}

/** Mooring bitts: a pair of bollards on one bed, at each point and its fellow to port. */
export function bitts(at: readonly Point[], deck: number, half = 0.6): Part[] {
  return at.flatMap(([x, y]): Part[] => [
    { kind: 'block', capsule: [x - half, x + half, y - 0.2, y + 0.2], z0: deck, z: deck + 0.6, colour: 'upper', mirror: true },
    { kind: 'block', circle: [x - half * 0.6, y, 0.15], z0: deck + 0.6, z: deck + 2.6, colour: 'upperLight', mirror: true },
    { kind: 'block', circle: [x + half * 0.6, y, 0.15], z0: deck + 0.6, z: deck + 2.6, colour: 'upperLight', mirror: true },
  ])
}

/** Derrick posts standing apart, or tall ventilator trunks: one at each point and its fellow to port. */
export function posts(at: readonly Point[], deck: number, top: number, r = 0.3): Part[] {
  return at.map(([x, y]): Part => ({ kind: 'block', circle: [x, y, r], z0: deck, z: top, colour: 'upperLight', mirror: true }))
}

/** Wooden life rafts on their sloping skids at the ship's side, from x to x and y to y, and the same to port. */
export function rafts(x0: number, x1: number, y0: number, y1: number, deck: number): Part[] {
  return [
    { kind: 'block', rect: [x0, x1, y0, y1], z0: deck + 1, z: deck + 6, colour: 'boat', mirror: true },
    { kind: 'block', rect: [x0 + (x1 - x0) * 0.24, x1 - (x1 - x0) * 0.24, y0 + 0.24, y1 - 0.24], z0: deck + 6, z: deck + 6.6, colour: 'deck', mirror: true },
  ]
}

/** The glazed skylight over an engine room: its casing, and its sashes in pairs down either side. */
export function skylight(x0: number, x1: number, half: number, deck: number, sashes = 3): Part[] {
  const pitch = (x1 - x0) / sashes
  const out: Part[] = [{ kind: 'block', rect: [x0, x1, -half, half], z0: deck, z: deck + 3, colour: 'upper' }]
  for (let i = 0; i < sashes; i++) out.push({ kind: 'block', rect: [x0 + i * pitch + 0.12, x0 + (i + 1) * pitch - 0.12, half * 0.12, half * 0.86], z0: deck + 3, z: deck + 3.8, colour: 'upperLight', mirror: true })
  return out
}
