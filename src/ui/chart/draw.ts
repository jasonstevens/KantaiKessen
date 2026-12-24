import { type GeoPermissibleObjects, type GeoProjection, geoArea, geoDistance, geoPath } from 'd3-geo'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { MarchView, RoadView } from '../../sim/marchView.ts'
import type { BaseView, BattleView, ContactView, FlightView, FlotillaView, RaidView, SearchView, TaskForceView } from '../../sim/view.ts'
import type { PlacedShips } from '../../sim/staffView.ts'
import type { WeatherChart } from '../../sim/chartView.ts'
import type { ChartLayer } from '../shell/ChartLayers.tsx'
import { LAYER_COLOURS, contactReachText, drawContactReach, drawRings, drawRuler, drawSearches, drawWeatherMarks, weatherOnSphere } from './layerDraw.ts'
import type { Ring, RulerReading } from './layers.ts'
import { CRAFT_KIND_LABELS } from '../labels.ts'
import { BATTLE_SCALE, anchorageOf, drawBattle, drawCraft } from './battle.ts'
import { harbourOf } from './berths.ts'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon, fromChartLon } from '../../sim/world/extent.ts'
import { type Position, destination } from '../../sim/world/geometry.ts'
import { sunOverhead } from '../../sim/world/sky.ts'
import { AGED_SECONDS, ALL_PLACED_SCALE, drawLookFlash, drawLookedAt, drawPlacedRing, placedMark, placedRadius } from './intelMarks.ts'
import { drawStaffMark } from './staffMark.ts'
import { drawStrikeFigures, isStrike, strikeFigures } from './strikes.ts'
import { type BaseMarker, baseMarker, baseNameOffset, markerOutlines, OUTLINE_WIDTH } from './baseMarker.ts'
import { drawArt } from '../symbols/flagArt.ts'
import { forceTitle } from '../panels/ShipList.tsx'
import type { Land, LandPiece, OsmInView } from './land.ts'
import { drawMarch, drawRoads } from './marches.ts'
import { type Relief, drawReliefFlat, reliefOnSphere } from './relief.ts'
import { type SphereWeather, paintSphere } from './globeGl.ts'
import { drawSpace } from './space.ts'
import { boundsInView, type ChartView, globeRadius, placement, project, screenProjection, unitProjection, unproject, visibleArc } from './projection.ts'

export interface ChartScene {
  view: ChartView
  land: Land
  /** The pictures of the sea floor and the land; undefined until they have loaded, when both are flat colour. */
  relief: Relief | undefined
  taskForces: readonly TaskForceView[]
  battle: BattleView
  selectedShipId: string | undefined
  /** How dark it is where the chart is looking, 0 by day to 1 at night; 0 when zoomed out. */
  night: number
  /** The night side of the Earth is shaded across the chart: always, but close in, where `night` darkens it all. */
  nightSide: boolean
  bases: readonly BaseView[]
  /** Where the staff places the enemy's heavy ships: a ring at each base of his with some, with the contacts' layer. */
  placed?: readonly PlacedShips[]
  contacts: readonly ContactView[]
  flights: readonly FlightView[]
  raids: readonly RaidView[]
  /** The side's armies on the road, and the enemy's in sight. */
  marches: readonly MarchView[]
  /** The roads between bases. */
  roads: readonly RoadView[]
  selectedMarchId: number | undefined
  /** The small craft layer: empty when it is switched off. */
  flotillas: readonly FlotillaView[]
  /** The war's time, for a contact's age. */
  time: number
  /**
   * The war's time carried on by the clock since the view (`glide.ts`), for strikes, shells in flight and splashes drawn
   * between views; the view's time when paused. What is on the sea and in the air comes already carried on to it.
   */
  now?: number
  selectedContactId: number | undefined
  /** The side looking at the chart. */
  side: Side
  selectedId: number | undefined
  selectedBaseId: string | undefined
  /** The layers switched on. */
  layers: ReadonlySet<ChartLayer>
  searches: readonly SearchView[]
  /** The rings of the selection and of the enemy's airfields, drawn while "Range rings" is on; the fuel ring while "Fuel range" is. */
  rings: readonly Ring[]
  weather: WeatherChart | undefined
  /** The weather an hour on, for the cloud to change smoothly to it; undefined to hold this hour's. */
  weatherNext?: WeatherChart | undefined
  /** The line last measured with the ruler, and its reading. */
  ruler: { from: Position; to: Position; reading: RulerReading } | undefined
  /** Where the pointer is and how far round it the cloud is cleared, in CSS pixels; undefined to clear none. */
  clearAround?: { x: number; y: number; radius: number } | undefined
}

const COLOURS = {
  beyond: '#0b1118',
  globe: '#1b3a52',
  // The flat colours, seen until the relief has loaded: near the relief's own middle tones.
  sea: '#3b688f',
  land: '#a9b47f',
  coast: '#6f6a45',
  grid: 'rgba(255, 255, 255, 0.2)',
  gridLabel: 'rgba(255, 255, 255, 0.85)',
  parallel: 'rgba(255, 244, 200, 0.75)',
  own: '#ffffff',
  ownFill: '#1f5a80',
  enemy: '#ff8f7a',
  enemyFill: '#7a2a1f',
  inPort: '#ffffff',
  route: 'rgba(255, 255, 255, 0.9)',
  selected: '#ffdc5e',
  label: '#ffffff',
  halo: 'rgba(12, 36, 54, 0.85)',
  contactNote: '#c9d2d8',
}

/** The obliquity of the ecliptic in the 1940s, which is the latitude of the tropics: 23°26′48″. */
const TROPIC_LATITUDE = 23.4467

/** The parallels drawn and named across the whole chart. */
const NAMED_PARALLELS = [
  { name: 'Tropic of Cancer', lat: TROPIC_LATITUDE },
  { name: 'Equator', lat: 0 },
  { name: 'Tropic of Capricorn', lat: -TROPIC_LATITUDE },
]

/** A parallel isn't a great circle, so it is drawn through points this many degrees of longitude apart. */
const PARALLEL_STEP = 1

