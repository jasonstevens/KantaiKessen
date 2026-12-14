import type { Navy, ShipType } from '../../sim/data/schema.ts'
import type { DeckState } from '../../sim/view.ts'
import { type BaseView, type BattleView, type EnemyMark, type FlotillaView, NO_OUTLINE, type ShipOutline, type ShipView, type TaskForceView } from '../../sim/view.ts'
import { type Position, bearingDegrees, destination } from '../../sim/world/geometry.ts'
import { sunAltitude, sunOverhead } from '../../sim/world/sky.ts'
import { relativePosition } from '../../sim/combat/kinematics.ts'
import type { Land } from './land.ts'
import { HARBOUR_DEGREES, harbourOf } from './berths.ts'
import { paintOf } from './paint.ts'
import { type ChartView, project } from './projection.ts'
import { type Beam, LIGHTS, type Pool, drawFlares, drawPools, drawSmoke, drawTracers, starShellBrightness } from './nightLight.ts'
import { recordOf, spriteOf } from './ships/sprite.ts'
import { ENGAGEMENT_TICK_SECONDS } from './glide.ts'

/** Ships are drawn one by one from this many pixels to a degree; further out a task force is one mark. */
export const BATTLE_SCALE = 1500
/** A ship is drawn to scale once she is this many pixels long; smaller, as a mark of this size on her heading. */
const OUTLINE_PIXELS = 10
const METRES_PER_NMI = 1852
/** Splashes and hits fade over this many seconds. */
const EFFECT_SECONDS = 12

export interface BattleScene {
  land: Land
  taskForces: readonly TaskForceView[]
  bases: readonly BaseView[]
  selectedId?: number | undefined
  battle: BattleView
  /** The flotillas, whose craft lie in the harbours with the ships. */
  flotillas?: readonly FlotillaView[]
  time: number
  /** The war's time carried on since the view, for shells in flight and splashes between views; `time` if unset. */
  now?: number | undefined
  selectedShipId: string | undefined
  /** How dark it is, 0 by day to 1 at night. */
  night?: number
}

export interface ChartName {
  text: string
  x: number
  y: number
  font: string
  rank: number
  colour?: string
}

const COLOURS = {
  own: '#ffffff',
  ownFill: '#1f5a80',
  enemy: '#ff8f7a',
  enemyFill: '#7a2a1f',
  selected: '#ffdc5e',
  wake: 'rgba(255, 255, 255, 0.28)',
  flash: 'rgba(255, 236, 150, 0.9)',
  fire: 'rgba(255, 140, 40, 0.9)',
  smoke: 'rgba(40, 40, 40, 0.45)',
  splash: '255, 255, 255',
  hit: '255, 150, 60',
  torpedo: 'rgba(255, 255, 255, 0.9)',
  enemyTorpedo: 'rgba(255, 120, 100, 0.95)',
  target: 'rgba(255, 220, 94, 0.7)',
  /** A capsized ship's bottom, a sunk one's water over her, and the line round a wreck. */
  bottom: '#6b3b2c',
  awash: 'rgba(38, 74, 92, 0.45)',
  wreckLine: 'rgba(30, 20, 15, 0.8)',
  wreckName: '#c9c3b8',
  /** A dock's walls and the water in it. */
  dockWall: '#9a9a92',
  dockWater: '#2f5466',
}

/** The hull from above: how far along from the stern, and how much of the half beam there. One shape per line, in name order. */
const HULLS = {
  merchant: [[0, 0.6], [0.04, 0.92], [0.18, 1], [0.8, 1], [0.93, 0.6], [1, 0]],
  submarine: [[0, 0], [0.12, 0.6], [0.35, 1], [0.65, 1], [0.9, 0.5], [1, 0]],
  warship: [[0, 0.55], [0.06, 0.85], [0.3, 1], [0.62, 1], [0.84, 0.6], [1, 0]],
} as const satisfies Record<string, readonly (readonly [number, number])[]>

