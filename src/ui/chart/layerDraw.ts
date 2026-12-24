import type { GeoPermissibleObjects } from 'd3-geo'
import type { FrontMark, StormMark, WeatherChart } from '../../sim/chartView.ts'
import type { SearchView } from '../../sim/view.ts'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon, fromChartLon } from '../../sim/world/extent.ts'
import { type Position, destination, distanceNmi } from '../../sim/world/geometry.ts'
import { FAN_DEGREES, type LonLat, type LowVisibility, type Ring, type RulerReading, lostContactReach, lowVisibility, lowVisibilityText, polygon, ringPoints, ringStep, wedgePoints, windAt } from './layers.ts'
import type { ContactView } from '../../sim/view.ts'
import type { SphereWeather } from './globeGl.ts'
import { type CloudFields, type FrontPlace, type StormPlace, cloudDrift, cloudFields } from './cloudMaths.ts'
import type { LandPiece } from './land.ts'
import { moon, moonOverhead, sunOverhead } from '../../sim/world/sky.ts'
import { type ChartView, chartY, placement, projector, visibleArc } from './projection.ts'

/**
 * Drawing the chart's layers: air searches, range rings, a lost contact's reach, the weather and the ruler. Each
 * curve is laid through the chart's projection, so it is true on the globe, in Mercator and through the morph.
 */

type Path = (object: GeoPermissibleObjects) => void

/** A label for the chart's names (`drawNames` in `draw.ts`), which writes them in rank order clear of each other. */
export interface LayerName {
  text: string
  x: number
  y: number
  font: string
  rank: number
  colour?: string
  /** Centred on x, not starting there. */
  centre?: boolean
}

export const LAYER_COLOURS = {
  amber: '#e3b64a',
  radar: '#8fd3e8',
  guns: '#f3e7c4',
  enemy: '#ff8f7a',
  fuel: '#a8d89a',
  ruler: '#f3f1ea',
}

const line = (points: LonLat[]): GeoPermissibleObjects => ({ type: 'LineString', coordinates: points })

/** A ring's or wedge's outline, filled through its polygon and stroked along its line, so a horizon or the canvas's edge that cuts it is not drawn as a side of it. */
function outline(context: CanvasRenderingContext2D, path: Path, points: LonLat[], fill: string | undefined, stroke: string | undefined): void {
  if (fill) {
    context.beginPath()
    path(polygon(points))
    context.fillStyle = fill
    context.fill()
  }
  if (stroke) {
    context.beginPath()
    path(line(points))
    context.strokeStyle = stroke
    context.stroke()
  }
}

/** Where a label goes beside a point on a ring: above it if the point is above the centre on the canvas, else below. */
function beside(view: ChartView, centre: Position, at: Position, above: number, below: number): { x: number; y: number } | undefined {
  const project = projector(view)
  const middle = project(chartLon(centre.lon), centre.lat)
  const point = project(chartLon(at.lon), at.lat)
  if (!middle || !point) return undefined
  return { x: point.x, y: point.y + (point.y <= middle.y ? above : below) }
}

/** Several rings or wedges filled as one area, so where they lie over one another it is no darker than where one does. */
function fillTogether(context: CanvasRenderingContext2D, path: Path, areas: LonLat[][], fill: string): void {
  if (areas.length === 0) return
  context.beginPath()
  path({ type: 'MultiPolygon', coordinates: areas.map(points => [points]) })
  context.fillStyle = fill
  context.fill()
}

/**
 * The side's air searches: each a wedge out to its range, a faint line down each aircraft's leg, and the part flown so
 * far brighter. Their areas are filled together: filled one by one, a few searches of the whole circle hid the
 * sea and the ships under them.
 */
