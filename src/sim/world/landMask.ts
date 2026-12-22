import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon } from './extent.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from './geometry.ts'

/**
 * The land mask the simulation routes and grounds by, in two levels. The chart is cut into blocks of 1/12° (about
 * five nautical miles). A block that is all sea or all land is just that; a block with a coast in it is cut again
 * into twenty by twenty cells of 1/240° (a quarter of a nautical mile, about 460 metres), each land or sea. So open
 * ocean costs nothing to hold or to cross, and a strait a mile wide is still open.
 *
 * Built by `scripts/buildLand.ts` from GSHHG's full resolution, the coast the chart draws close in: a cell is land if
 * its centre is inside a polygon or the coast passes through it.
 *
 * In the confined waters and harbours OpenStreetMap's coast is drawn (`scripts/buildOsmCoast.ts`), the mask is that
 * coast's, read from a file of its own laid over GSHHG's: there each block and cell is worked out again, and a cell
 * the coast passes through is cut again into eight by eight fine cells of 1/1920° (about 58 metres), so a loch or a
 * channel a few hundred metres wide is open. Such a cell counts as land wherever only whole cells are looked at, and
 * `isLand` and `segmentIsClear` look into its fine cells.
 */
export const BLOCKS_PER_DEGREE = 12
/** Cells along each side of a block. */
export const CELLS_PER_BLOCK = 20
export const CELLS_PER_DEGREE = BLOCKS_PER_DEGREE * CELLS_PER_BLOCK
export const BLOCK_COLS = (CHART_EAST - CHART_WEST) * BLOCKS_PER_DEGREE
export const BLOCK_ROWS = (CHART_NORTH - CHART_SOUTH) * BLOCKS_PER_DEGREE
export const BLOCK_COUNT = BLOCK_COLS * BLOCK_ROWS
export const CELL_COLS = BLOCK_COLS * CELLS_PER_BLOCK
export const CELL_ROWS = BLOCK_ROWS * CELLS_PER_BLOCK
/** Fine cells along each side of a cell cut again (OpenStreetMap's areas). */
export const FINE_PER_CELL = 8
export const FINE_PER_DEGREE = CELLS_PER_DEGREE * FINE_PER_CELL
/** Fine cells in a cell cut again: one bit each, eight bytes. */
export const FINE_IN_CELL = FINE_PER_CELL * FINE_PER_CELL

/** What `LandMask.blocks` holds for a block that is all sea, and for one that is all land. */
export const SEA_BLOCK = -1
export const LAND_BLOCK = -2

const CELLS_IN_BLOCK = CELLS_PER_BLOCK * CELLS_PER_BLOCK
const BYTES_PER_BLOCK = Math.ceil(CELLS_IN_BLOCK / 8)
/** "KKM3": the file's first four bytes. */
const MAGIC = 0x4b4b4d33
const HEADER_BYTES = 16

export interface LandMask {
  /** For each block, row by row from the north-west: `SEA_BLOCK`, `LAND_BLOCK`, or its number among the coast blocks. */
  blocks: Int32Array
  /** For each coast block in turn, a bit a cell, row by row from its north-west; a set bit is land. */
  cells: Uint8Array
  /** For each coast block in turn, which block it is. */
  coastBlocks: Int32Array
  /**
   * For each coast block, where its cells' numbers among the cut cells start in `cutOf`, or -1 if none of its cells
   * is cut. A cut cell is set in `cells` as land.
   */
  cutStart: Int32Array
  /** For each cell of a coast block with cut cells, 400 to a block, its number among the cut cells or -1. */
  cutOf: Int32Array
  /** For each cut cell, its coast block's number times 400 plus its place in the block. */
  cutCells: Int32Array
  /** For each cut cell, eight bytes, one a row of its fine cells from the north, a set bit land. */
  fine: Uint8Array
}

/**
 * Packs a mask from one bit a cell for the whole chart (row by row from the north-west, a set bit land) into the
 * file's bytes: a header, two bits a block (0 sea, 1 land, 2 coast), then each coast block's cells.
 */
