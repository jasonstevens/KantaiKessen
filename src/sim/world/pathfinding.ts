import { CHART_NORTH, CHART_WEST, fromChartLon } from './extent.ts'
import { type Position, distanceNmi } from './geometry.ts'
import { BLOCK_COLS, BLOCK_COUNT, BLOCK_ROWS, CELLS_PER_BLOCK, CELLS_PER_DEGREE, LAND_BLOCK, type LandMask, SEA_BLOCK, cellCol, cellIsLand, cellRow, coastCellIsLand, isLand, segmentIsClear } from './landMask.ts'

/**
 * Routes are found over squares of sea in three sizes, so the open ocean is crossed in few steps and a channel a
 * mile or two wide can still be threaded:
 *
 * - an open square: 1/4° (three blocks by three, about 15 nautical miles), every block of it open sea;
 * - a sea block (1/12°, about five nautical miles) of a square that isn't open;
 * - a sea cell (1/120°, half a nautical mile) of a block with a coast in it.
 *
 * Each is a node at its own centre, joined to every node that touches it, side or corner, where the great circle
 * between the two centres is clear.
 */
const SQUARE_BLOCKS = 3
const SQUARE_CELLS = SQUARE_BLOCKS * CELLS_PER_BLOCK
const SQUARE_COLS = BLOCK_COLS / SQUARE_BLOCKS
const SQUARE_ROWS = BLOCK_ROWS / SQUARE_BLOCKS
const CELLS_IN_BLOCK = CELLS_PER_BLOCK * CELLS_PER_BLOCK

/** Node numbers: the open squares first, then the blocks, then each coast block's cells. */
const BLOCK_BASE = SQUARE_COLS * SQUARE_ROWS
const CELL_BASE = BLOCK_BASE + BLOCK_COUNT

/** Which squares are open, worked out once for a mask. */
const openSquares = new WeakMap<LandMask, Uint8Array>()

function openSquaresOf(mask: LandMask): Uint8Array {
  let open = openSquares.get(mask)
  if (open) return open
  open = new Uint8Array(SQUARE_COLS * SQUARE_ROWS)
  for (let row = 0; row < SQUARE_ROWS; row++) {
    for (let col = 0; col < SQUARE_COLS; col++) {
      let allSea = true
      for (let y = 0; y < SQUARE_BLOCKS && allSea; y++) {
        for (let x = 0; x < SQUARE_BLOCKS; x++) {
          if (mask.blocks[(row * SQUARE_BLOCKS + y) * BLOCK_COLS + col * SQUARE_BLOCKS + x] !== SEA_BLOCK) allSea = false
        }
      }
      if (allSea) open[row * SQUARE_COLS + col] = 1
    }
  }
  openSquares.set(mask, open)
  return open
}

/** The node holding a cell, or -1 where the cell is land or off the chart. */
function nodeAt(mask: LandMask, open: Uint8Array, col: number, row: number): number {
  const blockCol = Math.floor(col / CELLS_PER_BLOCK)
  const blockRow = Math.floor(row / CELLS_PER_BLOCK)
  if (blockCol < 0 || blockCol >= BLOCK_COLS || blockRow < 0 || blockRow >= BLOCK_ROWS) return -1
  const block = blockRow * BLOCK_COLS + blockCol
  const state = mask.blocks[block] as number
  if (state === LAND_BLOCK) return -1
  if (state === SEA_BLOCK) {
    const square = Math.floor(blockRow / SQUARE_BLOCKS) * SQUARE_COLS + Math.floor(blockCol / SQUARE_BLOCKS)
    return open[square] ? square : BLOCK_BASE + block
  }
  const x = col - blockCol * CELLS_PER_BLOCK
  const y = row - blockRow * CELLS_PER_BLOCK
  return coastCellIsLand(mask, state, x, y) ? -1 : CELL_BASE + state * CELLS_IN_BLOCK + y * CELLS_PER_BLOCK + x
}

/** A node's square on the grid of cells: its north-west cell and how many cells it is across. */
interface NodeSquare {
  col: number
  row: number
  size: number
}

