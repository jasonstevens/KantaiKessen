import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { distanceNmi, type Position } from '../src/sim/world/geometry.ts'
import { createLandMask, isLand } from '../src/sim/world/landMask.ts'

/**
 * Works out the line and the length of every road of `src/data/landRoutes/` over the land mask
 * (`doc/data/sources.md`, "Roads"): `node scripts/buildLandRoutes.ts`, or with the names of the roads to do. A road
 * marked recorded keeps the length its source gives and gets only its line. Which bases are joined is never decided
 * here: that is the files, each there because an army went that way or a road or railway is known to have run there.
 *
 * The way is the shortest that stays on land, over a grid of half a mile, from the land nearest one base to the land
 * nearest the other on the one landmass; it understates a road through mountains. Over a crossing the last leg runs on
 * from the shore to the base.
 */
const routes = new URL('../src/data/landRoutes/', import.meta.url)
const bases = new URL('../src/data/bases/', import.meta.url)
const file = (path: string): Uint8Array => new Uint8Array(readFileSync(new URL(`../public/world/${path}`, import.meta.url)))
const mask = createLandMask(file('land-mask.bin'), file('osm/land-mask.bin'))

/** Grid cells to a degree: half a nautical mile. */
const FINE = 120
/** How far from its position a base may be put ashore, in nautical miles. */
const ASHORE_NMI = 12
/** How far the line drawn may stand off the way found, in nautical miles. */
const THIN_NMI = 0.75
/** How far beyond the box round two bases a way between them may go, in degrees. */
const ROOM = 2.5

/** Places a road is known to have gone by, from a page named in its file, where the shortest way does not. */
const BY: Record<string, Position> = {
  // Rahaeng (Tak), where the way over the Kawkareik pass leaves the plain.
  'bangkok--moulmein': { lat: 16.871, lon: 99.125 },
}

interface RouteFile { between: [string, string]; nmi: number; path: Position[]; track?: { nmi: number; at?: string }; crossing?: { to: string }; fix: string }

const read = (at: URL) => JSON.parse(readFileSync(at, 'utf8'))
const placeOf = (id: string): Position => { const base = read(new URL(`${id}.json`, bases)); return base.position }

/** The shortest way over land between two places, thinned. */
function wayBetween(from: Position, to: Position): Position[] {
  const west = Math.min(from.lon, to.lon) - ROOM, south = Math.min(from.lat, to.lat) - ROOM
  const cols = Math.ceil((Math.abs(from.lon - to.lon) + 2 * ROOM) * FINE), rows = Math.ceil((Math.abs(from.lat - to.lat) + 2 * ROOM) * FINE)
  const at = (cell: number): Position => ({ lat: south + (Math.floor(cell / cols) + 0.5) / FINE, lon: west + ((cell % cols) + 0.5) / FINE })
  const land = new Uint8Array(cols * rows)
  for (let cell = 0; cell < land.length; cell++) { const place = at(cell); land[cell] = isLand(mask, place.lat, place.lon) ? 1 : 0 }
  // Landmasses, by cells that touch by a side.
  const mass = new Int32Array(cols * rows)
  let masses = 0
  for (let start = 0; start < land.length; start++) {
    if (!land[start] || mass[start]) continue
    const queue = [start]
    mass[start] = ++masses
    while (queue.length > 0) {
      const cell = queue.pop() as number
      const col = cell % cols
      for (const next of [col > 0 ? cell - 1 : -1, col < cols - 1 ? cell + 1 : -1, cell - cols, cell + cols]) {
        if (next < 0 || next >= land.length || !land[next] || mass[next]) continue
        mass[next] = masses
        queue.push(next)
      }
    }
  }
  const nearest = (base: Position): Map<number, { cell: number; nmi: number }> => {
    const found = new Map<number, { cell: number; nmi: number }>()
    for (let cell = 0; cell < land.length; cell++) {
      if (!land[cell]) continue
      const place = at(cell)
      if (Math.abs(place.lat - base.lat) * 60 > ASHORE_NMI) continue
      const nmi = distanceNmi(place, base)
      if (nmi <= ASHORE_NMI && nmi < (found.get(mass[cell] as number)?.nmi ?? Infinity)) found.set(mass[cell] as number, { cell, nmi })
    }
    return found
  }
  const ends = nearest(to)
  let best: { start: number; goal: number; nmi: number } | undefined
  for (const [each, start] of nearest(from)) {
    const goal = ends.get(each)
    if (goal && start.nmi + goal.nmi < (best?.nmi ?? Infinity)) best = { start: start.cell, goal: goal.cell, nmi: start.nmi + goal.nmi }
  }
  if (!best) throw new Error('no landmass has both')
  const { start, goal } = best
  // A* over the eight cells round each, with a heap.
  const cost = new Float64Array(land.length).fill(Infinity)
  const back = new Int32Array(land.length).fill(-1)
  const end = at(goal)
  const heap: { cell: number; key: number }[] = []
  const push = (item: { cell: number; key: number }): void => {
    let index = heap.push(item) - 1
    while (index > 0) {
      const parent = (index - 1) >> 1
      if ((heap[parent] as typeof item).key <= item.key) break
      heap[index] = heap[parent] as typeof item
      index = parent
    }
    heap[index] = item
  }
  const pop = (): { cell: number; key: number } => {
    const top = heap[0] as { cell: number; key: number }
    const last = heap.pop() as typeof top
    if (heap.length === 0) return top
    let index = 0
    for (;;) {
      let child = index * 2 + 1
      if (child >= heap.length) break
      if (child + 1 < heap.length && (heap[child + 1] as typeof top).key < (heap[child] as typeof top).key) child++
      if ((heap[child] as typeof top).key >= last.key) break
      heap[index] = heap[child] as typeof top
      index = child
    }
    heap[index] = last
    return top
  }
  cost[start] = 0
  push({ cell: start, key: distanceNmi(at(start), end) })
  const done = new Uint8Array(land.length)
  while (heap.length > 0) {
    const { cell } = pop()
    if (done[cell]) continue
    done[cell] = 1
    if (cell === goal) break
    const here = at(cell)
    const col = cell % cols
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((dx === 0 && dy === 0) || col + dx < 0 || col + dx >= cols) continue
        const next = cell + dy * cols + dx
        if (next < 0 || next >= land.length || !land[next] || done[next]) continue
        const total = (cost[cell] as number) + distanceNmi(here, at(next))
        if (total >= (cost[next] as number)) continue
        cost[next] = total
        back[next] = cell
        push({ cell: next, key: total + distanceNmi(at(next), end) })
      }
    }
  }
  const way: Position[] = []
  for (let cell = goal; cell !== -1; cell = back[cell] as number) way.push(at(cell))
  if (cost[goal] === Infinity) throw new Error('no way over land')
  return thin(way.toReversed())
}

