import { Fragment, useEffect, useRef, useState } from 'react'
import { FunctionIcon } from '../symbols/FunctionIcon.tsx'
import { Switch } from '../symbols/Switch.tsx'
import { GAME_KEYS, isKey } from '../help/keys.ts'
import { tip } from '../help/tip.ts'

/**
 * The chart's layers that can be switched off. One per line, in name order. Day and night is not among them: it is
 * always drawn (`doc/interface.md`).
 */
export const CHART_LAYERS = [
  'bases',
  'contacts',
  'flights',
  'forces',
  'fuelRange',
  'grid',
  'landRoutes',
  'parallels',
  'rings',
  'searches',
  'smallCraft',
  'weather',
  'weatherClear',
  'weatherLabels',
  'wind',
] as const
export type ChartLayer = (typeof CHART_LAYERS)[number]

/** The layers shown on a chart as it first opens: all but the wind (the user's call, 12 December 2026). */
export const DEFAULT_LAYERS: readonly ChartLayer[] = CHART_LAYERS.filter(layer => layer !== 'wind')

/**
 * Each layer's name, and its switch's place in "Show on the chart", in tens. Weather has a button of its own beside
 * the chart's other buttons instead, and no switch. A layer that is part of another (`within`) is drawn only while
 * that one is shown too; its switch stays where it is and says so on hover.
 */
export const LAYER_SWITCHES: Record<ChartLayer, { label: string; place?: number; within?: ChartLayer }> = {
  bases: { label: 'Bases', place: 10 },
  contacts: { label: 'Contacts', place: 40 },
  flights: { label: 'Flights and raids', place: 50 },
  forces: { label: 'Your forces and routes', place: 20 },
  fuelRange: { label: 'Fuel range', place: 65 },
  grid: { label: 'Grid', place: 100 },
  landRoutes: { label: 'Land routes', place: 35 },
  parallels: { label: 'Tropics and Equator', place: 110 },
  rings: { label: 'Range rings', place: 70 },
  searches: { label: 'Search sectors', place: 60 },
  smallCraft: { label: 'Small craft', place: 30 },
  weather: { label: 'Weather' },
  weatherClear: { label: 'Clear cloud round the pointer', place: 95, within: 'weather' },
  weatherLabels: { label: 'Weather labels', place: 80, within: 'weather' },
  wind: { label: 'Wind', place: 90, within: 'weather' },
}

/**
 * How far round the pointer the cloud may be cleared, in CSS pixels: the steps of the slider under its switch (the
 * user, 13 December 2026: "We need a slider for size"; then "Maybe make it a stepped slider as well rather than free.
 * Give it four or five steps", the largest brought down from 320, where the chart was slow).
 */
export const CLEAR_SIZES: readonly number[] = [80, 120, 160, 200, 240]
/** The step the slider starts on. */
export const CLEAR_SIZE_START = 160

/** The switches in "Show on the chart", in their order. */
export const IN_PANEL: readonly ChartLayer[] = CHART_LAYERS.filter(layer => LAYER_SWITCHES[layer].place !== undefined).toSorted((a, b) => (LAYER_SWITCHES[a].place as number) - (LAYER_SWITCHES[b].place as number))

/** What a switch for a layer within another says on hover: "Shown while the Weather button is on." */
export function withinTitle(layer: ChartLayer): string | undefined {
  const { within } = LAYER_SWITCHES[layer]
  return within === undefined ? undefined : `Shown while the ${LAYER_SWITCHES[within].label} button is on.`
}

interface ChartLayersProps {
  shown: ReadonlySet<ChartLayer>
  onShow: (layer: ChartLayer, on: boolean) => void
  /** Whether a drag on the chart measures instead of moving it. */
  measuring: boolean
  onMeasuring: (on: boolean) => void
  /** How far round the pointer the cloud is cleared, in CSS pixels. */
  clearRadius: number
  onClearRadius: (radius: number) => void
}

/**
 * The chart's buttons beside its projections: "Small craft", "Weather", "Layers", which opens a switch for each other
 * layer, and "Ruler". The two layers' buttons look pressed while their layer is shown. The panel lies over the chart, so opening it moves nothing; it closes on Escape or a click outside it.
 */
