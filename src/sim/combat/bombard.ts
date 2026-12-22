import { damageField } from '../air/attack.ts'
import type { Base, GameData, ShipClass } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import { shipsById } from '../logistics/fuel.ts'
import { inBattle } from '../logistics/convoy.ts'
import { OFF_BASE_NMI } from '../logistics/supply.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import { gunsOf, shellGuns } from '../land/guns.ts'
import { MEN_BESIDE, STORES_BURNED_TONS, type ShoreTarget, burnStores, shellTroops } from '../land/targets.ts'
import { lightAt } from '../world/sky.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { condition, modelOf } from './damage.ts'
import type { ShipModel } from './shipModel.ts'
import { aimAshore, yardsOff } from './shore.ts'

/**
 * Ships' guns on an airfield (`doc/simulation/gunnery.md`, "Bombardment"): the shells count as so many bombs, and the
 * field takes them as it takes bombs. The three fitted figures are from the one bombardment whose rounds, minutes and
 * result were opened: Kongō and Haruna on Henderson Field, 13 to 14 October 1942.
 */

/** Guns of this calibre or more are worth firing at a field. */
const BOMBARD_CALIBRE_MM = 120
/** The share of its rated rounds a minute a gun fires. */
export const BOMBARD_RATE = 0.37
/** The rounds a gun fires, 973 between their sixteen, and never more than this share of what she has: the rest is for a fight on the way home. */
const BOMBARD_ROUNDS = 61
export const BOMBARD_SHARE = 0.77
const toFire = (rounds: number): number => Math.min(BOMBARD_ROUNDS, Math.floor(rounds * BOMBARD_SHARE))
/** A shell's weight counts for this share of the same weight of bombs. */
const SHELL_AS_BOMBS = 0.14
const BOMBARD_MINUTES = 90
/** Damage to a field for a unit of effect, what puts it out, and what is mended in a day (`damageField`, `repairAirfields`). */
const DAMAGE_PER_EFFECT = 0.008
const FIELD_OUT = 0.5
const MENDED_A_DAY = 0.5
export const FIELD_OUT_EFFECT = FIELD_OUT / DAMAGE_PER_EFFECT

/** A bombardment under way: since when, for how many minutes, the rounds fired and their effect, and what each ship has left to fire, by turret. */
export interface Bombardment {
  base: string
  what: ShoreTarget
  began: number
  minutes: number
  rounds: number
  effect: number
  /** The field had been hit before, and its aircraft are dispersed. */
  dispersed: boolean
  left: Record<string, number[]>
  /** The aircraft wrecked on the ground, the guns put out, the tons burned or the men lost: their side is told. */
  wrecked?: number
}

/** The effect of one round of a gun on a field: nothing for a gun too small. */
export function effectOf(data: GameData, gunId: string): number {
  const gun = data.guns[gunId]
  if (!gun || gun.calibreMm < BOMBARD_CALIBRE_MM) return 0
  const shell = gun.shells.find(each => each.kind === 'highExplosive') ?? gun.shells[0]
  return shell ? (shell.weightKg / 500) * SHELL_AS_BOMBS : 0
}

/** What the rounds a ship could spare would do to a field: every turret firing, with full magazines unless told. */
export function shareWorth(data: GameData, shipId: string, rounds?: readonly number[]): number {
  const found = modelOf(data, shipId)
  if (!found) return 0
  return found.shipClass.main.reduce((sum, turret, index) => sum + turret.barrels * toFire(rounds?.[index] ?? found.model.roundsPerGun[index] ?? 0) * effectOf(data, turret.gun), 0)
}

/** A ship's turrets that work and have a gun worth firing at a field. */
export function working(world: World, ship: ShipState): { shipClass: ShipClass; model: ShipModel; full: readonly number[]; rounds: readonly number[]; turrets: number[] } | undefined {
  const found = modelOf(world.data, ship.id)
  if (!found || ship.sunk) return undefined
  const now = ship.damage && condition(found.shipClass, found.model, ship.damage)
  const rounds = ship.rounds ?? found.model.roundsPerGun
  const turrets = found.shipClass.main.flatMap((turret, index) => ((!now || now.turrets[index]) && (rounds[index] ?? 0) >= 1 && effectOf(world.data, turret.gun) > 0 ? [index] : []))
  return { shipClass: found.shipClass, model: found.model, full: found.model.roundsPerGun, rounds, turrets }
}