function parallelLine(lat: number, west: number, east: number): [number, number][] {
  const line: [number, number][] = []
  for (let lon = west; lon < east; lon += PARALLEL_STEP) line.push([lon, lat])
  line.push([east, lat])
  return line
}

function meridianLine(lon: number, south: number, north: number): [number, number][] {
  const line: [number, number][] = []
  for (let lat = south; lat < north; lat += 5) line.push([lon, lat])
  line.push([lon, north])
  return line
}

/** The chart's extent as a polygon, wound so that d3-geo takes the chart, not the rest of the globe, as its inside. */
const CHART_SEA: GeoPermissibleObjects = (() => {
  const ring: [number, number][] = [
    ...parallelLine(CHART_NORTH, CHART_WEST, CHART_EAST),
    ...meridianLine(CHART_EAST, CHART_SOUTH, CHART_NORTH).reverse(),
    ...parallelLine(CHART_SOUTH, CHART_WEST, CHART_EAST).reverse(),
    ...meridianLine(CHART_WEST, CHART_SOUTH, CHART_NORTH),
  ]
  const polygon = { type: 'Polygon' as const, coordinates: [ring] }
  if (geoArea(polygon) > 2 * Math.PI) ring.reverse()
  return polygon
})()

/** Land already projected, kept while the projection's outline is the same (`unitProjection`). */
const projected = new WeakMap<LandPiece, { key: string; fill: Path2D; coast: Path2D }>()

function landPaths(piece: LandPiece, key: string, projection: GeoProjection): { fill: Path2D; coast: Path2D } {
  const kept = projected.get(piece)
  if (kept?.key === key) return kept
  const fill = new Path2D()
  const coast = new Path2D()
  // A Path2D has the drawing calls geoPath makes, though not the whole of a canvas context.
  geoPath(projection, fill as unknown as CanvasRenderingContext2D)(piece.fill)
  geoPath(projection, coast as unknown as CanvasRenderingContext2D)(piece.coast)
  const made = { key, fill, coast }
  projected.set(piece, made)
  return made
}

/**
 * The land to draw and the level it is from: when zoomed in and settled, the tiles in view of the finest level the
 * zoom wants that has loaded there (`FineLand.inView`); otherwise the whole chart at low resolution.
 */
function landInView(scene: ChartScene): { scale: string; pieces: readonly LandPiece[]; osm?: OsmInView } {
  const { view, land } = scene
  const coarse = { scale: 'coarse', pieces: land.coarse ? [land.coarse] : [] }
  if (!land.fine || (view.blend > 0 && view.blend < 1)) return coarse
  const centre: [number, number] = [chartLon(view.camera.lon), view.camera.lat]
  const fine = land.fine.inView(view.camera.scale, centre, view.blend >= 1 ? visibleArc(view) : mercatorReach(view))
  if (!fine) return coarse
  return fine.osm ? { scale: fine.level, pieces: fine.tiles, osm: fine.osm } : { scale: fine.level, pieces: fine.tiles }
}

/** How far from the centre of a Mercator view its furthest corner is, in degrees of arc. */
function mercatorReach(view: ChartView): number {
  const centre: [number, number] = [chartLon(view.camera.lon), view.camera.lat]
  let furthest = 0
  for (const [x, y] of [[0, 0], [view.size.width, 0], [0, view.size.height], [view.size.width, view.size.height]] as const) {
    const corner = unproject(view, x, y)
    if (corner) furthest = Math.max(furthest, geoDistance([chartLon(corner.lon), corner.lat], centre))
  }
  return furthest / (Math.PI / 180)
}

/** The canvases the flat chart blends GSHHG's land and OpenStreetMap's on (`drawLandFlat`), made when first wanted. */
let blendCanvases: { gshhg: HTMLCanvasElement; osm: HTMLCanvasElement; weight: HTMLCanvasElement; area: HTMLCanvasElement } | undefined

function sized(canvas: HTMLCanvasElement, like: HTMLCanvasElement): CanvasRenderingContext2D {
  if (canvas.width !== like.width || canvas.height !== like.height) {
    canvas.width = like.width
    canvas.height = like.height
  }
  const own = canvas.getContext('2d') as CanvasRenderingContext2D
  own.setTransform(1, 0, 0, 1, 0, 0)
  own.globalCompositeOperation = 'source-over'
  own.globalAlpha = 1
  own.clearRect(0, 0, canvas.width, canvas.height)
  return own
}

/** A gradient's stops along a band, smoothed as `osmPlaceWeight`'s are. */
function rampStops(gradient: CanvasGradient, from: number, to: number, rising: boolean): void {
  for (let step = 0; step <= 8; step++) {
    const t = step / 8
    const eased = t * t * (3 - 2 * t)
    gradient.addColorStop(from + (to - from) * t, `rgba(0, 0, 0, ${rising ? eased : 1 - eased})`)
  }
}

/**
 * How much of OpenStreetMap's coast is drawn at each pixel of the flat chart, as its alpha: 1 inside its areas,
 * rising across the band inside each edge (`osmPlaceWeight` in `land.ts`; in Mercator an area is a rectangle).
 */
function osmWeights(like: HTMLCanvasElement, view: ChartView, osm: OsmInView, pixelRatio: number): HTMLCanvasElement {
  const canvases = blendCanvases as NonNullable<typeof blendCanvases>
  const weight = sized(canvases.weight, like)
  for (const area of osm.areas) {
    const northWest = project(view, { lat: area.north, lon: fromChartLon(area.west) })
    const southEast = project(view, { lat: area.south, lon: fromChartLon(area.east) })
    if (!northWest || !southEast) continue
    const left = northWest.x * pixelRatio
    const right = southEast.x * pixelRatio
    const top = northWest.y * pixelRatio
    const bottom = southEast.y * pixelRatio
    if (right < 0 || left > like.width || bottom < 0 || top > like.height) continue
    const middle = (area.north + area.south) / 2
    const bandX = Math.min((right - left) / 2, ((right - left) * osm.blend) / (Math.cos(middle * (Math.PI / 180)) * (area.east - area.west)))
    const inner = project(view, { lat: area.north - osm.blend, lon: fromChartLon(area.west) })
    const bandY = Math.min((bottom - top) / 2, inner ? inner.y * pixelRatio - top : 0)
    const own = sized(canvases.area, like)
    const across = own.createLinearGradient(left, 0, right, 0)
    rampStops(across, 0, bandX / (right - left), true)
    rampStops(across, 1 - bandX / (right - left), 1, false)
    own.fillStyle = across
    own.fillRect(left, top, right - left, bottom - top)
    own.globalCompositeOperation = 'destination-in'
    const down = own.createLinearGradient(0, top, 0, bottom)
    rampStops(down, 0, bandY / (bottom - top), true)
    rampStops(down, 1 - bandY / (bottom - top), 1, false)
    own.fillStyle = down
    own.fillRect(left, top, right - left, bottom - top)
    weight.drawImage(canvases.area, 0, 0)
  }
  return canvases.weight
}

