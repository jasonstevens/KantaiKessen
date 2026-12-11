import { useEffect, useRef } from 'react'
import type { ShipView } from '../../sim/view.ts'
import { paintOf } from '../chart/paint.ts'
import { spriteOf } from '../chart/ships/sprite.ts'

/** The sun over a ship's picture in a panel: off her starboard quarter and high. */
const SUN = { fromBow: 135, height: 55 }
/** Room round her, in hundredths of her length. */
const MARGIN = 4

interface ShipPictureProps {
  ship: ShipView
  time: number
  /** The picture's width in pixels; its height follows from her beam. */
  width: number
}

/** A ship from above, bow to the right, as the chart draws her: her class's own outline in her navy's paint. */
export function ShipPicture({ ship, time, width }: ShipPictureProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const unit = width / (100 + 2 * MARGIN)
  const beam = (ship.beamM / ship.lengthM) * 100
  const height = Math.round((beam + 4 * MARGIN) * unit)
  useEffect(() => {
    const target = canvas.current
    const context = target?.getContext('2d')
    if (!target || !context) return
    const ratio = window.devicePixelRatio || 1
    target.width = Math.round(width * ratio)
    target.height = Math.round(height * ratio)
    const sprite = spriteOf({ classId: ship.classId, type: ship.type, lengthM: ship.lengthM, beamM: ship.beamM, outline: ship.outline, time }, paintOf(ship.navy, ship.type, time), 100 * unit * ratio, SUN.fromBow, SUN.height)
    const scale = (unit * ratio) / sprite.scale
    context.setTransform(scale, 0, 0, scale, target.width / 2, target.height / 2)
    context.drawImage(sprite.canvas, -sprite.canvas.width / 2, -sprite.canvas.height / 2)
    // Redrawn only when she, her size or the day changes: her paint and fit go by date.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [ship.classId, ship.type, ship.lengthM, ship.beamM, ship.navy, width, height, Math.floor(time / 86_400)])
  return <canvas ref={canvas} className="ship-picture" style={{ width, height }} role="img" aria-label={`${ship.name} from above`} />
}
