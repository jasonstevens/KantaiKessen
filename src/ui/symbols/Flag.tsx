import { useId } from 'react'
import type { Navy } from '../../sim/data/schema.ts'
import type { Side } from '../../sim/unit/taskForce.ts'

/** The flags there are: each navy flies one, and each side stands under one. */
export type FlagName = 'netherlands' | 'risingSun' | 'unitedStates' | 'whiteEnsign'

/**
 * The ensign each navy flew in the war. Australia's and New Zealand's ships flew Britain's White Ensign until
 * 1967 and 1968.
 */
export const NAVY_FLAGS: Record<Navy, FlagName> = {
  australia: 'whiteEnsign',
  britain: 'whiteEnsign',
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
  netherlands: 'The flag of the Netherlands',
  risingSun: 'The Rising Sun ensign of the Imperial Japanese Navy',
  unitedStates: 'The flag of the United States, with 48 stars',
  whiteEnsign: 'The White Ensign',
}

/** Every flag is drawn 60 by 40, so flags in a list line up whatever their own proportions were. */
const WIDTH = 60
const HEIGHT = 40
const RED = '#b5202f'
const WHITE = '#f3f1ea'

/** The ensign's sun, a half of the hoist across and set towards it, and its sixteen rays, each as wide as the gap beside it. */
const SUN = { x: 25, y: 20, radius: 10 }
const RAYS = Array.from({ length: 16 }, (_, ray) => {
  const at = (degrees: number): string => {
    const angle = (degrees * Math.PI) / 180
    return `${(SUN.x + 90 * Math.cos(angle)).toFixed(2)} ${(SUN.y + 90 * Math.sin(angle)).toFixed(2)}`
  }
  return `M${SUN.x} ${SUN.y}L${at(ray * 22.5 - 5.625)}L${at(ray * 22.5 + 5.625)}Z`
}).join('')

/** The canton of the 48-star flag: seven stripes deep and two fifths of the fly, its stars in six rows of eight. */
const STRIPE = HEIGHT / 13
const CANTON = { width: 24, height: STRIPE * 7 }
const STAR = (x: number, y: number, radius: number): string =>
  Array.from({ length: 10 }, (_, point) => {
    const angle = (point * 36 - 90) * (Math.PI / 180)
    const reach = point % 2 === 0 ? radius : radius * 0.4
    return `${point === 0 ? 'M' : 'L'}${(x + reach * Math.cos(angle)).toFixed(2)} ${(y + reach * Math.sin(angle)).toFixed(2)}`
  }).join('') + 'Z'
const STARS = Array.from({ length: 48 }, (_, star) => STAR(((star % 8) + 0.5) * (CANTON.width / 8), (Math.floor(star / 8) + 0.5) * (CANTON.height / 6), 1.25)).join('')

/** The Union Flag as the White Ensign's canton, in a box of its own. */
const UNION = { width: 28, height: 18 }

function drawn(name: FlagName, clip: string) {
  switch (name) {
    case 'netherlands': return (
      <>
        <rect width={WIDTH} height={HEIGHT} fill={WHITE} />
        <rect width={WIDTH} height={HEIGHT / 3} fill="#ae1c28" />
        <rect y={(HEIGHT * 2) / 3} width={WIDTH} height={HEIGHT / 3} fill="#21468b" />
      </>
    )
    case 'risingSun': return (
      <>
        <rect width={WIDTH} height={HEIGHT} fill={WHITE} />
        <path d={RAYS} fill={RED} />
        <circle cx={SUN.x} cy={SUN.y} r={SUN.radius} fill={RED} />
      </>
    )
    case 'unitedStates': return (
      <>
        <rect width={WIDTH} height={HEIGHT} fill={WHITE} />
        {Array.from({ length: 7 }, (_, stripe) => <rect key={stripe} y={stripe * 2 * STRIPE} width={WIDTH} height={STRIPE} fill={RED} />)}
        <rect width={CANTON.width} height={CANTON.height} fill="#2a3560" />
        <path d={STARS} fill={WHITE} />
      </>
    )
    case 'whiteEnsign': return (
      <>
        <rect width={WIDTH} height={HEIGHT} fill={WHITE} />
        <g clipPath={`url(#${clip})`}>
          <rect width={UNION.width} height={UNION.height} fill="#1f2d5c" />
          <path d={`M0 0L${UNION.width} ${UNION.height}M${UNION.width} 0L0 ${UNION.height}`} stroke={WHITE} strokeWidth="3.6" />
          <path d={`M0 0L${UNION.width} ${UNION.height}M${UNION.width} 0L0 ${UNION.height}`} stroke={RED} strokeWidth="1.2" />
          <path d={`M${UNION.width / 2} 0V${UNION.height}M0 ${UNION.height / 2}H${UNION.width}`} stroke={WHITE} strokeWidth="6" />
          <path d={`M${UNION.width / 2} 0V${UNION.height}M0 ${UNION.height / 2}H${UNION.width}`} stroke={RED} strokeWidth="3.6" />
        </g>
        <path d={`M${WIDTH / 2 - 2.2} 0h4.4V${HEIGHT}h-4.4ZM0 ${HEIGHT / 2 - 2.2}H${WIDTH}v4.4H0Z`} fill={RED} />
      </>
    )
  }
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
    <svg className="flag" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={(height * WIDTH) / HEIGHT} height={height} {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': FLAG_LABELS[name] })}>
      <clipPath id={`${id}u`}><rect width={UNION.width} height={UNION.height} /></clipPath>
      <clipPath id={`${id}f`}><rect width={WIDTH} height={HEIGHT} /></clipPath>
      <g clipPath={`url(#${id}f)`}>{drawn(name, `${id}u`)}</g>
      <rect x="0.5" y="0.5" width={WIDTH - 1} height={HEIGHT - 1} fill="none" stroke="rgba(0, 0, 0, 0.45)" />
    </svg>
  )
}
