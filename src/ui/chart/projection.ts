import { type GeoProjection, type GeoRawProjection, geoDistance, geoMercatorRaw, geoOrthographicRaw, geoProjection } from 'd3-geo'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon, fromChartLon } from '../../sim/world/extent.ts'
import type { Position } from '../../sim/world/geometry.ts'

/**
 * The chart has two projections and morphs between them. Mercator shows the whole theatre flat, with north up and
 * compass courses straight, but swells with latitude. The globe (orthographic, centred on the middle of the view)
 * shows sizes as they are wherever it is looked at, but only the half of the Earth facing the viewer.
 */
const RADIANS = Math.PI / 180

export interface Size {
  width: number
  height: number
}

/** Where the chart is looked at from: the position at the centre of the canvas, and its scale there. */
export interface Camera {
  lat: number
  lon: number
  /** Pixels to a degree of arc at the centre of the view, true to the ground in either projection. */
  scale: number
}

export interface ChartView {
  camera: Camera
  size: Size
  /** 0 is Mercator, 1 is the globe, and between is the morph from one to the other. */
  blend: number
}

/** Mercator's central meridian, in chart longitude: the middle of the chart. */
/** The meridian the Mercator chart is centred on. */
export const MERCATOR_MERIDIAN = (CHART_WEST + CHART_EAST) / 2

/** A Mercator ordinate in degrees, falling as latitude rises, as the canvas's y does. */
export function chartY(lat: number): number {
  return -Math.log(Math.tan(Math.PI / 4 + (lat * RADIANS) / 2)) / RADIANS
}

export function latFromChartY(y: number): number {
  return (2 * Math.atan(Math.exp(-y * RADIANS)) - Math.PI / 2) / RADIANS
}

const CHART_TOP = chartY(CHART_NORTH)
const CHART_BOTTOM = chartY(CHART_SOUTH)
const CHART_WIDTH = CHART_EAST - CHART_WEST
const CHART_HEIGHT = CHART_BOTTOM - CHART_TOP

/** The closest zoom, in pixels to a degree: about half a metre to a pixel, so a 200-metre ship is some 350 pixels long. */
export const MAX_SCALE = 200000

/**
 * The globe is never smaller than this share of the canvas's shorter side, as its radius: zoomed out as far as it
 * goes, it just fills that side (the user, 12 December 2026, of the old 0.42: "probably a little bit far").
 */
const SMALLEST_GLOBE = 0.5

function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value))
}

/** Mercator runs to infinity at the poles, which a point can reach mid-morph as the globe turns to face the view. */
const MERCATOR_LIMIT = 85 * RADIANS

function morphRaw(blend: number): GeoRawProjection {
  return (lambda, phi) => {
    const flat = geoMercatorRaw(lambda, clamp(phi, -MERCATOR_LIMIT, MERCATOR_LIMIT))
    const round = geoOrthographicRaw(lambda, phi)
    return [mix(flat[0], round[0], blend), mix(flat[1], round[1], blend)]
  }
}

/** What decides the outline of everything drawn, apart from its size and place on the canvas. */
interface Shape {
  key: string
  raw: GeoRawProjection
  rotate: [number, number]
  /** The angle from the centre of the projection beyond which nothing is drawn; undefined in Mercator. */
  horizon: number | undefined
}

function shapeOf({ camera, blend }: ChartView): Shape {
  if (blend <= 0) return { key: 'mercator', raw: geoMercatorRaw, rotate: [-MERCATOR_MERIDIAN, 0], horizon: undefined }
  const rotate: [number, number] = [-mix(MERCATOR_MERIDIAN, chartLon(camera.lon), blend), -mix(0, camera.lat, blend)]
  return {
    key: `${blend}|${rotate[0]}|${rotate[1]}`,
    raw: blend >= 1 ? geoOrthographicRaw : morphRaw(blend),
    rotate,
    horizon: mix(179.9, 90, blend),
  }
}

function build(shape: Shape, precision: number): GeoProjection {
  const projection = geoProjection(shape.raw).scale(1).translate([0, 0]).rotate(shape.rotate).precision(precision)
  return shape.horizon === undefined ? projection : projection.clipAngle(shape.horizon)
}

/**
 * A view's projection at a scale of one and no offset, with the key of its outline. Land projected through it can
 * be kept and drawn again at any size and place while the key is the same: for all of Mercator, and for the globe
 * until its centre moves.
 */
export function unitProjection(view: ChartView): { key: string; projection: GeoProjection } {
  const shape = shapeOf(view)
  return { key: shape.key, projection: build(shape, 0) }
}

