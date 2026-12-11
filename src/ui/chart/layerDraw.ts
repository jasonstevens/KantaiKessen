import type { GeoPermissibleObjects } from 'd3-geo'
import type { WeatherChart } from '../../sim/chartView.ts'
import type { SearchView } from '../../sim/view.ts'
import { chartLon, fromChartLon } from '../../sim/world/extent.ts'
import { type Position, destination, distanceNmi } from '../../sim/world/geometry.ts'
import { FAN_DEGREES, type LonLat, type Ring, type RulerReading, lostContactReach, lowVisibility, lowVisibilityText, polygon, ringPoints, wedgePoints, windAt } from './layers.ts'
import type { ContactView } from '../../sim/view.ts'
import { type ChartView, placement, projector } from './projection.ts'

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
      own.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      const ownPath = pathOn(own, wide)
      // Every ring dashed, then what lies inside any of them (a hair in from its edge) taken out, then the area filled beneath.
      own.lineWidth = look.width
      own.setLineDash(look.dash)
      own.strokeStyle = look.colour
      own.beginPath()
      ownPath({ type: 'MultiLineString', coordinates: enemy.map(ring => ringPoints(ring.centre, ring.nmi)) })
      own.stroke()
      own.setLineDash([])
      own.globalCompositeOperation = 'destination-out'
      const hair = (3 * 60) / wide.camera.scale
      own.beginPath()
      ownPath({ type: 'MultiPolygon', coordinates: enemy.map(ring => [ringPoints(ring.centre, Math.max(0, ring.nmi - hair))]) })
      own.fillStyle = '#000'
      own.fill()
      own.globalCompositeOperation = 'destination-over'
      own.beginPath()
      ownPath({ type: 'MultiPolygon', coordinates: enemy.map(ring => [ringPoints(ring.centre, ring.nmi)]) })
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

/** The weather's picture: each point of its grid a pixel, made larger and softened, kept while the weather is the same. */
interface WeatherPicture {
  key: string
  picture: HTMLCanvasElement
  /** Its pixels to a degree. */
  scale: number
  areas: ReturnType<typeof lowVisibility>
}

/** The weather's picture is made this many pixels to a degree, then softened by this blur. */
const PICTURE_SCALE = 4
const PICTURE_BLUR = 6
/** It is laid on the chart in pieces this many degrees a side, each flat, set where its corners fall. */
const PIECE_DEGREES = 5

/** Cloud thinner than this is not drawn; the haze is at its fullest from the second. */
const CLOUD_FROM = 0.5
const CLOUD_FULL = 0.88
const HAZE = { r: 233, g: 238, b: 242, a: 0.45 }
/** Rain and fog, darker inside the haze, the darker the less one can see; at its darkest at a mile. */
const MURK = { r: 39, g: 48, b: 60, a: 0.62 }
const MURK_FROM_NMI = 6

let weatherPicture: WeatherPicture | undefined

/** A quick fingerprint of a weather grid, so a new war's weather for the same hour is told from the last one's. */
function fingerprint(weather: WeatherChart): string {
  let sum = 0
  for (let at = 0; at < weather.cloud.length; at += 37) sum = (sum * 31 + (weather.cloud[at] as number) + (weather.wet[at] as number) * 7) % 1000000007
  return `${weather.time}|${weather.cols}|${weather.rows}|${sum}`
}

function pictureOf(weather: WeatherChart): WeatherPicture {
  const key = fingerprint(weather)
  if (weatherPicture?.key === key) return weatherPicture
  const { cols, rows } = weather
  const grid = document.createElement('canvas')
  grid.width = cols
  grid.height = rows
  const pixels = new ImageData(cols, rows)
  for (let at = 0; at < cols * rows; at++) {
    const cloud = (weather.cloud[at] as number) / 255
    const haze = Math.min(1, Math.max(0, (cloud - CLOUD_FROM) / (CLOUD_FULL - CLOUD_FROM))) * HAZE.a
    const seeing = (weather.visibility[at] as number) / 10
    const murk = weather.wet[at] ? Math.min(1, Math.max(0.35, (MURK_FROM_NMI - seeing) / (MURK_FROM_NMI - 1))) * MURK.a : 0
    // The murk laid over the haze.
    const alpha = murk + haze * (1 - murk)
    if (alpha <= 0) continue
    const mix = (dark: number, pale: number): number => (dark * murk + pale * haze * (1 - murk)) / alpha
    pixels.data[at * 4] = mix(MURK.r, HAZE.r)
    pixels.data[at * 4 + 1] = mix(MURK.g, HAZE.g)
    pixels.data[at * 4 + 2] = mix(MURK.b, HAZE.b)
    pixels.data[at * 4 + 3] = Math.round(alpha * 255)
  }
  ;(grid.getContext('2d') as CanvasRenderingContext2D).putImageData(pixels, 0, 0)
  const picture = weatherPicture?.picture ?? document.createElement('canvas')
  picture.width = cols * PICTURE_SCALE
  picture.height = rows * PICTURE_SCALE
  const own = picture.getContext('2d') as CanvasRenderingContext2D
  own.clearRect(0, 0, picture.width, picture.height)
  own.imageSmoothingEnabled = true
  own.imageSmoothingQuality = 'high'
  own.filter = `blur(${PICTURE_BLUR}px)`
  own.drawImage(grid, 0, 0, picture.width, picture.height)
  own.filter = 'none'
  weatherPicture = { key, picture, scale: PICTURE_SCALE / weather.step, areas: lowVisibility(weather) }
  return weatherPicture
}

