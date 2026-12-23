import { CHART_NORTH, CHART_WEST, fromChartLon } from './extent.ts'
import { type Position, distanceNmi } from './geometry.ts'
import { BLOCK_COLS, BLOCK_COUNT, BLOCK_ROWS, CELLS_PER_BLOCK, CELLS_PER_DEGREE, FINE_IN_CELL, FINE_PER_CELL, FINE_PER_DEGREE, LAND_BLOCK, type LandMask, SEA_BLOCK, cellCol, cellIsCut, cellIsLand, cellRow, coastCellIsLand, cutCellOf, fineCellIsLand, fineCol, fineIsLand, fineRow, isLand, segmentIsClear } from './landMask.ts'

/**
 * Routes are found over squares of sea in four sizes, so the open ocean is crossed in few steps and a channel under
 * a mile wide can still be threaded:
 *
 * - an open square: 1/4° (three blocks by three, about 15 nautical miles), every block of it open sea;
 * - a sea block (1/12°, about five nautical miles) of a square that isn't open;
 * - a quad (1/48°, five cells by five, about a mile and a quarter) of a block with a coast in it, every cell of it sea;
 * - a sea cell (1/240°, a quarter of a nautical mile) of a block with a coast in it, in a quad that isn't all sea;
 * - a sea fine cell (1/1920°, about 58 metres) of a cell cut again where OpenStreetMap's coast is the mask's
 *   (`landMask.ts`).
 *
 * Each is a node at its own centre, joined to every node that touches it, side or corner, where the great circle
 * between the two centres is clear. Squares are placed on the grid of fine cells.
 */
const SQUARE_BLOCKS = 3
const SQUARE_CELLS = SQUARE_BLOCKS * CELLS_PER_BLOCK
const SQUARE_COLS = BLOCK_COLS / SQUARE_BLOCKS
const SQUARE_ROWS = BLOCK_ROWS / SQUARE_BLOCKS
const CELLS_IN_BLOCK = CELLS_PER_BLOCK * CELLS_PER_BLOCK
const F = FINE_PER_CELL
const BLOCK_FINE = CELLS_PER_BLOCK * F

/** Node numbers: the open squares first, then the blocks, then each coast block's cells, then each coast block's quads. */
const BLOCK_BASE = SQUARE_COLS * SQUARE_ROWS
const CELL_BASE = BLOCK_BASE + BLOCK_COUNT

const QUAD_CELLS = 5
const QUADS_ACROSS = CELLS_PER_BLOCK / QUAD_CELLS
const QUADS_IN_BLOCK = QUADS_ACROSS * QUADS_ACROSS

/** For each coast block, a bit a quad, set where the quad is all sea: worked out once for a mask. */
const allQuads = new WeakMap<LandMask, Uint16Array>()
/** The mask the quads below are for, so a node's lookup costs one comparison, not a map's. */
let quadsMask: LandMask | undefined
let quads: Uint16Array = new Uint16Array(0)
/** The first quad's node number: after every coast block's cells. */
let quadBase = 0
/** The first fine cell's node number: after every coast block's quads. */
let fineBase = 0

function quadsFor(mask: LandMask): void {
  if (quadsMask === mask) return
  let known = allQuads.get(mask)
  if (!known) {
    known = new Uint16Array(mask.coastBlocks.length)
    for (let coast = 0; coast < mask.coastBlocks.length; coast++) {
      let bits = 0
      for (let quad = 0; quad < QUADS_IN_BLOCK; quad++) {
        const x0 = (quad % QUADS_ACROSS) * QUAD_CELLS
        const y0 = Math.floor(quad / QUADS_ACROSS) * QUAD_CELLS
        let sea = true
        for (let y = y0; y < y0 + QUAD_CELLS && sea; y++) for (let x = x0; x < x0 + QUAD_CELLS; x++) if (coastCellIsLand(mask, coast, x, y)) sea = false
        if (sea) bits |= 1 << quad
      }
      known[coast] = bits
    }
    allQuads.set(mask, known)
  }
  quads = known
  quadBase = CELL_BASE + mask.coastBlocks.length * CELLS_IN_BLOCK
  // On a whole page, so that a cut cell's fine cells are one (`NodeStore`).
  fineBase = Math.ceil((quadBase + mask.coastBlocks.length * QUADS_IN_BLOCK) / PAGE) * PAGE
  quadsMask = mask
}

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

/** The square of the node `nodeAt` last gave: worked out as it is found, where taking its number apart again costs more. */
const found: NodeSquare = { col: 0, row: 0, size: 0 }

function finding(node: number, col: number, row: number, size: number): number {
  found.col = col
  found.row = row
  found.size = size
  return node
}