export function drawSearches(context: CanvasRenderingContext2D, view: ChartView, path: Path, searches: readonly SearchView[], title: (search: SearchView) => string, names: LayerName[]): void {
  const wedges = searches.map(({ origin, rangeNmi, fromBearing, toBearing }) => wedgePoints(origin, rangeNmi, fromBearing, toBearing))
  const flown = searches.filter(search => search.reachedNmi > 0).map(({ origin, reachedNmi, fromBearing, toBearing }) => wedgePoints(origin, reachedNmi, fromBearing, toBearing))
  fillTogether(context, path, wedges, 'rgba(227, 182, 74, 0.13)')
  fillTogether(context, path, flown, 'rgba(227, 182, 74, 0.16)')
  for (const [index, search] of searches.entries()) {
    const { origin, rangeNmi, fromBearing, toBearing } = search
    context.lineWidth = 1.2
    context.setLineDash([])
    outline(context, path, wedges[index] ?? [], undefined, 'rgba(227, 182, 74, 0.8)')
    context.beginPath()
    path({ type: 'MultiLineString', coordinates: search.legs.map(bearing => {
      // Out along its line, across toward the next, and home between the two.
      const out = destination(origin, bearing, rangeNmi)
      return [toLonLat(origin), toLonLat(out), toLonLat(destination(out, bearing + 270, search.acrossNmi)), toLonLat(origin)]
    }) })
    context.lineWidth = 0.8
    context.strokeStyle = 'rgba(227, 182, 74, 0.35)'
    context.stroke()
    const width = ((toBearing - fromBearing) % 360 + 360) % 360
    const middle = width === 0 ? 0 : fromBearing + width / 2
    const at = beside(view, origin, destination(origin, middle, rangeNmi), -7, 16)
    if (at) names.push({ text: `${title(search)} search · ${Math.round(rangeNmi)} nmi · ${search.aircraft} aircraft`, x: at.x, y: at.y, font: '600 11px system-ui, sans-serif', rank: 1.6, colour: LAYER_COLOURS.amber, centre: true })
  }
}

const toLonLat = (position: Position): LonLat => [chartLon(position.lon), position.lat]

const RING_LOOK: Record<Ring['kind'], { colour: string; dash: number[]; width: number; labelBelow: boolean }> = {
  enemyAir: { colour: LAYER_COLOURS.enemy, dash: [7, 4], width: 1.3, labelBelow: true },
  fighters: { colour: LAYER_COLOURS.amber, dash: [7, 4], width: 1.3, labelBelow: false },
  fuel: { colour: LAYER_COLOURS.fuel, dash: [3, 4], width: 1.3, labelBelow: true },
  guns: { colour: LAYER_COLOURS.guns, dash: [9, 4], width: 1.3, labelBelow: false },
  radar: { colour: LAYER_COLOURS.radar, dash: [2, 3], width: 1.1, labelBelow: true },
  strike: { colour: LAYER_COLOURS.amber, dash: [7, 4], width: 1.3, labelBelow: false },
}

/** A layer drawn once on a canvas of its own and laid on the chart until it or the view changes. */
interface Held {
  key: string
  canvas: HTMLCanvasElement
  camera: ChartView['camera']
  margin: number
}

/** How far past each edge of the flat chart a held layer is drawn, in CSS pixels, so a pan moves it rather than draws it again. */
const HELD_MARGIN = 360

/**
 * Lays a held layer on the chart, drawing it afresh only when its fingerprint or the view changes. On the flat chart a
 * pan only moves it, so it is drawn a margin larger and moved; on the globe and through the morph it turns, and is
 * drawn again.
 */
function layHeld(context: CanvasRenderingContext2D, store: { held?: Held }, view: ChartView, pixelRatio: number, fingerprint: string, paint: (own: CanvasRenderingContext2D, wide: ChartView, resolution: number) => void, resolution = pixelRatio): void {
  const { camera, size, blend } = view
  const flat = blend === 0
  const key = `${fingerprint}|${size.width}|${size.height}|${blend}|${resolution}|${flat ? placement(view).k.toPrecision(9) : `${camera.lat}|${camera.lon}|${camera.scale}`}`
  let held = store.held
  let shift = { x: 0, y: 0 }
  if (held?.key === key && flat) {
    const was = projector(view)(chartLon(held.camera.lon), held.camera.lat)
    shift = was ? { x: was.x - size.width / 2, y: was.y - size.height / 2 } : { x: Infinity, y: Infinity }
  }
  if (!held || held.key !== key || Math.abs(shift.x) > held.margin || Math.abs(shift.y) > held.margin) {
    const margin = flat ? HELD_MARGIN : 0
    const wide: ChartView = { camera, size: { width: size.width + margin * 2, height: size.height + margin * 2 }, blend }
    const width = Math.round(wide.size.width * resolution)
    const height = Math.round(wide.size.height * resolution)
    const canvas = held?.canvas ?? document.createElement('canvas')
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const own = canvas.getContext('2d') as CanvasRenderingContext2D
    own.setTransform(1, 0, 0, 1, 0, 0)
    own.globalCompositeOperation = 'source-over'
    own.clearRect(0, 0, width, height)
    paint(own, wide, resolution)
    held = { key, canvas, camera: { ...camera }, margin }
    store.held = held
    shift = { x: 0, y: 0 }
  }
  context.save()
  context.setTransform(1, 0, 0, 1, 0, 0)
  const scale = pixelRatio / resolution
  context.drawImage(held.canvas, Math.round((shift.x - held.margin) * pixelRatio), Math.round((shift.y - held.margin) * pixelRatio), held.canvas.width * scale, held.canvas.height * scale)
  context.restore()
}