/** The side whose men, guns and stores a bombardment of a base falls on: its holder, or the enemy ashore on one of the firer's own. */
const underFire = (base: BaseState, by: Side): Side | undefined => (base.side !== by ? base.side : base.ashore?.side)

/**
 * Why a force can't be ordered to fire at some part of a base, or undefined if it can: anything at an enemy's, and at
 * one of its own side's only the enemy's men ashore on it.
 */
export function cannotBombard(record: Base, base: BaseState, by: Side, what: ShoreTarget): string | undefined {
  if (base.side === by) return what !== 'troops' ? 'That base is yours.' : base.ashore ? undefined : 'No enemy is ashore there.'
  return what === 'airfield' && !record.airfield ? 'There is no airfield there.' : undefined
}

/** Orders a task force to bombard some part of the base it lies off. Returns why not, if it can't. */
export function orderBombardment(state: SimState, world: World, taskForce: TaskForce, baseId: string, what: ShoreTarget = 'airfield'): string | undefined {
  const record = world.data.bases[baseId]
  const base = state.bases.find(candidate => candidate.id === baseId)
  if (!record || !base) return 'No such base.'
  const cannot = cannotBombard(record, base, taskForce.side, what)
  if (cannot !== undefined) return cannot
  if (distanceNmi(taskForce.position, record.position) > OFF_BASE_NMI) return `The task force must be within ${OFF_BASE_NMI} nautical miles of the base to bombard it.`
  if (inBattle(state, taskForce.id)) return 'The task force is in battle.'
  // Another target at the same base: what is left of the bombardment is fired at that.
  if (taskForce.bombarding?.base === baseId) {
    if (taskForce.bombarding.what === what) return undefined
    endBombardment(state, world, taskForce)
  }
  const index = shipsById(state)
  const left: Record<string, number[]> = {}
  for (const id of taskForce.shipIds) {
    const ship = index.get(id)
    const able = ship && working(world, ship)
    if (!able || able.turrets.length === 0) continue
    left[id] = able.shipClass.main.map((_, turret) => (able.turrets.includes(turret) ? toFire(able.rounds[turret] as number) : 0))
  }
  if (Object.keys(left).length === 0) return `No ship of it has a gun of ${BOMBARD_CALIBRE_MM} mm or more with rounds left.`
  taskForce.bombarding = { base: baseId, what, began: state.time, minutes: 0, rounds: 0, effect: 0, dispersed: base.bombed !== undefined, left }
  taskForce.route = []
  return undefined
}

/** Ends a bombardment: both sides are told of it, and the firer reckons from the rounds it fired whether the field is out. */
export function endBombardment(state: SimState, world: World, taskForce: TaskForce): void {
  const { bombarding } = taskForce
  if (!bombarding) return
  delete taskForce.bombarding
  const record = world.data.bases[bombarding.base]
  const base = state.bases.find(each => each.id === bombarding.base)
  if (!record || !base || bombarding.rounds === 0) return
  const belief = bombarding.effect * DAMAGE_PER_EFFECT
  const fields = state.estimates[taskForce.side].fields
  const { what } = bombarding
  if (what === 'airfield' && belief > FIELD_OUT && record.airfield) {
    const until = state.time + ((Math.min(1, belief) - FIELD_OUT) / MENDED_A_DAY) * 86_400
    const field = (fields[base.id] ??= { aircraft: 0, asOf: state.time })
    field.outUntil = Math.max(field.outUntil ?? -Infinity, until)
  }
  const minutes = Math.round(bombarding.minutes)
  tell(state, { side: taskForce.side, kind: 'bombardment', baseId: base.id, taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...record.position }, detail: `${bombarding.rounds.toLocaleString('en-GB')} rounds fired in ${minutes} minutes. Fires were seen.` })
  const wrecked = Math.round(bombarding.wrecked ?? 0)
  const hurt = underFire(base, taskForce.side)
  if (!hurt) return
  const out = (base.airfieldDamage ?? 0) >= FIELD_OUT
  tell(state, { side: hurt, kind: 'bombardment', baseId: base.id, position: { ...record.position }, detail: `shelled from the sea for ${minutes} minutes${WHAT_IT_DID[what](wrecked.toLocaleString('en-GB'))}${what === 'airfield' && out ? ', and the field is out of action' : ''}.` })
}

