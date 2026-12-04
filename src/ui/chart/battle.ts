import type { Navy, ShipType } from '../../sim/data/schema.ts'
import type { DeckState } from '../../sim/view.ts'
import type { BaseView, BattleView, EnemyMark, FlotillaView, ShipOutline, ShipView, TaskForceView } from '../../sim/view.ts'
import { type Position, destination } from '../../sim/world/geometry.ts'
import { type Land, isDrawnLand } from './land.ts'
import { chartLon } from '../../sim/world/extent.ts'
import { paintOf } from './paint.ts'
import { type ChartView, project } from './projection.ts'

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
  wake: 'rgba(255, 255, 255, 0.28)',
  flash: 'rgba(255, 236, 150, 0.9)',
  fire: 'rgba(255, 140, 40, 0.9)',
  smoke: 'rgba(40, 40, 40, 0.45)',
  splash: '255, 255, 255',
  hit: '255, 150, 60',
  torpedo: 'rgba(255, 255, 255, 0.9)',
  enemyTorpedo: 'rgba(255, 120, 100, 0.95)',
  target: 'rgba(255, 220, 94, 0.7)',
}

/** The hull from above: how far along from the stern, and how much of the half beam there. One shape per line, in name order. */
const HULLS = {
  merchant: [[0, 0.6], [0.04, 0.92], [0.18, 1], [0.8, 1], [0.93, 0.6], [1, 0]],
  submarine: [[0, 0], [0.12, 0.6], [0.35, 1], [0.65, 1], [0.9, 0.5], [1, 0]],
  warship: [[0, 0.55], [0.06, 0.85], [0.3, 1], [0.62, 1], [0.84, 0.6], [1, 0]],
} as const satisfies Record<string, readonly (readonly [number, number])[]>

