/**
 * A ship's picture for the chart: drawn once for a class, a size, a paint and a sun, and kept, so a fleet of them
 * costs a picture each to put on the chart. She is drawn from her class's traced record where it has one
 * (`records/`), and from a likeness of her type otherwise (`generated.ts`).
 */
import type { Paint } from '../paint.ts'
import { type ShipKind, deckPark, generatedRecord } from './generated.ts'
import type { Part, ShipColours, ShipRecord } from './record.ts'
import { FITS, tracedAt } from './records/index.ts'
import { drawShip, shade } from './render.ts'

export interface ShipLook extends ShipKind {
  /** Her class, where the player knows it: an enemy ship's is not known. */
  classId?: string | undefined
  /** Aircraft on a carrier's deck: those spotted aft to go, and those just down forward. */
  aircraft?: { aft: number; forward: number } | undefined
  /** The chart's time, for a class whose fit changed in the war (`FITS`); her own record without it. */
  time?: number | undefined
}

export interface Sprite {
  canvas: HTMLCanvasElement
  /** Pixels of the picture to one hundredth of her length. */
  scale: number
}

/** Pictures are drawn at sizes this much apart, and scaled between. */
const SIZE_STEP = 1.3
/** The largest a picture is drawn: pixels to a hundredth of her length. */
const LARGEST = 12
/** The sun is taken to the nearest of these, in degrees, round her and above the horizon. */
const BEARING_STEP = 15
const HEIGHT_STEP = 10
/** Shadows are never longer than at this height of sun, and the picture leaves this many units round her for them. */
const LOWEST_SUN = 40
const MARGIN = 30
/** Pictures are dropped, the longest unused first, once they hold this many pixels between them. */
const KEPT_PIXELS = 48_000_000

const generated = new Map<string, ShipRecord>()
const sprites = new Map<string, Sprite>()
let scratch: HTMLCanvasElement | undefined

/** The paints a ship is drawn in, from her navy's paint for her kind and the date. */
export function coloursOf(paint: Paint): ShipColours {
  return { side: paint.upper, upper: paint.upper, deck: paint.deck, steel: shade(paint.upper, -0.1), flight: paint.flight, linoleum: paint.linoleum, aircraft: paint.aircraft, bag: '#d6cfba' }
}

/** A flight deck's extent in a record, to park aircraft on. */
function flightDeck(record: ShipRecord): { from: number; to: number; half: number; z: number } | undefined {
  const deck = record.parts.find((part): part is Extract<Part, { kind: 'deck' }> => part.kind === 'deck' && part.surface === 'flight')
  if (!deck?.poly) return undefined
  const xs = deck.poly.map(point => point[0])
  return { from: Math.min(...xs), to: Math.max(...xs), half: Math.max(...deck.poly.map(point => Math.abs(point[1]))), z: deck.z }
}

/** The record a ship is drawn from, with the aircraft on her deck. */
export function recordOf(look: ShipLook): ShipRecord {
  let record = look.classId === undefined ? undefined : tracedAt(look.classId, look.time)
  if (!record) {
    const key = `${look.type}|${look.lengthM}|${look.beamM}|${JSON.stringify(look.outline)}`
    record = generated.get(key)
    if (!record) {
      record = generatedRecord(look)
      generated.set(key, record)
    }
  }
  const deck = look.aircraft && flightDeck(record)
  const park = deck && look.aircraft ? deckPark(look.aircraft.aft, look.aircraft.forward, deck) : undefined
  // A traced record's own deck park is for looking at her alone: on the chart she carries what is on her deck.
  if (!park && !record.parts.some(part => part.kind === 'aircraft')) return record
  return { ...record, parts: [...record.parts.filter(part => part.kind !== 'aircraft'), ...(park ? [park] : [])] }
}

const nearest = (value: number, step: number): number => Math.round(value / step) * step

/**
 * The picture of a ship so many pixels long (the display's own pixels), with the sun on a bearing from her bow
 * (clockwise, in degrees) and so high. She lies in its middle with her bow to the right.
 */
export function spriteOf(look: ShipLook, paint: Paint, pixelsLong: number, sunFromBow: number, sunHeight: number): Sprite {
  const scale = Math.min(LARGEST, SIZE_STEP ** Math.ceil(Math.log(pixelsLong / 100) / Math.log(SIZE_STEP)))
  const bearing = ((nearest(sunFromBow, BEARING_STEP) % 360) + 360) % 360
  const height = Math.max(LOWEST_SUN, Math.min(80, nearest(sunHeight, HEIGHT_STEP)))
  // On deck, aircraft are drawn to the nearest two, and no more than fit.
  const parked = look.aircraft && { aft: Math.min(16, nearest(look.aircraft.aft, 2)), forward: Math.min(16, nearest(look.aircraft.forward, 2)) }
  const traced = look.classId === undefined ? undefined : tracedAt(look.classId, look.time)
  // A fit is told from her own record by where it sits among her fits.
  const fit = look.classId === undefined ? -1 : (FITS[look.classId] ?? []).findIndex(each => each.record === traced)
  const key = [traced ? `${look.classId}#${fit}` : `${look.type}|${look.lengthM}|${look.beamM}|${JSON.stringify(look.outline)}`, paint.deck, paint.upper, paint.flight, scale.toFixed(3), bearing, height, parked?.aft ?? 0, parked?.forward ?? 0].join('/')
  const known = sprites.get(key)
  if (known) {
    // Moved to the end: the first in the map is the longest unused.
    sprites.delete(key)
    sprites.set(key, known)
    return known
  }
  const record = recordOf({ ...look, aircraft: parked })
  const beam = Math.max(...record.hull.map(point => point[1]))
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil((100 + 2 * MARGIN) * scale)
  canvas.height = Math.ceil((2 * beam + 2 * MARGIN) * scale)
  scratch ??= document.createElement('canvas')
  scratch.width = canvas.width
  scratch.height = canvas.height
  // A ship lying bow to the right heads east, so the sun's bearing from her bow is a quarter turn more on the picture.
  drawShip(canvas.getContext('2d')!, scratch, record, coloursOf(paint), { x: canvas.width / 2, y: canvas.height / 2, scale, heading: 90 }, { bearing: bearing + 90, height }, { extras: true, aircraft: true })
  const sprite = { canvas, scale }
  sprites.set(key, sprite)
  let held = 0
  for (const each of sprites.values()) held += each.canvas.width * each.canvas.height
  for (const [old, each] of sprites) {
    if (held <= KEPT_PIXELS || old === key) break
    held -= each.canvas.width * each.canvas.height
    sprites.delete(old)
  }
  return sprite
}