/** The types built as merchant ships are: full in the hull, with a bridge amidships and hatches. */
const MERCHANT: ReadonlySet<ShipType> = new Set(['armedMerchantCruiser', 'cargoShip', 'oiler', 'repairShip', 'seaplaneTender', 'tender', 'transport'])
/** A ship this many pixels long is drawn as her picture (`ships/`); smaller, as a plain hull in her deck's paint. */
const PICTURE_PIXELS = 24
/** A carrier this many pixels long shows the aircraft on her deck. */
const AIRCRAFT_PIXELS = 120
/** How much of her light a picture loses at full night. */
const NIGHT_DIMS = 0.3
/** What a ship sunk or aground where she lies is called after her name. */
const SETTLED_NAMES = { beached: ' (aground)', sunk: ' (sunk)' } as const
/** How bright a ship sunk where she lies is drawn. */
const SUNK_DIMS = 0.6
/** A ship out of action is named from this many pixels long. */
const NAME_PIXELS = 24
/** Nothing is drawn this many pixels beyond the edge of the chart. */
const MARGIN_PIXELS = 150

interface Hull {
  position: Position
  heading: number
  speedKnots: number
  lengthM: number
  beamM: number
  type: ShipType
  navy: Navy
  outline: ShipOutline
  /** Her class, where it is known. */
  classId?: string | undefined
  /** The chart's time, which picks her class's fit then. */
  time?: number | undefined
  /** Aircraft on a carrier's deck: those spotted aft to go, and those just down forward. */
  aircraft?: { aft: number; forward: number }
  /** Sunk where she lies with her upper works above the water, capsized with her bottom up, or aground. */
  lying?: 'beached' | 'capsized' | 'sunk' | undefined
}

interface Placed {
  x: number
  y: number
  /** A unit vector towards the bow, and one to starboard, on the screen. */
  ux: number
  uy: number
  /** Her length on the screen. */
  length: number
}

/** A place so many nautical miles ahead and to starboard of another, on a heading. */
function offset(from: Position, heading: number, ahead: number, right: number): Position {
  const along = ahead === 0 ? from : destination(from, ahead < 0 ? heading + 180 : heading, Math.abs(ahead))
  return right === 0 ? along : destination(along, right < 0 ? heading - 90 : heading + 90, Math.abs(right))
}

function place(view: ChartView, hull: Hull): Placed | undefined {
  const half = hull.lengthM / METRES_PER_NMI / 2
  const centre = project(view, hull.position)
  if (!centre) return undefined
  const bow = project(view, destination(hull.position, hull.heading, half))
  if (!bow) return undefined
  const dx = bow.x - centre.x
  const dy = bow.y - centre.y
  const reach = Math.hypot(dx, dy)
  if (reach === 0) return { x: centre.x, y: centre.y, ux: 0, uy: -1, length: 0 }
  return { x: centre.x, y: centre.y, ux: dx / reach, uy: dy / reach, length: reach * 2 }
}

