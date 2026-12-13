import { geoCircle } from 'd3-geo'
import type { Polygon } from 'geojson'
import type { BaseView, ContactView, SquadronView, TaskForceView } from '../../sim/view.ts'
import type { WeatherChart } from '../../sim/chartView.ts'
import { chartLon, fromChartLon } from '../../sim/world/extent.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../../sim/world/geometry.ts'

/**
 * The geometry of the chart's layers, worked out on the sphere: a ring is every point a distance from its centre, a
 * wedge's sides are great circles. Drawn by `layerDraw.ts`; nothing here touches a canvas.
 */

/** A ring of points, in chart longitude and latitude, as d3-geo takes them. */
export type LonLat = [number, number]

const lonLat = (position: Position): LonLat => [chartLon(position.lon), position.lat]

/** Nautical miles in a degree of arc. */
const NMI_PER_DEGREE = 60

/** A ring's points are this many degrees of bearing apart, unless the zoom shows it small enough for fewer. */
export const RING_STEP = 2
/** Fewer, no further apart than this. */
const RING_STEP_MOST = 10

/**
 * How far apart a ring's points need be for one of this radius on the canvas, in pixels, to look round: no chord further
 * than half a pixel from the circle, the precision its projection draws to, and never closer than `RING_STEP`.
 */
export function ringStep(radiusPixels: number): number {
  const step = Math.sqrt(4 / Math.max(1e-9, radiusPixels)) / (Math.PI / 180)
  return Math.min(RING_STEP_MOST, Math.max(RING_STEP, step))
}

/**
 * The points of a ring at a distance round a centre, closed, wound as d3-geo takes a polygon's outside: clockwise.
 * They are `step` degrees of bearing apart.
 */
export function ringPoints(centre: Position, nmi: number, step = RING_STEP): LonLat[] {
  const circle = geoCircle().center(lonLat(centre)).radius(nmi / NMI_PER_DEGREE).precision(step)()
  return circle.coordinates[0] as LonLat[]
}

/** How many degrees of bearing apart the points along a wedge's arc are. */
const ARC_STEP = 2

/**
 * The points of a wedge from a centre, out to a distance between two bearings taken clockwise from the first, closed
 * at the centre. The same bearing twice is a whole ring.
 */
export function wedgePoints(centre: Position, nmi: number, fromBearing: number, toBearing: number): LonLat[] {
  const width = ((toBearing - fromBearing) % 360 + 360) % 360
  if (width === 0) return ringPoints(centre, nmi)
  const steps = Math.max(2, Math.ceil(width / ARC_STEP))
  const arc = Array.from({ length: steps + 1 }, (_, index) => lonLat(destination(centre, fromBearing + (width * index) / steps, nmi)))
  return [lonLat(centre), ...arc, lonLat(centre)]
}

export const polygon = (ring: LonLat[]): Polygon => ({ type: 'Polygon', coordinates: [ring] })

/** A lost contact's speed is taken as a third more than she was reported making, for how far she could have got. */
export const REACH_SHARE = 4 / 3
/** And this, where no speed was reported. */
export const UNREPORTED_KNOTS = 20

/**
 * Where a lost contact could be now (the simulation keeps no uncertainty of its own): out to `reachNmi` from where
 * she was last seen, at a third more than her reported speed, or 20 knots with none. With a course and speed
 * reported, where she would be had she held them (`ahead`), and the fan 45 degrees either side of that course she
 * could have reached; without, a circle. Undefined while she is in sight.
 */
export function lostContactReach(contact: ContactView, time: number): { reachNmi: number; course?: number; speedKnots?: number; ahead?: Position } | undefined {
  if (contact.held) return undefined
  const hours = Math.max(0, time - contact.lastSeen) / 3600
  const knots = contact.speedKnots ?? 0
  if (contact.heading === undefined || knots <= 0) return { reachNmi: hours * UNREPORTED_KNOTS }
  return { reachNmi: hours * knots * REACH_SHARE, course: contact.heading, speedKnots: knots, ahead: destination(contact.position, contact.heading, hours * knots) }
}

/** The half-width of a lost contact's fan either side of her last course. */
export const FAN_DEGREES = 45

/** A ring round a selection or an airfield, what it is, and its label. */
export interface Ring {
  centre: Position
  nmi: number
  kind: 'enemyAir' | 'fighters' | 'fuel' | 'guns' | 'radar' | 'strike'
  label: string
}