export function packLandMask(allCells: Uint8Array): Uint8Array {
  const states = new Uint8Array(Math.ceil(BLOCK_COUNT / 4))
  const coast: number[] = []
  for (let blockRow = 0; blockRow < BLOCK_ROWS; blockRow++) {
    for (let blockCol = 0; blockCol < BLOCK_COLS; blockCol++) {
      const bits = new Uint8Array(BYTES_PER_BLOCK)
      let land = 0
      for (let y = 0; y < CELLS_PER_BLOCK; y++) {
        for (let x = 0; x < CELLS_PER_BLOCK; x++) {
          const index = (blockRow * CELLS_PER_BLOCK + y) * CELL_COLS + blockCol * CELLS_PER_BLOCK + x
          if (((allCells[index >> 3] as number) & (1 << (index & 7))) === 0) continue
          const bit = y * CELLS_PER_BLOCK + x
          bits[bit >> 3] = (bits[bit >> 3] as number) | (1 << (bit & 7))
          land++
        }
      }
      const block = blockRow * BLOCK_COLS + blockCol
      const state = land === 0 ? 0 : land === CELLS_IN_BLOCK ? 1 : 2
      states[block >> 2] = (states[block >> 2] as number) | (state << ((block & 3) * 2))
      if (state === 2) coast.push(...bits)
    }
  }
  const file = new Uint8Array(HEADER_BYTES + states.length + coast.length)
  const header = new DataView(file.buffer)
  header.setUint32(0, MAGIC)
  header.setUint32(4, BLOCK_COLS)
  header.setUint32(8, BLOCK_ROWS)
  header.setUint32(12, coast.length / BYTES_PER_BLOCK)
  file.set(states, HEADER_BYTES)
  file.set(coast, HEADER_BYTES + states.length)
  return file
}

/** "KKF1": the first four bytes of the finer level's file (`scripts/buildOsmCoast.ts`). */

const FINE_MAGIC = 0x31464b4b
const CELL_STATE_BYTES = Math.ceil(CELLS_IN_BLOCK / 4)

/**
 * An area of the finer level as its builder works it out: its first block's column and row and its size in blocks,
 * and a bit for each of its fine cells, row by row from its north-west, a set bit land.
 */
export interface FineArea {
  blockCol: number
  blockRow: number
  blockCols: number
  blockRows: number
  fine: Uint8Array
}

/**
 * Packs the finer level's file, little-endian: "KKF1", the number of areas; for each, its first block's column and row
 * and its size in blocks; then for each area two bits a block (0 sea, 1 land, 2 coast), then for each coast block two
 * bits a cell (0 sea, 1 land, 2 cut into fine cells), then for each cut cell a byte a row of its fine cells from the
 * north, a bit a fine cell from the west.
 */
export function packFineLevel(areas: readonly FineArea[]): Uint8Array {
  const header = new DataView(new ArrayBuffer(8 + areas.length * 16))
  header.setUint32(0, FINE_MAGIC, true)
  header.setUint32(4, areas.length, true)
  areas.forEach((area, index) => {
    header.setUint32(8 + index * 16, area.blockCol, true)
    header.setUint32(12 + index * 16, area.blockRow, true)
    header.setUint32(16 + index * 16, area.blockCols, true)
    header.setUint32(20 + index * 16, area.blockRows, true)
  })
  const parts: Uint8Array[] = [new Uint8Array(header.buffer)]
  const finePerBlock = CELLS_PER_BLOCK * FINE_PER_CELL
  for (const area of areas) {
    const cols = area.blockCols * finePerBlock
    const isSet = (col: number, row: number): boolean => {
      const at = row * cols + col
      return ((area.fine[at >> 3] as number) & (1 << (at & 7))) !== 0
    }
    const blockStates = new Uint8Array(Math.ceil((area.blockCols * area.blockRows) / 4))
    const cellStates: number[] = []
    const fineBytes: number[] = []
    for (let blockRow = 0; blockRow < area.blockRows; blockRow++) {
      for (let blockCol = 0; blockCol < area.blockCols; blockCol++) {
        const states = new Uint8Array(CELLS_IN_BLOCK)
        const cut: number[] = []
        let sea = 0
        let land = 0
        for (let y = 0; y < CELLS_PER_BLOCK; y++) {
          for (let x = 0; x < CELLS_PER_BLOCK; x++) {
            const bytes = [0, 0, 0, 0, 0, 0, 0, 0]
            let count = 0
            for (let fy = 0; fy < FINE_PER_CELL; fy++) {
              for (let fx = 0; fx < FINE_PER_CELL; fx++) {
                if (!isSet(blockCol * finePerBlock + x * FINE_PER_CELL + fx, blockRow * finePerBlock + y * FINE_PER_CELL + fy)) continue
                count++
                bytes[fy] = (bytes[fy] as number) | (1 << fx)
              }
            }
            const state = count === 0 ? 0 : count === FINE_IN_CELL ? 1 : 2
            states[y * CELLS_PER_BLOCK + x] = state
            if (state === 0) sea++
            else if (state === 1) land++
            else cut.push(...bytes)
          }
        }
        const block = blockRow * area.blockCols + blockCol
        const blockState = sea === CELLS_IN_BLOCK ? 0 : land === CELLS_IN_BLOCK ? 1 : 2
        blockStates[block >> 2] = (blockStates[block >> 2] as number) | (blockState << ((block & 3) * 2))
        if (blockState !== 2) continue
        const packed = new Array<number>(CELL_STATE_BYTES).fill(0)
        states.forEach((state, at) => {
          packed[at >> 2] = (packed[at >> 2] as number) | (state << ((at & 3) * 2))
        })
        cellStates.push(...packed)
        fineBytes.push(...cut)
      }
    }
    // Blocks' states, then every coast block's cells, then every cut cell's fine cells, as `readFineLevel` reads them.
    parts.push(blockStates, Uint8Array.from(cellStates), Uint8Array.from(fineBytes))
  }
  const file = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    file.set(part, at)
    at += part.length
  }
  return file
}