/** The types built as merchant ships are: full in the hull, with a bridge amidships and hatches. */
const MERCHANT: ReadonlySet<ShipType> = new Set(['armedMerchantCruiser', 'cargoShip', 'oiler', 'repairShip', 'seaplaneTender', 'tender', 'transport'])
/** A ship this many pixels long shows her turrets and deck, and this many her whole outline. */
const TURRET_PIXELS = 28
/** A ship out of action is named from this many pixels long. */
const NAME_PIXELS = 24
const DETAIL_PIXELS = 60
/** A carrier this many pixels long shows the aircraft on her deck. */
const AIRCRAFT_PIXELS = 120
/** Ships in port lie in rows off the base: this many to a row, this far apart, in nautical miles. */
const BERTHS_ACROSS = 8
const BERTH_ACROSS_NMI = 0.08
const BERTH_ALONG_NMI = 0.22
const BERTHS_FROM_NMI = 0.3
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
  outline?: ShipOutline
  /** Aircraft on a carrier's deck: those spotted aft to go, and those just down forward. */
  aircraft?: { aft: number; forward: number }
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
function drawHull(context: CanvasRenderingContext2D, view: ChartView, hull: Hull, line: string, time: number): Placed | undefined {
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
  const box = (from: number, to: number, wide: number, centre = 0): void => {
    context.beginPath()
    for (const [aft, right] of [[from, centre - wide], [from, centre + wide], [to, centre + wide], [to, centre - wide]] as const) context.lineTo(...point(aft, right))
    context.closePath()
  }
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
  const shape = hull.type === 'submarine' ? HULLS.submarine : MERCHANT.has(hull.type) ? HULLS.merchant : HULLS.warship
  context.beginPath()
  for (const [along, wide] of shape) context.lineTo(...point(1 - along, wide))
  for (const [along, wide] of [...shape].reverse()) context.lineTo(...point(1 - along, -wide))
  context.closePath()
  context.fillStyle = paint.deck
  context.fill()
  context.lineWidth = 1.2
  context.strokeStyle = line
  context.stroke()
  const outline = hull.outline
  if (at.length < TURRET_PIXELS || !outline) return { ...at, length }
  context.fillStyle = paint.upper
  context.strokeStyle = paint.trim
  const detail = at.length >= DETAIL_PIXELS
  if (outline.deck) {
    // The flight deck to its recorded length and width, set a little back from the bow.
    const from = Math.max(0.02, (1 - outline.deck.length) / 2)
    context.fillStyle = paint.flight
    box(from, from + Math.min(0.96, outline.deck.length), Math.min(1.25, outline.deck.width))
    context.fill()
    context.fillStyle = paint.aircraft
    if (detail) {
      context.lineWidth = 1
      for (let lift = 0; lift < outline.deck.lifts; lift++) {
        const middle = from + (outline.deck.length * (lift + 0.5)) / outline.deck.lifts
        box(middle - 0.025, middle + 0.025, 0.4)
        context.stroke()
      }
      const aircraft = at.length >= AIRCRAFT_PIXELS ? hull.aircraft : undefined
      const dots = (count: number, start: number, step: number): void => {
        for (let each = 0; each < Math.min(count, 36); each++) {
          context.beginPath()
          context.arc(...point(start + Math.floor(each / 3) * step, ((each % 3) - 1) * 0.55), Math.max(1.2, halfBeam * 0.12), 0, Math.PI * 2)
          context.fill()
        }
      }
      if (aircraft) {
        dots(aircraft.aft, from + outline.deck.length - 0.03, -0.035)
        dots(aircraft.forward, from + 0.03, 0.035)
      }
    }
    return { ...at, length }
  }
  if (!detail) {
    for (const turret of outline.turrets) {
      context.beginPath()
      context.arc(...point(turret.station, turret.side * 0.6), Math.max(1.2, halfBeam * 0.5), 0, Math.PI * 2)
      context.fill()
    }
    return { ...at, length }
  }
  // The space between the forward and after turrets, where everything else stands.
  const stations = outline.turrets.filter(turret => turret.side === 0).map(turret => turret.station)
  const fore = Math.max(0.12, ...stations.filter(station => station < 0.5)) + 0.07
  const aft = Math.min(0.9, ...stations.filter(station => station > 0.5)) - 0.07
  const span = Math.max(0.05, aft - fore)
  context.lineWidth = 1
  if (hull.type === 'submarine') {
    box(0.42, 0.54, 0.45)
    context.fill()
  } else if (MERCHANT.has(hull.type)) {
    // A bridge amidships, and hatches before and abaft it.
    box(0.43, 0.57, 0.8)
    context.fill()
    for (const hatch of [0.14, 0.27, 0.68, 0.81]) {
      box(hatch, hatch + 0.07, 0.45)
      context.stroke()
    }
  } else {
    // A bridge at the fore end of that space and a deckhouse at its after end.
    box(fore, fore + span * 0.28, 0.6)
    context.fill()
    box(aft - span * 0.16, aft, 0.5)
    context.fill()
  }
  // Along the middle of that space: torpedo mounts, guns on the centreline, catapults.
  const middle: ('catapult' | 'gun' | 'tubes')[] = [...Array<'tubes'>(Math.min(outline.centreTubes, 4)).fill('tubes'), ...Array<'gun'>(Math.min(outline.centreMounts, 4)).fill('gun'), ...Array<'catapult'>(Math.min(outline.catapults, 2)).fill('catapult')]
  middle.forEach((what, index) => {
    const station = fore + span * (0.36 + (0.44 * (index + 0.5)) / middle.length)
    if (what === 'tubes') {
      box(station - 0.012, station + 0.012, 0.7)
      context.stroke()
    } else if (what === 'gun') {
      context.beginPath()
      context.arc(...point(station, 0), Math.max(1.2, halfBeam * 0.22), 0, Math.PI * 2)
      context.fill()
    } else {
      context.beginPath()
      context.moveTo(...point(station - 0.03, -0.7))
      context.lineTo(...point(station + 0.03, 0.7))
      context.stroke()
    }
  })
  for (const side of [-1, 1]) {
    for (let mount = 0; mount < Math.min(outline.sideMounts, 8); mount++) {
      context.beginPath()
      context.arc(...point(fore + (span * (mount + 0.5)) / Math.min(outline.sideMounts, 8), side * 0.78), Math.max(1.1, halfBeam * 0.16), 0, Math.PI * 2)
      context.fill()
    }
    for (let mount = 0; mount < Math.min(outline.sideTubes, 4); mount++) {
      const station = fore + span * (0.4 + (0.4 * (mount + 0.5)) / Math.min(outline.sideTubes, 4))
      box(station - 0.02, station + 0.02, 0.12, side * 0.5)
      context.stroke()
    }
  }
  // Each turret with its guns laid fore or aft, as she carries them at sea.
  for (const turret of outline.turrets) {
    const toBow = turret.station < 0.5 ? -1 : 1
    const wide = Math.min(0.62, 0.3 + turret.barrels * 0.1)
    context.lineWidth = Math.max(1, halfBeam * 0.09)
    for (let barrel = 0; barrel < turret.barrels; barrel++) {
      const across = turret.side * 0.6 + (turret.barrels === 1 ? 0 : (barrel / (turret.barrels - 1) - 0.5) * wide * 1.2)
      context.beginPath()
      context.moveTo(...point(turret.station, across))
      context.lineTo(...point(turret.station + toBow * 0.065, across))
      context.stroke()
    }
    box(turret.station - 0.022, turret.station + 0.022, wide, turret.side * 0.6)
    context.fill()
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
 * Every ship of the side's, where she is drawn close in: in action where she has steered to; out of action on
 * her station in her task force; in port in rows off the base.
 */
/** How many ships lie in a row: eight, or enough that a large fleet's rows are about as wide as they are deep. */
const berthsAcross = (ships: number): number => Math.max(BERTHS_ACROSS, Math.ceil(Math.sqrt(ships * (BERTH_ALONG_NMI / BERTH_ACROSS_NMI))))

const anchorages = new Map<string, Position>()

/**
 * Where the ships lying at a base are drawn: the head of their rows, in the nearest water the chart draws that
 * has room for them. The record has no berths, so this is for the eye only.
 */
export function anchorageOf(base: BaseView, land: Land): Position {
  // Worked out again when the fleet there has grown or shrunk by a row's worth.
  const key = `${base.id}:${land.fine ? 'fine' : land.coarse ? 'coarse' : 'none'}:${Math.ceil(base.ships.length / BERTHS_ACROSS)}`
  const known = anchorages.get(key)
  if (known) return known
  const across = berthsAcross(base.ships.length)
  const deep = Math.max(1, Math.ceil(base.ships.length / across)) * BERTH_ALONG_NMI
  const wide = across * BERTH_ACROSS_NMI
  /** How much of the rows' ground is water, sampled four by four. */
  const water = (head: Position): number => {
    let clear = 0
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 4; column++) {
        const at = offset(head, 0, 0.08 - ((deep + 0.08) * row) / 3, -0.05 + ((wide + 0.05) * column) / 3)
        if (!isDrawnLand(land, chartLon(at.lon), at.lat)) clear++
      }
    }
    return clear
  }
  let found = offset(base.position, 0, 0, BERTHS_FROM_NMI)
  let best = -1
  search: for (const nmi of [0.3, 0.6, 1, 1.5, 2.5, 4, 6, 9]) {
    for (let bearing = 0; bearing < 360; bearing += 30) {
      // The rows are set out round the place tried, not from it.
      const head = offset(destination(base.position, bearing, nmi), 0, deep / 2, -wide / 2)
      const clear = water(head)
      if (clear <= best) continue
      best = clear
      found = head
      // Near the base with a corner on the shore is better than clear of it miles out.
      if (clear >= 13) break search
    }
  }
  anchorages.set(key, found)
  return found
}

