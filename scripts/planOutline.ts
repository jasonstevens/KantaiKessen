/**
 * Prints what `scripts/tracePlan.ts` traced of a plan as outlines to write into a ship's record
 * (`art/plans/README.md`, "Writing a full tracing"):
 *
 *   node scripts/planOutline.ts <name> <id,id...> [--half | --edge starboard|port] [--from x] [--to x] [--step n] [--tolerance n]
 *
 * Without `--half`: each patch's outline in ship units, simplified so that no point dropped lay further than
 * `tolerance` (default 0.05) from the line kept, and its box. With `--half`: the patches taken together as one shape
 * astride the centre line, given as its starboard half (a record's `half`): at every `step` (default 0.25) of her
 * length, the mean of how far the shape reaches to starboard and to port, and how far its middle lies off the centre
 * line, which should be near nothing for a shape that is truly astride it. With `--edge`: how far the patches together
 * reach to that side at every `step`, as a starboard half; the sheet's light falls from one side, so a deck's
 * edge on the lit side is clean where the other is crossed by shadows. `--from` and `--to` keep `--half` and
 * `--edge` to a stretch of her length, as one patch often runs on into the next part.
 * `hull` as an id stands for the hull's outline.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

type Point = [number, number]

interface Region {
  id: string
  level: string
  box: [number, number, number, number]
  outline: Point[]
  holes: Point[][]
}

const root = join(import.meta.dirname, '..')
const args = process.argv.slice(2)
const flag = (name: string): string | undefined => {
  const at = args.indexOf(name)
  return at < 0 ? undefined : args.splice(at, 2)[1]
}
const step = Number(flag('--step') ?? 0.25)
const tolerance = Number(flag('--tolerance') ?? 0.05)
const edge = flag('--edge') as 'starboard' | 'port' | undefined
const stretchFrom = flag('--from')
const stretchTo = flag('--to')
const half = args.includes('--half')
const [name, ids] = args.filter((arg) => arg !== '--half')
if (!name || !ids) throw new Error('usage: node scripts/planOutline.ts <name> <id,id...> [--half | --edge starboard|port] [--from x] [--to x] [--step n] [--tolerance n]')

const text = readFileSync(join(root, 'art/plans/traced', `${name}.js`), 'utf8')
const fit = JSON.parse(text.slice(text.indexOf('] = ') + 4).trim()) as { hull: Point[]; regions: Region[] }
const round = (n: number): number => Math.round(n * 100) / 100
const outlines = ids.split(',').map((id): Point[] => {
  if (id === 'hull') return fit.hull
  const region = fit.regions.find((each) => each.id === id)
  if (!region) throw new Error(`${name} has no patch ${id}`)
  return region.outline
})

/** Douglas-Peucker on a closed outline. */
function simplify(points: Point[], tolerance: number): Point[] {
  const off = (p: Point, a: Point, b: Point): number => {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const length = Math.hypot(dx, dy)
    return length === 0 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / length
  }
  const keep = (from: number, to: number, out: Point[]) => {
    let worst = 0
    let at = -1
    for (let i = from + 1; i < to; i++) {
      const d = off(points[i]!, points[from]!, points[to]!)
      if (d > worst) [worst, at] = [d, i]
    }
    if (worst > tolerance) {
      keep(from, at, out)
      keep(at, to, out)
    } else out.push(points[to]!)
  }
  // Split at the point furthest from the first, so the closed outline is two open runs.
  let far = 0
  points.forEach((p, i) => {
    if (Math.hypot(p[0] - points[0]![0], p[1] - points[0]![1]) > Math.hypot(points[far]![0] - points[0]![0], points[far]![1] - points[0]![1])) far = i
  })
  const out: Point[] = [points[0]!]
  keep(0, far, out)
  points.push(points[0]!)
  keep(far, points.length - 1, out)
  points.pop()
  out.pop()
  return out
}

/** Where a closed outline crosses the line x, as the y of each crossing. */
function crossings(outline: Point[], x: number): number[] {
  const ys: number[] = []
  for (let i = 0; i < outline.length; i++) {
    const [ax, ay] = outline[i]!
    const [bx, by] = outline[(i + 1) % outline.length]!
    if ((ax <= x && bx > x) || (bx <= x && ax > x)) ys.push(ay + ((x - ax) / (bx - ax)) * (by - ay))
  }
  return ys
}

if (half || edge) {
  const xs = outlines.flat().map((p) => p[0])
  const from = stretchFrom === undefined ? Math.min(...xs) : Number(stretchFrom)
  const to = stretchTo === undefined ? Math.max(...xs) : Number(stretchTo)
  const points: Point[] = []
  const offsets: number[] = []
  for (let x = Math.ceil(from / step) * step; x <= to + 1e-9; x += step) {
    const ys = outlines.flatMap((outline) => crossings(outline, x))
    if (ys.length < 2) continue
    const starboard = Math.max(...ys)
    const port = Math.min(...ys)
    if (edge) points.push([round(x), round(edge === 'starboard' ? starboard : -port)])
    else points.push([round(x), round((starboard - port) / 2)])
    offsets.push((starboard + port) / 2)
  }
  if (!edge) console.log(`from ${round(from)} to ${round(to)}; middle off the centre line by ${round(Math.min(...offsets))} to ${round(Math.max(...offsets))}`)
  console.log(JSON.stringify(points).replaceAll('],[', '], ['))
} else {
  for (const [i, outline] of outlines.entries()) {
    const kept = simplify(outline.slice(), tolerance).map(([x, y]): Point => [round(x), round(y)])
    const xs = outline.map((p) => p[0])
    const ys = outline.map((p) => p[1])
    console.log(`${ids.split(',')[i]}: x ${round(Math.min(...xs))} to ${round(Math.max(...xs))}, y ${round(Math.min(...ys))} to ${round(Math.max(...ys))}, ${kept.length} points`)
    console.log(JSON.stringify(kept).replaceAll('],[', '], ['))
  }
}
