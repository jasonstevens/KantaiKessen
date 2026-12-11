import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon } from '../../sim/world/extent.ts'
import { type SpherePicture, layOnSphere } from './globeGl.ts'
import { type ChartView, MERCATOR_MERIDIAN, chartY, latFromChartY, placement, projector, unproject, visibleArc } from './projection.ts'

/**
 * The chart's relief: pictures of the sea floor and of the land, made by `scripts/buildRelief.ts` in the chart's own
 * Mercator. Each is one picture of the whole chart and tiles at finer levels, fetched as the view comes to need them.
 */
export type ReliefLayer = 'land' | 'sea'

interface Level {
  pixelsPerDegree: number
  cols: number
  rows: number
  /** The tiles with any land in them, as "col-row": the only ones the land picture has. */
  land: string[]
  /** The sea's tiles, where a level has only some of them (the finest, made only by land and shallows); undefined for all. */
  sea?: string[]
}

interface Index {
  tile: number
  gutter: number
  base: { pixelsPerDegree: number; width: number; height: number }
  levels: Level[]
}

export interface Relief {
  index: Index
  base: Record<ReliefLayer, HTMLImageElement>
  /** Tiles by "layer/level/col-row": the picture, or undefined while it is on its way. */
  tiles: Map<string, HTMLImageElement | undefined>
  /** Each level's tiles of each layer; undefined where a level has them all. */
  held: Record<ReliefLayer, Set<string> | undefined>[]
  /** Called when a picture has arrived, for the chart to draw again. */
  changed: () => void
  /** A canvas the size of the chart's, for laying the land picture through the shape of the land. */
  scratch: HTMLCanvasElement
}

const RADIANS = Math.PI / 180
/** A finer level is used once the one below would be stretched more than this. */
const STRETCH = 1.3
/** Tiles kept; the least lately asked for go first. */
const TILES_KEPT = 480

const url = (path: string): string => `${import.meta.env.BASE_URL}world/relief/${path}`

function picture(path: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`No picture at ${path}`))
    image.src = url(path)
  })
}

export async function loadRelief(changed: () => void): Promise<Relief> {
  const index = await (await fetch(url('index.json'))).json() as Index
  const [sea, land] = await Promise.all([picture('sea.webp'), picture('land.webp')])
  return { index, base: { land, sea }, tiles: new Map(), held: index.levels.map(level => ({ land: new Set(level.land), sea: level.sea && new Set(level.sea) })), changed, scratch: document.createElement('canvas') }
}

/** A tile's picture if it has come, asking for it if `fetch` and it has not been asked for. */
function tile(relief: Relief, layer: ReliefLayer, level: number, key: string, fetch: boolean): HTMLImageElement | undefined {
  const name = `${layer}/${relief.index.levels[level]?.pixelsPerDegree}/${key}`
  const kept = relief.tiles.get(name)
  if (kept) {
    // Asked for again: moved to the end, the last to be let go.
    relief.tiles.delete(name)
    relief.tiles.set(name, kept)
    return kept
  }
  if (!fetch || relief.tiles.has(name)) return undefined
  relief.tiles.set(name, undefined)
  picture(`${name}.webp`).then(image => {
    relief.tiles.set(name, image)
    for (const oldest of relief.tiles.keys()) {
      if (relief.tiles.size <= TILES_KEPT) break
      if (relief.tiles.get(oldest)) relief.tiles.delete(oldest)
    }
    relief.changed()
  }, () => relief.tiles.delete(name))
  return undefined
}

/**
 * The levels of tiles a view wants, from the pixels it shows to a degree: `wanted` the finest worth drawing, and
 * `whole` the finest up to it that covers the whole chart. Levels below `whole` are drawn only if already held; it and
 * those above it, which cover only land and shallows, are fetched. Undefined where the whole-chart picture is enough.
 */
function levelsFor(index: Index, shown: number): { wanted: number; whole: number } | undefined {
  if (shown <= index.base.pixelsPerDegree * STRETCH) return undefined
  const found = index.levels.findIndex(level => shown <= level.pixelsPerDegree * STRETCH)
  const wanted = found === -1 ? index.levels.length - 1 : found
  let whole = 0
  for (let at = 0; at <= wanted; at++) if (!index.levels[at]?.sea) whole = at
  return { wanted, whole }
}

