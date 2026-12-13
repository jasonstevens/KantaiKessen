import type { ShellView, SmokeView, StarShellView } from '../../sim/view.ts'
import { type Position, bearingDegrees, destination, distanceNmi, interpolate } from '../../sim/world/geometry.ts'
import { type ChartView, project } from './projection.ts'

/**
 * The night action as the side sees it (`doc/interface.md`, "The night action"): a dark sea where star shell,
 * searchlights, gun flashes and fires are the only light, and smoke that hides what is behind it. Drawn on the battle
 * view's canvas over the night's darkness, in both the globe and the flat chart, as the rest of the battle is.
 */

/** A light on the sea: a pool round a place, so many miles across, so bright and of a colour. */
export interface Pool {
  position: Position
  radiusNmi: number
  /** At its brightest, 0 to 1, before the night's depth is counted. */
  strength: number
  /** Red, green and blue, 0 to 255. */
  colour: readonly [number, number, number]
}

/** A searchlight's beam, from the ship showing it to where it falls. */
export interface Beam {
  from: Position
  to: Position
  own: boolean
}

/** The light of each kind of source: its colour, and how far round it its pool reaches, in nautical miles. One per line, in name order. */
export const LIGHTS = {
  fire: { colour: [255, 120, 40], radiusNmi: 0.35, strength: 0.5 },
  flash: { colour: [255, 214, 140], radiusNmi: 0.45, strength: 0.4 },
  searchlight: { colour: [214, 232, 255], radiusNmi: 0.12, strength: 0.55 },
  starShell: { colour: [255, 244, 214], radiusNmi: 1, strength: 0.5 },
} as const satisfies Record<string, { colour: readonly [number, number, number]; radiusNmi: number; strength: number }>

/** A searchlight's beam spreads by this many degrees either side of its line. */
const BEAM_SPREAD_DEGREES = 1.5
/** A shell is drawn as a streak this share of its flight long. */
const TRACER_SHARE = 0.05

/** How many pixels a distance at a place comes to on the view. */
export function pixelsFor(view: ChartView, at: Position, nmi: number): number {
  const centre = project(view, at)
  const edge = project(view, destination(at, 90, nmi))
  return centre && edge ? Math.hypot(edge.x - centre.x, edge.y - centre.y) : 0
}

/** How far along its flight a shell is at a time, 0 fired to 1 falling; undefined before it is fired or after it falls. */
export function shellProgress(shell: Pick<ShellView, 'firedAt' | 'landsAt'>, time: number): number | undefined {
  const flight = Math.max(1, shell.landsAt - shell.firedAt)
  const progress = (time - shell.firedAt) / flight
  return progress < 0 || progress > 1 ? undefined : progress
}

/** A star shell's light falls off over the last fifth of its burning. */
export function starShellBrightness(shell: Pick<StarShellView, 'left'>): number {
  return Math.max(0, Math.min(1, shell.left / 0.2))
}

/** The corners of a searchlight's beam on the sea: its lamp, and either edge where it falls. */
export function beamCorners(beam: Beam): [Position, Position, Position] {
  const bearing = bearingDegrees(beam.from, beam.to)
  const half = Math.max(0.01, distanceNmi(beam.from, beam.to)) * Math.tan((BEAM_SPREAD_DEGREES * Math.PI) / 180)
  return [beam.from, destination(beam.to, bearing + 90, half), destination(beam.to, bearing - 90, half)]
}

const rgba = (colour: readonly [number, number, number], alpha: number): string => `rgba(${colour[0]}, ${colour[1]}, ${colour[2]}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`

/**
 * The light that the night's sources throw on the sea, under the ships: added to the darkness, so a pool of it lifts
 * the sea and what lies in it. `night` is how dark it is, 0 by day to 1.
 */