/** Draws one ship from above, to scale where she is large enough to see, and returns where she was drawn. */
function drawHull(context: CanvasRenderingContext2D, view: ChartView, hull: Hull, line: string | undefined, time: number, night = 0): Placed | undefined {
  const paint = paintOf(hull.navy, hull.type, time)
  const at = place(view, hull)
  if (!at || at.x < -MARGIN_PIXELS || at.y < -MARGIN_PIXELS || at.x > view.size.width + MARGIN_PIXELS || at.y > view.size.height + MARGIN_PIXELS) return undefined
  const { x, y, ux, uy } = at
  // To starboard is a quarter turn clockwise of ahead, on a screen whose y runs down.
  const vx = -uy
  const vy = ux
  const length = Math.max(at.length, OUTLINE_PIXELS)
  const halfBeam = Math.max(1.8, (length * hull.beamM) / hull.lengthM / 2)
  /** A point so far aft of the bow (a share of her length) and so far to starboard (a share of her half beam). */
  const point = (aft: number, right: number): [number, number] => [x + ux * (0.5 - aft) * length + vx * right * halfBeam, y + uy * (0.5 - aft) * length + vy * right * halfBeam]
  if (hull.speedKnots > 1) {
    const wake = length * (0.5 + hull.speedKnots / 20)
    // The wake: narrow at her stern, spreading and fading astern.
    const [sx, sy] = point(1, 0)
    const fade = context.createLinearGradient(sx, sy, sx - ux * wake, sy - uy * wake)
    fade.addColorStop(0, COLOURS.wake)
    fade.addColorStop(1, 'rgba(255, 255, 255, 0)')
    context.beginPath()
    context.moveTo(...point(1, -0.4))
    context.lineTo(sx - ux * wake - vx * halfBeam * 1.3, sy - uy * wake - vy * halfBeam * 1.3)
    context.lineTo(sx - ux * wake + vx * halfBeam * 1.3, sy - uy * wake + vy * halfBeam * 1.3)
    context.lineTo(...point(1, 0.4))
    context.closePath()
    context.fillStyle = fade
    context.fill()
  }
  if (hull.lying === 'capsized') {
    // Her bottom, keel up: the hull's shape in red lead, with her keel down the middle.
    const shape = HULLS.warship
    context.beginPath()
    for (const [along, wide] of shape) context.lineTo(...point(1 - along, wide * 0.9))
    for (const [along, wide] of [...shape].reverse()) context.lineTo(...point(1 - along, -wide * 0.9))
    context.closePath()
    context.fillStyle = COLOURS.bottom
    context.fill()
    context.lineWidth = 1
    context.strokeStyle = line ?? COLOURS.wreckLine
    context.stroke()
    context.beginPath()
    context.moveTo(...point(0.04, 0))
    context.lineTo(...point(0.96, 0))
    context.strokeStyle = COLOURS.wreckLine
    context.stroke()
    return { ...at, length }
  }
  if (at.length >= PICTURE_PIXELS) {
    // Her picture, drawn for the sun where she is: it lies bow to the right, and is turned to her heading.
    const ratio = context.getTransform().a
    const sprite = spriteOf({ ...hull, aircraft: at.length >= AIRCRAFT_PIXELS ? hull.aircraft : undefined }, paint, at.length * ratio, bearingDegrees(hull.position, sunOverhead(time)) - hull.heading, sunAltitude(time, hull.position))
    const unit = at.length / 100
    context.save()
    context.translate(x, y)
    context.rotate(Math.atan2(uy, ux))
    context.save()
    context.scale(unit / sprite.scale, unit / sprite.scale)
    const dim = (1 - NIGHT_DIMS * night) * (hull.lying === 'sunk' ? SUNK_DIMS : 1)
    if (dim < 0.98 || hull.lying === 'sunk') context.filter = `brightness(${dim.toFixed(2)})${hull.lying === 'sunk' ? ' saturate(0.5)' : ''}`
    context.drawImage(sprite.canvas, -sprite.canvas.width / 2, -sprite.canvas.height / 2)
    context.restore()
    if (hull.lying === 'sunk') {
      // Settled on the bottom: the harbour's water over her hull, her upper works standing out of it.
      const side = recordOf({ ...hull, aircraft: undefined }).hull
      context.beginPath()
      for (const [along, wide] of side) context.lineTo((along - 50) * unit, wide * unit)
      for (const [along, wide] of [...side].reverse()) context.lineTo((along - 50) * unit, -wide * unit)
      context.closePath()
      context.fillStyle = COLOURS.awash
      context.fill()
    }
    if (line) {
      // Round her waterline: an enemy, or the ship or force chosen.
      const side = recordOf({ ...hull, aircraft: undefined }).hull
      context.beginPath()
      for (const [along, wide] of side) context.lineTo((along - 50) * unit, wide * unit)
      for (const [along, wide] of [...side].reverse()) context.lineTo((along - 50) * unit, -wide * unit)
      context.closePath()
      context.lineWidth = 1.4
      context.strokeStyle = line
      context.stroke()
    }
    context.restore()
    return { ...at, length }
  }
  const shape = hull.type === 'submarine' ? HULLS.submarine : MERCHANT.has(hull.type) ? HULLS.merchant : HULLS.warship
  context.beginPath()
  for (const [along, wide] of shape) context.lineTo(...point(1 - along, wide))
  for (const [along, wide] of [...shape].reverse()) context.lineTo(...point(1 - along, -wide))
  context.closePath()
  context.fillStyle = paint.deck
  context.fill()
  context.lineWidth = 1.2
  context.strokeStyle = line ?? COLOURS.own
  context.stroke()
  return { ...at, length }
}