/** The node holding a fine cell, by its column and row, or -1 where it is land or off the chart. Its square is then in `found`. */
function nodeAt(mask: LandMask, open: Uint8Array, fcol: number, frow: number): number {
  const col = Math.floor(fcol / F)
  const row = Math.floor(frow / F)
  const blockCol = Math.floor(col / CELLS_PER_BLOCK)
  const blockRow = Math.floor(row / CELLS_PER_BLOCK)
  if (blockCol < 0 || blockCol >= BLOCK_COLS || blockRow < 0 || blockRow >= BLOCK_ROWS) return -1
  const block = blockRow * BLOCK_COLS + blockCol
  const state = mask.blocks[block] as number
  if (state === LAND_BLOCK) return -1
  if (state === SEA_BLOCK) {
    const squareCol = Math.floor(blockCol / SQUARE_BLOCKS)
    const squareRow = Math.floor(blockRow / SQUARE_BLOCKS)
    const square = squareRow * SQUARE_COLS + squareCol
    if (open[square]) return finding(square, squareCol * SQUARE_CELLS * F, squareRow * SQUARE_CELLS * F, SQUARE_CELLS * F)
    return finding(BLOCK_BASE + block, blockCol * BLOCK_FINE, blockRow * BLOCK_FINE, BLOCK_FINE)
  }
  const x = col - blockCol * CELLS_PER_BLOCK
  const y = row - blockRow * CELLS_PER_BLOCK
  quadsFor(mask)
  if (coastCellIsLand(mask, state, x, y)) {
    const cut = cutCellOf(mask, state, x, y)
    if (cut === -1) return -1
    const fx = fcol - col * F
    const fy = frow - row * F
    if (fineIsLand(mask, cut, fx, fy)) return -1
    return finding(fineBase + cut * FINE_IN_CELL + fy * F + fx, fcol, frow, 1)
  }
  const quadCol = Math.floor(x / QUAD_CELLS)
  const quadRow = Math.floor(y / QUAD_CELLS)
  const quad = quadRow * QUADS_ACROSS + quadCol
  if ((((quads[state] as number) >> quad) & 1) === 1) {
    return finding(quadBase + state * QUADS_IN_BLOCK + quad, (blockCol * CELLS_PER_BLOCK + quadCol * QUAD_CELLS) * F, (blockRow * CELLS_PER_BLOCK + quadRow * QUAD_CELLS) * F, QUAD_CELLS * F)
  }
  return finding(CELL_BASE + state * CELLS_IN_BLOCK + y * CELLS_PER_BLOCK + x, col * F, row * F, F)
}

/** Where to look next along a node's ring after a fine cell of land: past its cell, unless its cell is cut. */
function pastLand(mask: LandMask, fcol: number, frow: number, horizontal: boolean): number {
  const at = horizontal ? fcol : frow
  if (cellIsCut(mask, Math.floor(fcol / F), Math.floor(frow / F))) return at + 1
  return (Math.floor(at / F) + 1) * F
}

/** A node's square on the grid of fine cells: its north-west fine cell and how many fine cells it is across. */
interface NodeSquare {
  col: number
  row: number
  size: number
}

function squareOf(mask: LandMask, node: number, into: NodeSquare): NodeSquare {
  if (node < BLOCK_BASE) {
    into.col = (node % SQUARE_COLS) * SQUARE_CELLS * F
    into.row = Math.floor(node / SQUARE_COLS) * SQUARE_CELLS * F
    into.size = SQUARE_CELLS * F
  } else if (node < CELL_BASE) {
    const block = node - BLOCK_BASE
    into.col = (block % BLOCK_COLS) * BLOCK_FINE
    into.row = Math.floor(block / BLOCK_COLS) * BLOCK_FINE
    into.size = BLOCK_FINE
  } else {
    quadsFor(mask)
    if (node >= fineBase) {
      const sub = (node - fineBase) % FINE_IN_CELL
      const place = mask.cutCells[(node - fineBase - sub) / FINE_IN_CELL] as number
      const cell = place % CELLS_IN_BLOCK
      const block = mask.coastBlocks[(place - cell) / CELLS_IN_BLOCK] as number
      into.col = ((block % BLOCK_COLS) * CELLS_PER_BLOCK + (cell % CELLS_PER_BLOCK)) * F + (sub % F)
      into.row = (Math.floor(block / BLOCK_COLS) * CELLS_PER_BLOCK + Math.floor(cell / CELLS_PER_BLOCK)) * F + Math.floor(sub / F)
      into.size = 1
    } else if (node >= quadBase) {
      const quad = (node - quadBase) % QUADS_IN_BLOCK
      const block = mask.coastBlocks[(node - quadBase - quad) / QUADS_IN_BLOCK] as number
      into.col = ((block % BLOCK_COLS) * CELLS_PER_BLOCK + (quad % QUADS_ACROSS) * QUAD_CELLS) * F
      into.row = (Math.floor(block / BLOCK_COLS) * CELLS_PER_BLOCK + Math.floor(quad / QUADS_ACROSS) * QUAD_CELLS) * F
      into.size = QUAD_CELLS * F
    } else {
      const cell = (node - CELL_BASE) % CELLS_IN_BLOCK
      const block = mask.coastBlocks[(node - CELL_BASE - cell) / CELLS_IN_BLOCK] as number
      into.col = ((block % BLOCK_COLS) * CELLS_PER_BLOCK + (cell % CELLS_PER_BLOCK)) * F
      into.row = (Math.floor(block / BLOCK_COLS) * CELLS_PER_BLOCK + Math.floor(cell / CELLS_PER_BLOCK)) * F
      into.size = F
    }
  }
  return into
}

