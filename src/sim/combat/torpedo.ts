import { nextRandom } from '../core/random.ts'
import { timeOfDate } from '../data/check.ts'
import type { ShipClass, Torpedo as TorpedoData } from '../data/schema.ts'
import { radarFit } from '../detect/contacts.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { type Position, destination } from '../world/geometry.ts'
import { isLand } from '../world/landMask.ts'
import { type Condition, applyTorpedoHit } from './damage.ts'
import { nightDoctrine } from './light.ts'
import { YARDS_PER_NMI, bearingTo, offsetNmi, rangeYards, turnTo } from './kinematics.ts'

/**
 * Torpedoes (`doc/simulation/torpedoes.md`). Each is an object with a course, a speed and a run left, launched in a
 * fan at where its target will be, and tested against hull outlines as it goes.
 */

const METRES_PER_NMI = 1852
/** Torpedoes of a fan are this many degrees apart. */
const FAN_DEGREES = 1.5
/** The share of sound torpedoes that fail anyway, and the share each recorded fault still unfixed takes. */
const FAILS = 0.05
const FAULT_FAILS = 0.3
/**
 * What the recorded faults of American torpedoes did (`doc/data/sources.md`). They ran 11 feet deeper than set in the
 * tests of June 1942, give or take; one is set to strike this share of the target's draught above her keel, and passes
 * under her if it runs deeper than that. The contact pistol failed on 70% of square hits in the tests of August 1943
 * and on half as many of glancing ones; and the skippers put the magnetic exploder's early explosions at one in ten.
 */
const DEEP_M = 3.35
const DEEP_SPREAD_M = 1.2
const STRIKES_ABOVE_KEEL = 0.5
const SQUARE_HIT_FAILS = 0.7
const GLANCING_HIT_FAILS = 0.35
const EARLY_FAILS = 0.1
/** The share of a ship's torpedoes that miss and blow up as their run ends. Those at the Java Sea were heard to; how many is judgement, the share that went off early. */
const SPENT_EXPLODES = 0.1
/** Within this range a navy that fires by mounts fires one at a time, with this long before a ship fires the next. */
const BY_MOUNT_YARDS = 6500
const BY_MOUNT_SECONDS = 120
/** A torpedo's exploder arms only after this much of its run. */
export const ARMING_YARDS = 450
/**
 * What a ship judges of her target's speed and course before she fires, wrong by up to so much: a share of the speed,
 * and degrees of course. Half as wrong where a radar plot gives them.
 */
export const JUDGED = { day: { speed: 0.2, course: 15 }, night: { speed: 0.35, course: 30 } }
/** A snap shot, at a ship her fire control has no solution on, is this many times as wrong as one well plotted. */
export const SNAP_SHOT = 2.5
/** Each torpedo wanders off its set course by up to this many degrees. */
export const GYRO_DEGREES = 1
/** Tubes are reloaded this long after firing, where a ship carries reloads. */
export const RELOAD_SECONDS = 20 * 60

type Setting = TorpedoData['settings'][number]

/** The fastest setting that reaches a target a number of yards off, with a margin for the run to where she will be. */
export function settingFor(torpedo: TorpedoData, yards: number): Setting | undefined {
  return [...torpedo.settings].sort((a, b) => b.knots - a.knots).find(setting => setting.rangeYards >= yards * 1.2)
}

/** The furthest a ship's torpedoes run. */
export function torpedoReachYards(world: World, shipClass: ShipClass): number {
  let reach = 0
  for (const group of shipClass.torpedoes) for (const setting of world.data.torpedoes[group.torpedo]?.settings ?? []) reach = Math.max(reach, setting.rangeYards)
  return reach
}