/**
 * A layer of the relief over a Mercator view: the whole-chart picture, then each level's tiles up to the level the
 * zoom wants, as they come, the finer over the coarser.
 */
function drawMercator(context: CanvasRenderingContext2D, relief: Relief, layer: ReliefLayer, view: ChartView, pixelRatio: number): void {
  const { k, x, y } = placement(view)
  // The view's unit projection is in radians east of its meridian and Mercator radians down from the equator.
  const west = (CHART_WEST - MERCATOR_MERIDIAN) * RADIANS
  const north = chartY(CHART_NORTH) * RADIANS
  context.setTransform(pixelRatio * k, 0, 0, pixelRatio * k, pixelRatio * x, pixelRatio * y)
  // Plain smoothing: a picture is never drawn far from its own size, and the finer kinds are slow.
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'low'
  const { index } = relief
  context.drawImage(relief.base[layer], west, north, (index.base.width / index.base.pixelsPerDegree) * RADIANS, (index.base.height / index.base.pixelsPerDegree) * RADIANS)

  const levels = levelsFor(index, k * RADIANS * pixelRatio)
  if (!levels) return
  const { wanted, whole } = levels
  for (let at = 0; at <= wanted; at++) {
    const level = index.levels[at] as Level
    const side = (index.tile / level.pixelsPerDegree) * RADIANS
    const firstCol = Math.max(0, Math.floor((-x / k - west) / side))
    const lastCol = Math.min(level.cols - 1, Math.floor(((view.size.width - x) / k - west) / side))
    const firstRow = Math.max(0, Math.floor((-y / k - north) / side))
    const lastRow = Math.min(level.rows - 1, Math.floor(((view.size.height - y) / k - north) / side))
    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = firstCol; col <= lastCol; col++) {
        const key = `${col}-${row}`
        const held = relief.held[at]?.[layer]
        if (held && !held.has(key)) continue
        const image = tile(relief, layer, at, key, at >= whole)
        // Without its edge of neighbours' pixels, which are there only for the smoothing to draw on.
        if (image) context.drawImage(image, index.gutter, index.gutter, index.tile, index.tile, west + col * side, north + row * side, side, side)
      }
    }
  }
}

/** Beyond this much of the globe in view, in degrees from its centre, the whole-chart picture is all that is drawn. */
const GLOBE_TILES_WITHIN = 50
/** A tile's box on the canvas is found from this many points along each of its edges, and widened by a little more. */
const EDGE_POINTS = 9
const BOX_MARGIN = 2

/** The whole-chart picture of a layer, as the sphere's shader reads it. */
function basePicture(relief: Relief, layer: ReliefLayer, view: ChartView): SpherePicture {
  const { base } = relief.index
  return {
    source: relief.base[layer],
    version: 'base',
    rect: { west: CHART_WEST, top: chartY(CHART_NORTH), width: base.width / base.pixelsPerDegree, height: base.height / base.pixelsPerDegree },
    chartOnly: true,
    mipmap: true,
    ...(view.blend >= 1 && { box: globeBox(view) }),
  }
}

/** The square round the globe on the canvas, which nothing on it falls outside. */
function globeBox(view: ChartView): NonNullable<SpherePicture['box']> {
  const radius = placement(view).k
  const x = view.size.width / 2
  const y = view.size.height / 2
  return { left: x - radius - BOX_MARGIN, top: y - radius - BOX_MARGIN, right: x + radius + BOX_MARGIN, bottom: y + radius + BOX_MARGIN }
}

/** The box of chart longitude and latitude the sphere shows: on the globe, and mid-morph also as much as Mercator would. */
function sphereBounds(view: ChartView): { west: number; east: number; south: number; north: number } {
  const arc = visibleArc(view)
  const lon0 = chartLon(view.camera.lon)
  // Its reach in latitude, and in longitude widened by how far from the equator it gets.
  const lonReach = arc / Math.max(0.1, Math.cos(Math.min(85, Math.abs(view.camera.lat) + arc) * RADIANS))
  const bounds = { west: lon0 - lonReach, east: lon0 + lonReach, south: view.camera.lat - arc, north: view.camera.lat + arc }
  if (view.blend < 1) {
    const flat = { ...view, blend: 0 }
    for (const [x, y] of [[0, 0], [view.size.width, view.size.height]] as const) {
      const corner = unproject(flat, x, y)
      if (!corner) continue
      bounds.west = Math.min(bounds.west, chartLon(corner.lon))
      bounds.east = Math.max(bounds.east, chartLon(corner.lon))
      bounds.south = Math.min(bounds.south, corner.lat)
      bounds.north = Math.max(bounds.north, corner.lat)
    }
  }
  return { west: Math.max(CHART_WEST, bounds.west), east: Math.min(CHART_EAST, bounds.east), south: Math.max(CHART_SOUTH, bounds.south), north: Math.min(CHART_NORTH, bounds.north) }
}

