import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const folder = join(import.meta.dirname, '../../../public/world/relief')

interface Index {
  levels: { pixelsPerDegree: number; cols: number; rows: number; land: string[] }[]
}

test('every picture the relief index names has been built', () => {
  const index = JSON.parse(readFileSync(join(folder, 'index.json'), 'utf8')) as Index
  const missing: string[] = []
  for (const name of ['land.webp', 'sea.webp']) if (!existsSync(join(folder, name))) missing.push(name)
  for (const level of index.levels) {
    // The sea has every tile of a level; the land only those the index lists.
    for (let row = 0; row < level.rows; row++) {
      for (let col = 0; col < level.cols; col++) {
        const name = `sea/${level.pixelsPerDegree}/${col}-${row}.webp`
        if (!existsSync(join(folder, name))) missing.push(name)
      }
    }
    for (const key of level.land) {
      const name = `land/${level.pixelsPerDegree}/${key}.webp`
      if (!existsSync(join(folder, name))) missing.push(name)
    }
  }
  expect(missing).toEqual([])
})