export function shipsShown(taskForces: readonly TaskForceView[], bases: readonly BaseView[], land: Land): ShipShown[] {
  const shown: ShipShown[] = []
  for (const taskForce of taskForces) {
    const under = taskForce.route.length > 0 ? taskForce.speedKnots : 0
    for (const ship of taskForce.ships) {
      if (ship.battle) shown.push({ ship, taskForce, position: ship.battle.position, heading: ship.battle.heading, speedKnots: ship.battle.speedKnots })
      else shown.push({ ship, taskForce, position: offset(taskForce.position, taskForce.heading, ship.station?.ahead ?? 0, ship.station?.right ?? 0), heading: taskForce.heading, speedKnots: under })
    }
  }
  for (const base of bases) {
    if (base.ships.length === 0) continue
    const head = anchorageOf(base, land)
    const across = berthsAcross(base.ships.length)
    base.ships.forEach((ship, index) => {
      shown.push({ ship, baseId: base.id, position: offset(head, 0, -Math.floor(index / across) * BERTH_ALONG_NMI, (index % across) * BERTH_ACROSS_NMI), heading: 0, speedKnots: 0 })
    })
  }
  return shown
}

/** A flotilla's craft close in: each a small hull, four abreast, beside what they are with. */
export function drawCraft(context: CanvasRenderingContext2D, view: ChartView, flotilla: FlotillaView, first: Position, heading: number, time: number): boolean {
  const lengthNmi = flotilla.lengthM / METRES_PER_NMI
  const line = flotilla.own ? COLOURS.own : COLOURS.enemy
  const probe = place(view, { position: first, heading, speedKnots: 0, lengthM: flotilla.lengthM, beamM: flotilla.lengthM / 5, type: 'escort', navy: flotilla.navy })
  // Too small to see as hulls: the caller draws them as dots.
  if (!probe || probe.length < 4) return false
  for (let each = 0; each < Math.min(flotilla.count, 60); each++) {
    const position = offset(first, heading, -Math.floor(each / 4) * lengthNmi * 2.5, -(each % 4) * lengthNmi * 1.2)
    drawHull(context, view, { position, heading, speedKnots: 0, lengthM: flotilla.lengthM, beamM: flotilla.lengthM / 5, type: 'escort', navy: flotilla.navy }, line, time)
  }
  return true
}