function drawFire(context: CanvasRenderingContext2D, at: Placed): void {
  const radius = Math.max(3, at.length * 0.18)
  context.beginPath()
  context.arc(at.x - at.ux * radius * 1.5, at.y - at.uy * radius * 1.5 - radius, radius * 1.6, 0, Math.PI * 2)
  context.fillStyle = COLOURS.smoke
  context.fill()
  context.beginPath()
  context.arc(at.x, at.y, radius, 0, Math.PI * 2)
  context.fillStyle = COLOURS.fire
  context.fill()
}

/** A ship's guns flashing, forward of her middle. */
function drawFlash(context: CanvasRenderingContext2D, at: Placed): void {
  context.beginPath()
  context.arc(at.x + at.ux * at.length * 0.2, at.y + at.uy * at.length * 0.2, Math.max(4, at.length * 0.25), 0, Math.PI * 2)
  context.fillStyle = COLOURS.flash
  context.fill()
}

export interface ShipShown {
  ship: ShipView
  /** The task force she is in, or the base she lies at. */
  taskForce?: TaskForceView
  baseId?: string
  position: Position
  heading: number
  speedKnots: number
}

/**
 * Where the ships lying at a base are drawn from: the water nearest the base (`berths.ts`). Small craft lie beside it.
 */
export function anchorageOf(base: BaseView, land: Land): Position {
  return harbourOf(base, land).head
}

/** Whether a base's harbour is in view, or near it, so is worth laying out. */
function harbourInView(base: BaseView, view: ChartView | undefined): boolean {
  if (!view) return true
  const at = project(view, base.position)
  const margin = view.camera.scale * HARBOUR_DEGREES + 50
  return !!at && at.x >= -margin && at.y >= -margin && at.x <= view.size.width + margin && at.y <= view.size.height + margin
}

/**
 * Every ship of the side's, where she is drawn close in: in action where she has steered to; out of action on
 * her station in her task force; in port at her berth in the harbour (`berths.ts`).
 */
export function shipsShown(taskForces: readonly TaskForceView[], bases: readonly BaseView[], land: Land, view?: ChartView, flotillas: readonly FlotillaView[] = []): ShipShown[] {
  const shown: ShipShown[] = []
  for (const taskForce of taskForces) {
    const under = taskForce.route.length > 0 ? taskForce.speedKnots : 0
    for (const ship of taskForce.ships) {
      // Out of action, on her station as the simulation fitted it to the water, reckoned the same way.
      if (ship.battle) shown.push({ ship, taskForce, position: ship.battle.position, heading: ship.battle.heading, speedKnots: ship.battle.speedKnots })
      else shown.push({ ship, taskForce, position: relativePosition(taskForce.position, taskForce.heading, ship.station?.ahead ?? 0, ship.station?.right ?? 0), heading: ship.station?.heading ?? taskForce.heading, speedKnots: under })
    }
  }
  for (const base of bases) {
    if (base.ships.length === 0) continue
    // A harbour is laid out only once in view, or near it.
    if (!harbourInView(base, view)) continue
    const { berths } = harbourOf(base, land, flotillas)
    base.ships.forEach((ship, index) => {
      const berth = berths[index] as { position: Position; heading: number }
      shown.push({ ship, baseId: base.id, position: berth.position, heading: berth.heading, speedKnots: 0 })
    })
  }
  return shown
}

/**
 * A flotilla's craft close in: each a small hull. Lying in a harbour, where the harbour has them (`berths.ts`); with
 * a force or on passage, four abreast beside what they are with.
 */
export function drawCraft(context: CanvasRenderingContext2D, view: ChartView, flotilla: FlotillaView, first: Position, heading: number, time: number, lying?: readonly { position: Position; heading: number }[]): boolean {
  const lengthNmi = flotilla.lengthM / METRES_PER_NMI
  const line = flotilla.own ? COLOURS.own : COLOURS.enemy
  const probe = place(view, { position: first, heading, speedKnots: 0, lengthM: flotilla.lengthM, beamM: flotilla.lengthM / 5, type: 'escort', navy: flotilla.navy, outline: NO_OUTLINE })
  // Too small to see as hulls: the caller draws them as dots.
  if (!probe || probe.length < 4) return false
  const places = lying && lying.length > 0 ? lying : Array.from({ length: Math.min(flotilla.count, 60) }, (_, each) => ({ position: offset(first, heading, -Math.floor(each / 4) * lengthNmi * 2.5, -(each % 4) * lengthNmi * 1.2), heading }))
  for (const each of places) drawHull(context, view, { position: each.position, heading: each.heading, speedKnots: 0, lengthM: flotilla.lengthM, beamM: flotilla.lengthM / 5, type: 'escort', navy: flotilla.navy, outline: NO_OUTLINE }, line, time)
  return true
}

