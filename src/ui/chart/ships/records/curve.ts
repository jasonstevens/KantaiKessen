import type { Point } from '../record.ts'

/**
 * A smooth curve through points read off a plan, `steps` to each stretch (centripetal Catmull-Rom), so a rounded
 * outline read at a few places is drawn round and not as a chain of straight edges. Where it starts or ends on the
 * centre line it crosses it squarely, so a half outline and its mirror image meet without a point.
 */
export function curve(points: readonly Point[], steps = 5): Point[] {
  const mirrored = ([x, y]: Point): Point => [x, -y]
  const first = points[0]!
  const last = points[points.length - 1]!
  const before = first[1] === 0 ? mirrored(points[1]!) : first
  const after = last[1] === 0 ? mirrored(points[points.length - 2]!) : last
  const all = [before, ...points, after]
  const out: Point[] = [first]
  for (let i = 1; i < all.length - 2; i++) {
    const [p0, p1, p2, p3] = [all[i - 1]!, all[i]!, all[i + 1]!, all[i + 2]!]
    const gap = (a: Point, b: Point): number => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])))
    const [d1, d2, d3] = [gap(p0, p1), gap(p1, p2), gap(p2, p3)]
    const tangent = (k: 0 | 1): [number, number] => {
      const from = d1 < 0.02 ? 0 : (p1[k] - p0[k]) / d1 - (p2[k] - p0[k]) / (d1 + d2)
      const to = d3 < 0.02 ? 0 : (p3[k] - p2[k]) / d3 - (p3[k] - p1[k]) / (d2 + d3)
      const straight = (p2[k] - p1[k]) / d2
      return [(straight + from) * d2, (straight + to) * d2]
    }
    const [mx1, mx2] = tangent(0)
    const [my1, my2] = tangent(1)
    for (let step = 1; step <= steps; step++) {
      const t = step / steps
      const t2 = t * t
      const t3 = t2 * t
      const at = (k: 0 | 1, m1: number, m2: number): number => (2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2
      out.push([at(0, mx1, mx2), at(1, my1, my2)])
    }
  }
  return out
}