function squareOf(mask: LandMask, node: number, into: NodeSquare): NodeSquare {
  if (node < BLOCK_BASE) {
    into.col = (node % SQUARE_COLS) * SQUARE_CELLS
    into.row = Math.floor(node / SQUARE_COLS) * SQUARE_CELLS
    into.size = SQUARE_CELLS
  } else if (node < CELL_BASE) {
    const block = node - BLOCK_BASE
    into.col = (block % BLOCK_COLS) * CELLS_PER_BLOCK
    into.row = Math.floor(block / BLOCK_COLS) * CELLS_PER_BLOCK
    into.size = CELLS_PER_BLOCK
  } else {
    const cell = (node - CELL_BASE) % CELLS_IN_BLOCK
    const block = mask.coastBlocks[(node - CELL_BASE - cell) / CELLS_IN_BLOCK] as number
    into.col = (block % BLOCK_COLS) * CELLS_PER_BLOCK + (cell % CELLS_PER_BLOCK)
    into.row = Math.floor(block / BLOCK_COLS) * CELLS_PER_BLOCK + Math.floor(cell / CELLS_PER_BLOCK)
    into.size = 1
  }
  return into
}

function centreOf(square: NodeSquare): Position {
  return {
    lat: CHART_NORTH - (square.row + square.size / 2) / CELLS_PER_DEGREE,
    lon: fromChartLon(CHART_WEST + (square.col + square.size / 2) / CELLS_PER_DEGREE),
  }
}

const scratch: NodeSquare = { col: 0, row: 0, size: 0 }

function nodePosition(mask: LandMask, node: number): Position {
  return centreOf(squareOf(mask, node, scratch))
}

/** The nodes touching a node, side or corner, found by walking the ring of cells round its square. */
function neighboursOf(mask: LandMask, open: Uint8Array, square: NodeSquare, into: number[]): void {
  into.length = 0
  const { col, row, size } = square
  const other: NodeSquare = { col: 0, row: 0, size: 0 }
  function along(fixed: number, from: number, to: number, horizontal: boolean): void {
    for (let at = from; at <= to;) {
      const node = horizontal ? nodeAt(mask, open, at, fixed) : nodeAt(mask, open, fixed, at)
      if (node === -1) {
        at++
        continue
      }
      if (!into.includes(node)) into.push(node)
      // On past this neighbour: it covers the ring as far as its own far edge.
      squareOf(mask, node, other)
      at = (horizontal ? other.col : other.row) + other.size
    }
  }
  along(row - 1, col - 1, col + size, true)
  along(row + size, col - 1, col + size, true)
  along(col - 1, row, row + size - 1, false)
  along(col + size, row, row + size - 1, false)
}

