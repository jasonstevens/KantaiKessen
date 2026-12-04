import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon } from './extent.ts'
import { type Position, distanceNmi, interpolate } from './geometry.ts'

/**
 * The land mask the simulation routes and grounds by, in two levels. The chart is cut into blocks of 1/12° (about
 * five nautical miles). A block that is all sea or all land is just that; a block with a coast in it is cut again
 * into ten by ten cells of 1/120° (half a nautical mile), each land or sea. So open ocean costs nothing to hold or
 * to cross, and a strait a couple of miles wide is still open.
 *
 * Built by `scripts/buildLand.ts` from Natural Earth's 1:10m land: a cell is land if its centre is inside a polygon
 * or a coastline passes through it.
 */
export const BLOCKS_PER_DEGREE = 12
/** Cells along each side of a block. */
export const CELLS_PER_BLOCK = 10
export const CELLS_PER_DEGREE = BLOCKS_PER_DEGREE * CELLS_PER_BLOCK
export const BLOCK_COLS = (CHART_EAST - CHART_WEST) * BLOCKS_PER_DEGREE
export const BLOCK_ROWS = (CHART_NORTH - CHART_SOUTH) * BLOCKS_PER_DEGREE
export const BLOCK_COUNT = BLOCK_COLS * BLOCK_ROWS
export const CELL_COLS = BLOCK_COLS * CELLS_PER_BLOCK
export const CELL_ROWS = BLOCK_ROWS * CELLS_PER_BLOCK

/** What `LandMask.blocks` holds for a block that is all sea, and for one that is all land. */
export const SEA_BLOCK = -1
export const LAND_BLOCK = -2

const CELLS_IN_BLOCK = CELLS_PER_BLOCK * CELLS_PER_BLOCK
const BYTES_PER_BLOCK = Math.ceil(CELLS_IN_BLOCK / 8)
/** "KKM2": the file's first four bytes. */
const MAGIC = 0x4b4b4d32
const HEADER_BYTES = 16

export interface LandMask {
  /** For each block, row by row from the north-west: `SEA_BLOCK`, `LAND_BLOCK`, or its number among the coast blocks. */
  blocks: Int32Array
  /** For each coast block in turn, a bit a cell, row by row from its north-west; a set bit is land. */
  cells: Uint8Array
  /** For each coast block in turn, which block it is. */
  coastBlocks: Int32Array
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

/** Reads a mask from its file's bytes. */
export function createLandMask(file: Uint8Array): LandMask {
  const header = new DataView(file.buffer, file.byteOffset, file.byteLength)
  if (file.length < HEADER_BYTES || header.getUint32(0) !== MAGIC) throw new Error('This is not a land mask file.')
  if (header.getUint32(4) !== BLOCK_COLS || header.getUint32(8) !== BLOCK_ROWS) throw new Error('The land mask is for another chart.')
  const coastCount = header.getUint32(12)
  const statesLength = Math.ceil(BLOCK_COUNT / 4)
  if (file.length !== HEADER_BYTES + statesLength + coastCount * BYTES_PER_BLOCK) throw new Error('The land mask file is cut short.')
  const blocks = new Int32Array(BLOCK_COUNT)
  const coastBlocks = new Int32Array(coastCount)
  let coast = 0
  for (let block = 0; block < BLOCK_COUNT; block++) {
    const state = ((file[HEADER_BYTES + (block >> 2)] as number) >> ((block & 3) * 2)) & 3
    if (state === 2) {
      coastBlocks[coast] = block
      blocks[block] = coast++
    } else {
      blocks[block] = state === 0 ? SEA_BLOCK : LAND_BLOCK
    }
  }
  return { blocks, cells: file.slice(HEADER_BYTES + statesLength), coastBlocks }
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

/** Whether a position is land. */
export function isLand(mask: LandMask, lat: number, lon: number): boolean {
  return cellIsLand(mask, cellCol(lon), cellRow(lat))
}

/**
 * Whether a straight line between two points touches land, on a grid of the mask's blocks or of its cells: every
 * square of the grid the line enters is checked.
 */
function lineTouches(x0: number, y0: number, x1: number, y1: number, landAt: (col: number, row: number) => boolean): boolean {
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
    if (landAt(col, row)) return true
    if (col === endCol && row === endRow) return false
    if (Math.min(nextCol, nextRow) > 1) return false
    if (nextCol < nextRow) {
      col += stepCol
      nextCol += perCol
    } else {
      row += stepRow
      nextRow += perRow
    }
  }
  return true
}

/** A great circle is walked as chords this long, each near enough straight on the mask's grid. */
const CHORD_NMI = 10

/** Whether the great circle between two positions stays on water. */
export function segmentIsClear(mask: LandMask, from: Position, to: Position): boolean {
  const steps = Math.max(1, Math.ceil(distanceNmi(from, to) / CHORD_NMI))
  let previous = from
  for (let step = 1; step <= steps; step++) {
    const point = step === steps ? to : interpolate(from, to, step / steps)
    const x0 = (chartLon(previous.lon) - CHART_WEST) * CELLS_PER_DEGREE
    const y0 = (CHART_NORTH - previous.lat) * CELLS_PER_DEGREE
    const x1 = (chartLon(point.lon) - CHART_WEST) * CELLS_PER_DEGREE
    const y1 = (CHART_NORTH - point.lat) * CELLS_PER_DEGREE
    // Blocks first: a chord over nothing but open sea needs no look at cells, and most chords are that.
    const nearLand = lineTouches(x0 / CELLS_PER_BLOCK, y0 / CELLS_PER_BLOCK, x1 / CELLS_PER_BLOCK, y1 / CELLS_PER_BLOCK, (col, row) => blockAt(mask, col, row) !== SEA_BLOCK)
    if (nearLand && lineTouches(x0, y0, x1, y1, (col, row) => cellIsLand(mask, col, row))) return false
    previous = point
  }
  return true
}