/** What the finer level's file says of a block of its areas. */
interface FineBlock {
  state: number
  /** For a coast block, two bits a cell (0 sea, 1 land, 2 cut), and its cut cells' fine bits in order. */
  cells?: Uint8Array
  fine?: Uint8Array
}

/** Reads the finer level's file: the blocks of its areas by number. */
function readFineLevel(file: Uint8Array): Map<number, FineBlock> {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength)
  if (file.length < 8 || view.getUint32(0, true) !== FINE_MAGIC) throw new Error('This is not the finer level of a land mask.')
  const areas = view.getUint32(4, true)
  const boxes: { col: number; row: number; cols: number; rows: number }[] = []
  for (let area = 0; area < areas; area++) boxes.push({ col: view.getUint32(8 + area * 16, true), row: view.getUint32(12 + area * 16, true), cols: view.getUint32(16 + area * 16, true), rows: view.getUint32(20 + area * 16, true) })
  const blocks = new Map<number, FineBlock>()
  let at = 8 + areas * 16
  for (const box of boxes) {
    const count = box.cols * box.rows
    const states = file.subarray(at, at + Math.ceil(count / 4))
    at += states.length
    const coast: { block: number; cells: Uint8Array; cut: number }[] = []
    for (let index = 0; index < count; index++) {
      const state = ((states[index >> 2] as number) >> ((index & 3) * 2)) & 3
      const block = (box.row + Math.floor(index / box.cols)) * BLOCK_COLS + box.col + (index % box.cols)
      blocks.set(block, { state })
      if (state === 2) coast.push({ block, cells: new Uint8Array(0), cut: 0 })
    }
    for (const each of coast) {
      each.cells = file.subarray(at, at + CELL_STATE_BYTES)
      at += CELL_STATE_BYTES
      for (let cell = 0; cell < CELLS_IN_BLOCK; cell++) if ((((each.cells[cell >> 2] as number) >> ((cell & 3) * 2)) & 3) === 2) each.cut++
    }
    for (const each of coast) {
      const fine = file.subarray(at, at + each.cut * FINE_IN_CELL / 8)
      at += fine.length
      blocks.set(each.block, { state: 2, cells: each.cells, fine })
    }
  }
  if (at !== file.length) throw new Error('The finer level of the land mask is the wrong length.')
  return blocks
}

/**
 * Reads a mask from its file's bytes, and the finer level's in OpenStreetMap's areas if given: there it takes the
 * place of GSHHG's blocks and cells.
 */
