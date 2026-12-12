import type { GeoPermissibleObjects } from 'd3-geo'
import type { WeatherChart } from '../../sim/chartView.ts'
import type { SearchView } from '../../sim/view.ts'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon, fromChartLon } from '../../sim/world/extent.ts'
import { type Position, destination, distanceNmi } from '../../sim/world/geometry.ts'
import { FAN_DEGREES, type LonLat, type LowVisibility, type Ring, type RulerReading, lostContactReach, lowVisibility, lowVisibilityText, polygon, ringPoints, ringStep, wedgePoints, windAt } from './layers.ts'
import type { ContactView } from '../../sim/view.ts'
import type { SpherePicture } from './globeGl.ts'
import { type ChartView, MERCATOR_MERIDIAN, chartY, latFromChartY, placement, projector, visibleArc } from './projection.ts'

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

/** The side's air searches: each a wedge out to its range, a faint line down each aircraft's leg, and the part flown so far brighter. */
export function drawSearches(context: CanvasRenderingContext2D, view: ChartView, path: Path, searches: readonly SearchView[], title: (search: SearchView) => string, names: LayerName[]): void {
  for (const search of searches) {
    const { origin, rangeNmi, fromBearing, toBearing } = search
    context.lineWidth = 1.2
    context.setLineDash([])
    outline(context, path, wedgePoints(origin, rangeNmi, fromBearing, toBearing), 'rgba(227, 182, 74, 0.13)', 'rgba(227, 182, 74, 0.8)')
    if (search.reachedNmi > 0) outline(context, path, wedgePoints(origin, search.reachedNmi, fromBearing, toBearing), 'rgba(227, 182, 74, 0.16)', undefined)
    context.beginPath()
    path({ type: 'MultiLineString', coordinates: search.legs.map(bearing => [[chartLon(origin.lon), origin.lat], toLonLat(destination(origin, bearing, rangeNmi))]) })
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

/** The weather's picture is the whole chart in the chart's own Mercator, at this many pixels to a degree. */
const PICTURE_SCALE = 4
const PICTURE_TOP = chartY(CHART_NORTH)
const PICTURE_WIDTH = (CHART_EAST - CHART_WEST) * PICTURE_SCALE
const PICTURE_HEIGHT = Math.ceil((chartY(CHART_SOUTH) - PICTURE_TOP) * PICTURE_SCALE)
/** Then softened by this blur, in its pixels. */
const PICTURE_BLUR = 4

/** Cloud thinner than this is not drawn, so a clear sky leaves the chart as it is; the haze is at its fullest from the second. */
const CLOUD_FROM = 0.58
const CLOUD_FULL = 0.9
/** Cloud: pale and see-through. */
const HAZE = { r: 236, g: 240, b: 244, a: 0.55 }
/** Rain, dark inside the cloud, and fog, grey; the less one can see, the deeper. */
const RAIN = { r: 39, g: 48, b: 60, a: 0.62 }
const FOG = { r: 150, g: 160, b: 170, a: 0.5 }
/** Rain or fog is at its deepest where one can see this far or less, and at its lightest from the second. */
const MURK_WORST_NMI = 1
const MURK_LIGHT_NMI = 6

/**
 * The shapes' edges are made irregular by moving where each pixel reads the weather's grid by up to this many
 * degrees, along a smooth noise this many degrees across; and the haze is mottled by a finer one. Both are the
 * picture's own, fixed, and play no part in the war.
 */
const WARP_DEGREES = 1.8
const WARP_SPAN = 5
const MOTTLE_SPAN = 1.6

const RADIANS = Math.PI / 180

function hash(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const ease = (t: number): number => t * t * (3 - 2 * t)

/** A smooth noise from 0 to 1 over the plane, a unit across. */
function noise(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = ease(x - x0)
  const fy = ease(y - y0)
  const top = hash(x0, y0, seed) * (1 - fx) + hash(x0 + 1, y0, seed) * fx
  const bottom = hash(x0, y0 + 1, seed) * (1 - fx) + hash(x0 + 1, y0 + 1, seed) * fx
  return top * (1 - fy) + bottom * fy
}

/** Noise in three octaves, from 0 to 1. */
function fractal(x: number, y: number, seed: number): number {
  return (noise(x, y, seed) * 4 + noise(x * 2.1, y * 2.1, seed + 1) * 2 + noise(x * 4.3, y * 4.3, seed + 2)) / 7
}

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/**
 * For each pixel of the picture, where it reads the weather's grid (in degrees of chart longitude and latitude,
 * moved by the warp) and how much its haze is mottled. Made once: it doesn't change with the weather.
 */
let warp: { lon: Float32Array; lat: Float32Array; mottle: Float32Array } | undefined

function warpOf(): NonNullable<typeof warp> {
  if (warp) return warp
  const size = PICTURE_WIDTH * PICTURE_HEIGHT
  const made = { lon: new Float32Array(size), lat: new Float32Array(size), mottle: new Float32Array(size) }
  for (let row = 0; row < PICTURE_HEIGHT; row++) {
    const lat = latFromChartY(PICTURE_TOP + (row + 0.5) / PICTURE_SCALE)
    // East and west are squeezed towards the poles, so the noise is too, and its shapes stay round on the sphere.
    const squeeze = Math.cos(lat * RADIANS)
    for (let col = 0; col < PICTURE_WIDTH; col++) {
      const lon = CHART_WEST + (col + 0.5) / PICTURE_SCALE
      const at = row * PICTURE_WIDTH + col
      const u = (lon * squeeze) / WARP_SPAN
      const v = lat / WARP_SPAN
      made.lon[at] = lon + ((fractal(u, v, 11) - 0.5) * 2 * WARP_DEGREES) / Math.max(0.3, squeeze)
      made.lat[at] = lat + (fractal(u + 31.7, v + 17.3, 23) - 0.5) * 2 * WARP_DEGREES
      made.mottle[at] = 0.78 + 0.22 * fractal((lon * squeeze) / MOTTLE_SPAN, lat / MOTTLE_SPAN, 37)
    }
  }
  warp = made
  return made
}

/** The weather's picture: kept while the weather is the same. */
interface WeatherPicture {
  key: string
  /** The picture before it is softened. */
  sharp: HTMLCanvasElement
  picture: HTMLCanvasElement
}

let weatherPicture: WeatherPicture | undefined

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

/** How deep rain or fog is at a point of the grid, 0 to 1, from how far one can see there; 0 where there is none. */
function murkAt(weather: WeatherChart, at: number, wet: number): number {
  if (weather.wet[at] !== wet) return 0
  const seeing = (weather.visibility[at] as number) / 10
  return 0.5 + 0.5 * smooth(MURK_LIGHT_NMI, MURK_WORST_NMI, seeing)
}

/** Spreads a field over the grid by twice a 1-2-1 weighting each way, about a point's spacing either side. */
function spread(field: Float32Array, cols: number, rows: number): void {
  const copy = new Float32Array(field.length)
  for (let pass = 0; pass < 2; pass++) {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const at = row * cols + col
        copy[at] = ((field[at - (col > 0 ? 1 : 0)] as number) + 2 * (field[at] as number) + (field[at + (col < cols - 1 ? 1 : 0)] as number)) / 4
      }
    }
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const at = row * cols + col
        field[at] = ((copy[at - (row > 0 ? cols : 0)] as number) + 2 * (copy[at] as number) + (copy[at + (row < rows - 1 ? cols : 0)] as number)) / 4
      }
    }
  }
}

