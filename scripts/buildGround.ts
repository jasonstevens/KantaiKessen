import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { generatedGround } from '../src/sim/land/ground.ts'
import { generatedUnloading } from '../src/sim/logistics/unloading.ts'
import { createLandMask } from '../src/sim/world/landMask.ts'

/**
 * Gives every base whose ground no opened page describes the kind the land mask gives it (`doc/data/sources.md`, "The
 * ground of a base"), and every one whose unloading none gives the rate of its kind of port ("Unloading"): `node scripts/buildGround.ts`. An entry marked recorded or estimated is left as it is.
 */
const folder = new URL('../src/data/bases/', import.meta.url)
// The mask alone: the data files can't be read as the game reads them until every base has its ground.
const file = (path: string): Uint8Array => new Uint8Array(readFileSync(new URL(`../public/world/${path}`, import.meta.url)))
const mask = createLandMask(file('land-mask.bin'), file('osm/land-mask.bin'))
for (const each of readdirSync(folder)) {
  const at = new URL(each, folder)
  const base = JSON.parse(readFileSync(at, 'utf8'))
  const { port, ...rest } = base
  const ground = base.ground?.fix === 'recorded' ? base.ground : { kind: generatedGround(mask, base), fix: 'generated' }
  const unloading = base.unloading && base.unloading.fix !== 'generated' ? base.unloading : generatedUnloading(port)
  // Kept beside the port, where a reader looks for what the place is like.
  const entries = Object.entries({ ...rest }).filter(([key]) => key !== 'ground' && key !== 'unloading')
  const after = entries.findIndex(([key]) => key === 'owners') + 1
  entries.splice(after, 0, ['port', port], ['ground', ground], ['unloading', unloading])
  writeFileSync(at, `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`)
}