/**
 * Where a box of chart longitude and Mercator degrees falls on the canvas, from points along its edges: undefined if
 * none of it is in front, the whole canvas if it reaches over the horizon.
 */
function boxOnCanvas(view: ChartView, project: ReturnType<typeof projector>, west: number, top: number, side: number): SpherePicture['box'] | 'none' {
  let left = Infinity
  let right = -Infinity
  let up = Infinity
  let down = -Infinity
  let seen = 0
  let hidden = 0
  for (let at = 0; at < EDGE_POINTS; at++) {
    const along = (at / (EDGE_POINTS - 1)) * side
    for (const [lon, y] of [[west + along, top], [west + along, top + side], [west, top + along], [west + side, top + along]] as const) {
      const point = project(lon, latFromChartY(y))
      if (!point) {
        hidden++
        continue
      }
      seen++
      left = Math.min(left, point.x)
      right = Math.max(right, point.x)
      up = Math.min(up, point.y)
      down = Math.max(down, point.y)
    }
  }
  if (seen === 0) return 'none'
  if (hidden > 0) return undefined
  // Widened for the curve of its edges between the points.
  const margin = BOX_MARGIN + 0.02 * Math.max(right - left, down - up)
  if (right + margin < 0 || down + margin < 0 || left - margin > view.size.width || up - margin > view.size.height) return 'none'
  return { left: left - margin, top: up - margin, right: right + margin, bottom: down + margin }
}

/**
 * A layer of the relief as the sphere shows it: the whole-chart picture, and closer in each level's tiles up to the
 * level the zoom wants, as they come, the finer over the coarser.
 */
function spherePictures(relief: Relief, layer: ReliefLayer, view: ChartView, pixelRatio: number): SpherePicture[] {
  const pictures = [basePicture(relief, layer, view)]
  const { index } = relief
  const levels = levelsFor(index, placement(view).k * RADIANS * pixelRatio)
  if (!levels || visibleArc(view) > GLOBE_TILES_WITHIN) return pictures
  const { west, east, south, north } = sphereBounds(view)
  const top = chartY(CHART_NORTH)
  const project = projector(view)
  for (let at = 0; at <= levels.wanted; at++) {
    const level = index.levels[at] as Level
    const { pixelsPerDegree } = level
    const side = index.tile / pixelsPerDegree
    const firstCol = Math.max(0, Math.floor((west - CHART_WEST) / side))
    const lastCol = Math.min(level.cols - 1, Math.floor((east - CHART_WEST) / side))
    const firstRow = Math.max(0, Math.floor((chartY(north) - top) / side))
    const lastRow = Math.min(level.rows - 1, Math.floor((chartY(south) - top) / side))
    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = firstCol; col <= lastCol; col++) {
        const key = `${col}-${row}`
        const held = relief.held[at]?.[layer]
        if (held && !held.has(key)) continue
        const box = boxOnCanvas(view, project, CHART_WEST + col * side, top + row * side, side)
        if (box === 'none') continue
        const image = tile(relief, layer, at, key, at >= levels.whole)
        if (!image) continue
        pictures.push({
          source: image,
          version: 'tile',
          rect: { west: CHART_WEST + col * side, top: top + row * side, width: side, height: side },
          // Without its edge of neighbours' pixels, which are there only for the smoothing to draw on.
          inner: { x: index.gutter, y: index.gutter, width: index.tile, height: index.tile },
          chartOnly: false,
          mipmap: false,
          ...(box && { box }),
        })
      }
    }
  }
  return pictures
}

/** A layer of the relief over the view; the transform is left for the caller to set again. */
export function drawRelief(context: CanvasRenderingContext2D, relief: Relief, layer: ReliefLayer, view: ChartView, pixelRatio: number): void {
  if (view.blend <= 0) drawMercator(context, relief, layer, view, pixelRatio)
  else layOnSphere(context, view, spherePictures(relief, layer, view, pixelRatio))
}
