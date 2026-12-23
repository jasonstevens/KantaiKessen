import { describe, expect, it, vi } from 'vitest'
import type { WeatherChart } from '../../sim/chartView.ts'
import { chartLon } from '../../sim/world/extent.ts'
import { CHART_LAYERS, type ChartLayer, DEFAULT_LAYERS, IN_PANEL, LAYER_SWITCHES, withinTitle } from '../shell/ChartLayers.tsx'
import { type ChartScene, drawChart } from './draw.ts'
import { type LayerName, drawWeatherMarks } from './layerDraw.ts'
import { initialCamera } from './projection.ts'

// The chart's symbols are paths made as it loads, which Node hasn't: a stand-in that draws nothing.
vi.hoisted(() => {
  if (!('Path2D' in globalThis)) Object.assign(globalThis, { Path2D: class {} })
})

/** A canvas context that draws nothing and keeps the words written on it and how many lines were stroked. */
function recordingContext(): { context: CanvasRenderingContext2D; written: string[]; strokes: () => number } {
  const written: string[] = []
  let strokes = 0
  const own: Record<string | symbol, unknown> = {
    canvas: { width: 1440, height: 900 },
    fillText: (text: string) => written.push(text),
    measureText: (text: string) => ({ width: text.length * 6 }),
    stroke: () => strokes++,
  }
  const context = new Proxy(own, {
    get: (target, key) => (key in target ? target[key] : () => undefined),
    set: (target, key, value) => {
      if (!(key in target) || typeof target[key] !== 'function') target[key] = value
      return true
    },
  }) as unknown as CanvasRenderingContext2D
  return { context, written, strokes: () => strokes }
}

const size = { width: 1440, height: 900 }
const view = { camera: initialCamera(size), size, blend: 0 }

/** Weather over the whole chart: a wind of 12 knots everywhere and one wide area of rain. */
function weather(): WeatherChart {
  const cols = 280
  const rows = 131
  const grid = () => new Uint8Array(cols * rows)
  const chart: WeatherChart = { time: 0, west: 15, north: 70, step: 1, cols, rows, cloud: grid(), visibility: grid().fill(255), wet: grid(), windKnots: grid().fill(12), windFrom: grid().fill(45), kind: grid(), storms: [], open: grid(), fronts: [] }
  // Rain round the opening view's middle, far wider than the fewest points an area is named at.
  const centre = { col: Math.round(chartLon(view.camera.lon) - 15), row: Math.round(70 - view.camera.lat) }
  for (let row = centre.row - 4; row <= centre.row + 4; row++) {
    for (let col = centre.col - 4; col <= centre.col + 4; col++) {
      chart.wet[row * cols + col] = 1
      chart.visibility[row * cols + col] = 10
    }
  }
  return chart
}

function marks(show: { labels: boolean; wind: boolean }): { names: LayerName[]; written: string[]; strokes: number } {
  const { context, written, strokes } = recordingContext()
  const names: LayerName[] = []
  drawWeatherMarks(context, view, weather(), { west: 100, east: 160, south: -10, north: 40 }, names, show)
  return { names, written, strokes: strokes() }
}

describe('the switches in "Show on the chart"', () => {
  it('start on, all but the wind', () => {
    expect(DEFAULT_LAYERS).not.toContain('wind')
    expect(DEFAULT_LAYERS).toEqual(CHART_LAYERS.filter(layer => layer !== 'wind'))
    for (const layer of ['parallels', 'weather', 'weatherClear', 'weatherLabels'] as const) expect(DEFAULT_LAYERS).toContain(layer)
  })

  it('list the weather\'s parts after the range rings and the named parallels after the grid', () => {
    const labels = IN_PANEL.map(layer => LAYER_SWITCHES[layer].label)
    expect(labels.indexOf('Weather labels')).toBe(labels.indexOf('Range rings') + 1)
    expect(labels.indexOf('Wind')).toBe(labels.indexOf('Weather labels') + 1)
    expect(labels.indexOf('Clear cloud round the pointer')).toBe(labels.indexOf('Wind') + 1)
    expect(labels.indexOf('Tropics and Equator')).toBe(labels.indexOf('Grid') + 1)
    expect(labels).not.toContain('Weather')
  })

  it('say on hover that the wind, the weather\'s labels and the clearing round the pointer work only with the weather', () => {
    for (const layer of ['weatherClear', 'weatherLabels', 'wind'] as const) expect(withinTitle(layer)).toBe('Shown while the Weather button is on.')
    for (const layer of CHART_LAYERS.filter(each => each !== 'weatherClear' && each !== 'weatherLabels' && each !== 'wind')) expect(withinTitle(layer)).toBeUndefined()
  })
})

describe('the weather\'s marks', () => {
  it('draw the wind\'s arrows and speeds only while "Wind" is on', () => {
    const on = marks({ labels: false, wind: true })
    expect(on.strokes).toBeGreaterThan(0)
    expect(on.written.length).toBeGreaterThan(0)
    expect(on.written.every(text => text === '12')).toBe(true)
    const off = marks({ labels: false, wind: false })
    expect(off.strokes).toBe(0)
    expect(off.written).toEqual([])
  })

  it('name the rain only while "Weather labels" is on', () => {
    expect(marks({ labels: true, wind: false }).names.map(name => name.text)).toEqual(['Rain · visibility 1 nmi'])
    expect(marks({ labels: false, wind: true }).names).toEqual([])
  })
})

describe('the tropics and the equator', () => {
  function written(layers: ReadonlySet<ChartLayer>): string[] {
    const { context, written } = recordingContext()
    const scene: ChartScene = {
      view,
      land: { coarse: undefined, fine: undefined },
      relief: undefined,
      taskForces: [],
      battle: { marks: [], torpedoes: [], effects: [] },
      selectedShipId: undefined,
      night: 0,
      nightSide: false,
      bases: [],
      contacts: [],
      flights: [],
      raids: [],
      flotillas: [],
      marches: [],
      roads: [],
      selectedMarchId: undefined,
      time: 0,
      selectedContactId: undefined,
      side: 'allies',
      selectedId: undefined,
      selectedBaseId: undefined,
      layers,
      searches: [],
      rings: [],
      weather: undefined,
      ruler: undefined,
    }
    drawChart(context, scene, 1)
    return written
  }

  it('are drawn and named only while "Tropics and Equator" is on', () => {
    expect(written(new Set(['parallels']))).toEqual(expect.arrayContaining(['Tropic of Cancer', 'Equator', 'Tropic of Capricorn']))
    expect(written(new Set())).not.toContain('Equator')
  })
})
