import { FunctionIcon, type FunctionIconName } from '../symbols/FunctionIcon.tsx'

/** The chart's layers that can be switched off. One per line, in name order. */
export const CHART_LAYERS = [
  'smallCraft',
] as const
export type ChartLayer = (typeof CHART_LAYERS)[number]

const LAYER_LABELS: Record<ChartLayer, string> = {
  smallCraft: 'Small craft',
}

const LAYER_ICONS: Record<ChartLayer, FunctionIconName> = {
  smallCraft: 'smallCraft',
}

interface ChartLayersProps {
  shown: ReadonlySet<ChartLayer>
  onShow: (layer: ChartLayer, on: boolean) => void
}

/** Which of the chart's layers are drawn: a button each, pressed while its layer shows. */
export function ChartLayers({ shown, onShow }: ChartLayersProps) {
  return (
    <div className="chart-layers" role="group" aria-label="Layers">
      {CHART_LAYERS.map(layer => (
        <button key={layer} type="button" title={LAYER_LABELS[layer]} aria-label={LAYER_LABELS[layer]} aria-pressed={shown.has(layer)} onClick={() => onShow(layer, !shown.has(layer))}>
          <FunctionIcon name={LAYER_ICONS[layer]} height={12} />
        </button>
      ))}
    </div>
  )
}
