import { useEffect, useRef, useState } from 'react'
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
  'grid',
  'rings',
  'searches',
  'smallCraft',
  'weather',
] as const
export type ChartLayer = (typeof CHART_LAYERS)[number]

/**
 * Each layer's name, and its switch's place in "Show on the chart", in tens. Weather has a button of its own beside
 * the chart's other buttons instead, and no switch.
 */
export const LAYER_SWITCHES: Record<ChartLayer, { label: string; place?: number }> = {
  bases: { label: 'Bases', place: 10 },
  contacts: { label: 'Contacts', place: 40 },
  flights: { label: 'Flights and raids', place: 50 },
  forces: { label: 'Your forces and routes', place: 20 },
  grid: { label: 'Grid', place: 90 },
  rings: { label: 'Range rings', place: 70 },
  searches: { label: 'Search sectors', place: 60 },
  smallCraft: { label: 'Small craft', place: 30 },
  weather: { label: 'Weather' },
}

const IN_PANEL = CHART_LAYERS.filter(layer => LAYER_SWITCHES[layer].place !== undefined).toSorted((a, b) => (LAYER_SWITCHES[a].place as number) - (LAYER_SWITCHES[b].place as number))

interface ChartLayersProps {
  shown: ReadonlySet<ChartLayer>
  onShow: (layer: ChartLayer, on: boolean) => void
  /** Whether a drag on the chart measures instead of moving it. */
  measuring: boolean
  onMeasuring: (on: boolean) => void
}

/**
 * The chart's buttons beside its projections: "Small craft", "Weather", "Layers", which opens a switch for each other
 * layer, and "Ruler". The two layers' buttons look pressed while their layer is shown. The panel lies over the chart, so opening it moves nothing; it closes on Escape or a click outside it.
 */
export function ChartLayers({ shown, onShow, measuring, onMeasuring }: ChartLayersProps) {
  const [open, setOpen] = useState(false)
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
      <div className="layers-menu" ref={menu}>
        <button type="button" {...tip('Layers', { line: 'Choose what the chart shows.', page: 'chart' })} aria-label="Layers" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
          <FunctionIcon name="layers" height={20} />
        </button>
        {open && (
          <div className="layers-panel" role="dialog" aria-label="Show on the chart">
            <h2>Show on the chart</h2>
            {IN_PANEL.map(layer => (
              <Switch
                key={layer}
                className="layer-switch"
                label={LAYER_SWITCHES[layer].label}
                mark={<span className="switch-track" aria-hidden><span className="switch-knob" /></span>}
                on={shown.has(layer)}
                onChange={on => onShow(layer, on)}
              />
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