/**
 * The land on the flat chart: its relief through its shape, and its coast. On the sphere WebGL draws it (`globeGl.ts`).
 * Where OpenStreetMap's coast is in view, GSHHG's land and OpenStreetMap's are each drawn whole on a canvas of their
 * own and blended, by place and by zoom, before they are laid on the chart.
 */
function drawLandFlat(context: CanvasRenderingContext2D, scene: ChartScene, pixelRatio: number): void {
  const { key, projection } = unitProjection(scene.view)
  const { k, x, y } = placement(scene.view)
  const inView = landInView(scene)
  const paths = inView.pieces.map(piece => landPaths(piece, key, projection))
  const { relief } = scene
  const transform = (own: CanvasRenderingContext2D): void => own.setTransform(pixelRatio * k, 0, 0, pixelRatio * k, pixelRatio * x, pixelRatio * y)
  /** One coast's land with its relief, and its coast, on a canvas of its own. */
  const layer = (own: CanvasRenderingContext2D, list: readonly { fill: Path2D; coast: Path2D }[]): void => {
    transform(own)
    own.fillStyle = COLOURS.land
    for (const path of list) own.fill(path.fill)
    if (relief) {
      own.globalCompositeOperation = 'source-atop'
      drawReliefFlat(own, relief, 'land', scene.view, pixelRatio)
      own.globalCompositeOperation = 'source-over'
      transform(own)
    }
    own.strokeStyle = COLOURS.coast
    own.lineWidth = 1 / k
    for (const path of list) own.stroke(path.coast)
  }
  const { osm } = inView
  if (osm) {
    blendCanvases ??= { gshhg: document.createElement('canvas'), osm: document.createElement('canvas'), weight: document.createElement('canvas'), area: document.createElement('canvas') }
    const weights = osmWeights(context.canvas, scene.view, osm, pixelRatio)
    const gshhg = sized(blendCanvases.gshhg, context.canvas)
    layer(gshhg, paths)
    gshhg.setTransform(1, 0, 0, 1, 0, 0)
    gshhg.globalAlpha = osm.zoomWeight
    gshhg.globalCompositeOperation = 'destination-out'
    gshhg.drawImage(weights, 0, 0)
    const own = sized(blendCanvases.osm, context.canvas)
    layer(own, osm.tiles.map(piece => landPaths(piece, key, projection)))
    own.setTransform(1, 0, 0, 1, 0, 0)
    own.globalAlpha = osm.zoomWeight
    own.globalCompositeOperation = 'destination-in'
    own.drawImage(weights, 0, 0)
    // Their sum is the blend: where one gives way the other comes in by as much.
    gshhg.globalAlpha = 1
    gshhg.globalCompositeOperation = 'lighter'
    gshhg.drawImage(blendCanvases.osm, 0, 0)
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.drawImage(blendCanvases.gshhg, 0, 0)
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    return
  }
  transform(context)
  if (relief) {
    // The land's picture through the shape of the land: on a canvas of its own, where it is drawn only onto the
    // land already filled, and then laid on the chart.
    const { scratch } = relief
    if (scratch.width !== context.canvas.width || scratch.height !== context.canvas.height) {
      scratch.width = context.canvas.width
      scratch.height = context.canvas.height
    }
    const own = scratch.getContext('2d') as CanvasRenderingContext2D
    own.setTransform(1, 0, 0, 1, 0, 0)
    own.globalCompositeOperation = 'source-over'
    own.clearRect(0, 0, scratch.width, scratch.height)
    transform(own)
    own.fillStyle = COLOURS.land
    for (const path of paths) own.fill(path.fill)
    own.globalCompositeOperation = 'source-atop'
    drawReliefFlat(own, relief, 'land', scene.view, pixelRatio)
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.drawImage(scratch, 0, 0)
    transform(context)
  } else {
    context.fillStyle = COLOURS.land
    for (const path of paths) context.fill(path.fill)
  }
  context.strokeStyle = COLOURS.coast
  context.lineWidth = 1 / k
  for (const path of paths) context.stroke(path.coast)
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
}

/** A colour written "#rrggbb" as red, green and blue from 0 to 1, for the GPU. */
function rgb(colour: string): [number, number, number] {
  return [1, 3, 5].map(at => Number.parseInt(colour.slice(at, at + 2), 16) / 255) as [number, number, number]
}

/**
 * The terrain on the globe and through the morph, all drawn by WebGL (`globeGl.ts`): the sea's relief, the land (its
 * relief through its shape) and its coast, the weather's cloud, and the night side of the Earth over them.
 */
function drawTerrainOnSphere(context: CanvasRenderingContext2D, scene: ChartScene, weather: SphereWeather | undefined, pixelRatio: number): void {
  const { view, relief, land } = scene
  const { scale, pieces, osm } = landInView(scene)
  paintSphere(context, view, {
    sea: relief ? reliefOnSphere(relief, 'sea', view, pixelRatio) : [],
    land: land.coarse ? {
      colour: rgb(COLOURS.land),
      pictures: relief ? reliefOnSphere(relief, 'land', view, pixelRatio) : [],
      scale,
      pieces,
      coastColour: rgb(COLOURS.coast),
      ...(osm ? { osm: { pieces: osm.tiles, zoomWeight: osm.zoomWeight, areas: osm.areas, blend: osm.blend } } : {}),
    } : undefined,
    weather,
    poles: relief?.poles ?? [],
    sun: scene.nightSide ? sunOverhead(scene.time) : undefined,
    clearAround: scene.clearAround,
  })
}