/**
 * What is needed to work a view backwards from the canvas to the sphere, point by point, as the terrain's shader does
 * (`globeMaths.ts`): the unit projection's scale on the canvas, where the centre of the canvas falls in it, the place
 * it is rotated to face (in chart longitude and latitude, degrees) and its horizon in degrees (undefined in Mercator).
 */
export interface ViewFrame {
  k: number
  centre: [number, number]
  rotateLon: number
  rotateLat: number
  horizon: number | undefined
  blend: number
}

export function viewFrame(view: ChartView): ViewFrame {
  const { camera, blend } = view
  const shape = shapeOf(view)
  // Mercator's scale along the equator is the centre's true scale shrunk by the cosine of its latitude.
  const k = (camera.scale / RADIANS) * mix(Math.cos(camera.lat * RADIANS), 1, clamp(blend, 0, 1))
  const centre = build(shape, 0)([chartLon(camera.lon), camera.lat]) ?? [0, 0]
  return { k, centre, rotateLon: -shape.rotate[0], rotateLat: -shape.rotate[1], horizon: shape.horizon, blend: clamp(blend, 0, 1) }
}

/** How a view's unit projection is sized and placed on the canvas: pixel = unit × k + (x, y). */
export function placement(view: ChartView): { k: number; x: number; y: number } {
  const { k, centre } = viewFrame(view)
  return { k, x: view.size.width / 2 - k * centre[0], y: view.size.height / 2 - k * centre[1] }
}

/** A view's projection onto the canvas, for drawing lines, which it bends along great circles as it goes. */
export function screenProjection(view: ChartView): GeoProjection {
  const { k, x, y } = placement(view)
  return build(shapeOf(view), 0.5).scale(k).translate([x, y])
}

/** Where a position is on the canvas, or undefined when it is over the globe's horizon. */
export function project(view: ChartView, position: Position): { x: number; y: number } | undefined {
  return projector(view)(chartLon(position.lon), position.lat)
}

/**
 * `project` made once for a view, for drawing many points: where a chart longitude and latitude are on the canvas, or
 * undefined over the globe's horizon.
 */
export function projector(view: ChartView): (lon: number, lat: number) => { x: number; y: number } | undefined {
  const shape = shapeOf(view)
  const projection = screenProjection(view)
  const centre: [number, number] = [-shape.rotate[0], -shape.rotate[1]]
  return (lon, lat) => {
    if (shape.horizon !== undefined && geoDistance([lon, lat], centre) / RADIANS > shape.horizon) return undefined
    const point = projection([lon, lat])
    return point ? { x: point[0], y: point[1] } : undefined
  }
}

/** The position under a point on the canvas, or undefined off the globe or in the middle of a morph. */
export function unproject(view: ChartView, x: number, y: number): Position | undefined {
  if (view.blend > 0 && view.blend < 1) return undefined
  if (view.blend >= 1 && Math.hypot(x - view.size.width / 2, y - view.size.height / 2) > placement(view).k) return undefined
  const point = screenProjection(view).invert?.([x, y])
  if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return undefined
  return { lat: point[1], lon: fromChartLon(((point[0] % 360) + 360) % 360) }
}

/** The radius of the globe on the canvas, in pixels. */
export function globeRadius(view: ChartView): number {
  return view.camera.scale / RADIANS
}

/** How far from the centre of the view the canvas reaches on the globe, in degrees of arc: 90 when it shows it all. */
export function visibleArc(view: ChartView): number {
  const reach = Math.hypot(view.size.width, view.size.height) / 2 / globeRadius(view)
  return reach >= 1 ? 90 : Math.asin(reach) / RADIANS
}