/** The docks of the harbours in view, as basins: the chart's coast has them as land. */
function drawDocks(context: CanvasRenderingContext2D, view: ChartView, scene: BattleScene): void {
  for (const base of scene.bases) {
    if (!base.harbour?.berths.some(berth => berth.kind === 'dryDock' || berth.kind === 'floatingDock') || !harbourInView(base, view)) continue
    for (const dock of harbourOf(base, scene.land, scene.flotillas).docks) {
      const corners = (lengthM: number, widthM: number): { x: number; y: number }[] => {
        const ahead = lengthM / 2 / METRES_PER_NMI
        const right = widthM / 2 / METRES_PER_NMI
        return [[ahead, right], [ahead, -right], [-ahead, -right], [-ahead, right]].flatMap(([a, r]) => project(view, offset(dock.position, dock.heading, a as number, r as number)) ?? [])
      }
      const outer = corners(dock.lengthM + 16, dock.widthM + (dock.kind === 'floatingDock' ? 20 : 12))
      const inner = corners(dock.lengthM, dock.widthM)
      if (outer.length < 4 || inner.length < 4) continue
      context.beginPath()
      for (const point of outer) context.lineTo(point.x, point.y)
      context.closePath()
      context.fillStyle = COLOURS.dockWall
      context.fill()
      context.beginPath()
      // A floating dock is open at both ends; a dry dock only at its gate, astern.
      for (const point of inner) context.lineTo(point.x, point.y)
      context.closePath()
      context.fillStyle = COLOURS.dockWater
      context.fill()
    }
  }
}

/** The piers the chart's coast leaves out, each berth's breadth of pier inboard of her drawn as a quay. */
function drawPiers(context: CanvasRenderingContext2D, view: ChartView, scene: BattleScene): void {
  for (const base of scene.bases) {
    const piers = (base.harbour?.berths ?? []).filter(berth => berth.kind === 'pier' && berth.widthM !== undefined)
    if (piers.length === 0 || !harbourInView(base, view)) continue
    for (const pier of piers) {
      const ahead = pier.lengthM / 2 / METRES_PER_NMI
      const inboard = ((pier.outboard ?? 'starboard') === 'starboard' ? -1 : 1) * ((pier.widthM as number) / METRES_PER_NMI)
      const corners = [[ahead, 0], [ahead, inboard], [-ahead, inboard], [-ahead, 0]].flatMap(([a, r]) => project(view, offset(pier.position, pier.heading, a as number, r as number)) ?? [])
      if (corners.length < 4) continue
      context.beginPath()
      for (const point of corners) context.lineTo(point.x, point.y)
      context.closePath()
      context.fillStyle = COLOURS.dockWall
      context.fill()
    }
  }
}

/** The wrecks lying in the harbours in view, each named once she is large enough to tell from her neighbours. */
function drawWrecks(context: CanvasRenderingContext2D, view: ChartView, scene: BattleScene, names: ChartName[]): void {
  for (const base of scene.bases) {
    const wrecks = base.harbour?.wrecks ?? []
    if (wrecks.length === 0 || !harbourInView(base, view)) continue
    const placed = harbourOf(base, scene.land, scene.flotillas).wrecks
    wrecks.forEach((wreck, index) => {
      const lying = placed[index]
      if (!lying) return
      const at = drawHull(context, view, { position: lying.position, heading: lying.heading, speedKnots: 0, lengthM: wreck.lengthM, beamM: wreck.beamM, type: wreck.type, navy: wreck.navy, outline: wreck.outline, classId: wreck.classId, time: scene.time, lying: wreck.how }, undefined, scene.time, scene.night)
      if (at && at.length >= NAME_PIXELS) names.push({ text: `${wreck.name} (wreck)`, x: at.x + at.length / 2 + 6, y: at.y + 4, font: '11px system-ui, sans-serif', rank: 3, colour: COLOURS.wreckName })
    })
  }
}