function centreOf(square: NodeSquare): Position {
  return { lat: latOf(square.row + square.size / 2), lon: lonOf(square.col + square.size / 2) }
}

/** The latitude so many fine cells down the chart. */
const latOf = (fineRows: number): number => CHART_NORTH - fineRows / FINE_PER_DEGREE

/** The longitude so many fine cells across it. */
const lonOf = (fineCols: number): number => fromChartLon(CHART_WEST + fineCols / FINE_PER_DEGREE)

const scratch: NodeSquare = { col: 0, row: 0, size: 0 }

function nodePosition(mask: LandMask, node: number): Position {
  return centreOf(squareOf(mask, node, scratch))
}

/** The nodes touching a node, side or corner, found by walking the ring of fine cells round its square. */
function neighboursOf(mask: LandMask, open: Uint8Array, square: NodeSquare, into: number[]): void {
  into.length = 0
  const { col, row, size } = square
  neighboursAlong(mask, open, row - 1, col - 1, col + size, true, into)
  neighboursAlong(mask, open, row + size, col - 1, col + size, true, into)
  neighboursAlong(mask, open, col - 1, row, row + size - 1, false, into)
  neighboursAlong(mask, open, col + size, row, row + size - 1, false, into)
}

function neighboursAlong(mask: LandMask, open: Uint8Array, fixed: number, from: number, to: number, horizontal: boolean, into: number[]): void {
  for (let at = from; at <= to;) {
    const node = horizontal ? nodeAt(mask, open, at, fixed) : nodeAt(mask, open, fixed, at)
    if (node === -1) {
      at = Math.max(at + 1, horizontal ? pastLand(mask, at, fixed, true) : pastLand(mask, fixed, at, false))
      continue
    }
    if (!into.includes(node)) into.push(node)
    // On past this neighbour: it covers the ring as far as its own far edge.
    at = (horizontal ? found.col : found.row) + found.size
  }
}

/** Whether a ship can go from one node's centre to a touching node's. */
function canStep(mask: LandMask, from: NodeSquare, fromAt: Position, to: NodeSquare, toAt: Position): boolean {
  // Two squares of a size side by side are always clear: each is all sea, and the line between them stays in them.
  if (from.size === to.size && (from.col === to.col || from.row === to.row)) return true
  if (from.size === F && to.size === F) {
    // Corner to corner must not squeeze between two cells of land (a cut cell counting as land).
    return !cellIsLand(mask, from.col / F, to.row / F) && !cellIsLand(mask, to.col / F, from.row / F)
  }
  if (from.size === 1 && to.size === 1) return !fineCellIsLand(mask, from.col, to.row) && !fineCellIsLand(mask, to.col, from.row)
  // Two squares sharing a side, of any sizes: the grids nest, so the smaller's side lies within the larger's, and the
  // line between their centres leaves the smaller through that side into the larger, all sea.
  const besideAcross = (from.col + from.size === to.col || to.col + to.size === from.col) && Math.max(from.row, to.row) < Math.min(from.row + from.size, to.row + to.size)
  const besideAlong = (from.row + from.size === to.row || to.row + to.size === from.row) && Math.max(from.col, to.col) < Math.min(from.col + from.size, to.col + to.size)
  if (besideAcross || besideAlong) return true
  return segmentIsClear(mask, fromAt, toAt)
}

/**
 * A binary min-heap of nodes, each pushed with the score it had then, so a later better score is a new entry. One
 * search runs at a time, so all share one heap's memory.
 */
class NodeHeap {
  private static nodes = new Int32Array(1 << 14)
  private static keys = new Float64Array(1 << 14)
  size = 0