export function createLandMask(file: Uint8Array, fineFile?: Uint8Array): LandMask {
  const header = new DataView(file.buffer, file.byteOffset, file.byteLength)
  if (file.length < HEADER_BYTES || header.getUint32(0) !== MAGIC) throw new Error('This is not a land mask file.')
  if (header.getUint32(4) !== BLOCK_COLS || header.getUint32(8) !== BLOCK_ROWS) throw new Error('The land mask is for another chart.')
  const coastCount = header.getUint32(12)
  const statesLength = Math.ceil(BLOCK_COUNT / 4)
  if (file.length !== HEADER_BYTES + statesLength + coastCount * BYTES_PER_BLOCK) throw new Error('The land mask file is cut short.')
  const baseCells = file.subarray(HEADER_BYTES + statesLength)
  const finer = fineFile ? readFineLevel(fineFile) : new Map<number, FineBlock>()
  const blocks = new Int32Array(BLOCK_COUNT)
  const coastBlocks: number[] = []
  const cellChunks: Uint8Array[] = []
  const cutStart: number[] = []
  const cutOf: number[] = []
  const cutCells: number[] = []
  const fineChunks: Uint8Array[] = []
  let baseCoast = 0
  for (let block = 0; block < BLOCK_COUNT; block++) {
    const baseState = ((file[HEADER_BYTES + (block >> 2)] as number) >> ((block & 3) * 2)) & 3
    const own = baseState === 2 ? baseCoast++ : -1
    const fine = finer.size > 0 ? finer.get(block) : undefined
    const state = fine ? fine.state : baseState
    if (state !== 2) {
      blocks[block] = state === 0 ? SEA_BLOCK : LAND_BLOCK
      continue
    }
    const coast = coastBlocks.length
    blocks[block] = coast
    coastBlocks.push(block)
    if (!fine) {
      cellChunks.push(baseCells.subarray(own * BYTES_PER_BLOCK, (own + 1) * BYTES_PER_BLOCK))
      cutStart.push(-1)
      continue
    }
    const bits = new Uint8Array(BYTES_PER_BLOCK)
    const states = fine.cells as Uint8Array
    let start = -1
    for (let cell = 0; cell < CELLS_IN_BLOCK; cell++) {
      const cellState = ((states[cell >> 2] as number) >> ((cell & 3) * 2)) & 3
      if (cellState !== 0) bits[cell >> 3] = (bits[cell >> 3] as number) | (1 << (cell & 7))
      if (cellState !== 2) continue
      if (start === -1) {
        start = cutOf.length
        for (let each = 0; each < CELLS_IN_BLOCK; each++) cutOf.push(-1)
      }
      cutOf[start + cell] = cutCells.length
      cutCells.push(coast * CELLS_IN_BLOCK + cell)
    }
    cutStart.push(start)
    cellChunks.push(bits)
    if (fine.fine && fine.fine.length > 0) fineChunks.push(fine.fine)
  }
  const cells = new Uint8Array(coastBlocks.length * BYTES_PER_BLOCK)
  cellChunks.forEach((chunk, index) => cells.set(chunk, index * BYTES_PER_BLOCK))
  const fine = new Uint8Array(cutCells.length * (FINE_IN_CELL / 8))
  let at = 0
  for (const chunk of fineChunks) {
    fine.set(chunk, at)
    at += chunk.length
  }
  if (at !== fine.length) throw new Error('The finer level of the land mask does not match its cells.')
  return { blocks, cells, coastBlocks: Int32Array.from(coastBlocks), cutStart: Int32Array.from(cutStart), cutOf: Int32Array.from(cutOf), cutCells: Int32Array.from(cutCells), fine }
}

/** A coast cell's number among the cut cells, or -1 if it isn't cut. */
export function cutCellOf(mask: LandMask, coast: number, x: number, y: number): number {
  const start = mask.cutStart[coast] as number
  return start === -1 ? -1 : (mask.cutOf[start + y * CELLS_PER_BLOCK + x] as number)
}

/** Whether a fine cell of a cut cell is land, by the cut cell's number and the fine cell's place within it. */
export function fineIsLand(mask: LandMask, cut: number, x: number, y: number): boolean {
  return ((mask.fine[cut * 8 + y] as number) & (1 << x)) !== 0
}