/** Draws the chart close in: every ship of the side's, the enemy's in sight, torpedo tracks, splashes and hits. */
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
    const at = drawHull(context, view, mark, COLOURS.enemy, time)
    if (!at) continue
    if (mark.burning) drawFire(context, at)
    if (mark.name) names.push({ text: mark.name, x: at.x + at.length / 2 + 6, y: at.y + 4, font: '11px system-ui, sans-serif', rank: 2, colour: COLOURS.enemy })
  }
  for (const shown of shipsShown(scene.taskForces, scene.bases, scene.land)) {
    const { ship } = shown
    const own = ship.battle
    const selected = ship.id === scene.selectedShipId
    const marked = selected || (scene.selectedShipId === undefined && shown.taskForce !== undefined && shown.taskForce.id === scene.selectedId)
    const deck = ship.deck?.states
    const count = (states: readonly DeckState[]): number => states.reduce((sum, state) => sum + (deck?.[state] ?? []).reduce((all, each) => all + each.count, 0), 0)
    const hull = { position: shown.position, heading: shown.heading, speedKnots: shown.speedKnots, lengthM: ship.lengthM, beamM: ship.beamM, type: ship.type, navy: ship.navy, outline: ship.outline, ...(deck && { aircraft: { aft: count(['spotted', 'ready', 'launching']), forward: count(['recovered']) } }) }
    const at = drawHull(context, view, hull, marked ? COLOURS.selected : COLOURS.own, time)
    if (!at) continue
    if ((ship.damage?.fires ?? 0) > 2) drawFire(context, at)
    if (!own) {
      // Out of action a ship is named once she is large enough to tell from her neighbours.
      if (at.length >= NAME_PIXELS) names.push({ text: ship.name, x: at.x + at.length / 2 + 6, y: at.y + 4, font: selected ? '600 11px system-ui, sans-serif' : '11px system-ui, sans-serif', rank: selected ? 0 : 3 })
      continue
    }
    if (own.firing) {
      context.beginPath()
      context.arc(at.x + at.ux * at.length * 0.2, at.y + at.uy * at.length * 0.2, Math.max(4, at.length * 0.25), 0, Math.PI * 2)
      context.fillStyle = COLOURS.flash
      context.fill()
    }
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