/** An enemy ship on a radar screen alone: her outline dashed, with nothing of her picture, for she isn't in sight. */
function drawRadarMark(context: CanvasRenderingContext2D, view: ChartView, mark: EnemyMark): Placed | undefined {
  const at = place(view, mark)
  if (!at) return undefined
  const length = Math.max(at.length, OUTLINE_PIXELS)
  const halfBeam = Math.max(2, (length * mark.beamM) / mark.lengthM / 2)
  context.save()
  context.translate(at.x, at.y)
  context.rotate(Math.atan2(at.uy, at.ux))
  context.beginPath()
  context.ellipse(0, 0, length / 2, halfBeam, 0, 0, Math.PI * 2)
  context.setLineDash([3, 3])
  context.lineWidth = 1.2
  context.strokeStyle = COLOURS.enemy
  context.globalAlpha = 0.75
  context.stroke()
  context.restore()
  return { ...at, length }
}

/** The light the side can see on the sea: star shell, fires, gun flashes and searchlights. */
function lightsOf(scene: BattleScene, own: readonly ShipShown[]): { pools: Pool[]; beams: Beam[] } {
  const pools: Pool[] = []
  const beams: Beam[] = []
  const pool = (position: Position, kind: keyof typeof LIGHTS, strength = 1): void => {
    const light = LIGHTS[kind]
    pools.push({ position, radiusNmi: light.radiusNmi, strength: light.strength * strength, colour: light.colour })
  }
  for (const shell of scene.battle.starShells) pools.push({ position: shell.position, radiusNmi: shell.lightNmi, strength: LIGHTS.starShell.strength * starShellBrightness(shell), colour: LIGHTS.starShell.colour })
  for (const mark of scene.battle.marks) {
    if (mark.byRadar) continue
    if (mark.burning) pool(mark.position, 'fire')
    if (mark.firing) pool(mark.position, 'flash')
    if (mark.searchlight) beams.push({ from: mark.position, to: mark.searchlight, own: false })
  }
  for (const { ship, position } of own) {
    const battle = ship.battle
    if (!battle) continue
    if ((ship.damage?.fires ?? 0) > 2) pool(position, 'fire')
    if (battle.firing) pool(position, 'flash')
    if (battle.searchlight) beams.push({ from: position, to: battle.searchlight, own: true })
  }
  return { pools, beams }
}