/** Whether a ship can go from one node's centre to a touching node's. */
function canStep(mask: LandMask, from: NodeSquare, fromAt: Position, to: NodeSquare, toAt: Position): boolean {
  if (from.size === 1 && to.size === 1) {
    // Side by side is always clear. Corner to corner must not squeeze between two cells of land.
    if (from.col === to.col || from.row === to.row) return true
    return !cellIsLand(mask, from.col, to.row) && !cellIsLand(mask, to.col, from.row)
  }
  return segmentIsClear(mask, fromAt, toAt)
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

/** A place in mid-Pacific that is the open sea whatever the coastline data. */
const OPEN_SEA: Position = { lat: 0, lon: -160 }

/** For each node, whether it is joined by sea to the open ocean, worked out once for a mask. */
const openSeas = new WeakMap<LandMask, Uint8Array>()

/**
 * Which nodes are joined to the open ocean. The rest are waters the mask shuts in: a lagoon, or a harbour whose
 * entrance is narrower than the mask can show. Without this, looking for a way into one would search the whole
 * ocean before giving up.
 */
function openSeaOf(mask: LandMask, open: Uint8Array): Uint8Array {
  let joined = openSeas.get(mask)
  if (joined) return joined
  joined = new Uint8Array(CELL_BASE + mask.coastBlocks.length * CELLS_IN_BLOCK)
  openSeas.set(mask, joined)
  const seed = nodeAt(mask, open, cellCol(OPEN_SEA.lon), cellRow(OPEN_SEA.lat))
  if (seed === -1) return joined
  const square: NodeSquare = { col: 0, row: 0, size: 0 }
  const next: NodeSquare = { col: 0, row: 0, size: 0 }
  const neighbours: number[] = []
  const queue = [seed]
  joined[seed] = 1
  while (queue.length > 0) {
    const node = queue.pop() as number
    squareOf(mask, node, square)
    const at = centreOf(square)
    neighboursOf(mask, open, square, neighbours)
    for (const neighbour of neighbours) {
      if (joined[neighbour]) continue
      squareOf(mask, neighbour, next)
      if (!canStep(mask, square, at, next, centreOf(next))) continue
      joined[neighbour] = 1
      queue.push(neighbour)
    }
  }
  return joined
}

/** Whether a position is on water joined by sea to the open ocean. */
export function isOpenSea(mask: LandMask, position: Position): boolean {
  const open = openSquaresOf(mask)
  const node = nodeAt(mask, open, cellCol(position.lon), cellRow(position.lat))
  return node !== -1 && openSeaOf(mask, open)[node] === 1
}

/**
 * The waters of the coast blocks, for sketching a route: within each coast block, the sea cells that join up are
 * one water (most blocks have one, a block across an isthmus two). Worked out once for a mask.
 */
interface Waters {
  /** For each cell of each coast block, its water's number within the block from 1, or 0 for land. */
  ofCell: Uint8Array
  /** For each coast block, the number of its first water among all waters. */
  first: Int32Array
  /** For each water, its coast block, and the middle of its cells on the grid of cells. */
  coast: Int32Array
  col: Float32Array
  row: Float32Array
  /** The sketch's own search arrays, over open squares, sea blocks and waters. */
  cost: Float32Array
  cameFrom: Int32Array
  mark: Uint32Array
  search: number
  /** For each block, the mark of the last corridor it was part of. */
  corridor: Uint32Array
}

/** The blocks a cell-by-cell search may enter: those carrying this mark. */
interface Corridor {
  blocks: Uint32Array
  mark: number
}

const allWaters = new WeakMap<LandMask, Waters>()

function watersOf(mask: LandMask): Waters {
  const known = allWaters.get(mask)
  if (known) return known
  const coastCount = mask.coastBlocks.length
  const ofCell = new Uint8Array(coastCount * CELLS_IN_BLOCK)
  const first = new Int32Array(coastCount + 1)
  const coasts: number[] = []
  const cols: number[] = []
  const rows: number[] = []
  const stack: number[] = []
  for (let coast = 0; coast < coastCount; coast++) {
    const block = mask.coastBlocks[coast] as number
    const col0 = (block % BLOCK_COLS) * CELLS_PER_BLOCK
    const row0 = Math.floor(block / BLOCK_COLS) * CELLS_PER_BLOCK
    first[coast] = coasts.length
    let water = 0
    for (let seed = 0; seed < CELLS_IN_BLOCK; seed++) {
      if (ofCell[coast * CELLS_IN_BLOCK + seed] !== 0 || coastCellIsLand(mask, coast, seed % CELLS_PER_BLOCK, Math.floor(seed / CELLS_PER_BLOCK))) continue
      water++
      let count = 0
      let sumCol = 0
      let sumRow = 0
      stack.push(seed)
      ofCell[coast * CELLS_IN_BLOCK + seed] = water
      while (stack.length > 0) {
        const cell = stack.pop() as number
        const x = cell % CELLS_PER_BLOCK
        const y = (cell - x) / CELLS_PER_BLOCK
        count++
        sumCol += col0 + x + 0.5
        sumRow += row0 + y + 0.5
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx
            const ny = y + dy
            if ((dx === 0 && dy === 0) || nx < 0 || nx >= CELLS_PER_BLOCK || ny < 0 || ny >= CELLS_PER_BLOCK) continue
            const neighbour = ny * CELLS_PER_BLOCK + nx
            if (ofCell[coast * CELLS_IN_BLOCK + neighbour] !== 0 || coastCellIsLand(mask, coast, nx, ny)) continue
            // Corner to corner must not squeeze between two cells of land, as in `canStep`.
            if (dx !== 0 && dy !== 0 && (coastCellIsLand(mask, coast, nx, y) || coastCellIsLand(mask, coast, x, ny))) continue
            ofCell[coast * CELLS_IN_BLOCK + neighbour] = water
            stack.push(neighbour)
          }
        }
      }
      coasts.push(coast)
      cols.push(sumCol / count)
      rows.push(sumRow / count)
    }
  }
  first[coastCount] = coasts.length
  const nodeCount = CELL_BASE + coasts.length
  const waters: Waters = {
    ofCell,
    first,
    coast: Int32Array.from(coasts),
    col: Float32Array.from(cols),
    row: Float32Array.from(rows),
    cost: new Float32Array(nodeCount),
    cameFrom: new Int32Array(nodeCount),
    mark: new Uint32Array(nodeCount),
    search: 0,
    corridor: new Uint32Array(BLOCK_COUNT),
  }
  allWaters.set(mask, waters)
  return waters
}