export function ChartLayers({ shown, onShow, measuring, onMeasuring, clearRadius, onClearRadius }: ChartLayersProps) {
  const [open, setOpen] = useState(false)
  /** Why the clearing's size can't be set, while it can't. */
  const sizeWhy = !shown.has('weather') ? 'Shown while the Weather button is on.' : !shown.has('weatherClear') ? 'Switch on "Clear cloud round the pointer" first.' : undefined
  const menu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open && !measuring) return
    const onKey = (event: KeyboardEvent) => {
      if (!isKey('close', event)) return
      // The panel first, then the ruler.
      if (open) setOpen(false)
      else onMeasuring(false)
    }
    const onPointer = (event: PointerEvent) => {
      if (open && menu.current && !menu.current.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [open, measuring, onMeasuring])

  return (
    <div className="chart-layers" role="group" aria-label="Layers">
      <button type="button" {...tip('Small craft', { line: "Your flotillas of small craft, and the enemy's you have sighted.", page: 'chart' })} aria-label="Small craft" aria-pressed={shown.has('smallCraft')} onClick={() => onShow('smallCraft', !shown.has('smallCraft'))}>
        <FunctionIcon name="smallCraft" height={14} />
      </button>
      <button type="button" {...tip('Weather', { line: 'Cloud and rain, which cut how far your ships and aircraft see.', page: 'chart' })} data-guide="layer-weather" aria-label="Weather" aria-pressed={shown.has('weather')} onClick={() => onShow('weather', !shown.has('weather'))}>
        <FunctionIcon name="weather" height={20} />
      </button>
      {/* The clearing round the pointer, beside the weather it clears: the same setting as its switch in the panel, and
          dimmed in its place while the weather is off (the user, 13 December 2026: "we should have a toggle for the
          map weather-hider capability. It should be with the weather toggle"). */}
      <button type="button" {...tip('Clear cloud round the pointer', { line: 'Fades the cloud round the pointer, to see what is under it. Its size is in Layers.', page: 'chart', ...(!shown.has('weather') && { why: 'Shown while the Weather button is on.' }) })} aria-label="Clear cloud round the pointer" aria-pressed={shown.has('weatherClear')} disabled={!shown.has('weather')} onClick={() => onShow('weatherClear', !shown.has('weatherClear'))}>
        <FunctionIcon name="weatherClear" height={20} />
      </button>
      <div className="layers-menu" ref={menu}>
        <button type="button" {...tip('Layers', { line: 'Choose what the chart shows.', page: 'chart' })} aria-label="Layers" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
          <FunctionIcon name="layers" height={20} />
        </button>
        {open && (
          <div className="layers-panel" role="dialog" aria-label="Show on the chart">
            <h2>Show on the chart</h2>
            {IN_PANEL.map(layer => (
              <Fragment key={layer}>
                <Switch
                  className="layer-switch"
                  label={LAYER_SWITCHES[layer].label}
                  title={withinTitle(layer)}
                  page="chart"
                  mark={<span className="switch-track" aria-hidden><span className="switch-knob" /></span>}
                  on={shown.has(layer)}
                  onChange={on => onShow(layer, on)}
                />
                {/* Its size, under it: always there, and dimmed while there is no clearing for it to size. */}
                {layer === 'weatherClear' && (
                  <label className="layer-slider">
                    <span>Size</span>
                    <input type="range" min={0} max={CLEAR_SIZES.length - 1} step={1} value={Math.max(0, CLEAR_SIZES.indexOf(clearRadius))} aria-valuetext={`${clearRadius} pixels`} disabled={sizeWhy !== undefined} {...tip('Size of the clearing', { line: 'How far round the pointer the cloud is cleared.', page: 'chart', ...(sizeWhy && { why: sizeWhy }) })} aria-label="Size of the clearing" onChange={event => onClearRadius(CLEAR_SIZES[Number(event.target.value)] ?? CLEAR_SIZE_START)} />
                  </label>
                )}
              </Fragment>
            ))}
          </div>
        )}
      </div>
      <button type="button" {...tip('Ruler', { line: 'Drag on the chart to measure a distance and bearing.', page: 'chart', keys: `${GAME_KEYS.close.shown} to stop` })} aria-label="Ruler" aria-pressed={measuring} onClick={() => onMeasuring(!measuring)}>
        <FunctionIcon name="ruler" height={20} />
      </button>
    </div>
  )
}
