import type { ShipType } from '../../sim/data/schema.ts'
import type { BattleView, EnemyMark, ShipView, TaskForceView } from '../../sim/view.ts'
import { type Position, destination } from '../../sim/world/geometry.ts'
import { type ChartView, project } from './projection.ts'

/** Ships are drawn one by one from this many pixels to a degree; further out a task force is one mark. */
export const BATTLE_SCALE = 1500
/** A ship is drawn to scale once she is this many pixels long; smaller, as a mark of this size on her heading. */
const OUTLINE_PIXELS = 10
const METRES_PER_NMI = 1852
/** Splashes and hits fade over this many seconds. */
const EFFECT_SECONDS = 12

export interface BattleScene {
  taskForces: readonly TaskForceView[]
  battle: BattleView
  time: number
  selectedShipId: string | undefined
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
  wake: 'rgba(255, 255, 255, 0.45)',
  flash: 'rgba(255, 236, 150, 0.9)',
  fire: 'rgba(255, 140, 40, 0.9)',
  smoke: 'rgba(40, 40, 40, 0.45)',
  splash: '255, 255, 255',
  hit: '255, 150, 60',
  torpedo: 'rgba(255, 255, 255, 0.9)',
  enemyTorpedo: 'rgba(255, 120, 100, 0.95)',
  target: 'rgba(255, 220, 94, 0.7)',
}

/** The hull from above: how far along from the stern, and how much of the half beam there. */
const HULL: readonly (readonly [number, number])[] = [[0, 0.55], [0.06, 0.85], [0.3, 1], [0.62, 1], [0.84, 0.6], [1, 0]]

interface Hull {
  position: Position
  heading: number
  speedKnots: number
  lengthM: number
  beamM: number
  type: ShipType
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

function place(view: ChartView, hull: Hull): Placed | undefined {
  const half = hull.lengthM / METRES_PER_NMI / 2
  const centre = project(view, hull.position)
  const bow = project(view, destination(hull.position, hull.heading, half))
  if (!centre || !bow) return undefined
  const dx = bow.x - centre.x
  const dy = bow.y - centre.y
  const reach = Math.hypot(dx, dy)
  if (reach === 0) return { x: centre.x, y: centre.y, ux: 0, uy: -1, length: 0 }
  return { x: centre.x, y: centre.y, ux: dx / reach, uy: dy / reach, length: reach * 2 }
}

function isCarrier(type: ShipType): boolean {
  return type === 'fleetCarrier' || type === 'lightCarrier' || type === 'escortCarrier'
}

/** Draws one ship from above, to scale where she is large enough to see, and returns where she was drawn. */
function drawHull(context: CanvasRenderingContext2D, view: ChartView, hull: Hull, colours: { line: string; fill: string }, turrets: readonly number[]): Placed | undefined {
  const at = place(view, hull)
  if (!at) return undefined
  const { x, y, ux, uy } = at
  // To starboard is a quarter turn clockwise of ahead, on a screen whose y runs down.
  const vx = -uy
  const vy = ux
  const length = Math.max(at.length, OUTLINE_PIXELS)
  const halfBeam = Math.max(1.8, (length * hull.beamM) / hull.lengthM / 2)
  if (hull.speedKnots > 1) {
    const wake = length * (0.5 + hull.speedKnots / 20)
    context.beginPath()
    context.moveTo(x - ux * (length / 2), y - uy * (length / 2))
    context.lineTo(x - ux * (length / 2 + wake), y - uy * (length / 2 + wake))
    context.lineWidth = Math.max(1, halfBeam * 0.8)
    context.strokeStyle = COLOURS.wake
    context.stroke()
  }
  context.beginPath()
  HULL.forEach(([along, wide], index) => {
    const px = x + ux * (along - 0.5) * length + vx * wide * halfBeam
    const py = y + uy * (along - 0.5) * length + vy * wide * halfBeam
    if (index === 0) context.moveTo(px, py)
    else context.lineTo(px, py)
  })
  for (const [along, wide] of [...HULL].reverse()) context.lineTo(x + ux * (along - 0.5) * length - vx * wide * halfBeam, y + uy * (along - 0.5) * length - vy * wide * halfBeam)
  context.closePath()
  context.fillStyle = colours.fill
  context.fill()
  context.lineWidth = 1.2
  context.strokeStyle = colours.line
  context.stroke()
  if (at.length >= 28) {
    context.fillStyle = colours.line
    if (isCarrier(hull.type)) {
      // The flight deck, a little short of the bow and stern.
      context.globalAlpha = 0.35
      context.beginPath()
      for (const [along, side] of [[0.04, 1], [0.94, 1], [0.94, -1], [0.04, -1]] as const) context.lineTo(x + ux * (along - 0.5) * length + vx * side * halfBeam * 0.9, y + uy * (along - 0.5) * length + vy * side * halfBeam * 0.9)
      context.closePath()
      context.fill()
      context.globalAlpha = 1
    }
    for (const station of turrets) {
      context.beginPath()
      context.arc(x + ux * (0.5 - station) * length, y + uy * (0.5 - station) * length, Math.max(1.2, halfBeam * 0.5), 0, Math.PI * 2)
      context.fill()
    }
  }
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

/** Every ship of the side's in action, with the task force she is in. */
export function shipsInAction(taskForces: readonly TaskForceView[]): { ship: ShipView; taskForce: TaskForceView }[] {
  return taskForces.flatMap(taskForce => taskForce.ships.filter(ship => ship.battle).map(ship => ({ ship, taskForce })))
}

/** Draws the fighting: every ship in action, the enemy's in sight, torpedo tracks, splashes and hits. */
export function drawBattle(context: CanvasRenderingContext2D, view: ChartView, scene: BattleScene, names: ChartName[]): void {
  const { battle, time } = scene
  const marks = new Map<number, EnemyMark>(battle.marks.map(mark => [mark.mark, mark]))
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
    const at = drawHull(context, view, mark, { line: COLOURS.enemy, fill: COLOURS.enemyFill }, [])
    if (!at) continue
    if (mark.burning) drawFire(context, at)
    if (mark.name) names.push({ text: mark.name, x: at.x + at.length / 2 + 6, y: at.y + 4, font: '11px system-ui, sans-serif', rank: 2, colour: COLOURS.enemy })
  }
  for (const { ship } of shipsInAction(scene.taskForces)) {
    const own = ship.battle
    if (!own) continue
    const selected = ship.id === scene.selectedShipId
    const hull = { ...own, lengthM: ship.lengthM, beamM: ship.beamM, type: ship.type }
    const at = drawHull(context, view, hull, { line: selected ? COLOURS.selected : COLOURS.own, fill: COLOURS.ownFill }, ship.turretStations)
    if (!at) continue
    if (own.firing) {
      context.beginPath()
      context.arc(at.x + at.ux * at.length * 0.2, at.y + at.uy * at.length * 0.2, Math.max(4, at.length * 0.25), 0, Math.PI * 2)
      context.fillStyle = COLOURS.flash
      context.fill()
    }
    if ((ship.damage?.fires ?? 0) > 2) drawFire(context, at)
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
  for (const effect of battle.effects) {
    const at = project(view, effect.position)
    const age = (time - effect.time) / EFFECT_SECONDS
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