/** The course to steer to meet a target holding her course and speed; undefined if she can't be caught. */
export function leadCourse(from: Position, target: Position, targetHeading: number, targetKnots: number, knots: number): number | undefined {
  const { east, north } = offsetNmi(from, target)
  const h = (targetHeading * Math.PI) / 180
  const ve = targetKnots * Math.sin(h)
  const vn = targetKnots * Math.cos(h)
  // |r + v t| = s t
  const a = ve * ve + vn * vn - knots * knots
  const b = 2 * (east * ve + north * vn)
  const c = east * east + north * north
  let t: number
  if (Math.abs(a) < 1e-9) {
    if (b >= 0) return undefined
    t = -c / b
  } else {
    const root = b * b - 4 * a * c
    if (root < 0) return undefined
    const first = (-b - Math.sqrt(root)) / (2 * a)
    const second = (-b + Math.sqrt(root)) / (2 * a)
    t = Math.min(first > 0 ? first : Infinity, second > 0 ? second : Infinity)
    if (!Number.isFinite(t)) return undefined
  }
  return ((Math.atan2(east + ve * t, north + vn * t) * 180) / Math.PI + 360) % 360
}

/** The torpedoes in a ship's tubes, by mount group, counted from her class's fit the first time they are wanted. */
export function tubesOf(ship: ShipState, shipClass: ShipClass): number[] {
  ship.tubes ??= shipClass.torpedoes.map(group => group.mounts * group.tubes)
  ship.reloads ??= shipClass.torpedoes.map(group => group.reloads)
  return ship.tubes
}

/** Whether a ship has a torpedo left that could be fired. */
export function hasTorpedoes(ship: ShipState, shipClass: ShipClass): boolean {
  return shipClass.torpedoes.length > 0 && !ship.damage?.jettisoned && (ship.tubes ?? [1]).some(count => count > 0)
}

/** A ship fires what torpedoes bear at a target. Returns how many she launched. */
export function launchTorpedoes(state: SimState, world: World, ship: ShipState, shipClass: ShipClass, state_: Condition, target: ShipState, night: boolean): number {
  const own = ship.battle
  const enemy = target.battle
  if (!own || !enemy) return 0
  const tubes = tubesOf(ship, shipClass)
  const yards = rangeYards(own.position, enemy.position)
  const relative = (bearingTo(own.position, enemy.position) - own.heading + 360) % 360
  // Tubes fire on the beam: not within 25 degrees of the bow or the stern.
  const off = Math.abs(turnTo(0, relative))
  if (off < 25 || off > 155) return 0
  const doctrine = nightDoctrine(world.data, shipClass.navy, state.time, ship.id)
  const byMount = night && doctrine.torpedoesByMount === true && yards < BY_MOUNT_YARDS
  if (byMount && own.torpedoesAt !== undefined && state.time - own.torpedoesAt < BY_MOUNT_SECONDS) return 0
  let launched = 0
  shipClass.torpedoes.forEach((group, index) => {
    const torpedo = world.data.torpedoes[group.torpedo]
    const loaded = tubes[index] as number
    if (!torpedo || loaded <= 0 || !state_.torpedoMounts[index]) return
    const setting = settingFor(torpedo, yards)
    if (!setting) return
    // Tubes along the sides fire only to their own side, half of them: those of the side last fired on are empty.
    const beam = relative < 180 ? 'starboard' : 'port'
    const sides = group.placing !== 'centreline'
    if (sides && ship.firedSides?.[index] === beam) return
    const bearing = sides ? Math.min(loaded, Math.ceil((group.mounts * group.tubes) / 2)) : loaded
    const count = byMount ? Math.min(bearing, group.tubes) : bearing
    const random = (): number => nextRandom(state.random, state.seed, 'torpedo')
    const judged = JUDGED[night ? 'night' : 'day']
    const solution = own.targetId === target.id ? own.solution : 0.1
    // Radar halves the error only in a navy that keeps a plot by it: before that nobody turned echoes into a course and speed.
    const plotted = state_.radar && radarFit(world.data, ship.id, state.time).gunnery && doctrine.radarPlot
    const share = (plotted ? 0.5 : 1) * (SNAP_SHOT - (SNAP_SHOT - 1) * Math.min(1, solution / 0.6))
    const course = leadCourse(own.position, enemy.position, enemy.heading + (random() + random() - 1) * judged.course * share, enemy.speedKnots * (1 + (random() + random() - 1) * judged.speed * share), setting.knots)
    if (course === undefined) return
    for (let n = 0; n < count; n++) {
      state.torpedoes.push({
        id: state.nextId++,
        side: ship.side,
        firerId: ship.id,
        torpedo: group.torpedo,
        position: { ...own.position },
        course: (course + (random() * 2 - 1) * GYRO_DEGREES + (n - (count - 1) / 2) * FAN_DEGREES + 360) % 360,
        knots: setting.knots,
        runLeftNmi: setting.rangeYards / YARDS_PER_NMI,
        armsInNmi: ARMING_YARDS / YARDS_PER_NMI,
      })
    }
    tubes[index] = loaded - count
    if (sides) (ship.firedSides ??= shipClass.torpedoes.map(() => null))[index] = beam
    launched += count
    own.torpedoesAt = state.time
    ;(own.torpedoesDue ??= {})[target.id] = Math.round(state.time + (yards / YARDS_PER_NMI / setting.knots) * 3600)
    if (((ship.reloads as number[])[index] as number) > 0 && ship.reloadAt === undefined) ship.reloadAt = state.time + RELOAD_SECONDS
  })
  return launched
}

