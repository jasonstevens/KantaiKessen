import type { ShipType } from '../../sim/data/schema.ts'
import { SHIP_TYPE_LABELS } from '../labels.ts'
import { SILHOUETTES } from './shipSilhouettes.ts'

interface ShipTypeSymbolProps {
  type: ShipType
  /** Pixels to a unit of the silhouettes' drawing space: every type is to one scale, so a cruiser is smaller than a battleship. */
  scale?: number
  /** Named for screen readers where the symbol stands alone; left out where the type is written beside it. */
  labelled?: boolean
}

/** A ship type's silhouette: the profile of a real ship of that type (`shipSilhouettes.ts`). */
export function ShipTypeSymbol({ type, scale = 0.75, labelled = false }: ShipTypeSymbolProps) {
  const { path, width, height, ship } = SILHOUETTES[type]
  return (
    <svg
      className="ship-symbol"
      viewBox={`0 0 ${width} ${height}`}
      width={width * scale}
      height={height * scale}
      role={labelled ? 'img' : undefined}
      aria-label={labelled ? SHIP_TYPE_LABELS[type].one : undefined}
      aria-hidden={labelled ? undefined : true}
    >
      <title>{`${SHIP_TYPE_LABELS[type].one}: ${ship}`}</title>
      <path d={path} fill="currentColor" />
    </svg>
  )
}
