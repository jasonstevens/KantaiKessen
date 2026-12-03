import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon } from './extent.ts'
import { type Position, distanceNmi, interpolate } from './geometry.ts'

/** Cells to a degree: 1/12°, about five nautical miles. */
export const MASK_CELLS_PER_DEGREE = 12
export const MASK_COLS = (CHART_EAST - CHART_WEST) * MASK_CELLS_PER_DEGREE
export const MASK_ROWS = (CHART_NORTH - CHART_SOUTH) * MASK_CELLS_PER_DEGREE
export const MASK_BYTES = Math.ceil((MASK_COLS * MASK_ROWS) / 8)

/** One bit a cell, row by row from the north-west corner; a set bit is land. Built by `scripts/buildLand.ts`. */
export interface LandMask {
  bits: Uint8Array
}

export function createLandMask(bits: Uint8Array): LandMask {
  if (bits.length !== MASK_BYTES) throw new Error(`Land mask is ${bits.length} bytes, expected ${MASK_BYTES}`)
  return { bits }
}

export function emptyLandMask(): LandMask {
  return { bits: new Uint8Array(MASK_BYTES) }
}

export function maskCol(lon: number): number {
  return Math.floor((chartLon(lon) - CHART_WEST) * MASK_CELLS_PER_DEGREE)
}

export function maskRow(lat: number): number {
  return Math.floor((CHART_NORTH - lat) * MASK_CELLS_PER_DEGREE)
}

export function setLandCell(mask: LandMask, col: number, row: number): void {
  const index = row * MASK_COLS + col
  mask.bits[index >> 3] = (mask.bits[index >> 3] ?? 0) | (1 << (index & 7))
}

/** Whether a position is land. Anywhere off the chart counts as land, so nothing sails off it. */
export function isLand(mask: LandMask, lat: number, lon: number): boolean {
  const col = maskCol(lon)
  const row = maskRow(lat)
  if (col < 0 || col >= MASK_COLS || row < 0 || row >= MASK_ROWS) return true
  const index = row * MASK_COLS + col
  return ((mask.bits[index >> 3] ?? 0) & (1 << (index & 7))) !== 0
}

function cellIsLand(mask: LandMask, col: number, row: number): boolean {
  if (col < 0 || col >= MASK_COLS || row < 0 || row >= MASK_ROWS) return true
  const index = row * MASK_COLS + col
  return ((mask.bits[index >> 3] ?? 0) & (1 << (index & 7))) !== 0
}

/** Whether a straight line between two points in cell units touches a land cell: every cell it enters is checked. */
function chordTouchesLand(mask: LandMask, x0: number, y0: number, x1: number, y1: number): boolean {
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
  // Each pass enters one more cell; a chord is some tens of cells at most.
  for (let guard = 0; guard < 10000; guard++) {
    if (cellIsLand(mask, col, row)) return true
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
    const touches = chordTouchesLand(mask,
      (chartLon(previous.lon) - CHART_WEST) * MASK_CELLS_PER_DEGREE, (CHART_NORTH - previous.lat) * MASK_CELLS_PER_DEGREE,
      (chartLon(point.lon) - CHART_WEST) * MASK_CELLS_PER_DEGREE, (CHART_NORTH - point.lat) * MASK_CELLS_PER_DEGREE)
    if (touches) return false
    previous = point
  }
  return true
}