function drawText(context: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string): void {
  context.lineJoin = 'round'
  context.lineWidth = 3
  context.strokeStyle = COLOURS.halo
  context.strokeText(text, x, y)
  context.fillStyle = colour
  context.fillText(text, x, y)
}

/** The spacing of the latitude and longitude grid, in degrees, that keeps lines a readable distance apart. */
function gridStep(scale: number): number {
  for (const step of [1 / 1800, 1 / 600, 1 / 120, 1 / 60, 1 / 6, 0.5, 1, 2, 5, 10]) if (step * scale >= 70) return step
  return 20
}

function gridLabel(value: number, positive: string, negative: string, step: number): string {
  const magnitude = Math.abs(value)
  // In whole seconds, so that 20°59′60″ is written 21°00′; the seconds are shown once the lines are closer than a minute.
  const seconds = Math.round(magnitude * 3600)
  const minutes = `${Math.floor(seconds / 3600)}°${(Math.floor(seconds / 60) % 60).toString().padStart(2, '0')}′`
  const text = step >= 1 ? `${Math.round(magnitude)}°` : step < 1 / 60 - 1e-9 ? `${minutes}${(seconds % 60).toString().padStart(2, '0')}″` : minutes
  if (magnitude < 1e-9 || Math.abs(magnitude - 180) < 1e-9) return text
  return `${text}${value < 0 ? negative : positive}`
}

const GRID_FONT = '11px system-ui, sans-serif'

function drawGrid(context: CanvasRenderingContext2D, { view }: ChartScene, path: (object: GeoPermissibleObjects) => void): void {
  const { size } = view
  const step = gridStep(view.camera.scale)
  const bounds = boundsInView(view)
  const meridians: number[] = []
  const parallels: number[] = []
  for (let index = Math.ceil(bounds.west / step - 1e-9); index * step <= bounds.east + 1e-9; index++) meridians.push(index * step)
  for (let index = Math.ceil(bounds.south / step - 1e-9); index * step <= bounds.north + 1e-9; index++) parallels.push(index * step)

  context.beginPath()
  path({
    type: 'MultiLineString',
    coordinates: [
      ...meridians.map(lon => meridianLine(lon, CHART_SOUTH, CHART_NORTH)),
      ...parallels.map(lat => parallelLine(lat, CHART_WEST, CHART_EAST)),
    ],
  })
  context.strokeStyle = COLOURS.grid
  context.lineWidth = 1
  context.stroke()

  // Mid-morph the lines are on the move, so they go unnamed.
  if (view.blend > 0 && view.blend < 1) return
  const globe = view.blend >= 1
  // Mercator names its lines at the canvas's edge; the globe names them where they cross the lines nearest its
  // centre, since its edge is the horizon.
  const nameLat = Math.floor(view.camera.lat / step) * step
  const nameLon = Math.floor(chartLon(view.camera.lon) / step) * step
  for (const lon of meridians) {
    const at = project(view, { lat: globe ? nameLat : view.camera.lat, lon: fromChartLon(lon) })
    if (at) names.push({ text: gridLabel(fromChartLon(lon), 'E', 'W', step), x: at.x + 4, y: globe ? at.y + 13 : size.height - 6, font: GRID_FONT, rank: GRID_NAME_RANK, colour: COLOURS.gridLabel })
  }
  for (const lat of parallels) {
    const at = project(view, { lat, lon: globe ? fromChartLon(nameLon) : view.camera.lon })
    if (at) names.push({ text: gridLabel(lat, 'N', 'S', step), x: globe ? at.x + 4 : 6, y: at.y - 4, font: GRID_FONT, rank: GRID_NAME_RANK, colour: COLOURS.gridLabel })
  }
}

/** How far beyond the canvas's edges drawing is cut off, in pixels: room for a line's width and a symbol's. */
const CLIP_MARGIN = 40
const PARALLEL_DASH = [10, 6]

/** The equator and the tropics: dashed lines across the chart, each named. */
function drawNamedParallels(context: CanvasRenderingContext2D, { view }: ChartScene, path: (object: GeoPermissibleObjects) => void): void {
  context.strokeStyle = COLOURS.parallel
  context.lineWidth = 1
  context.setLineDash(PARALLEL_DASH)
  // A line cut off at the canvas's edge starts its dashes there; they are kept in step with the line's true start,
  // so they stay on the sea as the chart is dragged.
  const start = view.blend <= 0 ? project(view, { lat: 0, lon: fromChartLon(CHART_WEST) }) : undefined
  context.lineDashOffset = start && start.x < -CLIP_MARGIN ? (-CLIP_MARGIN - start.x) % (PARALLEL_DASH[0]! + PARALLEL_DASH[1]!) : 0
  context.beginPath()
  path({ type: 'MultiLineString', coordinates: NAMED_PARALLELS.map(parallel => parallelLine(parallel.lat, CHART_WEST, CHART_EAST)) })
  context.stroke()
  context.setLineDash([])
  context.lineDashOffset = 0
  if (view.blend > 0 && view.blend < 1) return
  context.font = 'italic 11px system-ui, sans-serif'
  const bounds = boundsInView(view)
  for (const parallel of NAMED_PARALLELS) {
    // Named a little in from the western edge of what is in view.
    const lon = bounds.west + (bounds.east - bounds.west) * (view.blend >= 1 ? 0.25 : 0.06)
    const at = project(view, { lat: parallel.lat, lon: fromChartLon(lon) })
    if (at) drawText(context, parallel.name, at.x, at.y - 5, COLOURS.parallel)
  }
}

