/**
 * Fetches a water from OpenStreetMap that its coastline closes off as land, for `scripts/buildOsmCoast.ts` to cut out
 * of the land polygons (`WATERS` there; `doc/data/sources.md`, "The OpenStreetMap coast"):
 *
 *   node scripts/fetchOsmWater.ts <relation id> <file to write, .geojson>
 *
 * OpenStreetMap draws its coastline across the mouth of some harbours and maps the harbour inside as a water area
 * (natural=water), so its land polygons fill the harbour. This reads the water's multipolygon relation from the
 * OpenStreetMap API with its ways and nodes, joins its ways into rings, and writes them as one GeoJSON MultiPolygon,
 * each outer ring with the islands (inner rings) inside it, points to a millionth of a degree.
 */
import { writeFileSync } from 'node:fs'

const [relationId, out] = process.argv.slice(2)
if (!relationId || !out) {
  console.error('Usage: node scripts/fetchOsmWater.ts <relation id> <file to write, .geojson>')
  process.exit(1)
}

const url = `https://api.openstreetmap.org/api/0.6/relation/${relationId}/full`
const response = await fetch(url, { headers: { 'User-Agent': 'KantaiKessen-build/1.0 (scripts/fetchOsmWater.ts)' } })
if (!response.ok) throw new Error(`${url}: ${response.status}`)
const xml = await response.text()

const attribute = (element: string, name: string): string | undefined => new RegExp(`\\s${name}="([^"]*)"`).exec(element)?.[1]

const nodes = new Map<string, [number, number]>()
for (const match of xml.matchAll(/<node\s[^>]*>/g)) {
  const id = attribute(match[0], 'id') as string
  nodes.set(id, [Number(attribute(match[0], 'lon')), Number(attribute(match[0], 'lat'))])
}
const ways = new Map<string, string[]>()
for (const match of xml.matchAll(/<way\s[^>]*>([\s\S]*?)<\/way>/g)) {
  const id = attribute(match[0], 'id') as string
  ways.set(id, [...(match[1] as string).matchAll(/<nd ref="(\d+)"/g)].map(nd => nd[1] as string))
}
const relation = /<relation\s[^>]*>([\s\S]*?)<\/relation>/.exec(xml)
if (!relation) throw new Error(`${url}: no relation`)
const tags = Object.fromEntries([...(relation[1] as string).matchAll(/<tag k="([^"]*)" v="([^"]*)"/g)].map(tag => [tag[1] as string, tag[2] as string]))
const members = [...(relation[1] as string).matchAll(/<member type="way" ref="(\d+)" role="([^"]*)"/g)].map(member => ({ way: member[1] as string, role: member[2] as string }))

/** Joins ways end to end into closed rings of node ids. */
function rings(wayIds: readonly string[]): string[][] {
  const left = wayIds.map(id => {
    const way = ways.get(id)
    if (!way) throw new Error(`way ${id} missing`)
    return [...way]
  })
  const done: string[][] = []
  while (left.length > 0) {
    const ring = left.pop() as string[]
    while (ring[0] !== ring.at(-1)) {
      const end = ring.at(-1)
      const index = left.findIndex(way => way[0] === end || way.at(-1) === end)
      if (index === -1) throw new Error(`a ring will not close at node ${end}`)
      const [way] = left.splice(index, 1) as [string[]]
      ring.push(...(way[0] === end ? way : way.toReversed()).slice(1))
    }
    done.push(ring)
  }
  return done
}

const toPoints = (ring: readonly string[]): [number, number][] => ring.map(id => {
  const point = nodes.get(id)
  if (!point) throw new Error(`node ${id} missing`)
  return [Math.round(point[0] * 1e6) / 1e6, Math.round(point[1] * 1e6) / 1e6]
})

function inRing(ring: readonly [number, number][], x: number, y: number): boolean {
  let inside = false
  for (let index = 0, last = ring.length - 1; index < ring.length; last = index++) {
    const [x1, y1] = ring[index] as [number, number]
    const [x2, y2] = ring[last] as [number, number]
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}

const outers = rings(members.filter(member => member.role === 'outer').map(member => member.way)).map(toPoints)
const inners = rings(members.filter(member => member.role === 'inner').map(member => member.way)).map(toPoints)
const polygons = outers.map(outer => [outer])
for (const inner of inners) {
  const [x, y] = inner[0] as [number, number]
  const owner = polygons.find(polygon => inRing(polygon[0] as [number, number][], x, y))
  if (!owner) throw new Error('an island outside every outer ring')
  owner.push(inner)
}
const version = /<relation\s[^>]*>/.exec(xml)?.[0] ?? ''
writeFileSync(out, `${JSON.stringify({
  type: 'FeatureCollection',
  features: [{
    type: 'Feature',
    properties: {
      name: tags.name,
      tags,
      source: `https://www.openstreetmap.org/relation/${relationId}`,
      version: Number(attribute(version, 'version')),
      timestamp: attribute(version, 'timestamp'),
      licence: '© OpenStreetMap contributors, under the Open Database License 1.0 (https://www.openstreetmap.org/copyright)',
    },
    geometry: { type: 'MultiPolygon', coordinates: polygons },
  }],
})}\n`)
console.log(`${tags.name}: ${outers.length} outer rings, ${inners.length} islands, ${polygons.flat(2).length} points`)