/** The sketch's node holding a cell: an open square, a sea block or a water (numbered from `CELL_BASE`), or -1 for land. */
function sketchNodeAt(mask: LandMask, open: Uint8Array, waters: Waters, col: number, row: number): number {
  const node = nodeAt(mask, open, col, row)
  if (node < CELL_BASE) return node
  const coast = Math.floor((node - CELL_BASE) / CELLS_IN_BLOCK)
  return CELL_BASE + (waters.first[coast] as number) + (waters.ofCell[node - CELL_BASE] as number) - 1
}

function sketchPosition(mask: LandMask, waters: Waters, node: number): Position {
  if (node < CELL_BASE) return nodePosition(mask, node)
  const water = node - CELL_BASE
  return {
    lat: CHART_NORTH - (waters.row[water] as number) / CELLS_PER_DEGREE,
    lon: fromChartLon(CHART_WEST + (waters.col[water] as number) / CELLS_PER_DEGREE),
  }
}

/** The sketch's nodes touching a node: any whose sea meets its sea. */
function sketchNeighbours(mask: LandMask, open: Uint8Array, waters: Waters, node: number, into: number[]): void {
  into.length = 0
  function add(col: number, row: number): number {
    const neighbour = sketchNodeAt(mask, open, waters, col, row)
    if (neighbour !== -1 && neighbour !== node && !into.includes(neighbour)) into.push(neighbour)
    return neighbour
  }
  if (node < CELL_BASE) {
    const { col, row, size } = squareOf(mask, node, scratch)
    const other: NodeSquare = { col: 0, row: 0, size: 0 }
    function along(fixed: number, from: number, to: number, horizontal: boolean): void {
      for (let at = from; at <= to;) {
        const neighbour = horizontal ? add(at, fixed) : add(fixed, at)
        if (neighbour === -1 || neighbour >= CELL_BASE) {
          at++
          continue
        }
        squareOf(mask, neighbour, other)
        at = (horizontal ? other.col : other.row) + other.size
      }
    }
    along(row - 1, col - 1, col + size, true)
    along(row + size, col - 1, col + size, true)
    along(col - 1, row, row + size - 1, false)
    along(col + size, row, row + size - 1, false)
    return
  }
  // A water: out from each of its cells on the block's edge.
  const water = node - CELL_BASE
  const coast = waters.coast[water] as number
  const number = water - (waters.first[coast] as number) + 1
  const block = mask.coastBlocks[coast] as number
  const col0 = (block % BLOCK_COLS) * CELLS_PER_BLOCK
  const row0 = Math.floor(block / BLOCK_COLS) * CELLS_PER_BLOCK
  const edge = CELLS_PER_BLOCK - 1
  for (let y = 0; y < CELLS_PER_BLOCK; y++) {
    for (let x = 0; x < CELLS_PER_BLOCK; x++) {
      if (x !== 0 && x !== edge && y !== 0 && y !== edge) continue
      if (waters.ofCell[coast * CELLS_IN_BLOCK + y * CELLS_PER_BLOCK + x] !== number) continue
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx >= 0 && nx <= edge && ny >= 0 && ny <= edge) continue
          if (dx !== 0 && dy !== 0 && (cellIsLand(mask, col0 + nx, row0 + y) || cellIsLand(mask, col0 + x, row0 + ny))) continue
          add(col0 + nx, row0 + ny)
        }
      }
    }
  }
}

/** The block in the middle of a node's square. */
function middleBlock(square: NodeSquare): number {
  const half = Math.floor(square.size / 2)
  return Math.floor((square.row + half) / CELLS_PER_BLOCK) * BLOCK_COLS + Math.floor((square.col + half) / CELLS_PER_BLOCK)
}

/**
 * A rough route between two positions, as the corridor of blocks it passes through and those beside them.
 * Undefined where the sketch finds no way.
 */