function drawRoute(context: CanvasRenderingContext2D, { view }: ChartScene, taskForce: TaskForceView, path: (object: GeoPermissibleObjects) => void): void {
  if (taskForce.route.length === 0) return
  const lonLat = (position: Position): [number, number] => [chartLon(position.lon), position.lat]
  context.strokeStyle = COLOURS.route
  context.lineWidth = 1.5
  context.setLineDash([6, 5])
  context.beginPath()
  // The projection bends each leg along its great circle.
  path({ type: 'LineString', coordinates: [lonLat(taskForce.position), ...taskForce.route.map(lonLat)] })
  context.stroke()
  context.setLineDash([])
  context.fillStyle = COLOURS.route
  for (const waypoint of taskForce.route) {
    const at = project(view, waypoint)
    if (at) context.fillRect(at.x - 2.5, at.y - 2.5, 5, 5)
  }
}

/** A name to write beside a marker. The lower its rank, the sooner it is written: the selection, then task forces, then bases. */
interface Name {
  text: string
  x: number
  y: number
  font: string
  rank: number
  colour?: string
  /** The staff runs it: the side's staff mark is drawn after the name. */
  staff?: Side
  /** Centred on x, not starting there. */
  centre?: boolean
  /** A second line under it, smaller, written with it or not at all. */
  sub?: { text: string; colour: string }
}

/** The staff mark beside a name on the chart, in pixels, and the gap before it. */
const NAME_MARK = 12
const NAME_MARK_GAP = 5

/** The names waiting to be written on the chart being drawn. */
let names: Name[] = []

const SUB_FONT = '10px system-ui, sans-serif'
const SUB_LINE = 13

/** Writes the waiting names in rank order, leaving out any that would lie over one already written. */
function drawNames(context: CanvasRenderingContext2D): void {
  const written: { left: number; right: number; top: number; bottom: number }[] = []
  for (const name of names.toSorted((a, b) => a.rank - b.rank)) {
    const { sub, staff } = name
    context.font = name.font
    const wide = context.measureText(name.text).width
    context.font = SUB_FONT
    const subWide = sub ? context.measureText(sub.text).width : 0
    const x = name.centre ? name.x - wide / 2 : name.x
    const box = { left: x - 2, right: x + Math.max(wide + (staff ? NAME_MARK_GAP + NAME_MARK : 0), subWide) + 2, top: name.y - 12, bottom: name.y + 4 + (sub ? SUB_LINE : 0) }
    if (name.rank > 0 && written.some(other => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top)) continue
    written.push(box)
    context.font = name.font
    drawText(context, name.text, x, name.y, name.colour ?? COLOURS.label)
    if (staff) drawStaffMark(context, staff, x + wide + NAME_MARK_GAP, name.y - NAME_MARK + 2, NAME_MARK)
    if (sub) {
      context.font = SUB_FONT
      drawText(context, sub.text, x, name.y + SUB_LINE, sub.colour)
    }
  }
  names = []
}

/**
 * A fixed place is major or minor by its kind of port, and each kind is named from its own number of pixels to a
 * degree, so the chart far out names the fleet bases and fills in as it closes. A base with the side's ships in it,
 * or the one selected, is named at any distance.
 */
const BASE_NAMES_SCALE: Record<BaseView['port'], number> = {
  anchorage: 60,
  fleetBase: 0,
  harbour: 24,
}

/** Where names would overlap the greater place is written: after task forces, and before the grid's own labels. */
const BASE_NAME_RANK: Record<BaseView['port'], number> = {
  anchorage: 2.4,
  fleetBase: 2,
  harbour: 2.2,
}

/** The grid's labels are written last, so any other name lying there takes the place. */
const GRID_NAME_RANK = 9

/** A rectangle round a marker's centre, `out` pixels beyond its edge, its corners rounded as the marker's are. */
function aroundMarker(context: CanvasRenderingContext2D, x: number, y: number, marker: BaseMarker, out: number): void {
  context.beginPath()
  context.roundRect(x - marker.width / 2 - out, y - marker.height / 2 - out, marker.width + out * 2, marker.height + out * 2, marker.corner > 0 ? marker.corner + out : 0)
}

/** A marker's drawing, from the context's origin, in pixels. */
function drawMarker(context: CanvasRenderingContext2D, marker: BaseMarker): void {
  context.scale(1 / marker.units, 1 / marker.units)
  if (marker.flag) {
    context.beginPath()
    context.rect(0, 0, marker.width * marker.units, marker.height * marker.units)
    context.clip()
  }
  drawArt(context, marker.art)
}

/** Faded markers drawn once as pictures, by their drawing and size in the canvas's own pixels. */
const markerPictures = new Map<string, HTMLCanvasElement>()
/** Kept no more than this many, as each size the chart zooms through is another. */
const MARKER_PICTURES = 48

function markerPicture(marker: BaseMarker, pixelRatio: number): HTMLCanvasElement {
  const width = Math.max(1, Math.round(marker.width * pixelRatio))
  const height = Math.max(1, Math.round(marker.height * pixelRatio))
  const key = `${marker.name}|${width}|${height}`
  let picture = markerPictures.get(key)
  if (!picture) {
    picture = document.createElement('canvas')
    picture.width = width
    picture.height = height
    const own = picture.getContext('2d') as CanvasRenderingContext2D
    own.scale(width / marker.width, height / marker.height)
    drawMarker(own, marker)
    if (markerPictures.size >= MARKER_PICTURES) markerPictures.clear()
    markerPictures.set(key, picture)
  }
  return picture
}

/**
 * A base: its navy's flag at a fleet base, its side's badge at any other, outlined in white where the viewing side
 * has ships in it, and its name.
 */