/**
 * The enemy's airfields' rings that touch the view on the globe, and whether one holds all of it: close in, most lie
 * wholly beyond it or round it, and need not be drawn. Elsewhere, and on the globe far out, all of them.
 */
export function reachInView(view: ChartView, enemy: readonly Ring[], hair: number): { shown: readonly Ring[]; covered: boolean } {
  if (view.blend < 1) return { shown: enemy, covered: false }
  const arc = visibleArc(view)
  if (arc >= 90) return { shown: enemy, covered: false }
  const reach = arc * 60
  // A few pixels more, for the dashes' width.
  const margin = (4 * 60) / view.camera.scale
  const shown: Ring[] = []
  for (const ring of enemy) {
    const apart = distanceNmi(view.camera, ring.centre)
    if (apart + reach < ring.nmi - hair - margin) return { shown: [], covered: true }
    if (apart - reach <= ring.nmi + margin) shown.push(ring)
  }
  return { shown, covered: false }
}

/** The enemy's airfields' reach, held between frames. */
const enemyReach: { held?: Held } = {}

/**
 * Range rings: the selection's, and the enemy's airfields' in red. The enemy's are drawn as one area, very lightly
 * filled, with only its outer edge dashed, so where they overlap is no darker and no ring is drawn inside another;
 * each is named only where its name falls on that edge.
 */
export function drawRings(context: CanvasRenderingContext2D, view: ChartView, path: Path, pathOn: (other: CanvasRenderingContext2D, view: ChartView) => Path, rings: readonly Ring[], names: LayerName[], pixelRatio: number): void {
  const project = projector(view)
  const enemy = rings.filter(ring => ring.kind === 'enemyAir')
  const look = RING_LOOK.enemyAir
  if (enemy.length > 0) {
    const fingerprint = enemy.map(ring => `${ring.centre.lat},${ring.centre.lon},${ring.nmi}`).join(';')
    layHeld(context, enemyReach, view, pixelRatio, fingerprint, (own, wide) => {
      // As many points round each as the zoom can show: on the globe the reach is drawn afresh as it turns.
      const points = (ring: Ring, nmi: number): LonLat[] => ringPoints(ring.centre, nmi, ringStep(wide.camera.scale * (180 / Math.PI) * Math.sin(Math.min(Math.PI / 2, (nmi / 60) * (Math.PI / 180)))))
      own.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      const hair = (3 * 60) / wide.camera.scale
      const { shown, covered } = reachInView(wide, enemy, hair)
      own.fillStyle = 'rgba(255, 143, 122, 0.06)'
      // A ring round all the view leaves nothing of any edge to see, only the area.
      if (covered) {
        own.fillRect(0, 0, wide.size.width, wide.size.height)
        return
      }
      if (shown.length === 0) return
      const ownPath = pathOn(own, wide)
      // Every ring dashed, then what lies inside any of them (a hair in from its edge) taken out, then the area filled beneath.
      own.lineWidth = look.width
      own.setLineDash(look.dash)
      own.strokeStyle = look.colour
      own.beginPath()
      ownPath({ type: 'MultiLineString', coordinates: shown.map(ring => points(ring, ring.nmi)) })
      own.stroke()
      own.setLineDash([])
      own.globalCompositeOperation = 'destination-out'
      own.beginPath()
      ownPath({ type: 'MultiPolygon', coordinates: shown.map(ring => [points(ring, Math.max(0, ring.nmi - hair))]) })
      own.fillStyle = '#000'
      own.fill()
      own.globalCompositeOperation = 'destination-over'
      own.beginPath()
      ownPath({ type: 'MultiPolygon', coordinates: shown.map(ring => [points(ring, ring.nmi)]) })
      own.fillStyle = 'rgba(255, 143, 122, 0.06)'
      own.fill()
    })
    for (const ring of enemy) {
      const edge = destination(ring.centre, 180, ring.nmi)
      if (enemy.some(other => other !== ring && distanceNmi(other.centre, edge) < other.nmi)) continue
      const at = project(chartLon(edge.lon), edge.lat)
      if (at) names.push({ text: ring.label, x: at.x, y: at.y + 15, font: '600 11px system-ui, sans-serif', rank: 4, colour: look.colour, centre: true })
    }
  }
  for (const ring of rings) {
    if (ring.kind === 'enemyAir') continue
    const ringLook = RING_LOOK[ring.kind]
    context.lineWidth = ringLook.width
    context.setLineDash(ringLook.dash)
    outline(context, path, ringPoints(ring.centre, ring.nmi), undefined, ringLook.colour)
    context.setLineDash([])
    const edge = destination(ring.centre, ringLook.labelBelow ? 180 : 0, ring.nmi)
    const at = project(chartLon(edge.lon), edge.lat)
    if (at) names.push({ text: ring.label, x: at.x, y: at.y + (ringLook.labelBelow ? 15 : -6), font: '600 11px system-ui, sans-serif', rank: 1.5, colour: ringLook.colour, centre: true })
  }
}

