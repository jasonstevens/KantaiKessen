/**
 * A class drawn from overhead by the chart's own renderer (`chart/ships/render.ts`), in her navy's paint on the day
 * her figures are for, at the width she is given. With a plan under her, the plan is laid in her own space by the
 * tracer's fit of it (`scripts/tracePlan.ts`), so the two can be wiped across and her turrets lie on the plan's.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { timeOfDate } from '../../sim/data/check.ts'
import type { GameData } from '../../sim/data/schema.ts'
import { outlineOf } from '../../sim/view.ts'
import { paintOf } from '../chart/paint.ts'
import { departuresOf } from '../chart/ships/departures.ts'
import type { ShipRecord } from '../chart/ships/record.ts'
import { FITS } from '../chart/ships/records/index.ts'
import { drawShip } from '../chart/ships/render.ts'
import { coloursOf, recordOf } from '../chart/ships/sprite.ts'

/** The sun over every picture in the gallery: off her starboard quarter and high, so her shadow falls forward to port. */
const SUN = { bearing: 225, height: 55 }
/** Room round her for her shadow, in hundredths of her length. */
const MARGIN = 6
/** The plan's paper, the sea under her, and the line between them: `app.css`'s own. */
const PAPER = '#ece6d6'
const SEA = '#24404d'
const BRASS = '#d9a441'
/** Where her drawing departs from her plan: a colour neither the sea, the paper nor her paint uses. */
const MARK = '#e0569b'

/** Where a plan lies in a ship's own space: the tracer's fit of it, and its picture. */
export interface Underlay {
  image: HTMLImageElement
  /** Plan pixels to the ship's units, as a canvas transform: `scripts/tracePlan.ts`'s `toShip`. */
  toShip: [number, number, number, number, number, number]
  flip: boolean
  width: number
  /** How far across the picture the render begins, 0 to 1: the plan shows to its left. */
  wipe: number
}

/**
 * A class's record, as the chart draws her: traced, from her written record, or her type's likeness; or, named, one
 * of her fits at other dates (`FITS`).
 */
export function recordFor(data: GameData, classId: string, fit?: string): ShipRecord | undefined {
  const shipClass = data.classes[classId]
  if (!shipClass) return undefined
  const dated = fit === undefined ? undefined : FITS[classId]?.find(each => each.name === fit)
  if (dated) return dated.record
  return recordOf({ classId, type: shipClass.type, lengthM: shipClass.dimensions.lengthM, beamM: shipClass.dimensions.beamM, outline: outlineOf(data, shipClass) })
}

interface OverheadProps {
  data: GameData
  classId: string
  /** One of her fits at other dates, by its name, rather than her own record. */
  fit?: string | undefined
  /** Draw her only once she is scrolled into view: for the small pictures in a long list. */
  lazy?: boolean
  underlay?: Underlay | undefined
  /** Mark, numbered, each part not as her plan draws it, and what the plan draws that she leaves out. */
  marked?: boolean
  label: string
}