function drawBase(context: CanvasRenderingContext2D, { view, selectedBaseId, placed, layers, time }: ChartScene, base: BaseView): void {
  const at = project(view, base.marker)
  if (!at) return
  const { x, y } = at
  const marker = baseMarker(view, base)
  if (marker.opacity < 1) {
    // Faded as a whole, as a picture, so its field doesn't show through what is drawn on it.
    context.globalAlpha = marker.opacity
    context.drawImage(markerPicture(marker, context.getTransform().a), x - marker.width / 2, y - marker.height / 2, marker.width, marker.height)
    context.globalAlpha = 1
  } else {
    context.save()
    context.translate(x - marker.width / 2, y - marker.height / 2)
    drawMarker(context, marker)
    context.restore()
  }
  for (const outline of markerOutlines(base, base.id === selectedBaseId)) {
    context.lineWidth = OUTLINE_WIDTH
    context.strokeStyle = COLOURS[outline.kind]
    aroundMarker(context, x, y, marker, outline.gap)
    context.stroke()
  }
  if (layers.has('contacts')) {
    const mark = placedMark(placed ?? [], base.id)
    if (mark && (mark.capital || view.camera.scale >= ALL_PLACED_SCALE)) {
      drawPlacedRing(context, marker, x, y, mark, COLOURS.enemy, COLOURS.halo)
      if (mark.asOf !== undefined && time - mark.asOf > AGED_SECONDS) names.push({ text: contactAge(time - mark.asOf), x, y: y + placedRadius(marker) + 11, font: SUB_FONT, rank: BASE_NAME_RANK.anchorage, colour: COLOURS.enemy, centre: true })
    }
    drawLookFlash(context, base, marker, x, y, time, COLOURS.selected)
  }
  if (base.believed.lookedAt !== undefined) drawLookedAt(context, marker, x, y, COLOURS.enemy, COLOURS.halo)
  if (view.camera.scale >= BASE_NAMES_SCALE[base.port] || base.ships.length > 0 || base.id === selectedBaseId) {
    const major = base.port === 'fleetBase'
    names.push({ text: base.name, x: x + baseNameOffset(marker), y: y + 4, font: `${major ? '600 12px' : '11px'} system-ui, sans-serif`, rank: base.id === selectedBaseId ? 0 : BASE_NAME_RANK[base.port] })
  }
}

/** A task force: a diamond with a line ahead of it on its heading, and its name. */
function drawTaskForce(context: CanvasRenderingContext2D, { view, selectedId }: ChartScene, taskForce: TaskForceView): void {
  const at = project(view, taskForce.position)
  if (!at) return
  const { x, y } = at
  const selected = taskForce.id === selectedId
  // Close in, a task force is its ships, drawn one by one; only its name is written here.
  if (view.camera.scale >= BATTLE_SCALE) {
    names.push({ text: forceTitle(taskForce), x: x + 14, y: y - 12, font: '600 12px system-ui, sans-serif', rank: selected ? 0 : 1, ...(selected && { colour: COLOURS.selected }), ...(taskForce.staff && { staff: taskForce.side }) })
    return
  }
  const radius = 7
  context.lineWidth = 2
  context.strokeStyle = selected ? COLOURS.selected : COLOURS.own
  if (taskForce.route.length > 0 && taskForce.speedKnots > 0) {
    // North isn't up everywhere on the globe, so the heading is found from a position a little way ahead.
    const ahead = project(view, destination(taskForce.position, taskForce.heading, (60 * 20) / view.camera.scale))
    const length = ahead ? Math.hypot(ahead.x - x, ahead.y - y) : 0
    if (ahead && length > 0) {
      const dx = (ahead.x - x) / length
      const dy = (ahead.y - y) / length
      context.beginPath()
      context.moveTo(x + dx * radius, y + dy * radius)
      context.lineTo(x + dx * (radius + 12), y + dy * (radius + 12))
      context.stroke()
    }
  }
  context.beginPath()
  context.moveTo(x, y - radius)
  context.lineTo(x + radius, y)
  context.lineTo(x, y + radius)
  context.lineTo(x - radius, y)
  context.closePath()
  // One of the player's lying with nothing ordered is filled amber (`doc/interface.md`, "Awaiting orders").
  context.fillStyle = taskForce.awaitingOrders ? LAYER_COLOURS.amber : COLOURS.ownFill
  context.fill()
  context.stroke()
  if (selected) {
    context.beginPath()
    context.arc(x, y, radius + 6, 0, Math.PI * 2)
    context.lineWidth = 1
    context.stroke()
  }
  names.push({ text: forceTitle(taskForce), x: x + radius + 8, y: y + 4, font: '600 12px system-ui, sans-serif', rank: selected ? 0 : 1, ...(taskForce.staff && { staff: taskForce.side }) })
}

/** Flotillas are named from this many pixels to a degree; further out they are only their markers. */
const FLOTILLA_NAMES_SCALE = 40

/**
 * A flotilla of small craft: a small triangle, beside the base or task force it is with, in its side's colour. Close
 * in it is as many small marks as it has craft, in rows, thinning as it takes losses.
 */
function drawFlotilla(context: CanvasRenderingContext2D, { view, taskForces, bases, land, time, flotillas }: ChartScene, flotilla: FlotillaView, nth: number): void {
  const at = project(view, flotilla.position)
  if (!at) return
  const colour = flotilla.own ? COLOURS.own : COLOURS.enemy
  // Those lying together are set out in a row below what they are with.
  const moving = flotilla.own && flotilla.base === undefined && flotilla.taskForceId === undefined
  const x = at.x + (moving ? 0 : -8 + nth * 9)
  const y = at.y + (moving ? 0 : 13)
  context.lineWidth = 1
  context.strokeStyle = colour
  context.fillStyle = flotilla.own ? COLOURS.ownFill : COLOURS.enemy
  const withForce = flotilla.taskForceId === undefined ? undefined : taskForces.find(taskForce => taskForce.id === flotilla.taskForceId)
  // Lying at a base they are beside its ships' anchorage; with a task force, off its port quarter; each flotilla a little astern of the last.
  const lyingAt = flotilla.base === undefined ? undefined : bases.find(base => base.id === flotilla.base)
  const beside = lyingAt ? destination(anchorageOf(lyingAt, land), 270, 0.15) : moving ? flotilla.position : destination(flotilla.position, (withForce?.heading ?? 0) - 120, 0.5)
  const craftAt = nth === 0 ? beside : destination(beside, (withForce?.heading ?? 0) + 180, nth * 0.25)
  // Close in its craft are hulls, a little apart from the next flotilla lying with them; until they are large enough to see, dots.
  const lying = lyingAt && view.camera.scale >= BATTLE_SCALE ? harbourOf(lyingAt, land, flotillas).craft.get(flotilla.id) : undefined
  if (view.camera.scale >= BATTLE_SCALE && drawCraft(context, view, flotilla, craftAt, withForce?.heading ?? 0, time, lying)) {
    // Drawn.
  } else if (view.camera.scale >= BATTLE_SCALE) {
    const shown = Math.min(flotilla.count, 48)
    for (let each = 0; each < shown; each++) context.fillRect(x + (each % 8) * 4, y + Math.floor(each / 8) * 4, 2, 2)
  } else {
    context.beginPath()
    context.moveTo(x, y - 4)
    context.lineTo(x + 4, y + 3)
    context.lineTo(x - 4, y + 3)
    context.closePath()
    context.fill()
    context.stroke()
  }
  if (view.camera.scale >= FLOTILLA_NAMES_SCALE || moving || !flotilla.own) {
    const kind = (flotilla.count === 1 ? CRAFT_KIND_LABELS[flotilla.kind].one : CRAFT_KIND_LABELS[flotilla.kind].many).toLowerCase()
    names.push({ text: flotilla.own ? `${flotilla.count} ${kind}` : `About ${flotilla.count} ${kind}`, x: x + 7, y: y + 4 + (moving ? 0 : nth * 11), font: '10px system-ui, sans-serif', rank: 3, ...(!flotilla.own && { colour: COLOURS.enemy }) })
  }
}