/**
 * Where a lost contact could be now: with a course and speed reported, a dotted line to where she would be had she
 * held them, a cross there, and the fan she could have reached; without, a circle. Lightly filled and dashed.
 */
export function drawContactReach(context: CanvasRenderingContext2D, view: ChartView, path: Path, contact: ContactView, time: number): void {
  const reach = lostContactReach(contact, time)
  if (!reach || reach.reachNmi <= 0) return
  context.lineWidth = 1.1
  context.setLineDash([4, 3])
  const points = reach.course === undefined ? ringPoints(contact.position, reach.reachNmi) : wedgePoints(contact.position, reach.reachNmi, reach.course - FAN_DEGREES, reach.course + FAN_DEGREES)
  outline(context, path, points, 'rgba(255, 143, 122, 0.1)', 'rgba(255, 143, 122, 0.7)')
  if (reach.ahead) {
    context.setLineDash([2, 3])
    context.lineWidth = 1.2
    context.beginPath()
    path(line([toLonLat(contact.position), toLonLat(reach.ahead)]))
    context.strokeStyle = LAYER_COLOURS.enemy
    context.stroke()
    context.setLineDash([])
    const at = projector(view)(chartLon(reach.ahead.lon), reach.ahead.lat)
    if (at) {
      context.lineWidth = 1.6
      context.beginPath()
      context.moveTo(at.x - 4, at.y - 4)
      context.lineTo(at.x + 4, at.y + 4)
      context.moveTo(at.x + 4, at.y - 4)
      context.lineTo(at.x - 4, at.y + 4)
      context.stroke()
    }
  }
  context.setLineDash([])
}

/** The second line of a lost contact's name: the course and speed she was reported on, or how far she could be. */
export function contactReachText(contact: ContactView, time: number): string | undefined {
  const reach = lostContactReach(contact, time)
  if (!reach) return undefined
  if (reach.course !== undefined) return `course ${String(Math.round(reach.course) % 360).padStart(3, '0')}°, ${Math.round(reach.speedKnots ?? 0)} knots`
  return `within ${Math.round(reach.reachNmi).toLocaleString('en')} nmi`
}

function drawHaloText(context: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string): void {
  context.lineJoin = 'round'
  context.lineWidth = 3
  context.strokeStyle = 'rgba(12, 36, 54, 0.85)'
  context.strokeText(text, x, y)
  context.fillStyle = colour
  context.fillText(text, x, y)
}

