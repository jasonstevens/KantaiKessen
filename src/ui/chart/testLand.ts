import { readFileSync } from 'node:fs'
import { HARBOUR_REACH_M } from '../../sim/data/berths.ts'
import type { Position } from '../../sim/world/geometry.ts'
import { chartLon } from '../../sim/world/extent.ts'
import { type CoastIndex, FineLand, type Land, type OsmIndex } from './land.ts'

/**
 * The chart's own land for tests, read from `public/world/` as the app reads it over the network: GSHHG's levels and
 * OpenStreetMap's coast, each tile loaded as it is first looked at. Node only.
 */
export function chartLand(): Land {
  const root = new URL('../../../public/', import.meta.url)
  const read = (path: string): Uint8Array | undefined => {
    try {
      return readFileSync(new URL(path, root))
    } catch {
      return undefined
    }
  }
  const fetchFile = (url: string): Promise<Response> => {
    const bytes = read(url.replace(/^\//, ''))
    return Promise.resolve(bytes ? new Response(bytes) : new Response(null, { status: 404 }))
  }
  globalThis.fetch = ((input: string | URL | Request) => fetchFile(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)) as typeof fetch
  const index = JSON.parse(new TextDecoder().decode(read('world/coast/index.json'))) as CoastIndex
  const osm = JSON.parse(new TextDecoder().decode(read('world/osm/index.json'))) as OsmIndex
  return { coarse: undefined, fine: new FineLand(index, '/', () => {}, osm) }
}

/** Loads the chart's land about a place, out to a harbour's reach, before a test looks at it there. */
export async function loadNear(land: Land, place: Position): Promise<void> {
  const fine = land.fine
  if (!fine) return
  const lon = chartLon(place.lon)
  const reach = (HARBOUR_REACH_M * 1.5) / 111_195
  const box = { west: lon - reach / Math.cos(place.lat * (Math.PI / 180)), east: lon + reach / Math.cos(place.lat * (Math.PI / 180)), south: place.lat - reach, north: place.lat + reach }
  let last = ''
  for (let round = 0; round < 50; round++) {
    fine.inView(2000, [lon, place.lat], reach * 2)
    const near = fine.ringsNear(box)
    if (near.unknown.length === 0 && near.key === last && near.key !== '') return
    last = near.key
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}
