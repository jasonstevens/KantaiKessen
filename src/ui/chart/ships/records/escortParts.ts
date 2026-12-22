import type { OffPlan, Part, Point } from '../record.ts'
import { curve } from './curve.ts'
import { fittings } from './fittings.ts'

/**
 * What the long-hulled American destroyer escorts (Cannon, Edsall, Rudderow and John C. Butler classes) carried alike,
 * each placed where her own booklet of general plans draws it. All four were 306 feet long.
 */
export const ESCORT_FT = 306
const u = 100 / ESCORT_FT
const { light, multiple, openMount } = fittings(ESCORT_FT)

/** A mushroom vent, a round hatch or a bollard. */
export const round = (x: number, y: number, z: number, r = 0.3, high = 2.6): Part => ({ kind: 'block', circle: [x, y, r], z0: z, z: z + high, colour: 'upperLight' })
export const box = (rect: [number, number, number, number], z0: number, z: number, colour: 'deck' | 'steel' | 'upper' = 'upper'): Part => ({ kind: 'block', rect, z0, z, colour })

/** The two depth charge racks over the stern, y of their middle, with their charges in a row. */
export const racks = (x0: number, x1: number, y: number, half: number, z: number): Part[] => [
  { kind: 'block', rect: [x0, x1, y - half, y + half], z0: z, z: z + 1.6, colour: 'steel', mirror: true },
  ...Array.from({ length: Math.floor((x1 - x0) / 0.62) }, (_, i): Part => ({ kind: 'block', rect: [x0 + 0.08 + i * 0.62, x0 + 0.56 + i * 0.62, y - half * 0.7, y + half * 0.7], z0: z + 1.6, z: z + 3.4, colour: 'upperLight', mirror: true })),
]

/** A depth charge thrower on each side, with its rack of charges outboard of it: the thrower's x and the rack's from and to. */
export const throwers = (at: number[], y: number, rack: [number, number], outer: [number, number], z: number): Part[] => at.flatMap((x): Part[] => [
  { kind: 'block', circle: [x, y, 0.3], z0: z, z: z + 3.4, colour: 'upperLight', mirror: true },
  { kind: 'block', rect: [x - 0.42, x + 0.42, y - 0.12, y + 0.12], z0: z + 3, z: z + 4, colour: 'steel', mirror: true },
  { kind: 'block', rect: [x + rack[0], x + rack[1], outer[0], outer[1]], z0: z, z: z + 1, colour: 'steel', mirror: true },
  ...[0, 1, 2].map((i): Part => ({ kind: 'block', rect: [x + rack[0] + 0.08 + i * 0.44, x + rack[0] + 0.44 + i * 0.44, outer[0] + 0.05, outer[1] - 0.05], z0: z + 1, z: z + 3, colour: 'upperLight', mirror: true })),
])

/** A 20 mm in its round splinter shield. */
export const twenty = (x: number, y: number, r: number, floor: number, wall: number, dir: number): Part[] => [
  { kind: 'tub', x, y, r, z0: floor - 1, z: floor + wall },
  ...light(x, y, floor, dir, { barrelFt: 7 }),
]

/** A twin 40 mm in its round splinter shield. */
export const forty = (x: number, r: number, floor: number, wall: number, dir: 0 | 180): Part[] => [
  { kind: 'tub', x, y: 0, r, z0: floor - 1, z: floor + wall },
  ...multiple(x, 0, floor, dir, 2, { lengthFt: 9, widthFt: 7, depthFt: 6.4 }),
]

/** A gun director in its small round shield. */
export const director = (x: number, y: number, r: number, floor: number, wall = 3.6): Part[] => [
  { kind: 'tub', x, y, r, z0: floor - 1, z: floor + wall },
  round(x, y, floor, 0.24, 4.6),
]

/** The hull's half-breadth all four shared, stern to bow, as John C. Butler's plan gives it. */
export const escortHull: Point[] = [
  ...curve([[0, 0], [0.04, 1], [0.25, 1.9], [0.8, 2.75], [1.6, 3.38], [3, 3.95], [4.6, 4.36], [6.5, 4.66], [9, 4.92], [12, 5.14], [16, 5.4], [21, 5.66], [27, 5.84], [34, 5.95], [42, 6], [49, 5.94], [56, 5.8], [63, 5.6], [69, 5.32], [74, 5], [78.5, 4.65], [82.5, 4.28], [86, 3.92], [89, 3.55], [92, 3.12], [94.5, 2.66], [96.6, 2.1], [98.2, 1.48], [99.3, 0.82], [99.85, 0.34], [100, 0]], 4),
]

/** A 3-inch/50 on its open mount, by its pivot. */
export const threeInch = (x: number, z: number, dir: 0 | 180): Part[] => openMount(x, 0, z, dir, { calibreIn: 3, barrelFt: 12.6, baseFt: 2.5 })

/** An anchor's hawse trunk on deck and the anchor over the side. */
export const anchors = (from: Point, to: Point, z: number): Part[] => {
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0])
  const [ax, ay] = [Math.sin(angle) * 0.42, Math.cos(angle) * 0.42]
  return [{ kind: 'block', poly: [[from[0] - ax, from[1] + ay], [to[0] - ax, to[1] + ay], [to[0] + ax * 0.9, to[1] - ay * 0.9], [from[0] + ax, from[1] - ay]], z0: z, z: z + 1, colour: 'steel', receives: true, mirror: true }]
}

/** The 26-foot motor whaleboat, turned by `dir` degrees, its middle at x, y. */
export const whaleboat = (x: number, y: number, z: number, dir: number): Part[] => {
  const a = (dir * Math.PI) / 180
  const shape = (length: number, beam: number): Point[] => {
    const half = curve([[-0.5, 0], [-0.48, 0.1], [-0.43, 0.23], [-0.34, 0.37], [-0.22, 0.46], [-0.05, 0.5], [0.12, 0.48], [0.26, 0.41], [0.37, 0.29], [0.45, 0.14], [0.5, 0]], 3)
    return [...half, ...half.filter(([, across]) => across > 0).map(([along, across]): Point => [along, -across]).reverse()]
      .map(([along, across]): Point => [x + (along * length * Math.cos(a) - across * beam * Math.sin(a)) * u, y + (along * length * Math.sin(a) + across * beam * Math.cos(a)) * u])
  }
  return [
    { kind: 'block', poly: shape(26, 7.4), z0: z, z: z + 3.4, colour: 'boat' },
    { kind: 'block', poly: shape(22, 5.4), z0: z + 3.3, z: z + 3.5, colour: 'deck' },
  ]
}


/** The same parts, marked as not standing so on the plan. */
export const offPlan = (why: OffPlan, parts: Part[]): Part[] => parts.map((part): Part => ({ ...part, offPlan: why }))
