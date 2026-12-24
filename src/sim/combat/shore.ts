import { DOWN_SECONDS, dive } from './submarine.ts'
import { nextRandom } from '../core/random.ts'
import type { RangeTable } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import { type Battery, batteryState, gunsOf, roundsOf, shellGuns } from '../land/guns.ts'
import { coversBeaches } from '../land/ground.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import { OFF_BASE_NMI, menOf } from '../logistics/supply.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { BOMBARD_RATE, BOMBARD_SHARE, effectOf, working } from './bombard.ts'
import { applyShellHit } from './damage.ts'
import { ACTION_RATE } from './engagement.ts'
import { OPEN_FIRE_SHARE, hitChance, reachYards, tableAt } from './gunnery.ts'
import { YARDS_PER_NMI } from './kinematics.ts'
import { SECONDARY_ROUNDS, secondaryBatteries, secondaryReach, secondaryWorking } from './secondary.ts'

/**
 * Coast guns against ships (`doc/simulation/gunnery.md`, "Coast guns"): a base's batteries fire on enemy forces in
 * reach by the ships' own gunnery and damage, a minute at a time, and the ships answer. It is no engagement: the war
 * keeps its pace, and nothing is drawn on the plot.
 */

/** Bases are watched for an enemy force this near: more than the longest reach, and an hour's steaming. */
const SHORE_WATCH_NMI = 55
/** The solution of guns on surveyed ground, and what a force landing or lying stopped adds to it. */
const SHORE_SOLUTION = { day: 0.7, night: 0.3 }
const SHORE_STOPPED = 0.2
/** A range is never taken as less than this, in yards. */
const NEAREST_YARDS = 1000
/** Ships steer across the line of fire as they can: the angle of their keels to it, in degrees. */
const TARGET_ANGLE = 60
const OBLIQUITY = 30
/** Aimed fire at guns or men falls off beyond this range, and by night to this share. */
const AIMED_YARDS = 6000
const NIGHT_AIM = 0.25
/** A force that has landed its men goes out along the same coast, and is clear of it in this long. */
const CLEAR_SECONDS = 6 * 3600
/** Quiet this long, and the next round is a new action. */
const ACTION_SECONDS = 3600

/** The share of aimed fire from ships at guns or men ashore that falls where it was meant. */
export function aimAshore(yards: number, night: boolean): number {
  return Math.min(1, (AIMED_YARDS / yards) ** 2) * (night ? NIGHT_AIM : 1)
}

/** How far a force lies from a base's shore, in yards. */
export function yardsOff(world: World, baseId: string, from: Position): number {
  const record = world.data.bases[baseId]
  return record ? Math.max(NEAREST_YARDS, distanceNmi(record.marker ?? record.position, from) * YARDS_PER_NMI) : Infinity
}

/** No coast gun reaches this far (120,000 yards), so forces further off are not measured, in degrees of latitude. */
const FURTHEST_DEGREES = 1

/** The guns of a base that fire on ships and work. */
const coastGuns = (state: SimState, world: World, base: BaseState): Battery[] => gunsOf(state, world, base).filter(each => each.record.role !== 'antiAircraft' && each.working > 0)

/**
 * What the enemy's staff knows of a base's coast guns, by its record and the day and whatever has become of them since:
 * how far out the longest-ranged opens fire, in nautical miles, and the largest calibre. Nothing, if it has none.
 */
export function gunsKnown(state: SimState, world: World, base: BaseState): { nmi: number; calibreMm: number } {
  const known = gunsOf(state, world, base).filter(each => each.record.role !== 'antiAircraft')
  return { nmi: Math.max(0, ...known.map(each => (each.gun.maxRange.yards * OPEN_FIRE_SHARE) / YARDS_PER_NMI)), calibreMm: Math.max(0, ...known.map(each => each.gun.calibreMm)) }
}

/** Once an hour: which bases' guns could have a target within it. */
export function hourOfShoreWatch(state: SimState, world: World): void {
  const watch = state.bases.filter(base => {
    const at = world.data.bases[base.id]?.position
    return at && state.taskForces.some(taskForce => taskForce.side !== base.side && distanceNmi(taskForce.position, at) <= SHORE_WATCH_NMI) && coastGuns(state, world, base).length > 0
  })
  if (watch.length > 0) state.shoreWatch = watch.map(base => base.id)
  else delete state.shoreWatch
}

/** The base a force is landing at, or whose waters its way ends in: where it lies, if it has none. */
function boundFor(state: SimState, world: World, taskForce: TaskForce): BaseState | undefined {
  const end = taskForce.route.at(-1) ?? taskForce.position
  let nearest: { base: BaseState; nmi: number } | undefined
  for (const base of state.bases) {
    if (base.id === taskForce.landing?.base) return base
    const at = world.data.bases[base.id]?.position
    const nmi = at ? distanceNmi(at, end) : Infinity
    if (nmi <= OFF_BASE_NMI && (!nearest || nmi < nearest.nmi)) nearest = { base, nmi }
  }
  return nearest?.base
}