/** The ruler: a dashed great circle between its ends, a mark at each round distance with it written, and a ring at each end. */
export function drawRuler(context: CanvasRenderingContext2D, view: ChartView, path: Path, from: Position, to: Position, reading: RulerReading): void {
  context.lineWidth = 1.4
  context.setLineDash([6, 3])
  context.beginPath()
  path(line([toLonLat(from), toLonLat(to)]))
  context.strokeStyle = LAYER_COLOURS.ruler
  context.stroke()
  context.setLineDash([])
  const project = projector(view)
  context.font = '10px system-ui, sans-serif'
  context.textAlign = 'center'
  for (const mark of reading.marks) {
    const at = project(chartLon(mark.position.lon), mark.position.lat)
    if (!at) continue
    context.beginPath()
    context.arc(at.x, at.y, 2.5, 0, Math.PI * 2)
    context.fillStyle = LAYER_COLOURS.ruler
    context.fill()
    drawHaloText(context, mark.nmi.toLocaleString('en'), at.x, at.y - 7, LAYER_COLOURS.ruler)
  }
  context.textAlign = 'start'
  context.lineWidth = 1.5
  context.strokeStyle = LAYER_COLOURS.ruler
  for (const end of [from, to]) {
    const at = project(chartLon(end.lon), end.lat)
    if (!at) continue
    context.beginPath()
    context.arc(at.x, at.y, 4, 0, Math.PI * 2)
    context.stroke()
  }
}

/* The weather. */

/** The weather's grids packed for the cloud's shader: kept while the weather is the same. */
const packedKept = new Map<string, CloudFields>()

/** The weather's areas of rain and fog: kept while the weather is the same. */
let weatherAreas: { key: string; areas: LowVisibility[] } | undefined

function areasOf(weather: WeatherChart): LowVisibility[] {
  const key = fingerprint(weather)
  if (weatherAreas?.key !== key) weatherAreas = { key, areas: lowVisibility(weather) }
  return weatherAreas.areas
}

/** A quick fingerprint of a weather grid, so a new war's weather for the same hour is told from the last one's. */
function fingerprint(weather: WeatherChart): string {
  let sum = 0
  for (let at = 0; at < weather.cloud.length; at += 37) sum = (sum * 31 + (weather.cloud[at] as number) + (weather.wet[at] as number) * 7) % 1000000007
  return `${weather.time}|${weather.cols}|${weather.rows}|${sum}`
}

function packed(weather: WeatherChart): { key: string; packed: CloudFields } {
  const key = fingerprint(weather)
  let kept = packedKept.get(key)
  if (!kept) {
    kept = cloudFields(weather)
    packedKept.set(key, kept)
    // This hour's, the next's and the last's.
    for (const oldest of packedKept.keys()) if (packedKept.size > 3) packedKept.delete(oldest)
  }
  return { key, packed: kept }
}

/** The land's cover in plain latitude and longitude, at this many pixels to a degree, for fog to lie on the sea alone. */
const LAND_COVER_SCALE = 6
let landCover: { piece: LandPiece; canvas: HTMLCanvasElement } | undefined

function landCoverOf(piece: LandPiece): HTMLCanvasElement {
  if (landCover?.piece === piece) return landCover.canvas
  const canvas = document.createElement('canvas')
  canvas.width = (CHART_EAST - CHART_WEST) * LAND_COVER_SCALE
  canvas.height = (CHART_NORTH - CHART_SOUTH) * LAND_COVER_SCALE
  const context = canvas.getContext('2d') as CanvasRenderingContext2D
  context.setTransform(LAND_COVER_SCALE, 0, 0, -LAND_COVER_SCALE, -CHART_WEST * LAND_COVER_SCALE, CHART_NORTH * LAND_COVER_SCALE)
  context.fillStyle = '#fff'
  context.beginPath()
  for (const polygon of piece.fill.coordinates) {
    for (const ring of polygon) {
      ring.forEach(([lon, lat], index) => (index === 0 ? context.moveTo(lon as number, lat as number) : context.lineTo(lon as number, lat as number)))
      context.closePath()
    }
  }
  context.fill('evenodd')
  landCover = { piece, canvas }
  return canvas
}

/**
 * The weather as the cloud's shader draws it (`cloudGl.ts`), on the globe, through the morph and on the flat chart:
 * this hour's grid and the next's, eased from one to the other through the hour, with the sun and moon to light it.
 */