/** Reloads a ship's tubes when the time has come. */
export function reloadTubes(state: SimState, ship: ShipState, shipClass: ShipClass): void {
  if (ship.reloadAt === undefined || ship.reloadAt > state.time || !ship.tubes || !ship.reloads) return
  delete ship.reloadAt
  delete ship.firedSides
  shipClass.torpedoes.forEach((group, index) => {
    const space = group.mounts * group.tubes - (ship.tubes as number[])[index]!
    const loaded = Math.min(space, (ship.reloads as number[])[index] as number)
    ;(ship.tubes as number[])[index]! += loaded
    ;(ship.reloads as number[])[index]! -= loaded
  })
}

/** A torpedo's warhead, in kilograms of TNT. */
export const tntKg = (torpedo: TorpedoData): number => torpedo.warheadKg * (torpedo.tntFactor ?? 1)

/** The chance a torpedo of a type runs as it should and works when it hits, at a time. */
export function reliability(torpedo: TorpedoData, time: number): number {
  let works = 1 - FAILS
  for (const fault of torpedo.faults) if (fault.effect !== 'circular' && (fault.until === undefined || timeOfDate(fault.until) > time)) works *= 1 - (fault.share ?? FAULT_FAILS)
  return works
}

/**
 * Whether a torpedo that meets a hull goes off: `square` is how square on it strikes, 1 on the beam and 0 along her
 * side, and `draughtM` how deep she lies. A fault whose effect isn't given takes its share of all hits.
 */
export function goesOff(torpedo: TorpedoData, time: number, square: number, draughtM: number, random: () => number): boolean {
  if (random() < FAILS) return false
  for (const fault of torpedo.faults) {
    // One that circles does it as it runs, not as it strikes (`submarineTubes.ts`).
    if (fault.effect === 'circular' || (fault.until !== undefined && timeOfDate(fault.until) <= time)) continue
    if (fault.effect === 'deep') {
      if (DEEP_M + (random() + random() - 1) * 2 * DEEP_SPREAD_M > STRIKES_ABOVE_KEEL * draughtM) return false
    } else if (random() < (fault.effect === 'contactSquare' ? GLANCING_HIT_FAILS + (SQUARE_HIT_FAILS - GLANCING_HIT_FAILS) * square : fault.effect === 'early' ? EARLY_FAILS : fault.share ?? FAULT_FAILS)) return false
  }
  return true
}

export interface TorpedoEvent {
  /** `spent`: it blew up at the end of its run, having hit nothing. */
  kind: 'dud' | 'hit' | 'spent'
  /** The ship it struck; none for one spent. */
  shipId: string
  position: Position
  side: 'allies' | 'japan'
  /** The ship that fired it, where one did. */
  firerId?: string
  /** An air torpedo's flight and section. */
  air?: { flightId: number; section: number }
  /** The spread it was of, where a submarine fired it. */
  spread?: number
}

