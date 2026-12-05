import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const folder = join(import.meta.dirname, '../../../public/world/relief')

interface Index {
  levels: { pixelsPerDegree: number; cols: number; rows: number; land: string[]; sea?: string[] }[]
}

test('every picture the relief index names has been built', () => {
  const index = JSON.parse(readFileSync(join(folder, 'index.json'), 'utf8')) as Index
  const missing: string[] = []
  for (const name of ['land.webp', 'sea.webp']) if (!existsSync(join(folder, name))) missing.push(name)
  for (const level of index.levels) {
    // The sea has every tile of a level unless the index lists them; the land only those the index lists.
    const sea = level.sea ?? Array.from({ length: level.rows * level.cols }, (_, at) => `${at % level.cols}-${Math.floor(at / level.cols)}`)
    for (const key of sea) {
      const name = `sea/${level.pixelsPerDegree}/${key}.webp`
      if (!existsSync(join(folder, name))) missing.push(name)
    }
    for (const key of level.land) {
      const name = `land/${level.pixelsPerDegree}/${key}.webp`
      if (!existsSync(join(folder, name))) missing.push(name)
    }
  }
  expect(missing).toEqual([])
})