export function weatherOnSphere(now: WeatherChart, next: WeatherChart | undefined, time: number, land: LandPiece | undefined): SphereWeather {
  const following = next && next.time > now.time ? next : now
  const fullMoon = moon(time, { lat: 0, lon: 0 }).fraction
  return {
    grid: { west: now.west, north: now.north, step: now.step, cols: now.cols, rows: now.rows },
    now: packed(now),
    next: packed(following),
    hourMix: following === now ? 0 : Math.min(1, Math.max(0, (time - now.time) / (following.time - now.time))),
    drift: cloudDrift(time),
    sun: sunOverhead(time),
    moon: moonOverhead(time),
    moonLight: fullMoon ** 1.5,
    land: land && { source: landCoverOf(land), west: CHART_WEST, north: CHART_NORTH, width: CHART_EAST - CHART_WEST, height: CHART_NORTH - CHART_SOUTH },
    storms: stormsBetween(now, following, following === now ? 0 : Math.min(1, Math.max(0, (time - now.time) / (following.time - now.time)))),
    fronts: frontsBetween(now, following, following === now ? 0 : Math.min(1, Math.max(0, (time - now.time) / (following.time - now.time)))),
  }
}

/** The lows' cold fronts as they are between this hour and the next: each moved along, and one only in either faded in or out. */
function frontsBetween(now: WeatherChart, next: WeatherChart, mix: number): FrontPlace[] {
  const between = (a: number, b: number): number => a + (b - a) * mix
  const place = (low: FrontMark, grown: number): FrontPlace => ({ lat: low.lat, lon: low.lon, size: low.size, hemisphere: low.hemisphere, fronts: grown, phase: low.phase })
  const places: FrontPlace[] = []
  for (const low of now.fronts) {
    const later = next.fronts.find(other => other.id === low.id)
    places.push(later ? { lat: between(low.lat, later.lat), lon: between(low.lon, later.lon), size: between(low.size, later.size), hemisphere: low.hemisphere, fronts: between(low.fronts, later.fronts), phase: low.phase } : place(low, low.fronts * (1 - mix)))
  }
  for (const low of next.fronts) if (!now.fronts.some(other => other.id === low.id)) places.push(place(low, low.fronts * mix))
  return places
}

/** The storms as they are between this hour and the next: each moved along between where the two hours have it, and one only in either faded in or out by its cloud's reach. */
function stormsBetween(now: WeatherChart, next: WeatherChart, mix: number): StormPlace[] {
  const places: StormPlace[] = []
  const place = (storm: StormMark, lat: number, lon: number, scale: number): StormPlace => ({ x: lon, y: chartY(lat), lat, eyeNmi: storm.eyeNmi, maxWindNmi: storm.maxWindNmi, cloudNmi: Math.max(1, storm.cloudNmi * scale), hemisphere: storm.hemisphere })
  for (const storm of now.storms) {
    const later = next.storms.find(other => other.id === storm.id)
    places.push(later ? place(storm, storm.lat + (later.lat - storm.lat) * mix, storm.lon + (later.lon - storm.lon) * mix, 1) : place(storm, storm.lat, storm.lon, 1 - mix))
  }
  for (const storm of next.storms) if (!now.storms.some(other => other.id === storm.id)) places.push(place(storm, storm.lat, storm.lon, mix))
  return places
}

/** Only an area of rain or fog of at least this many points of the grid is named, and no more than this many in view, this far apart. */
const LABELLED_CELLS = 20
const LABELS_IN_VIEW = 3
const LABELS_APART = 280
/** Named after every other name on the chart, so none lies over a force's, a base's or a contact's. */
const WEATHER_NAME_RANK = 8

/** The spacing of the wind arrows, in degrees: a regular grid about this many pixels apart, never closer than the weather's own points, which all between them would repeat. */
const WIND_PIXELS = 115
const WIND_STEPS = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20]

/** How much an area of rain or fog matters: the larger and the less one can see in it, the more. */
const weight = (area: LowVisibility): number => area.cells / Math.max(0.5, area.visibilityNmi)

/**
 * The weather's words and arrows, drawn sharp over the night: a name on the few areas of rain or fog in view that
 * matter most (the worst to see in, the largest), well apart, written with the chart's other names after all of
 * them; and wind arrows on a regular grid with the speed in knots beside each, clear of those names. Each has a
 * switch of its own ("Weather labels", "Wind").
 */