/**
 * Whether a base's guns can see to fire on a force: its side has it in sight, or it shows itself by its own guns or by
 * landing there; but not one taking men to a beach that no guns cover, of this base or a neighbour, or come from one.
 */
function seen(state: SimState, world: World, base: BaseState, taskForce: TaskForce): boolean {
  if (taskForce.submerged) return false
  if (taskForce.bombarding?.base === base.id) return true
  // Men are taken in to a beach, and there is none the guns don't cover at some bases.
  const covered = coversBeaches(world.data.bases[base.id], base.side, state.time)
  if (taskForce.landing?.base === base.id) return covered
  if (taskForce.offBeach !== undefined && state.time - taskForce.offBeach < CLEAR_SECONDS) return false
  if (menOf(taskForce.cargo?.troops ?? []) > 0) {
    if (!covered) return false
    // The beaches near Manila are a day's march from the forts in the mouth of its bay.
    const bound = boundFor(state, world, taskForce)
    if (bound && bound !== base && bound.side !== taskForce.side && !coversBeaches(world.data.bases[bound.id], bound.side, state.time)) return false
  }
  return state.contacts.some(contact => contact.side === base.side && contact.taskForceId === taskForce.id && contact.held)
}

/** One battery's minute at one force. Returns the hits, and what they did to the ships of it. */
function fire(state: SimState, world: World, base: BaseState, battery: Battery, table: RangeTable, taskForce: TaskForce, yards: number, night: boolean): number {
  const line = tableAt(table, yards)
  const index = shipsById(state)
  const ships = taskForce.shipIds.flatMap(id => {
    const ship = index.get(id)
    const shipClass = ship && !ship.sunk ? classOf(world.data, id) : undefined
    return ship && shipClass ? [{ ship, shipClass }] : []
  })
  if (!line || ships.length === 0) return 0
  const roll = (): number => nextRandom(state.random, state.seed, 'shore')
  // The larger the ship, the likelier she is the one fired on.
  let pick = roll() * ships.reduce((sum, each) => sum + each.shipClass.dimensions.lengthM, 0)
  const target = ships.find(each => (pick -= each.shipClass.dimensions.lengthM) <= 0) ?? (ships[0] as (typeof ships)[number])
  const has = batteryState(base, battery.entry)
  const each = Math.min(has.rounds ?? roundsOf(battery.gun), battery.gun.roundsPerMinute * ACTION_RATE)
  has.rounds = (has.rounds ?? roundsOf(battery.gun)) - each
  const stopped = taskForce.landing !== undefined || taskForce.route.length === 0 || taskForce.speedKnots <= 0
  const solution = SHORE_SOLUTION[night ? 'night' : 'day'] + (stopped ? SHORE_STOPPED : 0)
  const expected = each * battery.working * battery.record.barrels * hitChance(target.shipClass, yards, line.angleOfFallDegrees, TARGET_ANGLE, solution, night)
  const hits = Math.floor(expected) + (roll() < expected % 1 ? 1 : 0)
  for (let hit = 0; hit < hits && !target.ship.sunk; hit++) {
    applyShellHit({ state, world }, target.ship, {
      gun: battery.record.gun,
      along: (roll() + roll()) / 2,
      from: roll() < 0.5 ? 'port' : 'starboard',
      angleOfFallDegrees: line.angleOfFallDegrees,
      sidePenetrationMm: line.sidePenetrationMm,
      deckPenetrationMm: line.deckPenetrationMm,
      obliquityDegrees: OBLIQUITY,
    })
  }
  return hits
}