/** The box of chart longitude and latitude that holds everything in view, within the chart. */
export function boundsInView(view: ChartView): { west: number; east: number; south: number; north: number } {
  const centreLon = chartLon(view.camera.lon)
  let lonReach = 180
  let latReach = 180
  if (view.blend <= 0) {
    const corner = unproject(view, 0, 0)
    const opposite = unproject(view, view.size.width, view.size.height)
    if (corner && opposite) {
      return {
        west: Math.max(CHART_WEST, chartLon(corner.lon)),
        east: Math.min(CHART_EAST, chartLon(opposite.lon)),
        south: Math.max(CHART_SOUTH, opposite.lat),
        north: Math.min(CHART_NORTH, corner.lat),
      }
    }
  } else {
    // Between the two projections places near the centre lie no more than twice as close together as the camera's scale
    // has them. Taking the whole chart to be in view would rule it at a close zoom's spacing: a million grid lines.
    const reach = Math.hypot(view.size.width, view.size.height) / view.camera.scale
    latReach = view.blend >= 1 ? visibleArc(view) : reach > 30 ? 180 : reach
    const nearestPole = 90 - Math.min(89, Math.abs(view.camera.lat) + latReach)
    lonReach = latReach >= 90 ? 180 : Math.min(180, latReach / Math.max(0.05, Math.sin(nearestPole * RADIANS)))
  }
  return {
    west: Math.max(CHART_WEST, centreLon - lonReach),
    east: Math.min(CHART_EAST, centreLon + lonReach),
    south: Math.max(CHART_SOUTH, view.camera.lat - latReach),
    north: Math.min(CHART_NORTH, view.camera.lat + latReach),
  }
}

/** The scale, in pixels to a degree of longitude, at which the whole chart just fits the canvas in Mercator. */
function fitScale(size: Size): number {
  return Math.min(size.width / CHART_WIDTH, size.height / CHART_HEIGHT)
}

/**
 * How far west and east the globe's centre may go, in chart longitude. East it stops at 79°W, which keeps Balboa
 * (79°34′W) within reach as the centre (the user, 13 December 2026: "I would like to limit how far we can scroll to a
 * bit tighter. In theory we need to allow for the Japanese to be able to go and bomb the shit out of [Balboa]. I think
 * let's introduce a limit: you can't pan past 79 West"); what lies east of it, as far as the chart's edge, is still
 * shown, only never centred. The west limit is the chart's own edge until the user decides it.
 */
export const GLOBE_CENTRE_WEST = CHART_WEST
export const GLOBE_CENTRE_EAST = 360 - 79

/** Keeps a camera within its zoom limits and over the chart, by the rules of the projection it is in. */
export function clampCamera(camera: Camera, size: Size, globe: boolean): Camera {
  if (globe) {
    return {
      lat: clamp(camera.lat, CHART_SOUTH, CHART_NORTH),
      lon: fromChartLon(clamp(chartLon(camera.lon), GLOBE_CENTRE_WEST, GLOBE_CENTRE_EAST)),
      scale: clamp(camera.scale, SMALLEST_GLOBE * Math.min(size.width, size.height) * RADIANS, MAX_SCALE),
    }
  }
  // In Mercator the chart never shows less of itself than the canvas can hold.
  const perLon = clamp(camera.scale * Math.cos(camera.lat * RADIANS), fitScale(size), MAX_SCALE)
  const halfWidth = Math.min(CHART_WIDTH / 2, size.width / perLon / 2)
  const halfHeight = Math.min(CHART_HEIGHT / 2, size.height / perLon / 2)
  const lat = latFromChartY(clamp(chartY(camera.lat), CHART_TOP + halfHeight, CHART_BOTTOM - halfHeight))
  return {
    lat,
    lon: fromChartLon(clamp(chartLon(camera.lon), CHART_WEST + halfWidth, CHART_EAST - halfWidth)),
    scale: perLon / Math.cos(lat * RADIANS),
  }
}

/**
 * The camera shown mid-morph: its zoom and centre ease from what the projection morphed from allows to what the one
 * morphed to does, so it doesn't jump as the morph ends where the two disagree (the flat chart zoomed out further than
 * the globe may be, or centred further east than the globe's centre may go). The blend is the eased one, 0 in
 * Mercator and 1 on the globe.
 */
export function morphCamera(camera: Camera, size: Size, blend: number): Camera {
  const flat = clampCamera(camera, size, false)
  const round = clampCamera(camera, size, true)
  return {
    lat: mix(flat.lat, round.lat, blend),
    lon: fromChartLon(mix(chartLon(flat.lon), chartLon(round.lon), blend)),
    scale: mix(flat.scale, round.scale, blend),
  }
}

/**
 * The chart opens on the waters the war opens in, showing at most this many degrees of longitude across and half the
 * chart's height down: what twice closer than the whole theatre showed before the chart was widened to the Cape of
 * Good Hope and Cape Horn, so it opens as it did.
 */
const OPENING_WIDTH = 95
const OPENING_CENTRE = { lat: 12, lon: 140 }

/** The opening's scale, in pixels to a degree of longitude along the equator. */
function openingScale(size: Size): number {
  return Math.min(size.width / OPENING_WIDTH, (2 * size.height) / CHART_HEIGHT)
}

