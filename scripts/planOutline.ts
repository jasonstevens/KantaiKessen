/**
 * Prints what `scripts/tracePlan.ts` traced of a plan as outlines to write into a ship's record
 * (`art/plans/README.md`, "Writing a full tracing"):
 *
 *   node scripts/planOutline.ts <name> <id,id...> [--half | --edge starboard|port] [--from x] [--to x] [--step n] [--tolerance n]
 *   node scripts/planOutline.ts <name> --at x,y[;x,y...]
 *   node scripts/planOutline.ts <name> --fittings
 *   node scripts/planOutline.ts <name> --section x[,x...] [--edge starboard|port] [--from y] [--to y]
 *
 * Without `--half`: each patch's outline in ship units, simplified so that no point dropped lay further than
 * `tolerance` (default 0.05) from the line kept, and its box. With `--half`: the patches taken together as one shape
 * astride the centre line, given as its starboard half (a record's `half`): at every `step` (default 0.25) of her
 * length, the mean of how far the shape reaches to starboard and to port, and how far its middle lies off the centre
 * line, which should be near nothing for a shape that is truly astride it. With `--edge`: how far the patches together
 * reach to that side at every `step`, as a starboard half; the sheet's light falls from one side, so a deck's
 * edge on the lit side is clean where the other is crossed by shadows. `--from` and `--to` keep `--half` and
 * `--edge` to a stretch of her length, as one patch often runs on into the next part.
 * `hull` as an id stands for the hull's outline, and an id from F is one of the plan's faces (`--faces` in
 * `scripts/planPatches.ts`): a deck's face gives its outline with every step and cut-in its edge makes, such as the
 * recess round each casemate's shield. `--half` and `--edge` are simplified the same way as an outline, so a cut-in
 * keeps its corners and a straight run is two points.
 *
 * `--at` names the patch and the face under each point, with their tones and boxes, to find which face is which deck.
 * `--fittings` prints, as lines to put in a record, what the tracer recognised as fittings: each funnel's casing
 * (its size: its mouth, to where the light rim the plan prints round it begins, and the rim) and its grating (the
 * mouth, and the cells within it whole); and the round
 * faces, paired port and starboard, as a casemate's shield, a tub or a searchlight is drawn.
 *
 * `--section` cuts across her at each station given and lists the faces the cut passes through, from the centre line
 * out to one side (starboard unless `--edge port`), each with the stretch of the cut it holds and its tone. Where a
 * structure's levels share their tones, as a bridge's tiers do, its faces are many and small, but each boundary is
 * still a drawn edge: a level's edge is the step found at the same place station after station, and the stations
 * where it moves are its corners.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

type Point = [number, number]

interface Face {
  id: string
  tone: number
  box: [number, number, number, number]
  outline: Point[]
  holes: Point[][]
  circle?: [number, number, number]
}

interface Grating {
  id: string
  columns: Point[]
  rows: Point[]
  box: [number, number, number, number]
  mouth?: [number, number, number, number]
  casing?: [number, number, number, number]
}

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
const at = flag('--at')
const section = flag('--section')
const fittings = args.includes('--fittings')
const [name, ids = ''] = args.filter((arg) => arg !== '--half' && arg !== '--fittings')
if (!name || (!ids && !at && !fittings && !section)) throw new Error('usage: node scripts/planOutline.ts <name> <id,id...> [--half | --edge starboard|port] [--from x] [--to x] [--step n] [--tolerance n]')

const text = readFileSync(join(root, 'art/plans/traced', `${name}.js`), 'utf8')
const fit = JSON.parse(text.slice(text.indexOf('] = ') + 4).trim()) as { hull: Point[]; regions: Region[]; faces?: Face[]; gratings?: Grating[] }
const round = (n: number): number => Math.round(n * 100) / 100
const facesOf = (): Face[] => {
  if (!fit.faces) throw new Error(`${name} has no faces traced: give her source \`faces\` settings in scripts/tracePlan.ts`)
  return fit.faces
}
const outlines = (ids ? ids.split(',') : []).map((id): Point[] => {
  if (id === 'hull') return fit.hull
  const region = /^F\d/.test(id) ? facesOf().find((each) => each.id === id) : fit.regions.find((each) => each.id === id)
  if (!region) throw new Error(`${name} has no ${/^F\d/.test(id) ? 'face' : 'patch'} ${id}`)
  return region.outline
})

/** Whether a point lies inside a closed outline. */
function inside(outline: Point[], [x, y]: Point): boolean {
  let odd = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, ay] = outline[i]!
    const [bx, by] = outline[j]!
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd
  }
  return odd
}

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

/** Douglas-Peucker on an open line. */
function simplifyOpen(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points
  const closed = simplify([...points, ...points.slice(1, -1).reverse()], tolerance / 2)
  const first = points[0]!
  const last = points[points.length - 1]!
  // The closed run doubles back on itself; keep the points of its outward half, in order along her length.
  const kept = new Set(closed.map((p) => `${p[0]},${p[1]}`))
  return points.filter((p, i) => i === 0 || i === points.length - 1 || kept.has(`${p[0]},${p[1]}`) || p === first || p === last)
}

