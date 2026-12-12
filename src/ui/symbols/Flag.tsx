import { type ReactNode, useId } from 'react'
import type { Navy } from '../../sim/data/schema.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import { type ArtShape, FLAG_ART, FLAG_HEIGHT, FLAG_WIDTH, type FlagName } from './flagArt.ts'

/**
 * The ensign each navy flew in the war. Australia's and New Zealand's ships flew Britain's White Ensign until
 * 1967 and 1968.
 */
export const NAVY_FLAGS: Record<Navy, FlagName> = {
  australia: 'whiteEnsign',
  britain: 'whiteEnsign',
  germany: 'balkenkreuz',
  japan: 'risingSun',
  netherlands: 'netherlands',
  newZealand: 'whiteEnsign',
  unitedStates: 'unitedStates',
}

/** The flag a side stands under: Japan's naval ensign, and for the Allies the flag of the navy that was most of them. */
export const SIDE_FLAGS: Record<Side, FlagName> = {
  allies: 'unitedStates',
  japan: 'risingSun',
}

const FLAG_LABELS: Record<FlagName, string> = {
  balkenkreuz: 'The Balkenkreuz of the German armed forces',
  netherlands: 'The flag of the Netherlands',
  risingSun: 'The Rising Sun ensign of the Imperial Japanese Navy',
  unitedStates: 'The flag of the United States, with 48 stars',
  whiteEnsign: 'The White Ensign',
}

/** A drawing's shapes as SVG; `id` keeps the clip paths of one flag apart from another's. */
function svgOf(shapes: readonly ArtShape[], id: string): ReactNode[] {
  return shapes.map((shape, index) => {
    const paint = { fill: shape.kind === 'clip' ? undefined : shape.fill ?? 'none', ...(shape.kind !== 'clip' && shape.stroke && { stroke: shape.stroke, strokeWidth: shape.strokeWidth ?? 1 }) }
    switch (shape.kind) {
      case 'circle': return <circle key={index} cx={shape.cx} cy={shape.cy} r={shape.r} {...paint} />
      case 'clip': return (
        <g key={index} clipPath={`url(#${id}${index})`}>
          <clipPath id={`${id}${index}`}><rect x={shape.x} y={shape.y} width={shape.width} height={shape.height} /></clipPath>
          {svgOf(shape.shapes, `${id}${index}-`)}
        </g>
      )
      case 'path': return <path key={index} d={shape.d} {...(shape.rotate && { transform: `rotate(${shape.rotate.angle} ${shape.rotate.cx} ${shape.rotate.cy})` })} {...paint} />
      case 'rect': return <rect key={index} x={shape.x} y={shape.y} width={shape.width} height={shape.height} rx={shape.rx} {...paint} />
    }
  })
}

interface FlagProps {
  name: FlagName
  /** Its height in pixels; it is half as wide again. */
  height?: number
  /** Beside words that already say whose it is: it says nothing of its own. */
  decorative?: boolean
}

/** A flag, drawn for the game. */
export function Flag({ name, height = 14, decorative }: FlagProps) {
  const id = useId()
  return (
    <svg className="flag" viewBox={`0 0 ${FLAG_WIDTH} ${FLAG_HEIGHT}`} width={(height * FLAG_WIDTH) / FLAG_HEIGHT} height={height} {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': FLAG_LABELS[name] })}>
      <clipPath id={`${id}f`}><rect width={FLAG_WIDTH} height={FLAG_HEIGHT} /></clipPath>
      <g clipPath={`url(#${id}f)`}>{svgOf(FLAG_ART[name], `${id}c`)}</g>
      <rect x="0.5" y="0.5" width={FLAG_WIDTH - 1} height={FLAG_HEIGHT - 1} fill="none" stroke="rgba(0, 0, 0, 0.45)" />
    </svg>
  )
}