  push(node: number, key: number): void {
    if (this.size === NodeHeap.nodes.length) {
      NodeHeap.nodes = grown(NodeHeap.nodes, new Int32Array(this.size * 2))
      NodeHeap.keys = grown(NodeHeap.keys, new Float64Array(this.size * 2))
    }
    const { nodes, keys } = NodeHeap
    let index = this.size++
    while (index > 0) {
      const parent = (index - 1) >> 1
      const parentKey = keys[parent] as number
      if (parentKey <= key) break
      nodes[index] = nodes[parent] as number
      keys[index] = parentKey
      index = parent
    }
    nodes[index] = node
    keys[index] = key
  }

  pop(): number {
    const { nodes, keys } = NodeHeap
    const top = nodes[0] as number
    const length = --this.size
    if (length === 0) return top
    const last = nodes[length] as number
    const lastKey = keys[length] as number
    let index = 0
    for (;;) {
      let child = index * 2 + 1
      if (child >= length) break
      let childKey = keys[child] as number
      if (child + 1 < length) {
        const right = keys[child + 1] as number
        if (right < childKey) {
          child++
          childKey = right
        }
      }
      if (lastKey <= childKey) break
      nodes[index] = nodes[child] as number
      keys[index] = childKey
      index = child
    }
    nodes[index] = last
    keys[index] = lastKey
    return top
  }
}

/** The eight fine cells round one, side and corner. */
const AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const

/** The same in the order `neighboursOf` comes to them. */
const RING = [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0]] as const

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
  quadsFor(mask)
  joined = new Uint8Array(fineBase + mask.cutCells.length * FINE_IN_CELL)
  openSeas.set(mask, joined)
  const seed = nodeAt(mask, open, fineCol(OPEN_SEA.lon), fineRow(OPEN_SEA.lat))
  if (seed === -1) return joined
  const square: NodeSquare = { col: 0, row: 0, size: 0 }
  const next: NodeSquare = { col: 0, row: 0, size: 0 }
  const neighbours: number[] = []
  const queue = [seed]
  joined[seed] = 1
  while (queue.length > 0) {
    const node = queue.pop() as number
    squareOf(mask, node, square)
    if (square.size === 1) {
      // A fine cell, of which there are millions: its eight neighbours looked up directly, those in its own cut cell
      // without leaving it.
      const cut = (node - fineBase) >> 6
      const fx = (node - fineBase) & 7
      const fy = ((node - fineBase) >> 3) & 7
      for (const [dx, dy] of AROUND) {
        const x = fx + dx
        const y = fy + dy
        if (x >= 0 && x < F && y >= 0 && y < F) {
          const inCell = fineBase + cut * FINE_IN_CELL + y * F + x
          if (joined[inCell] || fineIsLand(mask, cut, x, y)) continue
          if (dx !== 0 && dy !== 0 && (fineIsLand(mask, cut, x, fy) || fineIsLand(mask, cut, fx, y))) continue
          joined[inCell] = 1
          queue.push(inCell)
          continue
        }
        const neighbour = nodeAt(mask, open, square.col + dx, square.row + dy)
        if (neighbour === -1 || joined[neighbour]) continue
        if (dx !== 0 && dy !== 0) {
          squareOf(mask, neighbour, next)
          const corner = next.size === 1 ? !fineCellIsLand(mask, square.col + dx, square.row) && !fineCellIsLand(mask, square.col, square.row + dy) : canStep(mask, square, centreOf(square), next, centreOf(next))
          if (!corner) continue
        }
        joined[neighbour] = 1
        queue.push(neighbour)
      }
      continue
    }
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
  const node = nodeAt(mask, open, fineCol(position.lon), fineRow(position.lat))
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
  /** For each water, the sketch's nodes touching it, once worked out: they never change for a mask. */
  touching: (Int32Array | undefined)[]
}

/** The blocks a cell-by-cell search may enter: those carrying this mark. */
interface Corridor {
  blocks: Uint32Array
  mark: number
}

const allWaters = new WeakMap<LandMask, Waters>()

/** Whether a coast block's cell is all land: a cut cell, part sea, is water to the sketch. */
function solid(mask: LandMask, coast: number, x: number, y: number): boolean {
  return coastCellIsLand(mask, coast, x, y) && cutCellOf(mask, coast, x, y) === -1
}

/** Whether a cell is all land, as `solid`, by its column and row. */
function solidCell(mask: LandMask, col: number, row: number): boolean {
  return cellIsLand(mask, col, row) && !cellIsCut(mask, col, row)
}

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
      if (ofCell[coast * CELLS_IN_BLOCK + seed] !== 0 || solid(mask, coast, seed % CELLS_PER_BLOCK, Math.floor(seed / CELLS_PER_BLOCK))) continue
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
            if (ofCell[coast * CELLS_IN_BLOCK + neighbour] !== 0 || solid(mask, coast, nx, ny)) continue
            // Corner to corner must not squeeze between two cells of land, as in `canStep`.
            if (dx !== 0 && dy !== 0 && (solid(mask, coast, nx, y) || solid(mask, coast, x, ny))) continue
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
    touching: new Array<Int32Array | undefined>(coasts.length),
  }
  allWaters.set(mask, waters)
  return waters
}