export function Overhead({ data, classId, fit, lazy = false, underlay, marked = false, label }: OverheadProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(0)
  const [seen, setSeen] = useState(!lazy)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const resize = new ResizeObserver(() => setWidth(element.clientWidth))
    resize.observe(element)
    const showing = lazy ? new IntersectionObserver(entries => entries.some(entry => entry.isIntersecting) && setSeen(true), { rootMargin: '200px' }) : undefined
    showing?.observe(element)
    return () => {
      resize.disconnect()
      showing?.disconnect()
    }
  }, [lazy])

  // She is drawn once for her width, and the plan and the wipe laid with her after, so moving the wipe is cheap.
  const layer = useMemo(() => {
    const shipClass = data.classes[classId]
    if (!shipClass || !seen || width === 0) return undefined
    const record = recordFor(data, classId, fit)!
    // Her widest: the hull, or a flight deck or sponson standing out over it.
    const across = (points: readonly (readonly number[])[] | undefined) => (points ?? []).map(point => Math.abs(point[1] ?? 0))
    const beam = Math.max(...across(record.hull), ...record.parts.flatMap(part => [...across('half' in part ? part.half : undefined), ...across('poly' in part ? part.poly : undefined)]))
    const ratio = window.devicePixelRatio || 1
    const scale = (width * ratio) / (100 + 2 * MARGIN)
    const drawn = document.createElement('canvas')
    drawn.width = Math.round(width * ratio)
    drawn.height = Math.ceil((2 * beam + 2 * MARGIN) * scale)
    const scratch = document.createElement('canvas')
    scratch.width = drawn.width
    scratch.height = drawn.height
    const view = { x: drawn.width / 2, y: drawn.height / 2, scale, heading: 90 }
    drawShip(drawn.getContext('2d')!, scratch, record, coloursOf(paintOf(shipClass.navy, shipClass.type, timeOfDate(shipClass.asOf))), view, SUN, { extras: true, aircraft: true })
    return { canvas: drawn, scale, record }
  }, [data, classId, fit, width, seen])

  useEffect(() => {
    const element = canvas.current
    if (!element || !layer) return
    const { width: w, height: h } = layer.canvas
    element.width = w
    element.height = h
    const context = element.getContext('2d')!
    if (!underlay) {
      context.drawImage(layer.canvas, 0, 0)
      if (marked) mark(context, layer.record, layer.scale, w, h)
      return
    }
    // The plan in her own space: the picture's middle is her midships, a unit `scale` pixels.
    context.fillStyle = PAPER
    context.fillRect(0, 0, w, h)
    context.setTransform(layer.scale, 0, 0, layer.scale, w / 2 - 50 * layer.scale, h / 2)
    context.transform(...underlay.toShip)
    if (underlay.flip) context.transform(-1, 0, 0, 1, underlay.width, 0)
    context.globalCompositeOperation = 'multiply'
    context.drawImage(underlay.image, 0, 0)
    context.globalCompositeOperation = 'source-over'
    context.setTransform(1, 0, 0, 1, 0, 0)
    const from = Math.round(w * underlay.wipe)
    context.fillStyle = SEA
    context.fillRect(from, 0, w - from, h)
    context.drawImage(layer.canvas, from, 0, w - from, h, from, 0, w - from, h)
    context.fillStyle = BRASS
    context.fillRect(from - 1, 0, 2, h)
    if (marked) mark(context, layer.record, layer.scale, w, h)
  }, [layer, underlay, marked])

  return <canvas ref={canvas} className="overhead" role="img" aria-label={label} />
}

/**
 * Each departure from her plan, outlined dashed and numbered as the gallery lists them: what is added or differs
 * outlined, what is left out crossed through.
 */
function mark(context: CanvasRenderingContext2D, record: ShipRecord, scale: number, w: number, h: number): void {
  const ratio = scale / 10
  context.save()
  context.strokeStyle = MARK
  context.fillStyle = MARK
  context.lineWidth = Math.max(1.5, ratio * 1.2)
  context.setLineDash([4 * Math.max(1, ratio), 3 * Math.max(1, ratio)])
  context.font = `bold ${Math.round(Math.max(11, ratio * 9))}px system-ui, sans-serif`
  context.textBaseline = 'bottom'
  departuresOf(record).forEach((departure, i) => {
    for (const [x0, x1, y0, y1] of departure.boxes) {
      const left = w / 2 + (x0 - 50) * scale
      const top = h / 2 + y0 * scale
      const across = (x1 - x0) * scale
      const down = (y1 - y0) * scale
      context.strokeRect(left, top, across, down)
      if (departure.plan === 'leftOut') {
        context.beginPath()
        context.moveTo(left, top)
        context.lineTo(left + across, top + down)
        context.moveTo(left + across, top)
        context.lineTo(left, top + down)
        context.stroke()
      }
      // A left-out thing's number goes under it, as what stands there instead is often marked at its top.
      if (departure.plan === 'leftOut') context.fillText(String(i + 1), left + across - context.measureText(String(i + 1)).width, top + down + context.lineWidth + 12 * Math.max(1, ratio))
      else context.fillText(String(i + 1), left + 2, top - 2)
    }
  })
  context.restore()
}
