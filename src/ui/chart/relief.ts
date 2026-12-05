import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, chartLon } from '../../sim/world/extent.ts'
import { type ChartView, MERCATOR_MERIDIAN, chartY, placement, visibleArc } from './projection.ts'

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
  /** Called when a picture has arrived or been made, for the chart to draw again. */
  changed: () => void
  globe: Globe | undefined
  /** A canvas the size of the chart's, for laying the land picture through the shape of the land. */
  scratch: HTMLCanvasElement
}

const RADIANS = Math.PI / 180
/** A finer level is used once the one below would be stretched more than this. */
const STRETCH = 1.3
/** Tiles kept; the least lately asked for go first. */
const TILES_KEPT = 480
/** On the globe the pictures are worked out a block of this many pixels at a time while it turns, then every pixel. */
const GLOBE_MOVING = 4
const GLOBE_SETTLED_MS = 350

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
  return { index, base: { land, sea }, tiles: new Map(), held: index.levels.map(level => ({ land: new Set(level.land), sea: level.sea && new Set(level.sea) })), changed, globe: undefined, scratch: document.createElement('canvas') }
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

interface Globe {
  key: string
  block: number
  pictures: Record<ReliefLayer, HTMLCanvasElement>
  texture: Record<ReliefLayer, Uint32Array> | undefined
  timer: ReturnType<typeof setTimeout> | undefined
}

function textureOf(image: HTMLImageElement): Uint32Array {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  context.drawImage(image, 0, 0)
  return new Uint32Array(context.getImageData(0, 0, canvas.width, canvas.height).data.buffer)
}

/**
 * Both whole-chart pictures as the globe shows them: for each block of pixels on the globe's face, the place it
 * looks at and that place's pixel in each picture. Outside the chart it is left clear.
 */
function wrap(relief: Relief, globe: Globe, view: ChartView, block: number): void {
  const texture = globe.texture ??= { land: textureOf(relief.base.land), sea: textureOf(relief.base.sea) }
  const { base } = relief.index
  const width = Math.ceil(view.size.width / block)
  const height = Math.ceil(view.size.height / block)
  const radius = placement(view).k
  const lat0 = view.camera.lat * RADIANS
  const lon0 = chartLon(view.camera.lon)
  const sin0 = Math.sin(lat0)
  const cos0 = Math.cos(lat0)
  const top = -chartY(CHART_NORTH)
  const sinSouth = Math.sin(CHART_SOUTH * RADIANS)
  const sinNorth = Math.sin(CHART_NORTH * RADIANS)
  const pixels: Record<ReliefLayer, ImageData> = { land: new ImageData(width, height), sea: new ImageData(width, height) }
  const out: Record<ReliefLayer, Uint32Array> = { land: new Uint32Array(pixels.land.data.buffer), sea: new Uint32Array(pixels.sea.data.buffer) }
  for (let row = 0; row < height; row++) {
    const v = -((row + 0.5) * block - view.size.height / 2) / radius
    for (let col = 0; col < width; col++) {
      const u = ((col + 0.5) * block - view.size.width / 2) / radius
      const flat = u * u + v * v
      if (flat >= 1) continue
      const w = Math.sqrt(1 - flat)
      const sinLat = v * cos0 + w * sin0
      if (sinLat <= sinSouth || sinLat >= sinNorth) continue
      let lon = lon0 + Math.atan2(u, w * cos0 - v * sin0) / RADIANS
      if (lon < CHART_WEST) lon += 360
      else if (lon >= CHART_WEST + 360) lon -= 360
      if (lon >= CHART_EAST) continue
      const x = Math.min(base.width - 1, Math.floor((lon - CHART_WEST) * base.pixelsPerDegree))
      // Mercator's ordinate from the sine of the latitude, in degrees.
      const y = Math.min(base.height - 1, Math.max(0, Math.floor((top - (0.5 * Math.log((1 + sinLat) / (1 - sinLat))) / RADIANS) * base.pixelsPerDegree)))
      const from = y * base.width + x
      const to = row * width + col
      out.land[to] = texture.land[from] as number
      out.sea[to] = texture.sea[from] as number
    }
  }
  for (const layer of ['land', 'sea'] as const) {
    const canvas = globe.pictures[layer]
    // Sized only when it changes: setting a canvas's size makes it anew.
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    ;(canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D).putImageData(pixels[layer], 0, 0)
  }
  globe.block = block
}

function drawGlobe(context: CanvasRenderingContext2D, relief: Relief, layer: ReliefLayer, view: ChartView, pixelRatio: number): void {
  const globe = relief.globe ??= { key: '', block: 0, pictures: { land: document.createElement('canvas'), sea: document.createElement('canvas') }, texture: undefined, timer: undefined }
  const key = `${view.camera.lon}|${view.camera.lat}|${view.camera.scale}|${view.size.width}|${view.size.height}`
  if (globe.key !== key) {
    // Roughly while the globe turns, and every pixel once it has been still a moment.
    globe.key = key
    wrap(relief, globe, view, GLOBE_MOVING)
    clearTimeout(globe.timer)
    globe.timer = setTimeout(() => {
      if (globe.key !== key) return
      wrap(relief, globe, view, 1)
      relief.changed()
    }, GLOBE_SETTLED_MS)
  }
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'low'
  const picture = globe.pictures[layer]
  context.drawImage(picture, 0, 0, picture.width * globe.block, picture.height * globe.block)
  drawGlobeTiles(context, relief, layer, view, pixelRatio)
}

