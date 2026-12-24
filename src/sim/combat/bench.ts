import type { SimTime } from '../core/clock.ts'
import { shipRecord } from '../data/ships.ts'
import { type SimState, type World, createState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { detect } from '../detect/contacts.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, destination } from '../world/geometry.ts'
import { condition, modelOf } from './damage.ts'
import { updateEngagements } from './engagement.ts'

/**
 * The harness the historical benches run in (`doc/verification.md`): the forces of a recorded action put where
 * they were, left to fight on their own, and what became of them counted. Used by tests and `scripts/bench.ts`
 * only; nothing the player can open.
 */
export interface BenchForce {
  side: Side
  name: string
  position: Position
  heading: number
  speedKnots: number
  ships: string[]
  /**
   * The track it steered on the day, which it follows whatever happens, its ships firing as they can. Unset, it is
   * bound along its heading and fights as the AI would.
   */
  track?: Position[]
  /**
   * The way it went on the day, by where it turned, which it leaves to fight or to keep clear of the enemy as the AI
   * would. Past the last point it goes on as it was going.
   */
  bound?: Position[]
  /** Whether a force on a track fires its torpedoes when they bear, as one fighting on its own always does. */
  torpedoes?: boolean
  /** It holds its gunfire for this many minutes, as a force did that meant its torpedoes to arrive first. */
  gunsAfterMinutes?: number
  /** Not at action stations and not expecting an enemy, so it fires only some minutes after it is first hit. */
  surprised?: boolean
}

export interface BenchOutcome {
  sunk: string[]
  /** Of those sunk, the ones their own side finished off. */
  scuttled: string[]
  /** Ships afloat and abandoned: lost, and not yet sunk or scuttled. */
  abandoned: string[]
  /** Ships left unable to make half their speed or to fire their main battery. */
  crippled: string[]
  /** Ships hit at all. */
  hit: string[]
  shells: number
  torpedoes: number
  /** Shell and torpedo hits taken. */
  shellHits: number
  torpedoHits: number
}

/** How long the guns were firing: the minutes with shells in the air, and the last of them. */
export interface BenchFire {
  minutes: number
  last: number
}

/** A force's track, or the way it was bound, carried on the way it was last going far enough that it never arrives. */
function onwards(force: BenchForce): Position[] {
  const track = [force.position, ...(force.track ?? force.bound ?? [])]
  const last = track.at(-1) as Position
  const before = track.at(-2)
  const heading = before ? bearingDegrees(before, last) : force.heading
  return [...track.slice(1).map(point => ({ ...point })), destination(last, heading, 300)]
}

export function benchState(world: World, seed: number, time: SimTime, forces: BenchForce[]): SimState {
  const state = createState(seed, time)
  for (const force of forces) {
    const taskForce: TaskForce = {
      id: state.nextId++,
      side: force.side,
      name: force.name,
      position: { ...force.position },
      heading: force.heading,
      speedKnots: force.speedKnots,
      shipIds: [...force.ships],
      outOfFuel: false,
      // Far enough along its heading that it never arrives.
      route: onwards(force),
    }
    // The order to fire torpedoes stands for ten minutes from when it is given, so it is given for an hour on.
    if (force.track) taskForce.orders = { auto: false, ...(force.torpedoes && { launchOrdered: time + 3600 }), ...(force.gunsAfterMinutes !== undefined && { holdFireUntil: time + force.gunsAfterMinutes * 60 }) }
    taskForce.readyAt = force.surprised ? time + 1e9 : time
    state.taskForces.push(taskForce)
    for (const id of force.ships) {
      if (!shipRecord(world.data, id)) throw new Error(`The bench names a ship the data doesn't have: "${id}".`)
    }
    for (const id of force.ships) state.ships.push({ id, side: force.side, fuelTons: 1000, taskForceId: taskForce.id })
  }
  return state
}

/**
 * Opens a bench as the action opened: what each side has in sight is made out at once and the forces are in action,
 * instead of steaming on into each other until the next look round, minutes later.
 */
export function openBench(world: World, state: SimState): void {
  detect(state, world)
  updateEngagements(state, world)
}

/** Plays a bench for a number of minutes and counts what happened to each side. */
export function runBench(world: World, state: SimState, minutes: number): Record<Side, BenchOutcome> & { fire: BenchFire } {
  const outcome: Record<Side, BenchOutcome> & { fire: BenchFire } = { fire: { minutes: 0, last: 0 }, allies: { sunk: [], scuttled: [], abandoned: [], crippled: [], hit: [], shells: 0, torpedoes: 0, shellHits: 0, torpedoHits: 0 }, japan: { sunk: [], scuttled: [], abandoned: [], crippled: [], hit: [], shells: 0, torpedoes: 0, shellHits: 0, torpedoHits: 0 } }
  openBench(world, state)
  for (let minute = 1; minute <= minutes; minute++) {
    advanceSeconds(state, world, 60)
    if (state.salvos.length > 0) Object.assign(outcome.fire, { minutes: outcome.fire.minutes + 1, last: minute })
  }
  for (const ship of state.ships) {
    const found = modelOf(world.data, ship.id)
    if (!found) continue
    const side = outcome[ship.side]
    if (ship.rounds) side.shells += found.shipClass.main.reduce((sum, turret, index) => sum + turret.barrels * ((found.model.roundsPerGun[index] as number) - ((ship.rounds as number[])[index] as number)), 0)
    if (ship.tubes) side.torpedoes += found.shipClass.torpedoes.reduce((sum, group, index) => sum + group.mounts * group.tubes + group.reloads - ((ship.tubes as number[])[index] as number) - ((ship.reloads as number[])[index] as number), 0)
    side.shellHits += ship.damage?.shellHits ?? 0
    side.torpedoHits += ship.damage?.torpedoHits ?? 0
    if (ship.sunk) {
      side.sunk.push(ship.id)
      if (ship.sunk.how.startsWith('Scuttled')) side.scuttled.push(ship.id)
    }
    else if (ship.damage?.abandoned !== undefined) side.abandoned.push(ship.id)
    else if (ship.damage) {
      side.hit.push(ship.id)
      const now = condition(found.shipClass, found.model, ship.damage)
      if (now.maxSpeedKnots < found.shipClass.machinery.maxSpeedKnots * 0.5 || !now.turrets.some(Boolean)) side.crippled.push(ship.id)
    }
  }
  return outcome
}