export function drawPools(context: CanvasRenderingContext2D, view: ChartView, pools: readonly Pool[], beams: readonly Beam[], night: number): void {
  if (night <= 0.05) return
  context.save()
  context.globalCompositeOperation = 'lighter'
  for (const pool of pools) {
    const at = project(view, pool.position)
    const radius = pixelsFor(view, pool.position, pool.radiusNmi)
    if (!at || radius < 1) continue
    const glow = context.createRadialGradient(at.x, at.y, 0, at.x, at.y, radius)
    const alpha = pool.strength * night
    glow.addColorStop(0, rgba(pool.colour, alpha))
    glow.addColorStop(0.45, rgba(pool.colour, alpha * 0.45))
    glow.addColorStop(1, rgba(pool.colour, 0))
    context.fillStyle = glow
    context.beginPath()
    context.arc(at.x, at.y, radius, 0, Math.PI * 2)
    context.fill()
  }
  for (const beam of beams) {
    const corners = beamCorners(beam).map(corner => project(view, corner))
    const [lamp, left, right] = corners
    const end = project(view, beam.to)
    if (!lamp || !left || !right || !end) continue
    const fade = context.createLinearGradient(lamp.x, lamp.y, end.x, end.y)
    const colour = LIGHTS.searchlight.colour
    fade.addColorStop(0, rgba(colour, 0.55 * night))
    fade.addColorStop(1, rgba(colour, 0.22 * night))
    context.fillStyle = fade
    context.beginPath()
    context.moveTo(lamp.x, lamp.y)
    context.lineTo(left.x, left.y)
    context.lineTo(right.x, right.y)
    context.closePath()
    context.fill()
    // Its core, a line from the lamp, so a beam reads even where it is a pixel wide.
    context.strokeStyle = rgba(colour, 0.6 * night)
    context.lineWidth = 1
    context.beginPath()
    context.moveTo(lamp.x, lamp.y)
    context.lineTo(end.x, end.y)
    context.stroke()
  }
  context.restore()
}

/** Smoke over the ships: grey by day, near black at night, thick in its middle and thin at its edge. */
export function drawSmoke(context: CanvasRenderingContext2D, view: ChartView, smoke: readonly SmokeView[], night: number): void {
  const colour: [number, number, number] = night > 0.5 ? [16, 18, 24] : [92, 92, 92]
  for (const puff of smoke) {
    const at = project(view, puff.position)
    const radius = pixelsFor(view, puff.position, puff.radiusNmi)
    if (!at || radius < 1) continue
    const cloud = context.createRadialGradient(at.x, at.y, 0, at.x, at.y, radius)
    const alpha = (night > 0.5 ? 0.8 : 0.6) * puff.density
    cloud.addColorStop(0, rgba(colour, alpha))
    cloud.addColorStop(0.7, rgba(colour, alpha * 0.75))
    cloud.addColorStop(1, rgba(colour, 0))
    context.fillStyle = cloud
    context.beginPath()
    context.arc(at.x, at.y, radius, 0, Math.PI * 2)
    context.fill()
  }
}

/** Shells in flight, each a short streak where it is now: bright at night, faint by day. */
export function drawTracers(context: CanvasRenderingContext2D, view: ChartView, shells: readonly ShellView[], time: number, night: number): void {
  context.save()
  if (night > 0.05) context.globalCompositeOperation = 'lighter'
  for (const shell of shells) {
    const progress = shellProgress(shell, time)
    if (progress === undefined) continue
    const head = project(view, interpolate(shell.from, shell.to, progress))
    const tail = project(view, interpolate(shell.from, shell.to, Math.max(0, progress - TRACER_SHARE)))
    if (!head || !tail) continue
    const colour: [number, number, number] = shell.own ? [255, 228, 150] : [255, 140, 100]
    context.strokeStyle = rgba(colour, 0.35 + 0.55 * night)
    context.lineWidth = 1 + shell.calibreMm / 200
    context.lineCap = 'round'
    context.beginPath()
    context.moveTo(tail.x, tail.y)
    context.lineTo(head.x, head.y)
    context.stroke()
  }
  context.restore()
}

/** The star shell themselves, burning in the air over their pools, and the lamps of the searchlights. */
export function drawFlares(context: CanvasRenderingContext2D, view: ChartView, starShells: readonly StarShellView[], beams: readonly Beam[], night: number): void {
  context.save()
  context.globalCompositeOperation = 'lighter'
  const strength = 0.4 + 0.6 * night
  for (const shell of starShells) {
    const at = project(view, shell.position)
    if (!at) continue
    const bright = starShellBrightness(shell) * strength
    const halo = context.createRadialGradient(at.x, at.y, 0, at.x, at.y, 10)
    halo.addColorStop(0, rgba(LIGHTS.starShell.colour, bright))
    halo.addColorStop(1, rgba(LIGHTS.starShell.colour, 0))
    context.fillStyle = halo
    context.beginPath()
    context.arc(at.x, at.y, 10, 0, Math.PI * 2)
    context.fill()
    context.fillStyle = rgba([255, 255, 255], bright)
    context.beginPath()
    context.arc(at.x, at.y, 2, 0, Math.PI * 2)
    context.fill()
  }
  for (const beam of beams) {
    const at = project(view, beam.from)
    if (!at) continue
    context.fillStyle = rgba(LIGHTS.searchlight.colour, strength)
    context.beginPath()
    context.arc(at.x, at.y, 2.5, 0, Math.PI * 2)
    context.fill()
  }
  context.restore()
}
