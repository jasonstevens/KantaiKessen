import type { SimTime } from '../core/clock.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import type { Base, GroundKind } from '../data/schema.ts'
import type { Side } from '../unit/taskForce.ts'
import { CHART_NORTH } from '../world/extent.ts'
import type { Position } from '../world/geometry.ts'
import { BLOCKS_PER_DEGREE, BLOCK_COLS, BLOCK_ROWS, CELLS_PER_BLOCK, CELLS_PER_DEGREE, LAND_BLOCK, blockAt, cellCol, cellIsLand, cellRow } from '../world/landMask.ts'
import type { LandMask } from '../world/landMask.ts'

/**
 * The ground a base stands on (`doc/simulation/land.md`, "The ground"): how fast a fight for it runs, whether there is
 * country to fall back to, and what the defences prepared there are worth. The same for either side.
 */

/**
 * The pace of a fight on each kind of ground, of one on an islet. Fitted with the two below to Betio, Kwajalein,
 * Saipan, Tinian, Iwo Jima and Buna (`doc/bases-design.md`, 4.11).
 */
export const PACE: Readonly<Record<GroundKind, number>> = {
  broken: 0.25,
  islet: 1,
  open: 0.5,
}
/** What men holding prepared works are worth, and the share of their losses the works leave them where they are not on an islet, all under one bombardment. */
export const PREPARED = 3
export const SHELTERED = 0.5

/** Whether beaten men have somewhere to go: a base on an islet is fought for where it stands. */
export const hasCountry = (record: Base | undefined): boolean => record?.ground.kind !== 'islet'

/** Whether a side's men have works prepared at a base by a day. */
export function hasWorks(record: Base | undefined, side: Side, time: SimTime): boolean {
  return record?.ground.prepared?.some(works => sideOf(works.navy) === side && (!works.from || timeOfDate(works.from) <= time)) === true
}

/**
 * Whether the guns a side holds a base with cover every beach men could land on: those of an islet do, and those of a
 * coast with works prepared. Anywhere else a landing goes in along the coast, out of their arc, as at Hong Kong and
 * Singapore.
 */
export const coversBeaches = (record: Base | undefined, side: Side, time: SimTime): boolean => !hasCountry(record) || hasWorks(record, side, time)

/** Less land than this so near a base, in square kilometres and nautical miles, is an islet; land joined to more than the last is a continent. */
export const ISLET_KM2 = 100
const NEAR_NMI = 12
const CONTINENT_KM2 = 1_500_000
/** How far off the nearest whole block of land may be, in blocks of five nautical miles. */
const LOOK_BLOCKS = 10
const KM_PER_DEGREE = 111.12

const areaOf = (lat: number, perDegree: number): number => (KM_PER_DEGREE / perDegree) ** 2 * Math.cos((lat * Math.PI) / 180)
const latOf = (row: number, perDegree: number): number => CHART_NORTH - (row + 0.5) / perDegree

/** The land within twelve nautical miles of a place, from the land mask, in square kilometres. */
export function landNearKm2(mask: LandMask, at: Position): number {
  const cos = Math.cos((at.lat * Math.PI) / 180)
  const high = Math.ceil((NEAR_NMI / 60) * CELLS_PER_DEGREE)
  const wide = Math.ceil(high / cos)
  let cells = 0
  for (let dy = -high; dy <= high; dy++) {
    for (let dx = -wide; dx <= wide; dx++) {
      if (Math.hypot(dx * cos, dy) <= high && cellIsLand(mask, cellCol(at.lon) + dx, cellRow(at.lat) + dy)) cells++
    }
  }
  return cells * areaOf(at.lat, CELLS_PER_DEGREE)
}

/** Whether the nearest land of any size to a place is a continent's, counted over the mask's whole blocks of land. */
function onContinent(mask: LandMask, at: Position): boolean {
  const isInland = (col: number, row: number): boolean => col >= 0 && col < BLOCK_COLS && row >= 0 && row < BLOCK_ROWS && blockAt(mask, col, row) === LAND_BLOCK
  const [col, row] = [Math.floor(cellCol(at.lon) / CELLS_PER_BLOCK), Math.floor(cellRow(at.lat) / CELLS_PER_BLOCK)]
  const cos = Math.cos((at.lat * Math.PI) / 180)
  let start: { block: number; far: number } | undefined
  for (let dy = -LOOK_BLOCKS; dy <= LOOK_BLOCKS; dy++) {
    for (let dx = -LOOK_BLOCKS; dx <= LOOK_BLOCKS; dx++) {
      const far = Math.hypot(dx * cos, dy)
      if (isInland(col + dx, row + dy) && (!start || far < start.far)) start = { block: (row + dy) * BLOCK_COLS + col + dx, far }
    }
  }
  if (!start) return false
  const queue = [start.block]
  const seen = new Set(queue)
  let km2 = 0
  for (let next = 0; next < queue.length && km2 < CONTINENT_KM2; next++) {
    const block = queue[next] as number
    const [x, y] = [block % BLOCK_COLS, Math.floor(block / BLOCK_COLS)]
    km2 += areaOf(latOf(y, BLOCKS_PER_DEGREE), BLOCKS_PER_DEGREE)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const beside = (y + dy) * BLOCK_COLS + x + dx
      if (seen.has(beside) || !isInland(x + dx, y + dy)) continue
      seen.add(beside)
      queue.push(beside)
    }
  }
  return km2 >= CONTINENT_KM2
}

/**
 * The kind of ground where no opened page describes it: too little land to fall back on, an islet; on a continent,
 * open; any other island, broken, as nearly every one of the theatre's is hills or jungle.
 */
export function generatedGround(mask: LandMask, record: Pick<Base, 'marker' | 'position'>): GroundKind {
  const at = record.marker ?? record.position
  if (landNearKm2(mask, at) < ISLET_KM2) return 'islet'
  return onContinent(mask, at) ? 'open' : 'broken'
}