/** How long ago, briefly: "25 min", "7 h", "3 d". */
/** An aircraft seen from above, nose up the screen, about ten pixels long. */
const AIRCRAFT = new Path2D('M0 -6 L1.2 -1.5 L6 0.5 L6 2 L1.2 1.2 L0.8 4.5 L2.5 5.6 L2.5 6.4 L0 5.8 L-2.5 6.4 L-2.5 5.6 L-0.8 4.5 L-1.2 1.2 L-6 2 L-6 0.5 L-1.2 -1.5 Z')

/** Aircraft in the air: the side's own flights, and the enemy's while they are on the plot. Fighter patrols sit over what they cover and aren't drawn. */
function drawAircraft(context: CanvasRenderingContext2D, { view }: ChartScene, position: Position, heading: number, own: boolean, label: string | undefined): void {
  const at = project(view, position)
  if (!at) return
  const ahead = project(view, destination(position, heading, (60 * 20) / view.camera.scale))
  const angle = ahead ? Math.atan2(ahead.x - at.x, at.y - ahead.y) : 0
  context.save()
  context.translate(at.x, at.y)
  context.rotate(angle)
  context.fillStyle = own ? COLOURS.own : COLOURS.enemy
  context.strokeStyle = COLOURS.halo
  context.lineWidth = 1.5
  context.stroke(AIRCRAFT)
  context.fill(AIRCRAFT)
  context.restore()
  if (label) names.push({ text: label, x: at.x + 9, y: at.y + 4, font: '11px system-ui, sans-serif', rank: 3, ...(own ? {} : { colour: COLOURS.enemy }) })
}

export function contactAge(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.round(minutes / 60)
  return hours < 48 ? `${hours} h` : `${Math.round(hours / 24)} d`
}

/**
 * A contact: a diamond in the enemy's colour where it was last reported. One still in sight is solid, with a line
 * on its course where that is known; one that has been lost is hollow and dashed, with how long ago it was seen.
 */
function drawContact(context: CanvasRenderingContext2D, { view, time, selectedContactId }: ChartScene, contact: ContactView): void {
  const at = project(view, contact.position)
  if (!at) return
  const { x, y } = at
  const selected = contact.id === selectedContactId
  const radius = 7
  context.lineWidth = 2
  context.strokeStyle = selected ? COLOURS.selected : COLOURS.enemy
  if (contact.held && contact.heading !== undefined && (contact.speedKnots ?? 0) > 0) {
    const ahead = project(view, destination(contact.position, contact.heading, (60 * 20) / view.camera.scale))
    const length = ahead ? Math.hypot(ahead.x - x, ahead.y - y) : 0
    if (ahead && length > 0) {
      context.beginPath()
      context.moveTo(x + ((ahead.x - x) / length) * radius, y + ((ahead.y - y) / length) * radius)
      context.lineTo(x + ((ahead.x - x) / length) * (radius + 12), y + ((ahead.y - y) / length) * (radius + 12))
      context.stroke()
    }
  }
  context.beginPath()
  context.moveTo(x, y - radius)
  context.lineTo(x + radius, y)
  context.lineTo(x, y + radius)
  context.lineTo(x - radius, y)
  context.closePath()
  if (contact.held) {
    context.fillStyle = COLOURS.enemyFill
    context.fill()
  } else {
    context.setLineDash([3, 3])
  }
  context.stroke()
  context.setLineDash([])
  if (selected) {
    context.beginPath()
    context.arc(x, y, radius + 6, 0, Math.PI * 2)
    context.lineWidth = 1
    context.stroke()
  }
  const age = contact.held ? '' : ` (${contactAge(time - contact.lastSeen)})`
  const reach = contactReachText(contact, time)
  names.push({ text: `Contact ${contact.id}${age}`, x: x + radius + 8, y: y + 4, font: '600 12px system-ui, sans-serif', rank: selected ? 0 : 1, colour: COLOURS.enemy, ...(reach && { sub: { text: reach, colour: COLOURS.contactNote } }) })
}