/** The guns of one ship that reach the shore answer for a minute, keeping back what she would for a fight. Returns the effect. */
function answer(state: SimState, world: World, ship: ShipState, yards: number): number {
  const { data } = world
  const able = working(world, ship)
  if (!able) return 0
  const roll = (): number => nextRandom(state.random, state.seed, 'shore')
  const whole = (rounds: number): number => Math.floor(rounds) + (roll() < rounds % 1 ? 1 : 0)
  let effect = 0
  const rounds = [...able.rounds]
  const full = able.full
  for (const turret of able.turrets) {
    const mount = able.shipClass.main[turret]
    const gun = mount && data.guns[mount.gun]
    const table = mount && data.rangeTables[mount.gun]
    if (!mount || !gun || !table || reachYards(table, mount.maxElevationDegrees) * OPEN_FIRE_SHARE < yards) continue
    const spare = (rounds[turret] as number) - (full[turret] as number) * (1 - BOMBARD_SHARE)
    const fired = Math.min(Math.floor(Math.max(0, spare)), whole(gun.roundsPerMinute * BOMBARD_RATE))
    rounds[turret]! -= fired
    effect += fired * mount.barrels * effectOf(data, mount.gun)
  }
  if (effect > 0) ship.rounds = rounds
  const share = secondaryWorking(able.shipClass, able.model, ship.damage)
  for (const index of secondaryBatteries(data, able.shipClass)) {
    const battery = able.shipClass.batteries[index]
    const gun = battery && data.guns[battery.gun]
    const table = battery && data.rangeTables[battery.gun]
    if (!battery || !gun || !table || share <= 0 || secondaryReach(table) < yards) continue
    ship.secondaryRounds ??= able.shipClass.batteries.map(() => SECONDARY_ROUNDS)
    const left = (ship.secondaryRounds[index] as number) - SECONDARY_ROUNDS * (1 - BOMBARD_SHARE)
    const fired = Math.min(Math.max(0, left), gun.roundsPerMinute * BOMBARD_RATE * share)
    // One side bears, so a gun of the battery has fired half as many.
    const sides = battery.placing === 'sides' ? 0.5 : 1
    ship.secondaryRounds[index]! -= fired * sides
    effect += fired * battery.mounts * battery.barrels * sides * effectOf(data, battery.gun)
  }
  return effect
}

/** Once a minute: the watched bases' guns fire on what is in reach and seen, and it answers. */
export function minuteOfShore(state: SimState, world: World): void {
  for (const id of state.shoreWatch ?? []) {
    const base = state.bases.find(each => each.id === id)
    const record = world.data.bases[id]
    if (!base || !record) continue
    const { lat } = record.marker ?? record.position
    const near = state.taskForces
      .filter(taskForce => Math.abs(taskForce.position.lat - lat) < FURTHEST_DEGREES && taskForce.side !== base.side && taskForce.shipIds.length > 0)
      .map(taskForce => ({ taskForce, yards: yardsOff(world, id, taskForce.position) }))
      .sort((a, b) => a.yards - b.yards || a.taskForce.id - b.taskForce.id)
    if (near.length === 0) continue
    const guns = coastGuns(state, world, base)
    if (guns.length === 0) continue
    const night = lightAt(state.time, record.position).daylight < 0.5
    const fired = new Map<TaskForce, { batteries: Battery[]; yards: number; hits: number }>()
    for (const battery of guns) {
      const table = world.data.rangeTables[battery.record.gun]
      const has = base.batteries?.find(each => each.entry === battery.entry)
      if (!table || (has?.rounds ?? 1) <= 0) continue
      const reach = battery.gun.maxRange.yards * OPEN_FIRE_SHARE
      const at = near.find(each => each.yards <= reach && state.taskForces.includes(each.taskForce) && each.taskForce.shipIds.length > 0 && seen(state, world, base, each.taskForce))
      if (!at) continue
      const action = fired.get(at.taskForce) ?? { batteries: [], yards: at.yards, hits: 0 }
      action.hits += fire(state, world, base, battery, table, at.taskForce, at.yards, night)
      action.batteries.push(battery)
      fired.set(at.taskForce, action)
    }
    const index = shipsById(state)
    for (const [taskForce, action] of fired) {
      // A submarine under fire dives, and stays down.
      if (taskForce.submerged === false) {
        dive(taskForce, true, true)
        taskForce.keptDown = state.time + DOWN_SECONDS
      }
      opened(state, base, record.position, taskForce, action.batteries)
      let effect = 0
      for (const shipId of taskForce.shipIds) {
        const ship = index.get(shipId)
        if (ship) effect += answer(state, world, ship, action.yards)
      }
      if (effect > 0) shellGuns(state, world, base, effect, aimAshore(action.yards, night), action.batteries.map(each => each.entry))
    }
  }
}

/** Both sides are told as an action begins. */
function opened(state: SimState, base: BaseState, position: Position, taskForce: TaskForce, batteries: readonly Battery[]): void {
  const last = base.firedOn?.[taskForce.id]
  // Forces long out of reach are forgotten.
  base.firedOn = { ...Object.fromEntries(Object.entries(base.firedOn ?? {}).filter(([, time]) => state.time - time <= ACTION_SECONDS)), [taskForce.id]: state.time }
  if (last !== undefined && state.time - last <= ACTION_SECONDS) return
  const first = batteries[0] as Battery
  const largest = Math.max(...batteries.map(each => each.gun.calibreMm))
  tell(state, { side: base.side, kind: 'shoreFire', baseId: base.id, position: { ...position }, detail: `${first.record.battery}${batteries.length > 1 ? ` and ${batteries.length - 1} more` : ''} opened fire on ships off the shore.` })
  tell(state, { side: taskForce.side, kind: 'shoreFire', baseId: base.id, taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail: `under fire from the shore, from guns of up to ${Math.round(largest)} mm.` })
}