/** Whether a fine cell, by its column and row on the chart's grid of fine cells, is land. Off the chart is land. */
export function fineCellIsLand(mask: LandMask, col: number, row: number): boolean {
  if (col < 0 || row < 0) return true
  const cellCol0 = Math.floor(col / FINE_PER_CELL)
  const cellRow0 = Math.floor(row / FINE_PER_CELL)
  if (cellCol0 >= CELL_COLS || cellRow0 >= CELL_ROWS) return true
  const blockCol = Math.floor(cellCol0 / CELLS_PER_BLOCK)
  const blockRow = Math.floor(cellRow0 / CELLS_PER_BLOCK)
  const block = mask.blocks[blockRow * BLOCK_COLS + blockCol] as number
  if (block < 0) return block === LAND_BLOCK
  const x = cellCol0 - blockCol * CELLS_PER_BLOCK
  const y = cellRow0 - blockRow * CELLS_PER_BLOCK
  if (!coastCellIsLand(mask, block, x, y)) return false
  const cut = cutCellOf(mask, block, x, y)
  return cut === -1 || fineIsLand(mask, cut, col - cellCol0 * FINE_PER_CELL, row - cellRow0 * FINE_PER_CELL)
}

/** The cell column and row of a position; either may be off the chart. */
export function cellCol(lon: number): number {
  return Math.floor((chartLon(lon) - CHART_WEST) * CELLS_PER_DEGREE)
}

export function cellRow(lat: number): number {
  return Math.floor((CHART_NORTH - lat) * CELLS_PER_DEGREE)
}

/** The position of the middle of a cell. */
export function cellCentre(col: number, row: number): Position {
  const lon = CHART_WEST + (col + 0.5) / CELLS_PER_DEGREE
  return { lat: CHART_NORTH - (row + 0.5) / CELLS_PER_DEGREE, lon: lon > 180 ? lon - 360 : lon }
}

/** What a block is: `SEA_BLOCK`, `LAND_BLOCK` (as is anywhere off the chart), or its number among the coast blocks. */
export function blockAt(mask: LandMask, blockCol: number, blockRow: number): number {
  if (blockCol < 0 || blockCol >= BLOCK_COLS || blockRow < 0 || blockRow >= BLOCK_ROWS) return LAND_BLOCK
  return mask.blocks[blockRow * BLOCK_COLS + blockCol] as number
}

/** Whether a cell of a coast block is land, by the block's number and the cell's place within it. */
export function coastCellIsLand(mask: LandMask, coast: number, x: number, y: number): boolean {
  const bit = y * CELLS_PER_BLOCK + x
  return ((mask.cells[coast * BYTES_PER_BLOCK + (bit >> 3)] as number) & (1 << (bit & 7))) !== 0
}

/** Whether a cell is land. Anywhere off the chart counts as land, so nothing sails off it. */
export function cellIsLand(mask: LandMask, col: number, row: number): boolean {
  if (col < 0 || col >= CELL_COLS || row < 0 || row >= CELL_ROWS) return true
  const blockCol = Math.floor(col / CELLS_PER_BLOCK)
  const blockRow = Math.floor(row / CELLS_PER_BLOCK)
  const block = mask.blocks[blockRow * BLOCK_COLS + blockCol] as number
  if (block < 0) return block === LAND_BLOCK
  return coastCellIsLand(mask, block, col - blockCol * CELLS_PER_BLOCK, row - blockRow * CELLS_PER_BLOCK)
}

/** Whether a cell is cut into fine cells (OpenStreetMap's areas), part land and part sea. */
export function cellIsCut(mask: LandMask, col: number, row: number): boolean {
  if (col < 0 || col >= CELL_COLS || row < 0 || row >= CELL_ROWS) return false
  const blockCol = Math.floor(col / CELLS_PER_BLOCK)
  const blockRow = Math.floor(row / CELLS_PER_BLOCK)
  const block = mask.blocks[blockRow * BLOCK_COLS + blockCol] as number
  return block >= 0 && cutCellOf(mask, block, col - blockCol * CELLS_PER_BLOCK, row - blockRow * CELLS_PER_BLOCK) !== -1
}

/** The fine cell column and row of a position. */
export function fineCol(lon: number): number {
  return Math.floor((chartLon(lon) - CHART_WEST) * FINE_PER_DEGREE)
}

export function fineRow(lat: number): number {
  return Math.floor((CHART_NORTH - lat) * FINE_PER_DEGREE)
}

