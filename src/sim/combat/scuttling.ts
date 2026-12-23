import { nextRandom } from '../core/random.ts'
import { shipRecord } from '../data/ships.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState } from '../state.ts'
import type { ScuttleMeans, ScuttleTry } from '../unit/taskForce.ts'
import { type Context, applyShellHit, applyTorpedoHit, condition, modelOf, torpedoAlong } from './damage.ts'
import { tableAt } from './gunnery.ts'
import { RELOAD_SECONDS, goesOff, reloadTubes, tntKg, tubesOf } from './torpedo.ts'

/**
 * Sinking a hulk (`doc/simulation/damage.md`, "Sinking a hulk"): by the torpedoes, guns or sea valves there are, through the ordinary damage
 * model, so that she sinks or doesn't as any ship so hit would. Used by those who scuttle her and by those who find her
 * adrift (`disabled.ts`), who fire once for every five-minute look.
 */

/** So many torpedoes are fired, one a look, before she is watched to see if she sinks. */
export const TORPEDOES_A_TRY = 4
/** From this near, in yards, no torpedo misses a stopped ship, and hardly a shell. */
const SINKING_YARDS = 2000
/** Rounds of the main guns to a look, and the most in one try. */
const ROUNDS_A_LOOK = 30
export const ROUNDS_A_TRY = 180

/** The first of a ship's mount groups with a torpedo in it that can be fired. */
function loadedGroup(context: Context, ship: ShipState): number {
  const found = modelOf(context.world.data, ship.id)
  if (!found || found.shipClass.torpedoes.length === 0) return -1
  const { torpedoMounts } = condition(found.shipClass, found.model, ship.damage)
  return found.shipClass.torpedoes.findIndex((group, index) => torpedoMounts[index] === true && context.world.data.torpedoes[group.torpedo] !== undefined && (ship.tubes?.[index] ?? group.mounts * group.tubes) > 0)
}

/** The torpedoes ready in a ship's tubes. */
export function torpedoesReady({ world }: Context, ship: ShipState): number {
  const found = modelOf(world.data, ship.id)
  if (!found) return 0
  const { torpedoMounts } = condition(found.shipClass, found.model, ship.damage)
  return found.shipClass.torpedoes.reduce((sum, group, index) => sum + (torpedoMounts[index] ? (ship.tubes?.[index] ?? group.mounts * group.tubes) : 0), 0)
}

/** The first of a ship's turrets that can still fire, with shells left. */
function loadedTurrets(context: Context, ship: ShipState): number[] {
  const found = modelOf(context.world.data, ship.id)
  if (!found) return []
  const { turrets } = condition(found.shipClass, found.model, ship.damage)
  return found.shipClass.main.flatMap((mount, index) => (turrets[index] && context.world.data.rangeTables[mount.gun] !== undefined && (ship.rounds?.[index] ?? found.model.roundsPerGun[index] ?? 0) >= 1 ? [index] : []))
}

/** How ships could sink a hulk, the first there is: torpedoes, else guns, else, where men of hers are still aboard, her own sea valves. */
export function meansToSink(context: Context, ships: readonly ShipState[], crewAboard: boolean): ScuttleMeans | undefined {
  if (ships.some(ship => loadedGroup(context, ship) >= 0)) return 'torpedoes'
  if (ships.some(ship => loadedTurrets(context, ship).length > 0)) return 'guns'
  return crewAboard ? 'seaValves' : undefined
}

/** Tubes fired at a hulk are loaded again while the ship lies by her, as they are in action. */
export function reloadBeside({ state, world }: Context, ships: readonly ShipState[]): void {
  for (const ship of ships) {
    const shipClass = ship.reloadAt === undefined ? undefined : classOf(world.data, ship.id)
    if (shipClass) reloadTubes(state, ship, shipClass)
  }
}

export function newTry({ state }: Context, means: ScuttleMeans): ScuttleTry {
  return { means, from: nextRandom(state.random, state.seed, 'scuttle') < 0.5 ? 'port' : 'starboard', fired: 0, worked: 0, last: state.time }
}

/** If she goes down now, it is this ship's doing. */
function credit({ world }: Context, by: ShipState, hull: ShipState, says: string): void {
  if (hull.damage) hull.damage.finishing = `${says} ${shipRecord(world.data, by.id)?.name ?? 'one of her own side'}`
}

/** Keeps her own side's hits apart from the enemy's. */
function countOwn(by: ShipState, hull: ShipState, kind: 'shells' | 'torpedoes', hits: number): void {
  if (by.side === hull.side && hull.damage) (hull.damage.ownHits ??= { shells: 0, torpedoes: 0 })[kind] += hits
}

/** One look's worth of a try: a torpedo, or half a minute's shells for every five. Returns the ship that fired, or nothing when the try is spent. */
export function fireOn(context: Context, ships: readonly ShipState[], hull: ShipState, now: ScuttleTry, says: 'Found adrift and sunk by' | 'Scuttled by'): ShipState | undefined {
  const { state, world } = context
  const random = (): number => nextRandom(state.random, state.seed, 'scuttle')
  if (now.means === 'torpedoes') {
    if (now.fired >= TORPEDOES_A_TRY) return undefined
    const by = ships.find(ship => loadedGroup(context, ship) >= 0)
    const shipClass = by && classOf(world.data, by.id)
    if (!by || !shipClass) return undefined
    const index = loadedGroup(context, by)
    const torpedo = world.data.torpedoes[shipClass.torpedoes[index]!.torpedo]!
    tubesOf(by, shipClass)[index]!--
    if ((by.reloads?.[index] ?? 0) > 0) by.reloadAt ??= state.time + RELOAD_SECONDS
    now.fired++
    now.last = state.time
    credit(context, by, hull, says)
    if (goesOff(torpedo, state.time, 1, classOf(world.data, hull.id)?.dimensions.draughtM ?? 5, random)) {
      now.worked++
      countOwn(by, hull, 'torpedoes', 1)
      applyTorpedoHit(context, hull, { along: torpedoAlong(random()), from: now.from, warheadKg: tntKg(torpedo) })
    }
    return by
  }
  if (now.means !== 'guns' || now.fired >= ROUNDS_A_TRY) return undefined
  const by = ships.find(ship => loadedTurrets(context, ship).length > 0)
  const found = by && modelOf(world.data, by.id)
  if (!by || !found) return undefined
  by.rounds ??= [...found.model.roundsPerGun]
  credit(context, by, hull, says)
  let fired = 0
  while (fired < ROUNDS_A_LOOK && !hull.sunk) {
    const turrets = loadedTurrets(context, by)
    if (turrets.length === 0) break
    for (const index of turrets) {
      const mount = found.shipClass.main[index]!
      const line = tableAt(world.data.rangeTables[mount.gun]!, SINKING_YARDS)
      by.rounds[index]! -= 1
      for (let gun = 0; gun < mount.barrels; gun++) {
        fired++
        if (line) applyShellHit(context, hull, { gun: mount.gun, along: 0.05 + 0.9 * random(), from: now.from, angleOfFallDegrees: line.angleOfFallDegrees, sidePenetrationMm: line.sidePenetrationMm, deckPenetrationMm: line.deckPenetrationMm, obliquityDegrees: 20 * random() })
      }
      if (fired >= ROUNDS_A_LOOK) break
    }
  }
  countOwn(by, hull, 'shells', fired)
  now.fired += fired
  now.worked += fired
  now.last = state.time
  return by
}