function sketch(mask: LandMask, open: Uint8Array, from: Position, to: Position): Corridor | undefined {
  const waters = watersOf(mask)
  const start = sketchNodeAt(mask, open, waters, cellCol(from.lon), cellRow(from.lat))
  const goal = sketchNodeAt(mask, open, waters, cellCol(to.lon), cellRow(to.lat))
  const { cost, cameFrom, mark } = waters
  waters.search += 2
  const reached = waters.search
  const settled = reached + 1
  const goalPosition = sketchPosition(mask, waters, goal)
  const frontier = new NodeHeap()
  mark[start] = reached
  cost[start] = 0
  cameFrom[start] = -1
  frontier.push(start, distanceNmi(sketchPosition(mask, waters, start), goalPosition))
  const neighbours: number[] = []
  let found = false
  while (frontier.size > 0) {
    const node = frontier.pop()
    if (node === goal) {
      found = true
      break
    }
    if (mark[node] === settled) continue
    mark[node] = settled
    const at = sketchPosition(mask, waters, node)
    sketchNeighbours(mask, open, waters, node, neighbours)
    for (const neighbour of neighbours) {
      if (mark[neighbour] === settled) continue
      const neighbourAt = sketchPosition(mask, waters, neighbour)
      const stepCost = (cost[node] as number) + stepNmi(at, neighbourAt)
      if (mark[neighbour] === reached && stepCost >= (cost[neighbour] as number)) continue
      mark[neighbour] = reached
      cost[neighbour] = stepCost
      cameFrom[neighbour] = node
      frontier.push(neighbour, stepCost + distanceNmi(neighbourAt, goalPosition))
    }
  }
  if (!found) return undefined

  // The corridor: each node's blocks, and the blocks round them.
  const blocks = waters.corridor
  const square: NodeSquare = { col: 0, row: 0, size: 0 }
  for (let node = goal; node !== -1; node = cameFrom[node] as number) {
    let firstCol: number
    let firstRow: number
    let across = 1
    if (node < CELL_BASE) {
      squareOf(mask, node, square)
      firstCol = square.col / CELLS_PER_BLOCK
      firstRow = square.row / CELLS_PER_BLOCK
      across = square.size / CELLS_PER_BLOCK
    } else {
      const block = mask.coastBlocks[waters.coast[node - CELL_BASE] as number] as number
      firstCol = block % BLOCK_COLS
      firstRow = Math.floor(block / BLOCK_COLS)
    }
    for (let row = Math.max(0, firstRow - CORRIDOR_MARGIN); row <= Math.min(BLOCK_ROWS - 1, firstRow + across - 1 + CORRIDOR_MARGIN); row++) {
      for (let col = Math.max(0, firstCol - CORRIDOR_MARGIN); col <= Math.min(BLOCK_COLS - 1, firstCol + across - 1 + CORRIDOR_MARGIN); col++) {
        blocks[row * BLOCK_COLS + col] = reached
      }
    }
  }
  return { blocks, mark: reached }
}

/** How many blocks to each side of the sketch the cell-by-cell search may stray. */
const CORRIDOR_MARGIN = 3

/** The arrays a search works in, kept for a mask from one search to the next: clearing them for each costs more than the search. */
interface Working {
  cost: Float32Array
  cameFrom: Int32Array
  /** For each node, the mark of the last search to touch it. */
  mark: Uint32Array
  /** The last search's mark. */
  search: number
}

const workings = new WeakMap<LandMask, Working>()

function workingOf(mask: LandMask): Working {
  let working = workings.get(mask)
  if (!working) {
    const nodeCount = CELL_BASE + mask.coastBlocks.length * CELLS_IN_BLOCK
    working = { cost: new Float32Array(nodeCount), cameFrom: new Int32Array(nodeCount), mark: new Uint32Array(nodeCount), search: 0 }
    workings.set(mask, working)
  }
  return working
}

const RADIANS = Math.PI / 180

/** The distance between two touching nodes' centres: near enough flat at a quarter of a degree, and far cheaper than the great circle. */
function stepNmi(from: Position, to: Position): number {
  let dLon = Math.abs(to.lon - from.lon)
  if (dLon > 180) dLon = 360 - dLon
  const east = dLon * Math.cos(((from.lat + to.lat) / 2) * RADIANS)
  const north = to.lat - from.lat
  return Math.sqrt(east * east + north * north) * 60
}

/** Below this many points, straightening tries every later point from each one kept. */
const THOROUGH_POINTS = 300

/**
 * Drops every waypoint a ship could sail straight past. First quickly: from each point kept, reach ahead in
 * doubling strides while the way is clear, then settle between the last clear stride and the first blocked. Then,
 * once the points are few, thoroughly: from each kept point, go to the furthest one in sight.
 */