/** The sketch's node holding a cell: an open square, a sea block or a water (numbered from `CELL_BASE`), or -1 for land. */
function sketchNodeAt(mask: LandMask, open: Uint8Array, waters: Waters, col: number, row: number): number {
  const blockCol = Math.floor(col / CELLS_PER_BLOCK)
  const blockRow = Math.floor(row / CELLS_PER_BLOCK)
  if (blockCol < 0 || blockCol >= BLOCK_COLS || blockRow < 0 || blockRow >= BLOCK_ROWS) return -1
  const coast = mask.blocks[blockRow * BLOCK_COLS + blockCol] as number
  if (coast < 0) return nodeAt(mask, open, col * F, row * F)
  // A cell of a coast block: the water it is in.
  const cell = (row - blockRow * CELLS_PER_BLOCK) * CELLS_PER_BLOCK + col - blockCol * CELLS_PER_BLOCK
  const water = waters.ofCell[coast * CELLS_IN_BLOCK + cell] as number
  return water === 0 ? -1 : CELL_BASE + (waters.first[coast] as number) + water - 1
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
  if (node < CELL_BASE) {
    squareOf(mask, node, scratch)
    const col = scratch.col / F
    const row = scratch.row / F
    const size = scratch.size / F
    sketchAlong(mask, open, waters, row - 1, col - 1, col + size, true, into)
    sketchAlong(mask, open, waters, row + size, col - 1, col + size, true, into)
    sketchAlong(mask, open, waters, col - 1, row, row + size - 1, false, into)
    sketchAlong(mask, open, waters, col + size, row, row + size - 1, false, into)
    return
  }
  // A water: out from each of its cells on the block's edge, worked out the first time.
  const water = node - CELL_BASE
  const known = waters.touching[water]
  if (known) {
    for (const neighbour of known) into.push(neighbour)
    return
  }
  const coast = waters.coast[water] as number
  const number = water - (waters.first[coast] as number) + 1
  const block = mask.coastBlocks[coast] as number
  const col0 = (block % BLOCK_COLS) * CELLS_PER_BLOCK
  const row0 = Math.floor(block / BLOCK_COLS) * CELLS_PER_BLOCK
  const edge = CELLS_PER_BLOCK - 1
  /** The blocks round it that are all sea or all land, once one of their cells has been looked at: the rest give the same. */
  const whole: number[] = []
  function outFrom(x: number, y: number): void {
    if (waters.ofCell[coast * CELLS_IN_BLOCK + y * CELLS_PER_BLOCK + x] !== number) return
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx >= 0 && nx <= edge && ny >= 0 && ny <= edge) continue
        if (dx !== 0 && dy !== 0 && (solidCell(mask, col0 + nx, row0 + y) || solidCell(mask, col0 + x, row0 + ny))) continue
        const blockCol = Math.floor((col0 + nx) / CELLS_PER_BLOCK)
        const blockRow = Math.floor((row0 + ny) / CELLS_PER_BLOCK)
        const other = blockRow * BLOCK_COLS + blockCol
        if (blockCol >= 0 && blockCol < BLOCK_COLS && blockRow >= 0 && blockRow < BLOCK_ROWS && (mask.blocks[other] as number) < 0) {
          if (whole.includes(other)) continue
          whole.push(other)
        }
        const neighbour = sketchNodeAt(mask, open, waters, col0 + nx, row0 + ny)
        if (neighbour !== -1 && neighbour !== node && !into.includes(neighbour)) into.push(neighbour)
      }
    }
  }
  // Round the block's edge only.
  for (let at = 0; at < CELLS_PER_BLOCK; at++) {
    outFrom(at, 0)
    outFrom(at, edge)
    if (at > 0 && at < edge) {
      outFrom(0, at)
      outFrom(edge, at)
    }
  }
  waters.touching[water] = Int32Array.from(into)
}

/** Adds the sketch's nodes along one side of a node's ring, as `neighboursAlong`. */
function sketchAlong(mask: LandMask, open: Uint8Array, waters: Waters, fixed: number, from: number, to: number, horizontal: boolean, into: number[]): void {
  for (let at = from; at <= to;) {
    const neighbour = horizontal ? sketchNodeAt(mask, open, waters, at, fixed) : sketchNodeAt(mask, open, waters, fixed, at)
    if (neighbour !== -1 && !into.includes(neighbour)) into.push(neighbour)
    // A square or block of sea is passed whole; a coast block's cells may be of several waters.
    if (neighbour !== -1 && neighbour < CELL_BASE) at = ((horizontal ? found.col : found.row) + found.size) / F
    else at++
  }
}