if (section) {
  const sign = edge === 'port' ? -1 : 1
  const out = Number(stretchTo ?? 8)
  const inward = Number(stretchFrom ?? 0)
  for (const x of section.split(',').map(Number)) {
    const runs: string[] = []
    let current: Face | undefined
    let start = inward
    const faceAt = (y: number): Face | undefined => facesOf().find((face) => inside(face.outline, [x, y]) && !face.holes.some((hole) => inside(hole, [x, y])))
    for (let y = inward; y <= out + 1e-9; y += 0.02) {
      const face = faceAt(sign * y)
      if (face !== current) {
        if (y > inward) runs.push(`${round(start)}-${round(y)} ${current ? `${current.id}·${current.tone}` : '—'}`)
        current = face
        start = y
      }
    }
    runs.push(`${round(start)}-${round(out)} ${current ? `${current.id}·${current.tone}` : '—'}`)
    console.log(`${x}: ${runs.join(' | ')}`)
  }
} else if (at) {
  for (const point of at.split(';').map((pair) => pair.split(',').map(Number) as Point)) {
    const holds = <T extends { outline: Point[]; holes: Point[][] }>(each: T): boolean => inside(each.outline, point) && !each.holes.some((hole) => inside(hole, point))
    const region = fit.regions.filter(holds).map((each) => `${each.id} (${each.level})`)
    const face = (fit.faces ?? []).find(holds)
    console.log(`${point.join(', ')}: patch ${region.join(', ') || 'none'}; face ${face ? `${face.id}, tone ${face.tone}, x ${round(face.box[0])} to ${round(face.box[1])}, y ${round(face.box[2])} to ${round(face.box[3])}` : 'none'}`)
  }
} else if (fittings) {
  for (const grating of fit.gratings ?? []) {
    const box = (value: [number, number, number, number] | undefined, what: string): string => (value ? `[${value.map(round).join(', ')}]` : `(no ${what} found: read it off the plan)`)
    const cells = `{ mouth: ${box(grating.mouth, 'mouth')}, columns: ${JSON.stringify(grating.columns.map(([a, b]) => [round(a), round(b)]))}, rows: ${JSON.stringify(grating.rows.map(([a, b]) => [round(a), round(b)]))} }`
    console.log(`// ${grating.id}: a grating of ${grating.columns.length} by ${grating.rows.length} whole cells, filling its mouth`)
    console.log(`{ kind: 'funnel', oval: ${box(grating.casing, 'casing')}, z: 0, grating: ${cells} },`)
  }
  const rounds = facesOf().filter((face) => face.circle).map((face) => ({ id: face.id, tone: face.tone, c: face.circle! }))
  const used = new Set<string>()
  for (const one of rounds) {
    if (used.has(one.id)) continue
    const [x, y, r] = one.c
    const other = rounds.find((each) => !used.has(each.id) && each !== one && Math.abs(each.c[0] - x) < 0.3 && Math.abs(each.c[1] + y) < 0.3 && Math.abs(each.c[2] - r) < 0.3 * r)
    used.add(one.id)
    if (other) used.add(other.id)
    const side = (value: number): number => round(Math.abs(value))
    console.log(other && Math.abs(y) > 0.3
      ? `// ${one.id} and ${other.id}, paired: x ${round((x + other.c[0]) / 2)}, y ±${side((Math.abs(y) + Math.abs(other.c[1])) / 2)}, r ${round((r + other.c[2]) / 2)}`
      : `// ${one.id}, alone: x ${round(x)}, y ${round(y)}, r ${round(r)}, tone ${one.tone}`)
  }
} else if (half || edge) {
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
    if (edge) points.push([x, edge === 'starboard' ? starboard : -port])
    else points.push([x, (starboard - port) / 2])
    offsets.push((starboard + port) / 2)
  }
  if (edge) {
    // A round fitting at the edge (a casemate's shield, a tub) is a face of its own, which the deck's face may hold
    // as a hole or run round outboard of: the edge is cut in to the fitting's inner side wherever it crosses one,
    // as the deck is cut back round a casemate's shield.
    const rounds = (fit.faces ?? []).flatMap((face) => (face.circle && Math.abs(face.circle[1]) > 1 && (edge === 'starboard') === face.circle[1] > 0 ? [face.circle] : []))
    for (const point of points) {
      for (const [cx, cy, r] of rounds) {
        const dx = point[0] - cx
        // Only a fitting the edge reaches; one standing inboard of it is on the deck, not in a recess.
        if (Math.abs(dx) >= r || Math.abs(cy) + r < point[1] - 0.15) continue
        const inner = Math.abs(cy) - Math.sqrt(r * r - dx * dx)
        if (point[1] > inner) point[1] = inner
      }
    }
    // A single step out of line and back is a speck at the edge, not a cut-in: the middle of each three is kept.
    const ys = points.map((point) => point[1])
    for (let i = 1; i < points.length - 1; i++) points[i]![1] = [ys[i - 1]!, ys[i]!, ys[i + 1]!].sort((a, b) => a - b)[1]!
  }
  for (const point of points) {
    point[0] = round(point[0])
    point[1] = round(point[1])
  }
  if (!edge) console.log(`from ${round(from)} to ${round(to)}; middle off the centre line by ${round(Math.min(...offsets))} to ${round(Math.max(...offsets))}`)
  console.log(JSON.stringify(simplifyOpen(points, tolerance)).replaceAll('],[', '], ['))
} else {
  for (const [i, outline] of outlines.entries()) {
    const kept = simplify(outline.slice(), tolerance).map(([x, y]): Point => [round(x), round(y)])
    const xs = outline.map((p) => p[0])
    const ys = outline.map((p) => p[1])
    console.log(`${ids.split(',')[i]}: x ${round(Math.min(...xs))} to ${round(Math.max(...xs))}, y ${round(Math.min(...ys))} to ${round(Math.max(...ys))}, ${kept.length} points`)
    console.log(JSON.stringify(kept).replaceAll('],[', '], ['))
  }
}