/** Runs every torpedo on for a number of seconds, and explodes those that meet an enemy hull. */
export function stepTorpedoes(state: SimState, world: World, targets: ShipState[], seconds: number): TorpedoEvent[] {
  const events: TorpedoEvent[] = []
  if (state.torpedoes.length === 0) return events
  const kept: typeof state.torpedoes = []
  for (const torpedo of state.torpedoes) {
    if (torpedo.circles !== undefined) torpedo.course = (torpedo.course + torpedo.circles * seconds + 360) % 360
    const stepNmi = Math.min(torpedo.runLeftNmi, (torpedo.knots * seconds) / 3600)
    const samples = Math.max(1, Math.ceil((stepNmi * METRES_PER_NMI) / 6))
    let struck: ShipState | undefined
    let along = 0
    let across = 0
    let at = torpedo.position
    const near = targets.filter(ship => ship.side !== torpedo.side && ship.battle && !ship.sunk && rangeYards(torpedo.position, ship.battle.position) < 700 + stepNmi * YARDS_PER_NMI)
    for (let sample = 1; sample <= samples && !struck && near.length > 0; sample++) {
      at = destination(torpedo.position, torpedo.course, (stepNmi * sample) / samples)
      for (const ship of near) {
        const shipClass = classOf(world.data, ship.id)
        if (!shipClass || !ship.battle) continue
        const offset = offsetNmi(ship.battle.position, at)
        const h = (ship.battle.heading * Math.PI) / 180
        along = (offset.east * Math.sin(h) + offset.north * Math.cos(h)) * METRES_PER_NMI
        across = (offset.east * Math.cos(h) - offset.north * Math.sin(h)) * METRES_PER_NMI
        if (Math.abs(along) <= shipClass.dimensions.lengthM / 2 && Math.abs(across) <= shipClass.dimensions.beamM / 2) {
          struck = ship
          along = 0.5 - along / shipClass.dimensions.lengthM
          break
        }
      }
    }
    if (struck) {
      const data = world.data.torpedoes[torpedo.torpedo]
      // One dropped from the air was tried for its faults as it went in (`air/drop.ts`).
      const works = data !== undefined && torpedo.armsInNmi === undefined && (torpedo.air !== undefined || goesOff(data, state.time, Math.abs(Math.sin(((torpedo.course - (struck.battle?.heading ?? 0)) * Math.PI) / 180)), classOf(world.data, struck.id)?.dimensions.draughtM ?? 5, () => nextRandom(state.random, state.seed, 'torpedo')))
      events.push({ kind: works ? 'hit' : 'dud', shipId: struck.id, position: { ...at }, side: torpedo.side, ...(torpedo.air ? { air: torpedo.air } : { firerId: torpedo.firerId }), ...(torpedo.spread !== undefined && { spread: torpedo.spread }) })
      if (works && data) applyTorpedoHit({ state, world }, struck, { along, from: across > 0 ? 'starboard' : 'port', warheadKg: tntKg(data) })
      continue
    }
    torpedo.position = destination(torpedo.position, torpedo.course, stepNmi)
    torpedo.runLeftNmi -= stepNmi
    if (torpedo.armsInNmi !== undefined && (torpedo.armsInNmi -= stepNmi) <= 0) delete torpedo.armsInNmi
    if (torpedo.runLeftNmi <= 1e-6 && !torpedo.air && torpedo.spread === undefined && nextRandom(state.random, state.seed, 'torpedoSpent') < SPENT_EXPLODES) events.push({ kind: 'spent', shipId: '', position: { ...torpedo.position }, side: torpedo.side, firerId: torpedo.firerId })
    if (torpedo.runLeftNmi > 1e-6 && !isLand(world.mask, torpedo.position.lat, torpedo.position.lon)) kept.push(torpedo)
  }
  state.torpedoes = kept
  return events
}