/**
 * The weather as a picture of the whole chart: each pixel reads the grid where the warp sends it, smoothly between
 * the grid's points, so no point or row of them shows; then cloud is haze from where it thickens, and rain and fog
 * are laid over it.
 */
function pictureOf(weather: WeatherChart): WeatherPicture {
  const key = fingerprint(weather)
  if (weatherPicture?.key === key) return weatherPicture
  const { cols, rows, step, west, north } = weather
  const cloud = new Float32Array(cols * rows)
  const rain = new Float32Array(cols * rows)
  const fog = new Float32Array(cols * rows)
  for (let at = 0; at < cols * rows; at++) {
    cloud[at] = (weather.cloud[at] as number) / 255
    rain[at] = murkAt(weather, at, 1)
    fog[at] = murkAt(weather, at, 2)
  }
  // Rain and fog are spread over their neighbours, so a run of wet points is one area and a lone one a faint spot,
  // never a row of dots along the grid.
  spread(rain, cols, rows)
  spread(fog, cols, rows)
  const { lon, lat, mottle } = warpOf()
  const pixels = new ImageData(PICTURE_WIDTH, PICTURE_HEIGHT)
  const data = pixels.data
  for (let at = 0; at < PICTURE_WIDTH * PICTURE_HEIGHT; at++) {
    const x = ((lon[at] as number) - west) / step
    const y = (north - (lat[at] as number)) / step
    const out = at * 4
    data[out] = HAZE.r
    data[out + 1] = HAZE.g
    data[out + 2] = HAZE.b
    if (x < 0 || y < 0 || x > cols - 1 || y > rows - 1) continue
    const col = Math.min(cols - 2, Math.floor(x))
    const row = Math.min(rows - 2, Math.floor(y))
    // Eased between the four points round it, so the field has no corners along the grid's lines.
    const fx = ease(x - col)
    const fy = ease(y - row)
    const a = row * cols + col
    const b = a + 1
    const c = a + cols
    const d = c + 1
    const read = (field: Float32Array): number => ((field[a] as number) * (1 - fx) + (field[b] as number) * fx) * (1 - fy) + ((field[c] as number) * (1 - fx) + (field[d] as number) * fx) * fy
    const haze = smooth(CLOUD_FROM, CLOUD_FULL, read(cloud)) * HAZE.a * (mottle[at] as number)
    const wet = smooth(0.2, 0.7, read(rain)) * RAIN.a
    const misty = smooth(0.2, 0.7, read(fog)) * FOG.a
    // The rain over the fog, and both over the haze.
    const murk = wet + misty * (1 - wet)
    const alpha = murk + haze * (1 - murk)
    if (alpha <= 0.004) continue
    const murkR = murk > 0 ? (RAIN.r * wet + FOG.r * misty * (1 - wet)) / murk : 0
    const murkG = murk > 0 ? (RAIN.g * wet + FOG.g * misty * (1 - wet)) / murk : 0
    const murkB = murk > 0 ? (RAIN.b * wet + FOG.b * misty * (1 - wet)) / murk : 0
    const pale = haze * (1 - murk)
    data[out] = (murkR * murk + HAZE.r * pale) / alpha
    data[out + 1] = (murkG * murk + HAZE.g * pale) / alpha
    data[out + 2] = (murkB * murk + HAZE.b * pale) / alpha
    data[out + 3] = alpha * 255
  }
  // Laid down sharp, then softened, so every edge fades out over about a degree.
  const sharp = weatherPicture?.sharp ?? document.createElement('canvas')
  const picture = weatherPicture?.picture ?? document.createElement('canvas')
  for (const canvas of [sharp, picture]) {
    if (canvas.width !== PICTURE_WIDTH || canvas.height !== PICTURE_HEIGHT) {
      canvas.width = PICTURE_WIDTH
      canvas.height = PICTURE_HEIGHT
    }
  }
  ;(sharp.getContext('2d') as CanvasRenderingContext2D).putImageData(pixels, 0, 0)
  const soft = picture.getContext('2d') as CanvasRenderingContext2D
  soft.clearRect(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT)
  soft.filter = `blur(${PICTURE_BLUR}px)`
  soft.drawImage(sharp, 0, 0)
  soft.filter = 'none'
  weatherPicture = { key, sharp, picture }
  return weatherPicture
}

