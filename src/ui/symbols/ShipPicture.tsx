import { useEffect, useRef } from 'react'
import type { ShipView } from '../../sim/view.ts'
import { paintOf } from '../chart/paint.ts'
import { spriteOf } from '../chart/ships/sprite.ts'

/** The sun over a ship's picture in a panel: off her starboard quarter and high. */
const SUN = { fromBow: 135, height: 55 }

interface ShipPictureProps {
  ship: ShipView
  time: number
  /** The picture's width in pixels; its height follows from her beam. */
  width: number
  /** A carrier with her deck clear, for aircraft to be drawn on it where they really are. */
  bare?: boolean
}

/** Room round her in a picture so many pixels wide, in hundredths of her length, and the pixels to one of them. */
export const PICTURE_MARGIN = 4
export const pictureUnit = (width: number): number => width / (100 + 2 * PICTURE_MARGIN)
/** How tall her picture is at a width. */
export function pictureHeight(ship: ShipView, width: number): number {
  return Math.round(((ship.beamM / ship.lengthM) * 100 + 4 * PICTURE_MARGIN) * pictureUnit(width))
}

/** A ship from above, bow to the right, as the chart draws her: her class's own outline in her navy's paint. */
export function ShipPicture({ ship, time, width, bare }: ShipPictureProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const unit = pictureUnit(width)
  const height = pictureHeight(ship, width)
  useEffect(() => {
    const target = canvas.current
    const context = target?.getContext('2d')
    if (!target || !context) return
    const ratio = window.devicePixelRatio || 1
    target.width = Math.round(width * ratio)
    target.height = Math.round(height * ratio)
    const sprite = spriteOf({ classId: ship.classId, type: ship.type, lengthM: ship.lengthM, beamM: ship.beamM, outline: ship.outline, time, ...(bare && { aircraft: { aft: 0, forward: 0 } }) }, paintOf(ship.navy, ship.type, time), 100 * unit * ratio, SUN.fromBow, SUN.height)
    const scale = (unit * ratio) / sprite.scale
    context.setTransform(scale, 0, 0, scale, target.width / 2, target.height / 2)
    context.drawImage(sprite.canvas, -sprite.canvas.width / 2, -sprite.canvas.height / 2)
    // Redrawn only when she, her size or the day changes: her paint and fit go by date.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [ship.classId, ship.type, ship.lengthM, ship.beamM, ship.navy, width, height, bare, Math.floor(time / 86_400)])
  return <canvas ref={canvas} className="ship-picture" style={{ width, height }} role="img" aria-label={`${ship.name} from above`} />
}