function straighten(mask: LandMask, points: Position[]): Position[] {
  const last = points.length - 1
  let kept: Position[] = [points[0] as Position]
  for (let anchor = 0; anchor < last;) {
    const from = points[anchor] as Position
    let clear = anchor + 1
    let blocked = last + 1
    for (let stride = 2; anchor + stride <= last; stride *= 2) {
      if (!segmentIsClear(mask, from, points[anchor + stride] as Position)) {
        blocked = anchor + stride
        break
      }
      clear = anchor + stride
    }
    if (blocked > last && segmentIsClear(mask, from, points[last] as Position)) clear = last
    else blocked = Math.min(blocked, last)
    while (blocked - clear > 1) {
      const middle = (clear + blocked) >> 1
      if (segmentIsClear(mask, from, points[middle] as Position)) clear = middle
      else blocked = middle
    }
    kept.push(points[clear] as Position)
    anchor = clear
  }
  if (kept.length > THOROUGH_POINTS) return kept

  const quick = kept
  kept = [quick[0] as Position]
  for (let anchor = 0; anchor < quick.length - 1;) {
    let next = anchor + 1
    for (let candidate = quick.length - 1; candidate > anchor + 1; candidate--) {
      if (segmentIsClear(mask, quick[anchor] as Position, quick[candidate] as Position)) {
        next = candidate
        break
      }
    }
    kept.push(quick[next] as Position)
    anchor = next
  }
  return kept
}

/**
 * The nodes of the shortest way from one node to another, or undefined where there is none. With a corridor, only
 * nodes whose middle block carries the corridor's mark are entered.
 */
function search(mask: LandMask, open: Uint8Array, start: number, goal: number, corridor?: Corridor): number[] | undefined {
  // This search's marks: a node is reached at `reached`, settled at `settled`, and untouched below both.
  const work = workingOf(mask)
  const { cost, cameFrom, mark } = work
  work.search += 2
  const reached = work.search
  const settled = reached + 1
  const goalPosition = nodePosition(mask, goal)
  const frontier = new NodeHeap()
  mark[start] = reached
  cost[start] = 0
  cameFrom[start] = -1
  frontier.push(start, distanceNmi(nodePosition(mask, start), goalPosition))

  const square: NodeSquare = { col: 0, row: 0, size: 0 }
  const next: NodeSquare = { col: 0, row: 0, size: 0 }
  const neighbours: number[] = []
  let found = false
  while (frontier.size > 0) {
    const node = frontier.pop()
    if (node === goal) {
      found = true
      break
    }
    if (mark[node] === settled) continue
    mark[node] = settled
    squareOf(mask, node, square)
    const at = centreOf(square)
    neighboursOf(mask, open, square, neighbours)
    for (const neighbour of neighbours) {
      if (mark[neighbour] === settled) continue
      squareOf(mask, neighbour, next)
      if (corridor && corridor.blocks[middleBlock(next)] !== corridor.mark) continue
      const neighbourAt = centreOf(next)
      const stepCost = (cost[node] as number) + stepNmi(at, neighbourAt)
      if (mark[neighbour] === reached && stepCost >= (cost[neighbour] as number)) continue
      if (!canStep(mask, square, at, next, neighbourAt)) continue
      mark[neighbour] = reached
      cost[neighbour] = stepCost
      cameFrom[neighbour] = node
      frontier.push(neighbour, stepCost + distanceNmi(neighbourAt, goalPosition))
    }
  }
  if (!found) return undefined
  const nodes: number[] = []
  for (let node = goal; node !== -1; node = cameFrom[node] as number) nodes.push(node)
  return nodes.reverse()
}

/**
 * The waypoints of a route by sea from one position to another, the destination last and the start left out.
 * Undefined when there is no way by sea, or either end is on land.
 *
 * Found in two passes. Searching cell by cell would wade through every half-mile of coast anywhere near the route,
 * so a sketch is found first, with each water of a coast block as one step; the cell-by-cell search then keeps to
 * the blocks along the sketch. Should that corridor fail, it searches everywhere.
 */
export function findRoute(mask: LandMask, from: Position, to: Position): Position[] | undefined {
  if (isLand(mask, from.lat, from.lon) || isLand(mask, to.lat, to.lon)) return undefined
  if (segmentIsClear(mask, from, to)) return [{ ...to }]

  const open = openSquaresOf(mask)
  const start = nodeAt(mask, open, cellCol(from.lon), cellRow(from.lat))
  const goal = nodeAt(mask, open, cellCol(to.lon), cellRow(to.lat))
  if (start === -1 || goal === -1) return undefined
  // One end on the ocean and the other on a water shut in from it: no way between them.
  const joined = openSeaOf(mask, open)
  if (joined[start] !== joined[goal]) return undefined

  const corridor = sketch(mask, open, from, to)
  const nodes = (corridor && search(mask, open, start, goal, corridor)) ?? search(mask, open, start, goal)
  if (!nodes) return undefined
  const route = straighten(mask, [{ ...from }, ...nodes.map(node => nodePosition(mask, node)), { ...to }])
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