const nmiText = (nmi: number): string => `${Math.round(nmi).toLocaleString('en')} nmi`

/** The rings of what is selected: a task force's or base's strike radius (a base's fighters' with no strikers) and radar. Left out where it has none. */
export function selectionRings(selected: { taskForce?: TaskForceView; base?: BaseView }, squadrons: readonly SquadronView[]): Ring[] {
  const { taskForce, base } = selected
  const centre = taskForce?.position ?? base?.position
  if (!centre) return []
  const own = squadrons.filter(squadron => squadron.strength > 0 && (taskForce ? squadron.taskForceId === taskForce.id : base !== undefined && 'baseId' in squadron.home && squadron.home.baseId === base.id))
  const rings: Ring[] = []
  const strikers = own.filter(squadron => squadron.strikes)
  const fighters = own.filter(squadron => squadron.role === 'fighter')
  if (strikers.length > 0) {
    const nmi = Math.max(...strikers.map(squadron => squadron.radiusNmi))
    rings.push({ centre, nmi, kind: 'strike', label: `Strike radius ${nmiText(nmi)}` })
  } else if (base && fighters.length > 0) {
    const nmi = Math.max(...fighters.map(squadron => squadron.radiusNmi))
    rings.push({ centre, nmi, kind: 'fighters', label: `Fighter radius ${nmiText(nmi)}` })
  }
  const radar = taskForce ? taskForce.radarNmi : base?.radarNmi ?? 0
  if (radar > 0) rings.push({ centre, nmi: radar, kind: 'radar', label: `Radar ${nmiText(radar)}` })
  return rings
}

/** How far the selected task force's fuel takes it at its present speed, its shortest-legged ship's way; none while stopped or in port. */
export function fuelRing(taskForce: TaskForceView | undefined): Ring | undefined {
  const nmi = taskForce?.fuel.rangeNmi
  if (!taskForce || nmi === undefined || taskForce.speedKnots <= 0 || taskForce.atBase !== undefined) return undefined
  return { centre: taskForce.position, nmi, kind: 'fuel', label: `Fuel range ${nmiText(nmi)} at ${taskForce.speedKnots} knots` }
}

/** In the battle view, the main guns' reach of the selected ship, or of the selected force's longest-reaching ship. */
export function gunRing(taskForce: TaskForceView | undefined, shipId: string | undefined): Ring | undefined {
  if (!taskForce) return undefined
  const ship = shipId === undefined ? undefined : taskForce.ships.find(candidate => candidate.id === shipId)
  const ships = ship ? [ship] : taskForce.ships
  const nmi = Math.max(0, ...ships.map(each => each.gunRangeNmi))
  if (nmi <= 0) return undefined
  const centre = ship?.battle?.position ?? taskForce.position
  return { centre, nmi, kind: 'guns', label: `Main guns ${nmi < 10 ? nmi.toFixed(1) : Math.round(nmi)} nmi` }
}

/** The reach of each enemy airfield the side knows of, from the figure it may reckon (`enemyAir` in the view). */
export function enemyAirRings(bases: readonly BaseView[], enemy: { radiusNmi: number; baseIds: readonly string[] } | undefined): Ring[] {
  if (!enemy) return []
  const known = new Set(enemy.baseIds)
  return bases.filter(base => known.has(base.id)).map(base => ({ centre: base.position, nmi: enemy.radiusNmi, kind: 'enemyAir' as const, label: `${base.name} bombers ${nmiText(enemy.radiusNmi)}` }))
}

/** A measured line: its length, its first bearing, and its marks at a round distance apart. */
export interface RulerReading {
  nmi: number
  bearing: number
  /** The distance between marks, and where each falls. */
  step: number
  marks: { nmi: number; position: Position }[]
  /** Its middle, where its reading is shown. */
  middle: Position
  text: string
}

/** The round distance between a ruler's marks: two to eight of them along it. */
export function rulerStep(nmi: number): number {
  for (let power = 10 ** Math.floor(Math.log10(Math.max(nmi, 1e-6)) - 1); ; power *= 10) {
    for (const step of [1, 2, 5]) if (nmi / (step * power) <= 8) return step * power
  }
}