/** What the other side is told an amount of damage was, by what was fired at. */
const WHAT_IT_DID: Record<ShoreTarget, (count: string) => string> = {
  airfield: count => `; ${count} aircraft wrecked on the ground`,
  guns: count => `; ${count} guns put out of action`,
  stores: count => `; ${count} tons of stores and oil burned`,
  troops: count => `; ${count} men lost`,
}

/** An hour's fire falls on what it was aimed at. A field and dumps are large and hit from any range; guns and men are small. Returns what it did. */
function strike(state: SimState, world: World, base: BaseState, taskForce: TaskForce, { what, dispersed }: Bombardment, effect: number): number {
  const at = world.data.bases[base.id]?.position ?? taskForce.position
  const aim = aimAshore(yardsOff(world, base.id, taskForce.position), lightAt(state.time, at).daylight < 0.5)
  if (what === 'troops') return shellTroops(base, underFire(base, taskForce.side) ?? base.side, effect, aim)
  if (what === 'stores') return burnStores(base, effect)
  if (what === 'guns') {
    // Those that have shown themselves in the last hour first, then the rest.
    const shown = base.batteries?.filter(each => each.rounds !== undefined).map(each => each.entry) ?? []
    return shellGuns(state, world, base, effect, aim, shown.length > 0 && gunsOf(state, world, base).some(each => shown.includes(each.entry) && each.working > 0) ? shown : undefined)
  }
  shellTroops(base, base.side, effect * MEN_BESIDE, 1)
  base.suppliesTons -= Math.min(base.suppliesTons / 2, effect * STORES_BURNED_TONS)
  return world.data.bases[base.id]?.airfield ? damageField(state, world, base.id, effect, dispersed) : 0
}

/** Once an hour: each force ordered to bombard fires what it can of its share. */
export function hourOfBombardments(state: SimState, world: World): void {
  const { data } = world
  const index = shipsById(state)
  for (const taskForce of state.taskForces) {
    const { bombarding } = taskForce
    if (!bombarding) continue
    const base = state.bases.find(each => each.id === bombarding.base)
    const at = data.bases[bombarding.base]?.position
    if (!base || !at || underFire(base, taskForce.side) === undefined || (base.side === taskForce.side && bombarding.what !== 'troops') || inBattle(state, taskForce.id) || distanceNmi(taskForce.position, at) > OFF_BASE_NMI) {
      endBombardment(state, world, taskForce)
      continue
    }
    const span = Math.min(60, BOMBARD_MINUTES - bombarding.minutes)
    let effect = 0
    let took = 0
    let more = false
    for (const [id, left] of Object.entries(bombarding.left)) {
      const ship = index.get(id)
      const able = ship && taskForce.shipIds.includes(id) ? working(world, ship) : undefined
      if (!ship || !able) continue
      const rounds = [...able.rounds]
      for (const turret of able.turrets) {
        const mount = able.shipClass.main[turret]
        const gun = mount && data.guns[mount.gun]
        const wanted = left[turret] ?? 0
        if (!mount || !gun || wanted <= 0) continue
        const rate = gun.roundsPerMinute * BOMBARD_RATE
        const fired = Math.min(wanted, Math.round(rate * span), rounds[turret] as number)
        rounds[turret]! -= fired
        left[turret] = wanted - fired
        if (left[turret] > 0) more = true
        took = Math.max(took, Math.min(span, fired / rate))
        bombarding.rounds += fired * mount.barrels
        effect += fired * mount.barrels * effectOf(data, mount.gun)
      }
      ship.rounds = rounds
    }
    bombarding.minutes += took
    bombarding.effect += effect
    if (effect > 0) {
      bombarding.wrecked = (bombarding.wrecked ?? 0) + strike(state, world, base, taskForce, bombarding, effect)
    }
    if (!more || bombarding.minutes >= BOMBARD_MINUTES) endBombardment(state, world, taskForce)
  }
}