/**
 * The weather's haze: cloud pale and see-through, rain darker and fog greyer inside it, with soft, irregular edges;
 * a clear sky leaves the chart untouched. It is drawn before the night, which darkens it with the sea. On the flat
 * chart it is one picture laid over the view, the part in view, so a view close in doesn't stretch all of it.
 */
export function drawWeatherHaze(context: CanvasRenderingContext2D, view: ChartView, weather: WeatherChart, pixelRatio: number): void {
  const { picture } = pictureOf(weather)
  const { k, x, y } = placement(view)
  // The view's unit projection is in radians east of its meridian and Mercator radians down from the equator; a
  // pixel of the picture is a quarter of a degree of each.
  const west = (CHART_WEST - MERCATOR_MERIDIAN) * RADIANS
  const north = PICTURE_TOP * RADIANS
  const unit = RADIANS / PICTURE_SCALE
  const left = Math.max(0, Math.floor((-x / k - west) / unit) - 1)
  const right = Math.min(PICTURE_WIDTH, Math.ceil(((view.size.width - x) / k - west) / unit) + 1)
  const top = Math.max(0, Math.floor((-y / k - north) / unit) - 1)
  const bottom = Math.min(PICTURE_HEIGHT, Math.ceil(((view.size.height - y) / k - north) / unit) + 1)
  if (right > left && bottom > top) {
    context.setTransform(pixelRatio * k, 0, 0, pixelRatio * k, pixelRatio * x, pixelRatio * y)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'low'
    context.drawImage(picture, left, top, right - left, bottom - top, west + left * unit, north + top * unit, (right - left) * unit, (bottom - top) * unit)
  }
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
}

/** The haze on the globe and through the morph, for WebGL to read for every pixel of the canvas (`globeGl.ts`). */
export function hazeOnSphere(weather: WeatherChart): SpherePicture {
  const { key, picture } = pictureOf(weather)
  return {
    source: picture,
    version: key,
    rect: { west: CHART_WEST, top: PICTURE_TOP, width: PICTURE_WIDTH / PICTURE_SCALE, height: PICTURE_HEIGHT / PICTURE_SCALE },
    chartOnly: true,
    mipmap: false,
  }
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
    if (named.length >= LABELS_IN_VIEW) break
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