/** The weather as last drawn over a view, kept until the weather or the view changes. */
/** The weather's picture laid on the chart, held between frames. */
const weatherHeld: { held?: Held } = {}

/** Only an area of low visibility of at least this many points of the grid is labelled. */
const LABELLED_CELLS = 20

/** The spacing of the wind arrows, in degrees: a regular grid about this many pixels apart, never closer than the weather's own points, which all between them would repeat. */
const WIND_PIXELS = 115
const WIND_STEPS = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20]

/**
 * The weather: cloud as a soft pale haze, rain and fog darker inside it, a label on each area of low visibility, and
 * wind arrows on a regular grid with the speed in knots beside each. The haze is held on a canvas of its own until
 * the weather or the view changes; the words and arrows are drawn on every frame.
 */
export function drawWeather(context: CanvasRenderingContext2D, view: ChartView, weather: WeatherChart, boundsOf: (view: ChartView) => { west: number; east: number; south: number; north: number }, pixelRatio: number): void {
  const picture = pictureOf(weather)
  // The haze is soft, so it is held at a pixel to the chart's point at most; its words and arrows are drawn sharp on every frame.
  layHeld(context, weatherHeld, view, pixelRatio, picture.key, (own, wide, resolution) => layHaze(own, wide, weather, picture, resolution), Math.min(pixelRatio, 1))
  writeWeather(context, view, weather, picture, boundsOf(view))
}

/** The haze laid on the chart in flat pieces, each set where three of its corners fall, a hair larger than itself so no seam shows. */
function layHaze(context: CanvasRenderingContext2D, view: ChartView, weather: WeatherChart, picture: WeatherPicture, pixelRatio: number): void {
  const project = projector(view)
  const across = Math.ceil(((weather.cols - 1) * weather.step) / PIECE_DEGREES)
  const down = Math.ceil(((weather.rows - 1) * weather.step) / PIECE_DEGREES)
  const corners: ({ x: number; y: number } | undefined)[] = []
  for (let row = 0; row <= down; row++) {
    for (let col = 0; col <= across; col++) corners.push(project(weather.west + col * PIECE_DEGREES, weather.north - row * PIECE_DEGREES))
  }
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'low'
  const side = PIECE_DEGREES * picture.scale
  const half = picture.scale * weather.step * 0.5
  const { width, height } = view.size
  for (let row = 0; row < down; row++) {
    for (let col = 0; col < across; col++) {
      const corner = corners[row * (across + 1) + col]
      const right = corners[row * (across + 1) + col + 1]
      const below = corners[(row + 1) * (across + 1) + col]
      const far = corners[(row + 1) * (across + 1) + col + 1]
      if (!corner || !right || !below || !far) continue
      const xs = [corner.x, right.x, below.x, far.x]
      const ys = [corner.y, right.y, below.y, far.y]
      if (Math.max(...xs) < 0 || Math.min(...xs) > width || Math.max(...ys) < 0 || Math.min(...ys) > height) continue
      context.setTransform(
        pixelRatio * (right.x - corner.x), pixelRatio * (right.y - corner.y),
        pixelRatio * (below.x - corner.x), pixelRatio * (below.y - corner.y),
        pixelRatio * corner.x, pixelRatio * corner.y,
      )
      // Half a pixel of the canvas more all round, so pieces meet without a seam and overlap too little to show.
      const edge = 0.5 / Math.max(1, Math.hypot(right.x - corner.x, right.y - corner.y), Math.hypot(below.x - corner.x, below.y - corner.y))
      context.drawImage(picture.picture, half + (col - edge) * side, half + (row - edge) * side, side * (1 + edge * 2), side * (1 + edge * 2), -edge, -edge, 1 + edge * 2, 1 + edge * 2)
    }
  }
}

/** The labels of low visibility, the largest areas first, then the wind arrows where they leave room. */
function writeWeather(context: CanvasRenderingContext2D, view: ChartView, weather: WeatherChart, picture: WeatherPicture, bounds: { west: number; east: number; south: number; north: number }): void {
  const project = projector(view)
  const { width, height } = view.size
  const taken: { left: number; right: number; top: number; bottom: number }[] = []
  const clear = (box: (typeof taken)[number]): boolean => !taken.some(other => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top)
  context.font = '600 10px system-ui, sans-serif'
  context.textAlign = 'center'
  for (const area of picture.areas) {
    if (area.cells < LABELLED_CELLS) break
    const at = project(chartLon(area.centre.lon), area.centre.lat)
    if (!at || at.x < 0 || at.y < 0 || at.x > width || at.y > height) continue
    const text = lowVisibilityText(area)
    const wide = context.measureText(text).width
    const box = { left: at.x - wide / 2 - 3, right: at.x + wide / 2 + 3, top: at.y - 9, bottom: at.y + 6 }
    if (!clear(box)) continue
    taken.push(box)
    drawHaloText(context, text, at.x, at.y + 4, '#f3f1ea')
  }
  context.textAlign = 'start'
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