/** Draws the chart close in: every ship of the side's, the enemy's in sight, torpedo tracks, splashes and hits. */
export function drawBattle(context: CanvasRenderingContext2D, view: ChartView, scene: BattleScene, names: ChartName[]): void {
  const { battle, time } = scene
  const night = scene.night ?? 0
  const marks = new Map<number, EnemyMark>(battle.marks.map(mark => [mark.mark, mark]))
  const ours = shipsShown(scene.taskForces, scene.bases, scene.land, view, scene.flotillas)
  // The harbours' docks, piers and wrecks first, so the battle's light falls on them as on the sea.
  drawDocks(context, view, scene)
  drawPiers(context, view, scene)
  drawWrecks(context, view, scene, names)
  // At night the only light is the battle's own, thrown on the sea under the ships.
  const { pools, beams } = lightsOf(scene, ours)
  drawPools(context, view, pools, beams, night)
  for (const torpedo of battle.torpedoes) {
    const head = project(view, torpedo.position)
    const tail = project(view, destination(torpedo.position, torpedo.course + 180, 0.15))
    if (!head || !tail) continue
    context.beginPath()
    context.moveTo(tail.x, tail.y)
    context.lineTo(head.x, head.y)
    context.lineWidth = 1.5
    context.strokeStyle = torpedo.own ? COLOURS.torpedo : COLOURS.enemyTorpedo
    context.stroke()
  }
  for (const mark of battle.marks) {
    // On a screen alone she is a shape; in sight she is herself, dimmed by the dark unless something lights her.
    const at = mark.byRadar ? drawRadarMark(context, view, mark) : drawHull(context, view, mark, COLOURS.enemy, time, mark.lit ? 0 : night)
    if (!at) continue
    if (mark.burning) drawFire(context, at)
    if (mark.firing && !mark.byRadar) drawFlash(context, at)
    if (mark.name) names.push({ text: mark.name, x: at.x + at.length / 2 + 6, y: at.y + 4, font: '11px system-ui, sans-serif', rank: 2, colour: COLOURS.enemy })
  }
  for (const shown of ours) {
    const { ship } = shown
    const own = ship.battle
    const selected = ship.id === scene.selectedShipId
    const marked = selected || (scene.selectedShipId === undefined && shown.taskForce !== undefined && shown.taskForce.id === scene.selectedId)
    const deck = ship.deck?.states
    const count = (states: readonly DeckState[]): number => states.reduce((sum, state) => sum + (deck?.[state] ?? []).reduce((all, each) => all + each.count, 0), 0)
    const hull = { time, position: shown.position, heading: shown.heading, speedKnots: shown.speedKnots, lengthM: ship.lengthM, beamM: ship.beamM, type: ship.type, navy: ship.navy, outline: ship.outline, classId: ship.classId, lying: shown.baseId === undefined ? undefined : ship.settled, ...(deck && { aircraft: { aft: count(['spotted', 'ready', 'launching']), forward: count(['recovered']) } }) }
    const at = drawHull(context, view, hull, marked ? COLOURS.selected : undefined, time, own?.lit ? 0 : night)
    if (!at) continue
    if ((ship.damage?.fires ?? 0) > 2) drawFire(context, at)
    if (!own) {
      // Out of action a ship is named once she is large enough to tell from her neighbours.
      if (at.length >= NAME_PIXELS) names.push({ text: `${ship.name}${shown.baseId !== undefined && ship.settled ? SETTLED_NAMES[ship.settled] : ''}`, x: at.x + at.length / 2 + 6, y: at.y + 4, font: selected ? '600 11px system-ui, sans-serif' : '11px system-ui, sans-serif', rank: selected ? 0 : 3 })
      continue
    }
    if (own.firing) drawFlash(context, at)
    const target = own.targetMark === undefined ? undefined : marks.get(own.targetMark)
    const targetAt = selected && target ? project(view, target.position) : undefined
    if (targetAt) {
      context.beginPath()
      context.setLineDash([4, 5])
      context.moveTo(at.x, at.y)
      context.lineTo(targetAt.x, targetAt.y)
      context.lineWidth = 1
      context.strokeStyle = COLOURS.target
      context.stroke()
      context.setLineDash([])
    }
    names.push({ text: ship.name, x: at.x + at.length / 2 + 6, y: at.y + 4, font: selected ? '600 11px system-ui, sans-serif' : '11px system-ui, sans-serif', rank: selected ? 0 : 2 })
  }
  // Smoke over the ships it hides, shells in flight over the smoke, and the star shell burning above it all.
  drawSmoke(context, view, battle.smoke, night)
  // Shells and splashes go on with the clock between views, no further than the war's step in action.
  const now = Math.min(scene.now ?? time, time + ENGAGEMENT_TICK_SECONDS)
  drawTracers(context, view, battle.shells, now, night)
  drawFlares(context, view, battle.starShells, beams, night)
  for (const effect of battle.effects) {
    const at = project(view, effect.position)
    const age = (now - effect.time) / EFFECT_SECONDS
    if (!at || age < 0 || age >= 1) continue
    const size = Math.max(3, ((effect.calibreMm ?? 300) / 100) * 2)
    context.beginPath()
    if (effect.kind === 'splash') {
      context.arc(at.x, at.y, size * (1 + age), 0, Math.PI * 2)
      context.lineWidth = 1.5
      context.strokeStyle = `rgba(${COLOURS.splash}, ${0.9 * (1 - age)})`
      context.stroke()
    } else {
      context.arc(at.x, at.y, size * (effect.kind === 'torpedoHit' ? 2.5 : 1.2), 0, Math.PI * 2)
      context.fillStyle = `rgba(${effect.kind === 'torpedoHit' ? COLOURS.splash : COLOURS.hit}, ${0.9 * (1 - age)})`
      context.fill()
    }
  }
}