/** Whether a position is land: by its fine cell where its cell is cut. */
export function isLand(mask: LandMask, lat: number, lon: number): boolean {
  const col = cellCol(lon)
  const row = cellRow(lat)
  if (!cellIsLand(mask, col, row)) return false
  if (!cellIsCut(mask, col, row)) return true
  return fineCellIsLand(mask, fineCol(lon), fineRow(lat))
}

/** The grids a line is walked on: blocks, any with a coast in it counting as land; cells, whole cells of land only; fine cells. */
type Grid = 'blocks' | 'cells' | 'fine'

/** Whether the line last walked on the grid of cells entered a cut cell. */
let enteredCut = false

function touchesAt(mask: LandMask, grid: Grid, col: number, row: number): boolean {
  if (grid === 'blocks') return blockAt(mask, col, row) !== SEA_BLOCK
  if (grid === 'fine') return fineCellIsLand(mask, col, row)
  if (!cellIsLand(mask, col, row)) return false
  if (!cellIsCut(mask, col, row)) return true
  enteredCut = true
  return false
}

/** A line crossing within this much of a grid corner (in squares) is taken to pass through the corner itself. */
const CORNER = 1e-9

/**
 * Whether a straight line between two points touches land, on a grid of the mask's blocks or of its cells: every
 * square of the grid the line enters is checked. A line through a corner counts both squares beside it, so it can't
 * slip between two squares of land that meet only at their corners.
 */
function lineTouches(mask: LandMask, grid: Grid, x0: number, y0: number, x1: number, y1: number): boolean {
  let col = Math.floor(x0)
  let row = Math.floor(y0)
  const endCol = Math.floor(x1)
  const endRow = Math.floor(y1)
  const dx = x1 - x0
  const dy = y1 - y0
  const stepCol = dx > 0 ? 1 : -1
  const stepRow = dy > 0 ? 1 : -1
  const perCol = dx === 0 ? Infinity : Math.abs(1 / dx)
  const perRow = dy === 0 ? Infinity : Math.abs(1 / dy)
  let nextCol = dx === 0 ? Infinity : (dx > 0 ? col + 1 - x0 : x0 - col) * perCol
  let nextRow = dy === 0 ? Infinity : (dy > 0 ? row + 1 - y0 : y0 - row) * perRow
  // Each pass enters one more square; a chord is some tens of them at most.
  for (let guard = 0; guard < 10000; guard++) {
    if (touchesAt(mask, grid, col, row)) return true
    if (col === endCol && row === endRow) return false
    if (Math.min(nextCol, nextRow) > 1) return false
    if (Math.abs(nextCol - nextRow) < CORNER) {
      // Through a corner: both squares beside it, then the one across it.
      if (touchesAt(mask, grid, col + stepCol, row) || touchesAt(mask, grid, col, row + stepRow)) return true
      col += stepCol
      row += stepRow
      nextCol += perCol
      nextRow += perRow
    } else if (nextCol < nextRow) {
      col += stepCol
      nextCol += perCol
    } else {
      row += stepRow
      nextRow += perRow
    }
  }
  return true
}

/**
 * A great circle is walked as chords this long, each near enough straight on the mask's grid; near a coast, as
 * chords of the second length, which stray from the great circle by under a metre, so a ship sailing it never
 * clips the corner of a cell of land the chord went by.
 */
const CHORD_NMI = 10
const COAST_CHORD_NMI = 0.5

function gridX(position: Position): number {
  return (chartLon(position.lon) - CHART_WEST) * CELLS_PER_DEGREE
}

function gridY(position: Position): number {
  return (CHART_NORTH - position.lat) * CELLS_PER_DEGREE
}

/**
 * Whether a straight piece of a chord touches land on the grid of cells, looking into cut cells' fine cells: whole
 * cells first, and only if the piece enters a cut cell, the whole piece again on the grid of fine cells.
 */
function pieceTouches(mask: LandMask, x0: number, y0: number, x1: number, y1: number): boolean {
  enteredCut = false
  if (lineTouches(mask, 'cells', x0, y0, x1, y1)) return true
  if (!enteredCut) return false
  return lineTouches(mask, 'fine', x0 * FINE_PER_CELL, y0 * FINE_PER_CELL, x1 * FINE_PER_CELL, y1 * FINE_PER_CELL)
}