export function drawWeatherMarks(context: CanvasRenderingContext2D, view: ChartView, weather: WeatherChart, bounds: { west: number; east: number; south: number; north: number }, names: LayerName[], show: { labels: boolean; wind: boolean }): void {
  const project = projector(view)
  const { width, height } = view.size
  const taken: { left: number; right: number; top: number; bottom: number }[] = []
  const clear = (box: (typeof taken)[number]): boolean => !taken.some(other => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top)
  const font = '600 10px system-ui, sans-serif'
  context.font = font
  const named: { x: number; y: number }[] = []
  // Each tropical storm in view is named first, under its eye: what it is and its strongest wind.
  for (const storm of show.labels ? weather.storms : []) {
    const at = project(storm.lon, storm.lat)
    if (!at || at.x < 6 || at.x > width - 6 || at.y < 20 || at.y > height - 30) continue
    const text = `${storm.windKnots >= 64 ? 'Typhoon' : 'Tropical storm'} · ${Math.round(storm.windKnots / 5) * 5} knots`
    const wide = context.measureText(text).width
    const y = at.y + 22
    named.push({ x: at.x, y })
    taken.push({ left: at.x - wide / 2 - 3, right: at.x + wide / 2 + 3, top: y - 9, bottom: y + 6 })
    names.push({ text, x: at.x, y: y + 4, font, rank: WEATHER_NAME_RANK, centre: true })
  }
  // Those whose whole name fits on the canvas.
  const inView = (show.labels ? areasOf(weather) : [])
    .filter(area => area.cells >= LABELLED_CELLS)
    .map(area => {
      const text = lowVisibilityText(area)
      return { area, text, wide: context.measureText(text).width, at: project(chartLon(area.centre.lon), area.centre.lat) }
    })
    .filter((each): each is typeof each & { at: { x: number; y: number } } => !!each.at && each.at.x - each.wide / 2 > 6 && each.at.x + each.wide / 2 < width - 6 && each.at.y > 20 && each.at.y < height - 20)
    .sort((a, b) => weight(b.area) - weight(a.area))
  for (const { at, text, wide } of inView) {
    if (named.length >= LABELS_IN_VIEW + weather.storms.length) break
    if (named.some(other => Math.hypot(other.x - at.x, other.y - at.y) < LABELS_APART)) continue
    named.push(at)
    taken.push({ left: at.x - wide / 2 - 3, right: at.x + wide / 2 + 3, top: at.y - 9, bottom: at.y + 6 })
    names.push({ text, x: at.x, y: at.y + 4, font, rank: WEATHER_NAME_RANK, centre: true })
  }
  if (!show.wind) return
  const step = WIND_STEPS.find(each => each * view.camera.scale >= WIND_PIXELS) ?? 20
  context.font = '9px system-ui, sans-serif'
  context.lineWidth = 1.2
  context.lineCap = 'round'
  // A grid of round degrees, so the arrows stay where they are as the chart moves.
  for (let lat = Math.ceil(bounds.south / step) * step; lat <= bounds.north; lat += step) {
    for (let lon = Math.ceil(bounds.west / step) * step; lon <= bounds.east; lon += step) {
      const place = { lat, lon: fromChartLon(lon) }
      const at = project(lon, lat)
      if (!at || at.x < -10 || at.y < -10 || at.x > width + 10 || at.y > height + 10) continue
      const wind = windAt(weather, place)
      if (!wind) continue
      const label = { left: at.x - 2, right: at.x + 22, top: at.y - 10, bottom: at.y + 14 }
      if (!clear(label)) continue
      const length = 8 + wind.knots * 0.45
      // Downwind; north isn't up everywhere on the globe, so the way is found from a place a little along it.
      const ahead = project(...toLonLat(destination(place, (wind.from + 180) % 360, (60 * 20) / view.camera.scale)))
      const run = ahead ? Math.hypot(ahead.x - at.x, ahead.y - at.y) : 0
      if (!ahead || run === 0) continue
      const dx = (ahead.x - at.x) / run
      const dy = (ahead.y - at.y) / run
      const tipX = at.x + dx * length
      const tipY = at.y + dy * length
      context.strokeStyle = 'rgba(243, 241, 234, 0.75)'
      context.beginPath()
      context.moveTo(at.x, at.y)
      context.lineTo(tipX, tipY)
      for (const turn of [2.6, -2.6]) {
        const angle = Math.atan2(dy, dx) + turn
        context.moveTo(tipX, tipY)
        context.lineTo(tipX + Math.cos(angle) * 4, tipY + Math.sin(angle) * 4)
      }
      context.stroke()
      context.fillStyle = 'rgba(243, 241, 234, 0.75)'
      context.fillText(String(wind.knots), at.x + 5, at.y + 11)
    }
  }
  context.lineCap = 'butt'
}