/** The block in the middle of a node's square. */
function middleBlock(square: NodeSquare): number {
  const half = Math.floor(square.size / 2)
  return Math.floor((square.row + half) / BLOCK_FINE) * BLOCK_COLS + Math.floor((square.col + half) / BLOCK_FINE)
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
  let there = false
  while (frontier.size > 0) {
    const node = frontier.pop()
    if (node === goal) {
      there = true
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
  if (!there) return undefined

  // The corridor: each node's blocks, and the blocks round them.
  const blocks = waters.corridor
  const square: NodeSquare = { col: 0, row: 0, size: 0 }
  for (let node = goal; node !== -1; node = cameFrom[node] as number) {
    let firstCol: number
    let firstRow: number
    let across = 1
    if (node < CELL_BASE) {
      squareOf(mask, node, square)
      firstCol = square.col / BLOCK_FINE
      firstRow = square.row / BLOCK_FINE
      across = square.size / BLOCK_FINE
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

/** Nodes are kept in pages of this many, neighbours together: a cut cell's fine cells are one page. */
const PAGE = 64
/** Before a search, the store is emptied once it holds more pages or more joins than these. */
const PAGES_KEPT = 3 << 13
const JOINS_KEPT = 3 << 20

/** The words of a slot, four bytes each. */
const SLOT_WORDS = 8
/** Twice the number of the search that last reached it, and one more once settled. */
const MARK = 0
const COST = 1
/** The slot it was reached from, or -1. */
const CAME_FROM = 2
/** Where its joins start, or 0 where they haven't been worked out. */
const JOINS_AT = 3
/** The block in the middle of it plus one, or 0 while its place hasn't been worked out. */
const BLOCK = 4
/** The miles from it to the search's goal in a straight line, in the last two words: counted in words of eight bytes. */
const TO_GOAL = 3

/**
 * What is known of the nodes searches have touched. Some of it is a mask's and never changes: where each node is, and
 * the nodes a ship can go to from it with the miles to each, worked out the first time a search leaves it. The rest is
 * one search's: each node's cost so far, the node it was reached from, and whether it is settled, cleared by counting
 * searches, not by wiping it.
 *
 * A search touches some tens of thousands of the chart's tens of millions of nodes, and the next one near it mostly
 * the same ones, so they are kept in pages made as they are touched. A node's place in the store is its slot. What
 * is kept only saves work: a search gives the same way whatever is in the store.
 */
class NodeStore {
  private readonly mask: LandMask
  private readonly open: Uint8Array
  /** For each page of nodes, its place in the store plus one, or 0 where it isn't kept. */
  private readonly placeOf: Int32Array
  /** For each page kept, which it is. */
  private pageAt = new Int32Array(1 << 8)
  private pages = 0
  /** What a search reads and writes of each slot, side by side so that it is fetched at once: `MARK` to `TO_GOAL`. */
  words = new Int32Array(SLOT_WORDS * PAGE << 8)
  /** The same memory, for the costs and the miles to the goal. */
  singles = new Float32Array(this.words.buffer)
  doubles = new Float64Array(this.words.buffer)
  /** Each slot's joins together, from its `JOINS_AT`: how many there are, then the slots, and the miles to each. */
  joins = new Int32Array(1 << 14)
  joinNmi = new Float64Array(1 << 14)
  private joined = 1
  private search = 0
  private readonly square: NodeSquare = { col: 0, row: 0, size: 0 }
  private readonly next: NodeSquare = { col: 0, row: 0, size: 0 }
  private readonly neighbours: number[] = []

  constructor(mask: LandMask, open: Uint8Array) {
    this.mask = mask
    this.open = open
    quadsFor(mask)
    this.placeOf = new Int32Array(Math.ceil((fineBase + mask.cutCells.length * FINE_IN_CELL) / PAGE))
  }

  /** Starts a search, and gives its mark. */
  begin(): number {
    if (this.pages > PAGES_KEPT || this.joined > JOINS_KEPT) {
      for (let place = 0; place < this.pages; place++) this.placeOf[this.pageAt[place] as number] = 0
      this.pages = 0
      this.joined = 1
    }
    this.search += 2
    return this.search
  }

  nodeOf(slot: number): number {
    return (this.pageAt[slot >> 6] as number) * PAGE + (slot & 63)
  }

  slotOf(node: number): number {
    const page = node >> 6
    let place = (this.placeOf[page] as number) - 1
    if (place === -1) {
      place = this.pages++
      if (place === this.pageAt.length) this.growPages()
      this.pageAt[place] = page
      this.placeOf[page] = place + 1
      const first = place * PAGE
      this.words.fill(0, first * SLOT_WORDS, (first + PAGE) * SLOT_WORDS)
      if (page * PAGE >= fineBase) this.placeFine(page * PAGE, first)
    }
    const slot = place * PAGE + (node & 63)
    if (this.words[slot * SLOT_WORDS + BLOCK] === 0) {
      this.words[slot * SLOT_WORDS + BLOCK] = middleBlock(squareOf(this.mask, node, scratch)) + 1
    }
    return slot
  }

  /** Sets which block a page of fine cells is in, all at once: they are one cut cell's. */
  private placeFine(node: number, first: number): void {
    const block = middleBlock(squareOf(this.mask, node, scratch))
    for (let slot = first; slot < first + PAGE; slot++) this.words[slot * SLOT_WORDS + BLOCK] = block + 1
  }

  /** `join` for a fine cell, of which there are far more than of all the rest: its eight neighbours looked up directly, those in its own cut cell without leaving it. */
  private joinFine(slot: number, node: number): number {
    const { mask } = this
    const cut = (node - fineBase) >> 6
    const fx = node & 7
    const fy = (node >> 3) & 7
    this.roomFor(RING.length)
    const start = this.joined++
    const { col, row } = squareOf(mask, node, this.square)
    const fromLat = latOf(row + 0.5)
    const fromLon = lonOf(col + 0.5)
    for (const [dx, dy] of RING) {
      const x = fx + dx
      const y = fy + dy
      let to: number
      let lat = latOf(row + dy + 0.5)
      let lon = lonOf(col + dx + 0.5)
      if (x >= 0 && x < F && y >= 0 && y < F) {
        if (fineIsLand(mask, cut, x, y) || (dx !== 0 && dy !== 0 && (fineIsLand(mask, cut, x, fy) || fineIsLand(mask, cut, fx, y)))) continue
        to = slot + dy * F + dx
      } else {
        const neighbour = nodeAt(mask, this.open, col + dx, row + dy)
        if (neighbour === -1) continue
        if (neighbour >= fineBase) {
          if (dx !== 0 && dy !== 0 && (fineCellIsLand(mask, col + dx, row) || fineCellIsLand(mask, col, row + dy))) continue
          to = this.slotOf(neighbour)
        } else {
          // A larger neighbour may be met more than once round the ring.
          to = this.slotOf(neighbour)
          if (this.joins.subarray(start + 1, this.joined).includes(to)) continue
          const nextAt = centreOf(squareOf(mask, neighbour, this.next))
          if (!canStep(mask, this.square, centreOf(this.square), this.next, nextAt)) continue
          ;({ lat, lon } = nextAt)
        }
      }
      this.joins[this.joined] = to
      this.joinNmi[this.joined++] = milesBetween(fromLat, fromLon, lat, lon)
    }
    this.joins[start] = this.joined - start - 1
    this.words[slot * SLOT_WORDS + JOINS_AT] = start
    return start
  }

  private roomFor(more: number): void {
    if (this.joined + more + 1 <= this.joins.length) return
    this.joins = grown(this.joins, new Int32Array(this.joins.length * 2))
    this.joinNmi = grown(this.joinNmi, new Float64Array(this.joinNmi.length * 2))
  }

  /** Works out the slots a ship can go to from one, and how far each is. */
  join(slot: number): number {
    const node = this.nodeOf(slot)
    if (node >= fineBase) return this.joinFine(slot, node)
    const { mask, square, next, neighbours } = this
    squareOf(mask, node, square)
    const at = centreOf(square)
    neighboursOf(mask, this.open, square, neighbours)
    this.roomFor(neighbours.length)
    const start = this.joined++
    for (const neighbour of neighbours) {
      squareOf(mask, neighbour, next)
      const nextAt = centreOf(next)
      if (!canStep(mask, square, at, next, nextAt)) continue
      this.joins[this.joined] = this.slotOf(neighbour)
      this.joinNmi[this.joined++] = stepNmi(at, nextAt)
    }
    this.joins[start] = this.joined - start - 1
    this.words[slot * SLOT_WORDS + JOINS_AT] = start
    return start
  }

  private growPages(): void {
    const pages = this.pageAt.length * 2
    this.pageAt = grown(this.pageAt, new Int32Array(pages))
    this.words = grown(this.words, new Int32Array(pages * PAGE * SLOT_WORDS))
    this.singles = new Float32Array(this.words.buffer)
    this.doubles = new Float64Array(this.words.buffer)
  }
}

/** A larger array begun with what a smaller one holds. */
function grown<Numbers extends Float64Array | Int32Array>(from: Numbers, into: Numbers): Numbers {
  into.set(from)
  return into
}

const stores = new WeakMap<LandMask, NodeStore>()

function storeOf(mask: LandMask, open: Uint8Array): NodeStore {
  let store = stores.get(mask)
  if (!store) stores.set(mask, (store = new NodeStore(mask, open)))
  return store
}

const RADIANS = Math.PI / 180

/** The distance between two touching nodes' centres: near enough flat at a quarter of a degree, and far cheaper than the great circle. */
function stepNmi(from: Position, to: Position): number {
  return milesBetween(from.lat, from.lon, to.lat, to.lon)
}

/** `stepNmi` by its numbers. */
function milesBetween(fromLat: number, fromLon: number, toLat: number, toLon: number): number {
  let dLon = Math.abs(toLon - fromLon)
  if (dLon > 180) dLon = 360 - dLon
  const east = dLon * Math.cos(((fromLat + toLat) / 2) * RADIANS)
  const north = toLat - fromLat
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
  const store = storeOf(mask, open)
  const reached = store.begin()
  const settled = reached + 1
  const first = store.slotOf(start)
  const last = store.slotOf(goal)
  const goalPosition = nodePosition(mask, goal)
  const frontier = new NodeHeap()
  let { doubles, joinNmi, joins, singles, words } = store
  const begin = first * SLOT_WORDS
  words[begin + MARK] = reached
  singles[begin + COST] = 0
  words[begin + CAME_FROM] = -1
  doubles[(begin >> 1) + TO_GOAL] = distanceNmi(nodePosition(mask, start), goalPosition)
  frontier.push(first, doubles[(begin >> 1) + TO_GOAL] as number)
  let arrived = false
  while (frontier.size > 0) {
    const slot = frontier.pop()
    if (slot === last) {
      arrived = true
      break
    }
    const here = slot * SLOT_WORDS
    if (words[here + MARK] === settled) continue
    words[here + MARK] = settled
    const slotCost = singles[here + COST] as number
    let join = words[here + JOINS_AT] as number
    if (join === 0) {
      join = store.join(slot)
      // Its arrays may have been replaced by larger ones.
      ;({ doubles, joinNmi, joins, singles, words } = store)
    }
    const end = join + (joins[join] as number)
    while (++join <= end) {
      const next = joins[join] as number
      const there = next * SLOT_WORDS
      const mark = words[there + MARK] as number
      if (mark === settled) continue
      const nextCost = slotCost + (joinNmi[join] as number)
      if (mark === reached) {
        if (nextCost >= (singles[there + COST] as number)) continue
      } else {
        if (corridor && corridor.blocks[(words[there + BLOCK] as number) - 1] !== corridor.mark) continue
        words[there + MARK] = reached
        doubles[(there >> 1) + TO_GOAL] = distanceNmi(nodePosition(mask, store.nodeOf(next)), goalPosition)
      }
      singles[there + COST] = nextCost
      words[there + CAME_FROM] = slot
      frontier.push(next, nextCost + (doubles[(there >> 1) + TO_GOAL] as number))
    }
  }
  if (!arrived) return undefined
  const nodes: number[] = []
  for (let slot = last; slot !== -1; slot = words[slot * SLOT_WORDS + CAME_FROM] as number) nodes.push(store.nodeOf(slot))
  return nodes.reverse()
}

/**
 * The waypoints of a route by sea from one position to another, the destination last and the start left out.
 * Undefined when there is no way by sea, or either end is on land.
 *
 * Found in two passes. Searching cell by cell would wade through every quarter-mile of coast anywhere near the route,
 * so a sketch is found first, with each water of a coast block as one step; the cell-by-cell search then keeps to
 * the blocks along the sketch. Should that corridor fail, it searches everywhere.
 */
export function findRoute(mask: LandMask, from: Position, to: Position): Position[] | undefined {
  if (isLand(mask, from.lat, from.lon) || isLand(mask, to.lat, to.lon)) return undefined
  if (segmentIsClear(mask, from, to)) return [{ ...to }]
  let known = recent.get(mask)
  if (!known) recent.set(mask, (known = new Map()))
  const key = `${from.lat},${from.lon},${to.lat},${to.lon}`
  let route = known.get(key)
  if (route === undefined) {
    route = searchedRoute(mask, from, to) ?? null
    // The oldest goes to make room.
    if (known.size >= ROUTES_KEPT) known.delete(known.keys().next().value as string)
    known.set(key, route)
  }
  // Whoever asked has it for its own, to sail along.
  return route?.map(point => ({ ...point }))
}

/** The last ways searched for, by their two ends: patrols, convoys and searches for a way ask for the same ones over and over. */
const recent = new WeakMap<LandMask, Map<string, Position[] | null>>()
const ROUTES_KEPT = 2000

function searchedRoute(mask: LandMask, from: Position, to: Position): Position[] | undefined {
  const open = openSquaresOf(mask)
  const start = nodeAt(mask, open, fineCol(from.lon), fineRow(from.lat))
  const goal = nodeAt(mask, open, fineCol(to.lon), fineRow(to.lat))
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