/** Whether the great circle between two positions stays on water. */
export function segmentIsClear(mask: LandMask, from: Position, to: Position): boolean {
  const nmi = distanceNmi(from, to)
  const steps = Math.max(1, Math.ceil(nmi / CHORD_NMI))
  // As `interpolate`, the way there worked out once.
  const bearing = nmi < 1e-9 ? 0 : bearingDegrees(from, to)
  const partWay = (fraction: number): Position => (nmi < 1e-9 ? to : destination(from, bearing, nmi * fraction))
  let previous = from
  for (let step = 1; step <= steps; step++) {
    const point = step === steps ? to : partWay(step / steps)
    // Blocks first: a chord over nothing but open sea needs no look at cells, and most chords are that.
    const nearLand = lineTouches(mask, 'blocks', gridX(previous) / CELLS_PER_BLOCK, gridY(previous) / CELLS_PER_BLOCK, gridX(point) / CELLS_PER_BLOCK, gridY(point) / CELLS_PER_BLOCK)
    if (nearLand) {
      const fine = Math.max(1, Math.ceil(nmi / steps / COAST_CHORD_NMI))
      let near = previous
      for (let part = 1; part <= fine; part++) {
        const next = part === fine ? point : partWay((step - 1 + part / fine) / steps)
        if (pieceTouches(mask, gridX(near), gridY(near), gridX(next), gridY(next))) return false
        near = next
      }
    }
    previous = point
  }
  return true
}

/** Whether any of the blocks from one column and row to another, both counted, has sea in it. */
export function anySea(mask: LandMask, firstCol: number, firstRow: number, lastCol: number, lastRow: number): boolean {
  for (let row = Math.max(0, firstRow); row <= Math.min(BLOCK_ROWS - 1, lastRow); row++) {
    for (let col = Math.max(0, firstCol); col <= Math.min(BLOCK_COLS - 1, lastCol); col++) if (mask.blocks[row * BLOCK_COLS + col] !== LAND_BLOCK) return true
  }
  return false
}

/** Open water is looked for this many cells out from a place, no further. */
const SEA_ROUND_CELLS = 16
/** Kept for so many cells, each in the one place its number falls to. */
const SEA_ROUNDS = 1 << 12
interface SeaRound {
  /** The cell each entry is for, plus one. */
  cell: Int32Array
  out: Uint8Array
}
const seaRounds = new WeakMap<LandMask, SeaRound>()

/**
 * How many miles round a place are certainly all water, up to about four, and nought close to land: for ships in action
 * to tell cheaply, second after second, that no land is near enough to matter. A cell the coast cuts counts as land, so
 * it never says water where `isLand` or `segmentIsClear` would find land.
 */
export function seaRoundNmi(mask: LandMask, at: Position): number {
  const col = cellCol(at.lon)
  const row = cellRow(at.lat)
  if (col < SEA_ROUND_CELLS || col >= CELL_COLS - SEA_ROUND_CELLS || row < SEA_ROUND_CELLS || row >= CELL_ROWS - SEA_ROUND_CELLS) return 0
  let known = seaRounds.get(mask)
  if (!known) seaRounds.set(mask, (known = { cell: new Int32Array(SEA_ROUNDS), out: new Uint8Array(SEA_ROUNDS) }))
  const cell = row * CELL_COLS + col
  const place = cell % SEA_ROUNDS
  if (known.cell[place] !== cell + 1) {
    let out = 0
    while (out <= SEA_ROUND_CELLS && ringIsSea(mask, col, row, out)) out++
    known.cell[place] = cell + 1
    known.out[place] = Math.max(0, out - 1)
  }
  // From anywhere in the middle cell, whole cells of water every way; a cell is narrower east and west away from the equator.
  return (known.out[place] as number) * (60 / CELLS_PER_DEGREE) * Math.cos((Math.min(89, Math.abs(at.lat) + 0.1) * Math.PI) / 180) * 0.98
}

/** Whether the cells so many out from one, all round it, are whole cells of water. */
function ringIsSea(mask: LandMask, col: number, row: number, out: number): boolean {
  for (let along = -out; along <= out; along++) {
    if (cellIsLand(mask, col + along, row - out) || cellIsLand(mask, col + along, row + out) || cellIsLand(mask, col - out, row + along) || cellIsLand(mask, col + out, row + along)) return false
  }
  return true
}