/** Each tile is laid on the globe in this many pieces a side, each piece flat: small enough that the globe's curve within one is under a pixel. */
const GLOBE_PIECES = 4
/** Beyond this much of the globe in view, in degrees from its centre, the whole-chart picture is all that is drawn. */
const GLOBE_TILES_WITHIN = 50

/**
 * The finer tiles over a globe zoomed in, where the whole-chart picture is too coarse. A tile is in Mercator and the
 * globe is not, so each is cut into pieces and every piece laid where its corners fall.
 */
function drawGlobeTiles(context: CanvasRenderingContext2D, relief: Relief, layer: ReliefLayer, view: ChartView, pixelRatio: number): void {
  const { index } = relief
  const radius = placement(view).k
  const levels = levelsFor(index, radius * RADIANS * pixelRatio)
  const arc = visibleArc(view)
  if (!levels || arc > GLOBE_TILES_WITHIN) return
  const lat0 = view.camera.lat * RADIANS
  const lon0 = chartLon(view.camera.lon)
  const sin0 = Math.sin(lat0)
  const cos0 = Math.cos(lat0)
  const top = -chartY(CHART_NORTH)
  /** Where a place in a level's own pixels falls on the canvas, or undefined over the horizon. */
  const place = (pixelsPerDegree: number, px: number, py: number): [number, number] | undefined => {
    const lat = 2 * Math.atan(Math.exp((top - py / pixelsPerDegree) * RADIANS)) - Math.PI / 2
    const along = (CHART_WEST + px / pixelsPerDegree - lon0) * RADIANS
    const cosLat = Math.cos(lat)
    const sinLat = Math.sin(lat)
    if (sin0 * sinLat + cos0 * cosLat * Math.cos(along) <= 0) return undefined
    return [view.size.width / 2 + radius * cosLat * Math.sin(along), view.size.height / 2 - radius * (cos0 * sinLat - sin0 * cosLat * Math.cos(along))]
  }
  // The view's bounds: its reach in latitude, and in longitude widened by how far from the equator it gets.
  const lonReach = arc / Math.max(0.1, Math.cos(Math.min(85, Math.abs(view.camera.lat) + arc) * RADIANS))
  const north = Math.min(CHART_NORTH, view.camera.lat + arc)
  const south = Math.max(CHART_SOUTH, view.camera.lat - arc)
  const west = Math.max(CHART_WEST, lon0 - lonReach)
  const east = Math.min(CHART_EAST, lon0 + lonReach)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'low'
  for (let at = 0; at <= levels.wanted; at++) {
    const level = index.levels[at] as Level
    const { pixelsPerDegree } = level
    const firstCol = Math.max(0, Math.floor(((west - CHART_WEST) * pixelsPerDegree) / index.tile))
    const lastCol = Math.min(level.cols - 1, Math.floor(((east - CHART_WEST) * pixelsPerDegree) / index.tile))
    const firstRow = Math.max(0, Math.floor(((top + chartY(north)) * pixelsPerDegree) / index.tile))
    const lastRow = Math.min(level.rows - 1, Math.floor(((top + chartY(south)) * pixelsPerDegree) / index.tile))
    const piece = index.tile / GLOBE_PIECES
    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = firstCol; col <= lastCol; col++) {
        const key = `${col}-${row}`
        const held = relief.held[at]?.[layer]
        if (held && !held.has(key)) continue
        const image = tile(relief, layer, at, key, at >= levels.whole)
        if (!image) continue
        for (let down = 0; down < GLOBE_PIECES; down++) {
          for (let across = 0; across < GLOBE_PIECES; across++) {
            const x = col * index.tile + across * piece
            const y = row * index.tile + down * piece
            const corner = place(pixelsPerDegree, x, y)
            const right = place(pixelsPerDegree, x + piece, y)
            const below = place(pixelsPerDegree, x, y + piece)
            if (!corner || !right || !below) continue
            // The piece as a unit square, sheared to its three corners; half a pixel more of the tile all round, so
            // pieces overlap by a hair and show no seam.
            context.setTransform(
              pixelRatio * (right[0] - corner[0]), pixelRatio * (right[1] - corner[1]),
              pixelRatio * (below[0] - corner[0]), pixelRatio * (below[1] - corner[1]),
              pixelRatio * corner[0], pixelRatio * corner[1],
            )
            const edge = 0.5 / piece
            context.drawImage(image, index.gutter + across * piece - 0.5, index.gutter + down * piece - 0.5, piece + 1, piece + 1, -edge, -edge, 1 + edge * 2, 1 + edge * 2)
          }
        }
      }
    }
  }
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
}

/** Whether the relief can be drawn over this view: not while it morphs between Mercator and the globe. */
export function reliefShows(view: ChartView): boolean {
  return view.blend <= 0 || view.blend >= 1
}

/** A layer of the relief over the view; the transform is left for the caller to set again. */
export function drawRelief(context: CanvasRenderingContext2D, relief: Relief, layer: ReliefLayer, view: ChartView, pixelRatio: number): void {
  if (view.blend <= 0) drawMercator(context, relief, layer, view, pixelRatio)
  else if (view.blend >= 1) drawGlobe(context, relief, layer, view, pixelRatio)
}