/** Draws the whole chart. */
export function drawChart(context: CanvasRenderingContext2D, scene: ChartScene, pixelRatio: number): void {
  const { view } = scene
  const { size } = view
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.fillStyle = COLOURS.beyond
  context.fillRect(0, 0, size.width, size.height)
  // Behind the globe, the dark of space, its stars and the line of air round the Earth.
  drawSpace(context, view, pixelRatio)

  // The rest of the globe, beyond the chart: it comes in with the morph.
  if (view.blend > 0) {
    context.globalAlpha = view.blend
    context.fillStyle = COLOURS.globe
    context.beginPath()
    context.arc(size.width / 2, size.height / 2, globeRadius(view), 0, Math.PI * 2)
    context.fill()
    context.globalAlpha = 1
  }

  // Everything is cut to the canvas before it is drawn. Close in, the sea, a parallel or a grid line is millions of
  // pixels long, nearly all of it off the canvas, and the browser is slow to draw what it then throws away: a
  // dashed line worst of all.
  const path = geoPath(screenProjection(view).clipExtent([[-CLIP_MARGIN, -CLIP_MARGIN], [size.width + CLIP_MARGIN, size.height + CLIP_MARGIN]]), context)
  context.beginPath()
  path(CHART_SEA)
  context.fillStyle = COLOURS.sea
  context.fill()
  const { layers } = scene
  // The weather's cloud lies over the sea and land, under the night, which darkens it with them.
  const weather = layers.has('weather') ? scene.weather : undefined
  const cloud = weather && weatherOnSphere(weather, scene.weatherNext, scene.time, scene.land.coarse)
  if (view.blend > 0) {
    drawTerrainOnSphere(context, scene, cloud, pixelRatio)
  } else {
    if (scene.relief) {
      drawReliefFlat(context, scene.relief, 'sea', view, pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    }
    drawLandFlat(context, scene, pixelRatio)
    // Close in the whole chart is one place's night, darkened below; further out the night side is shaded across it.
    if (cloud || scene.nightSide) paintSphere(context, view, { sea: [], land: undefined, weather: cloud, poles: [], sun: scene.nightSide ? sunOverhead(scene.time) : undefined, clearAround: scene.clearAround })
  }
  if (scene.night > 0) {
    // The dark palette of a night action.
    context.fillStyle = `rgba(4, 10, 24, ${0.62 * scene.night})`
    context.fillRect(0, 0, size.width, size.height)
  }
  // Its words and arrows lie over the night, under everything else drawn on the sea: each with its own switch, and
  // only with the weather.
  if (weather) drawWeatherMarks(context, view, weather, boundsInView(view), names, { labels: layers.has('weatherLabels'), wind: layers.has('wind') })
  if (layers.has('grid')) drawGrid(context, scene, path)
  if (layers.has('parallels')) drawNamedParallels(context, scene, path)
  // The fuel ring has a switch of its own ("Fuel range"); the rest are the "Range rings".
  const rings = scene.rings.filter(ring => (ring.kind === 'fuel' ? layers.has('fuelRange') : layers.has('rings')))
  if (rings.length > 0) drawRings(context, view, path, (other, wide) => geoPath(screenProjection(wide).clipExtent([[-CLIP_MARGIN, -CLIP_MARGIN], [wide.size.width + CLIP_MARGIN, wide.size.height + CLIP_MARGIN]]), other), rings, names, pixelRatio)
  if (layers.has('searches')) drawSearches(context, view, path, scene.searches, search => searchTitle(scene, search), names)
  if (layers.has('contacts')) for (const contact of scene.contacts) drawContactReach(context, view, path, contact, scene.time)
  const selected = scene.taskForces.find(taskForce => taskForce.id === scene.selectedId)
  if (selected && layers.has('forces')) drawRoute(context, scene, selected, path)
  if (layers.has('landRoutes')) drawRoads(context, view, path, scene.roads)
  if (layers.has('bases')) {
    // The fleet bases' flags over the badges of the lesser places round them.
    for (const base of scene.bases) if (base.port !== 'fleetBase') drawBase(context, scene, base)
    for (const base of scene.bases) if (base.port === 'fleetBase') drawBase(context, scene, base)
  }
  const together = new Map<string, number>()
  for (const flotilla of scene.flotillas) {
    const key = flotilla.base ?? (flotilla.taskForceId === undefined ? `f${flotilla.id}` : `t${flotilla.taskForceId}`)
    const nth = together.get(key) ?? 0
    together.set(key, nth + 1)
    drawFlotilla(context, scene, flotilla, nth)
  }
  // The side's armies go with its forces, and the enemy's with the contacts.
  for (const march of scene.marches) if (layers.has(march.own ? 'forces' : 'contacts')) drawMarch(context, view, march, march.id === scene.selectedMarchId, names)
  if (layers.has('contacts')) for (const contact of scene.contacts) drawContact(context, scene, contact)
  if (layers.has('forces')) for (const taskForce of scene.taskForces) drawTaskForce(context, scene, taskForce)
  // Strikes and raids are drawn as they go, over the ships close in (`strikes.ts`); other flights as one aircraft each.
  if (layers.has('flights')) for (const flight of scene.flights) if (!isStrike(flight) && flight.aloft && flight.mission !== 'cap' && flight.phase !== 'formingUp' && flight.phase !== 'circling') drawAircraft(context, scene, flight.position, flight.heading, true, flight.aircraft > 1 ? String(flight.aircraft) : undefined)
  if (view.camera.scale >= BATTLE_SCALE) drawBattle(context, view, scene, names)
  if (layers.has('flights')) drawStrikeFigures(context, view, strikeFigures({ now: scene.now ?? scene.time, flights: scene.flights, raids: scene.raids, taskForces: scene.taskForces, berths: berthsUnderRaid(scene) }), names)
  drawNames(context)
  if (scene.ruler) drawRuler(context, view, path, scene.ruler.from, scene.ruler.to, scene.ruler.reading)
}

/** Where the side's own ships lie in each harbour a raid is going in on, by ship, for its runs to go in on them. */
function berthsUnderRaid(scene: ChartScene): Map<string, Position> | undefined {
  let berths: Map<string, Position> | undefined
  for (const raid of scene.raids) {
    const under = raid.attack?.base
    const base = under?.what === 'ships' ? scene.bases.find(candidate => candidate.id === under.id) : undefined
    if (!base || base.ships.length === 0) continue
    berths ??= new Map()
    const laid = harbourOf(base, scene.land, scene.flotillas).berths
    base.ships.forEach((ship, index) => {
      const berth = laid[index]
      if (berth) berths?.set(ship.id, berth.position)
    })
  }
  return berths
}

/** What a search is named by: its task force, or its base (or a ship in port's own name). */
function searchTitle(scene: ChartScene, search: SearchView): string {
  const taskForce = search.taskForceId === undefined ? undefined : scene.taskForces.find(candidate => candidate.id === search.taskForceId)
  return taskForce ? forceTitle(taskForce) : search.homeName
}
