/** The chart's layers that can be switched off. One per line, in name order. */
export const CHART_LAYERS = [
  'dayAndNight',
  'smallCraft',
] as const
export type ChartLayer = (typeof CHART_LAYERS)[number]

const LAYER_LABELS: Record<ChartLayer, string> = {
  dayAndNight: 'Day and night',
  smallCraft: 'Small craft',
}

interface ChartLayersProps {
  shown: ReadonlySet<ChartLayer>
  onShow: (layer: ChartLayer, on: boolean) => void
}

/** Which of the chart's layers are drawn. */
export function ChartLayers({ shown, onShow }: ChartLayersProps) {
  return (
    <fieldset className="chart-layers">
      <legend>Layers</legend>
      {CHART_LAYERS.map(layer => (
        <label className="check" key={layer}>
          <input type="checkbox" checked={shown.has(layer)} onChange={event => onShow(layer, event.target.checked)} />
          <span>{LAYER_LABELS[layer]}</span>
        </label>
      ))}
    </fieldset>
  )
}