/**
 * The globe opens on the western and central Pacific (the user, 13 December 2026: "let's do the globe by default"),
 * framed as the user's own view: Manila Bay at the left of what the open forces list leaves clear, Truk near the
 * middle, Pearl Harbor near the right edge, Kure and Sasebo at the top and Darwin at the bottom. Like the flat
 * chart's opening it fits a box to the canvas: at most this many degrees of arc across the part of the canvas the
 * list leaves clear, and at most this many down it, centred on the middle of that part.
 */
const GLOBE_OPENING_ACROSS = 81
const GLOBE_OPENING_DOWN = 48.5
const GLOBE_OPENING_CENTRE = { lat: 10, lon: 159 }

/**
 * The camera the chart opens with: on the globe, the western and central Pacific from Japan to northern Australia
 * and from the Philippines to Hawaii; in Mercator, the western Pacific from Japan to northern Australia. `covered`
 * is how much of the canvas's left edge the open forces list lies over, in pixels; the globe is framed in the rest.
 */
export function initialCamera(size: Size, globe = false, covered = 0): Camera {
  if (!globe) return clampCamera({ ...OPENING_CENTRE, scale: openingScale(size) / Math.cos(OPENING_CENTRE.lat * RADIANS) }, size, false)
  const clear = Math.max(size.width - covered, size.width / 2)
  const camera = clampCamera({ ...GLOBE_OPENING_CENTRE, scale: Math.min(clear / GLOBE_OPENING_ACROSS, size.height / GLOBE_OPENING_DOWN) }, size, true)
  // The box's middle is moved from the canvas's to the clear part's, half the covered width to the right.
  return panBy(camera, size, true, (size.width - clear) / 2, 0)
}

/**
 * How many times closer than its opening zoom a view is, measured along the equator in Mercator and at the centre on
 * the globe, so it doesn't change as the chart is dragged.
 */
export function zoomOverOpening(view: ChartView): number {
  const across = view.camera.scale * mix(Math.cos(view.camera.lat * RADIANS), 1, clamp(view.blend, 0, 1))
  return across / openingScale(view.size)
}

/** A camera after the chart is dragged by a number of pixels. */
export function panBy(camera: Camera, size: Size, globe: boolean, dx: number, dy: number): Camera {
  const cosLat = Math.cos(camera.lat * RADIANS)
  if (globe) {
    return clampCamera({
      lat: camera.lat + dy / camera.scale,
      lon: fromChartLon(chartLon(camera.lon) - dx / (camera.scale * Math.max(0.2, cosLat))),
      scale: camera.scale,
    }, size, true)
  }
  // Mercator keeps its scale along the equator as it slides, so the true scale at the centre changes with latitude.
  const perLon = camera.scale * cosLat
  const lat = latFromChartY(chartY(camera.lat) - dy / perLon)
  return clampCamera({
    lat,
    lon: fromChartLon(chartLon(camera.lon) - dx / perLon),
    scale: perLon / Math.cos(lat * RADIANS),
  }, size, false)
}

/** A camera at the same zoom with a position at a point on the canvas, as near as the chart's limits let it be. */
export function cameraPlacing(camera: Camera, size: Size, globe: boolean, position: Position, x: number, y: number): Camera {
  const kept = (at: Camera): Camera => clampCamera({ ...at, scale: camera.scale }, size, globe)
  let placed = kept({ ...camera, lat: position.lat, lon: position.lon })
  // A few passes: on the globe a drag is not exact, and in Mercator it changes the scale, which is put back.
  for (let pass = 0; pass < 5; pass++) {
    const now = project({ camera: placed, size, blend: globe ? 1 : 0 }, position)
    if (!now) break
    placed = kept(panBy(placed, size, globe, x - now.x, y - now.y))
  }
  return placed
}

/** A camera zoomed by a factor about a point on the canvas, which stays under the pointer where it can. */
export function zoomAbout(camera: Camera, size: Size, globe: boolean, x: number, y: number, factor: number): Camera {
  const blend = globe ? 1 : 0
  const held = unproject({ camera, size, blend }, x, y)
  let zoomed = clampCamera({ ...camera, scale: camera.scale * factor }, size, globe)
  if (!held) return zoomed
  // Sliding the held position back under the pointer is exact in Mercator; the globe takes a second pass.
  for (let pass = 0; pass < 2; pass++) {
    const now = project({ camera: zoomed, size, blend }, held)
    if (!now) break
    zoomed = panBy(zoomed, size, globe, x - now.x, y - now.y)
  }
  return zoomed
}