/** How long a passage takes, briefly: "5 d 13 hr", "7 hr", "40 min". */
export function passageText(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`
  const whole = Math.round(hours)
  return whole < 24 ? `${whole} hr` : `${Math.floor(whole / 24)} d ${whole % 24} hr`
}

/** The reading of a ruler from one place to another, the time at a speed. */
export function rulerReading(from: Position, to: Position, knots: number): RulerReading {
  const nmi = distanceNmi(from, to)
  const bearing = Math.round(bearingDegrees(from, to)) % 360
  const step = rulerStep(nmi)
  const marks: RulerReading['marks'] = []
  const exact = bearingDegrees(from, to)
  for (let at = step; at < nmi - step * 0.05; at += step) marks.push({ nmi: at, position: destination(from, exact, at) })
  const distance = nmi >= 10 ? Math.round(nmi).toLocaleString('en') : nmi.toFixed(1)
  return {
    nmi,
    bearing,
    step,
    marks,
    middle: destination(from, exact, nmi / 2),
    text: `${distance} nmi · ${String(bearing).padStart(3, '0')}° · ${passageText(nmi / knots)} at ${knots} knots`,
  }
}

/** The ruler times a passage at the selected task force's speed, or at this with none selected or it stopped. */
export const RULER_KNOTS = 15

/**
 * How much larger the cloud's clearing round the pointer is than the size the player set, at a zoom (pixels to a
 * degree): the same with the whole globe in view, half as large again at 100 and twice at 1,000 and closer, smoothly
 * in between (the user, 13 December 2026: "as we zoom in, we basically make the radius relative to the zoom. The
 * further in we're zoomed, the larger the map-hiding weather radius is").
 */
export function clearingGrowth(scale: number): number {
  return 1 + Math.min(1, Math.max(0, Math.log10(scale / CLEARING_GROWS_FROM) / 2))
}

/** The zoom the clearing starts to grow from: about the whole globe in view. */
const CLEARING_GROWS_FROM = 10

/** An area of rain or fog, for its label: where its middle is, how many points it covers and how far one can see in it at worst. */
export interface LowVisibility {
  centre: Position
  cells: number
  fog: boolean
  visibilityNmi: number
}

/** The areas of rain or fog in the weather, each a run of neighbouring points, the largest first. */
export function lowVisibility(weather: WeatherChart): LowVisibility[] {
  const { cols, rows, wet, visibility, step, west, north } = weather
  const seen = new Uint8Array(cols * rows)
  const areas: LowVisibility[] = []
  for (let start = 0; start < cols * rows; start++) {
    if (!wet[start] || seen[start]) continue
    const stack = [start]
    seen[start] = 1
    let cells = 0
    let sumCol = 0
    let sumRow = 0
    let fog = 0
    let worst = 255
    while (stack.length > 0) {
      const at = stack.pop() as number
      const col = at % cols
      const row = (at - col) / cols
      cells++
      sumCol += col
      sumRow += row
      if (wet[at] === 2) fog++
      worst = Math.min(worst, visibility[at] as number)
      for (const next of [col > 0 ? at - 1 : -1, col < cols - 1 ? at + 1 : -1, row > 0 ? at - cols : -1, row < rows - 1 ? at + cols : -1]) {
        if (next >= 0 && wet[next] && !seen[next]) {
          seen[next] = 1
          stack.push(next)
        }
      }
    }
    areas.push({ centre: { lat: north - (sumRow / cells) * step, lon: fromChartLon(west + (sumCol / cells) * step) }, cells, fog: fog * 2 > cells, visibilityNmi: worst / 10 })
  }
  return areas.sort((a, b) => b.cells - a.cells)
}

/** "Rain · visibility 3 nmi", "Fog · visibility 0.4 nmi". */
export function lowVisibilityText(area: LowVisibility): string {
  const seeing = area.visibilityNmi < 1 ? area.visibilityNmi.toFixed(1) : String(Math.round(area.visibilityNmi))
  return `${area.fog ? 'Fog' : 'Rain'} · visibility ${seeing} nmi`
}

/** The wind at a place, from the weather's nearest point: its speed in knots and where it blows from. Undefined off the chart. */
export function windAt(weather: WeatherChart, position: Position): { knots: number; from: number } | undefined {
  const col = Math.round((chartLon(position.lon) - weather.west) / weather.step)
  const row = Math.round((weather.north - position.lat) / weather.step)
  if (col < 0 || row < 0 || col >= weather.cols || row >= weather.rows) return undefined
  const at = row * weather.cols + col
  return { knots: weather.windKnots[at] as number, from: (weather.windFrom[at] as number) * 2 }
}
