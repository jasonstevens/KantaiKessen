import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, fromChartLon, chartLon } from './extent.ts'
import { type Position, distanceNmi } from './geometry.ts'
import { type LandMask, isLand, segmentIsClear } from './landMask.ts'

/** The routing grid: 1/4°, about 15 nautical miles. */
const NODES_PER_DEGREE = 4
const COLS = (CHART_EAST - CHART_WEST) * NODES_PER_DEGREE
const ROWS = (CHART_NORTH - CHART_SOUTH) * NODES_PER_DEGREE

/** Sixteen neighbours: the eight around a node and the eight knight's moves, for smoother courses. */
const NEIGHBOURS: readonly (readonly [number, number])[] = [
  [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
  [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2],
]

function nodePosition(node: number): Position {
  const col = node % COLS
  const row = (node - col) / COLS
  return { lat: CHART_NORTH - (row + 0.5) / NODES_PER_DEGREE, lon: fromChartLon(CHART_WEST + (col + 0.5) / NODES_PER_DEGREE) }
}

/** The nearest water node to a position, searching outwards ring by ring. */
function nearestNode(mask: LandMask, position: Position): number | undefined {
  const col = Math.floor((chartLon(position.lon) - CHART_WEST) * NODES_PER_DEGREE)
  const row = Math.floor((CHART_NORTH - position.lat) * NODES_PER_DEGREE)
  for (let ring = 0; ring <= 12; ring++) {
    let best: number | undefined
    let bestDistance = Infinity
    for (let dRow = -ring; dRow <= ring; dRow++) {
      for (let dCol = -ring; dCol <= ring; dCol++) {
        if (Math.max(Math.abs(dRow), Math.abs(dCol)) !== ring) continue
        const c = col + dCol
        const r = row + dRow
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue
        const node = r * COLS + c
        const at = nodePosition(node)
        if (isLand(mask, at.lat, at.lon) || !segmentIsClear(mask, position, at)) continue
        const distance = distanceNmi(position, at)
        if (distance < bestDistance) {
          best = node
          bestDistance = distance
        }
      }
    }
    if (best !== undefined) return best
  }
  return undefined
}

/** A binary min-heap of nodes, each pushed with the score it had then, so a later better score is a new entry. */
class NodeHeap {
  private readonly nodes: number[] = []
  private readonly keys: number[] = []

  get size(): number {
    return this.nodes.length
  }

  push(node: number, key: number): void {
    const { nodes, keys } = this
    let index = nodes.length
    nodes.push(node)
    keys.push(key)
    while (index > 0) {
      const parent = (index - 1) >> 1
      if ((keys[parent] as number) <= key) break
      nodes[index] = nodes[parent] as number
      keys[index] = keys[parent] as number
      index = parent
    }
    nodes[index] = node
    keys[index] = key
  }

  pop(): number {
    const { nodes, keys } = this
    const top = nodes[0] as number
    const last = nodes.pop() as number
    const lastKey = keys.pop() as number
    const length = nodes.length
    if (length === 0) return top
    let index = 0
    for (;;) {
      let child = index * 2 + 1
      if (child >= length) break
      if (child + 1 < length && (keys[child + 1] as number) < (keys[child] as number)) child++
      if (lastKey <= (keys[child] as number)) break
      nodes[index] = nodes[child] as number
      keys[index] = keys[child] as number
      index = child
    }
    nodes[index] = last
    keys[index] = lastKey
    return top
  }
}

/** Drops every waypoint a ship could sail straight past: from each kept point, go to the furthest one in sight. */
function straighten(mask: LandMask, points: Position[]): Position[] {
  const kept: Position[] = [points[0] as Position]
  let anchor = 0
  while (anchor < points.length - 1) {
    let next = anchor + 1
    for (let candidate = points.length - 1; candidate > anchor + 1; candidate--) {
      if (segmentIsClear(mask, points[anchor] as Position, points[candidate] as Position)) {
        next = candidate
        break
      }
    }
    kept.push(points[next] as Position)
    anchor = next
  }
  return kept
}

/**
 * The waypoints of a route by sea from one position to another, the destination last and the start left out.
 * Undefined when there is no way by sea, or either end is on land.
 */
export function findRoute(mask: LandMask, from: Position, to: Position): Position[] | undefined {
  if (isLand(mask, from.lat, from.lon) || isLand(mask, to.lat, to.lon)) return undefined
  if (segmentIsClear(mask, from, to)) return [{ ...to }]

  const start = nearestNode(mask, from)
  const goal = nearestNode(mask, to)
  if (start === undefined || goal === undefined) return undefined
  const goalPosition = nodePosition(goal)

  const cost = new Float64Array(COLS * ROWS).fill(Infinity)
  const cameFrom = new Int32Array(COLS * ROWS).fill(-1)
  const closed = new Uint8Array(COLS * ROWS)
  const open = new NodeHeap()
  cost[start] = 0
  open.push(start, distanceNmi(nodePosition(start), goalPosition))

  let found = false
  while (open.size > 0) {
    const node = open.pop()
    if (node === goal) {
      found = true
      break
    }
    if (closed[node]) continue
    closed[node] = 1
    const col = node % COLS
    const row = (node - col) / COLS
    const at = nodePosition(node)
    for (const [dCol, dRow] of NEIGHBOURS) {
      const c = col + dCol
      const r = row + dRow
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue
      const neighbour = r * COLS + c
      if (closed[neighbour]) continue
      const neighbourAt = nodePosition(neighbour)
      const stepCost = (cost[node] as number) + distanceNmi(at, neighbourAt)
      if (stepCost >= (cost[neighbour] as number)) continue
      if (!segmentIsClear(mask, at, neighbourAt)) continue
      cost[neighbour] = stepCost
      cameFrom[neighbour] = node
      open.push(neighbour, stepCost + distanceNmi(neighbourAt, goalPosition))
    }
  }
  if (!found) return undefined

  const nodes: Position[] = []
  for (let node = goal; node !== -1; node = cameFrom[node] as number) nodes.push(nodePosition(node))
  nodes.reverse()
  const route = straighten(mask, [{ ...from }, ...nodes, { ...to }])
  return route.slice(1)
}

/** The length of a route from a starting position through its waypoints. */
export function routeLengthNmi(from: Position, route: readonly Position[]): number {
  let total = 0
  let previous = from
  for (const waypoint of route) {
    total += distanceNmi(previous, waypoint)
    previous = waypoint
  }
  return total
}
