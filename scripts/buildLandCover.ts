/**
 * Writes `src/sim/world/landCover.ts`: the share of each degree of the chart that is land, from the built land mask
 * (`public/world/land-mask.bin`, itself from GSHHG's full-resolution coast; `doc/data/sources.md`). The weather reads
 * it, so storms weaken over land and fog lies on the sea:
 *
 *   node scripts/buildLandCover.ts
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { BLOCKS_PER_DEGREE, CELLS_PER_BLOCK, LAND_BLOCK, SEA_BLOCK, blockAt, coastCellIsLand, createLandMask } from '../src/sim/world/landMask.ts'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from '../src/sim/world/extent.ts'

const mask = createLandMask(new Uint8Array(readFileSync(new URL('../public/world/land-mask.bin', import.meta.url))))
const cols = CHART_EAST - CHART_WEST
const rows = CHART_NORTH - CHART_SOUTH
const cover = new Uint8Array(cols * rows)
for (let row = 0; row < rows; row++) {
  for (let col = 0; col < cols; col++) {
    let land = 0
    for (let by = 0; by < BLOCKS_PER_DEGREE; by++) {
      for (let bx = 0; bx < BLOCKS_PER_DEGREE; bx++) {
        const block = blockAt(mask, col * BLOCKS_PER_DEGREE + bx, row * BLOCKS_PER_DEGREE + by)
        if (block === LAND_BLOCK) land += 1
        else if (block !== SEA_BLOCK) {
          let cells = 0
          for (let y = 0; y < CELLS_PER_BLOCK; y++) for (let x = 0; x < CELLS_PER_BLOCK; x++) if (coastCellIsLand(mask, block, x, y)) cells++
          land += cells / (CELLS_PER_BLOCK * CELLS_PER_BLOCK)
        }
      }
    }
    cover[row * cols + col] = Math.round((255 * land) / (BLOCKS_PER_DEGREE * BLOCKS_PER_DEGREE))
  }
}
const text = `/**
 * The share of each degree of the chart that is land, 0 to 255, row by row from the north-west corner (70°N, 15°E),
 * ${cols} degrees across and ${rows} down. Made by \`scripts/buildLandCover.ts\` from the built land mask, itself from
 * GSHHG's full-resolution coast (\`doc/data/sources.md\`); not to be edited by hand.
 */
export const LAND_COVER_BASE64 =
  '${Buffer.from(cover).toString('base64')}'
`
writeFileSync(new URL('../src/sim/world/landCover.ts', import.meta.url), text)
console.log(`${cols} by ${rows} degrees, ${cover.filter(each => each > 127).length} mostly land`)