/** Only the points needed for the line to stay within `THIN_NMI` of the way (Douglas and Peucker's). */
function thin(way: Position[]): Position[] {
  if (way.length < 3) return way
  const first = way[0] as Position, last = way.at(-1) as Position
  const squash = Math.cos((first.lat * Math.PI) / 180)
  const x = (last.lon - first.lon) * squash, y = last.lat - first.lat
  const length2 = x * x + y * y || 1e-12
  let worst = 0, index = 0
  way.forEach((point, each) => {
    const px = (point.lon - first.lon) * squash, py = point.lat - first.lat
    const along = Math.max(0, Math.min(1, (px * x + py * y) / length2))
    const off = Math.hypot(px - along * x, py - along * y) * 60
    if (off > worst) { worst = off; index = each }
  })
  if (worst <= THIN_NMI) return [first, last]
  return [...thin(way.slice(0, index + 1)).slice(0, -1), ...thin(way.slice(index))]
}

const wanted = process.argv.slice(2)
const round = (at: Position): Position => ({ lat: Number(at.lat.toFixed(3)), lon: Number(at.lon.toFixed(3)) })
for (const name of readdirSync(routes).sort()) {
  if (wanted.length > 0 && !wanted.includes(name.replace('.json', ''))) continue
  const at = new URL(name, routes)
  const route = read(at) as RouteFile
  const [first, second] = route.between.map(placeOf) as [Position, Position]
  let path: Position[]
  const by = BY[name.replace('.json', '')]
  try { path = by ? [...wayBetween(first, by), ...wayBetween(by, second).slice(1)] : wayBetween(first, second) } catch (error) {
    // All water (Bataan to Corregidor): a straight line.
    if (!route.crossing) throw new Error(`${name}: ${String(error)}`, { cause: error })
    path = [first, second]
  }
  if (route.crossing) {
    if (route.crossing.to === route.between[0]) { if (distanceNmi(path[0] as Position, first) > 0.1) path.unshift(first) }
    else if (distanceNmi(path.at(-1) as Position, second) > 0.1) path.push(second)
  }
  route.path = path.map(round)
  const nmi = route.path.slice(1).reduce((sum, each, index) => sum + distanceNmi(route.path[index] as Position, each), 0)
  if (route.fix === 'generated') route.nmi = Number(nmi.toFixed(1))
  // A road that is track the whole way has no length of track of its own.
  if (route.track && route.track.at === undefined) route.track.nmi = route.nmi
  console.log(name.replace('.json', '').padEnd(32), route.nmi, `${route.path.length} points`, route.fix === 'recorded' ? `(the mask's ${nmi.toFixed(1)})` : '')
  writeFileSync(at, `${JSON.stringify(route, null, 2)}\n`)
}
