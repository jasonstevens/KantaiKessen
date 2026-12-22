import { sinkShip } from '../combat/damage.ts'
import { PATROL_RADIUS_NMI, staffRunsSubmarines } from '../combat/submarine.ts'
import { baseFell, landingSeen, thrownBack } from '../ai/estimate.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import type { ShipType } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import { newTaskForce, sailTo } from '../logistics/convoy.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import { OFF_BASE_NMI, STARVING, addTroops, menOf, roomOf, settleCargo, strengthOf } from '../logistics/supply.ts'
import type { BaseState, LandForce, SimState, Troops, World } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'

/**
 * Landings and the fight ashore (`doc/simulation/land.md`). Troops go ashore from a task force over hours; the
 * fight is settled a day at a time from each side's men, supply and ships offshore; the base goes to the winner.
 */

/** Men and tons a task force's own boats put ashore in an hour, before any landing craft in company. */
const MEN_PER_HOUR = 600
const TONS_PER_HOUR = 150
/** A landing craft makes this many runs to the beach in an hour. */
const RUNS_PER_HOUR = 0.5
/** The most of an hour's wave lost on the way in to a defended beach. */
const WORST_WAVE_LOSS = 0.15
/** A man fights for this much a day, in tons, and each side loses this share of the other's strength a day. */
const TONS_PER_MAN = 0.004
const DAILY_LOSS = 0.05
/** Where neither side attacks, patrols and shelling cost each this share of the other's strength. */
const QUIET_LOSS = 0.002
/** What being dug in, being out of supplies and having ships offshore do to a side's strength. */
const DUG_IN = 1.5
const UNSUPPLIED = 0.5
const SHIPS_OFFSHORE = 1.25
const SUPPORT_NMI = 15
const GUNFIRE: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'destroyer', 'heavyCruiser', 'lightCruiser'])

/** Orders a task force's troops and stores ashore at the base it lies off: an enemy's, or one of its own being fought for or with no port to enter. Returns why not, if it can't. */
export function orderLanding(state: SimState, world: World, taskForce: TaskForce, baseId: string): string | undefined {
  const record = world.data.bases[baseId]
  const base = state.bases.find(candidate => candidate.id === baseId)
  if (!record || !base) return 'No such base.'
  const own = base.side === taskForce.side
  if (own && !base.ashore && record.port !== 'anchorage') return 'That base is yours: enter port to put troops ashore there.'
  settleCargo(state, world.data, taskForce)
  const stores = (own || base.ashore?.side === taskForce.side) && (taskForce.cargo?.suppliesTons ?? 0) > 0
  if (!taskForce.cargo || (menOf(taskForce.cargo.troops) === 0 && !stores)) return 'The task force carries no troops.'
  if (distanceNmi(taskForce.position, record.position) > OFF_BASE_NMI) return `The task force must be within ${OFF_BASE_NMI} nautical miles of the base to land.`
  if (taskForce.landing?.base === baseId) return undefined
  taskForce.landing = { base: baseId }
  taskForce.route = []
  const men = menOf(taskForce.cargo.troops)
  tell(state, { side: taskForce.side, kind: 'landingBegun', baseId, taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...record.position }, detail: `${men > 0 ? `${men.toLocaleString('en-GB')} men` : 'Stores'} are going ashore from ${taskForce.name}.` })
  if (!own && men > 0) tell(state, { side: base.side, kind: 'landingBegun', baseId, position: { ...record.position }, detail: 'the enemy is landing.' })
  return undefined
}

/** Takes men off a list of troops, each formation in its share, and drops those with none left. Returns the list. */
function lose(troops: Troops[], men: number): Troops[] {
  const all = menOf(troops)
  if (all <= 0) return []
  const share = Math.max(0, 1 - men / all)
  for (const each of troops) each.men = Math.floor(each.men * share)
  return troops.filter(each => each.men > 0)
}

/** A base changes hands: the winner's men are its garrison, and what the loser had there is lost or gets away. */
export function capture(state: SimState, world: World, base: BaseState, to: Side, troops: Troops[]): void {
  const record = world.data.bases[base.id]
  const from = base.side
  const position = { ...(record?.position ?? { lat: 0, lon: 0 }) }
  const name = (record?.name ?? base.id).replace(/ \(.*/, '')
  // Ships in port: those that can sail get away, and those that can't are scuttled.
  const away = []
  for (const ship of state.ships) {
    if (ship.base !== base.id || ship.side !== from || ship.sunk || ship.elsewhere) continue
    if (ship.laidUp || ship.fuelTons <= 0) sinkShip({ state, world }, ship, `Scuttled at ${name}`)
    else away.push(ship)
  }
  if (away.length > 0) {
    const fled = newTaskForce(state, world, from, `Ships from ${name}`, position, 0, away)
    let nearest: { id: string; nmi: number; at: typeof position } | undefined
    for (const other of state.bases) {
      const there = world.data.bases[other.id]
      if (other.side !== from || other === base || !there || there.port === 'anchorage') continue
      const nmi = distanceNmi(position, there.position)
      if (!nearest || nmi < nearest.nmi) nearest = { id: other.id, nmi, at: there.position }
    }
    if (nearest) sailTo(world, fled, nearest.at)
    // Nothing but submarines is nobody's to take up but the staff that runs them: they are bound home to that port.
    if (nearest && fled.submerged !== undefined && staffRunsSubmarines(state, from)) {
      fled.staff = true
      fled.patrol = { centre: position, radiusNmi: PATROL_RADIUS_NMI, targets: from === 'japan' ? 'warships' : 'merchants', home: nearest.id, back: true }
    }
  }
  state.flotillas = state.flotillas.filter(flotilla => !(flotilla.base === base.id && flotilla.side === from))
  state.squadrons = state.squadrons.filter(squadron => !('baseId' in squadron.home && squadron.home.baseId === base.id && squadron.side === from))
  state.flights = state.flights.filter(flight => !('baseId' in flight.home && flight.home.baseId === base.id && flight.side === from))
  base.side = to
  base.taken = state.time
  base.garrison = troops.filter(each => each.men > 0)
  base.shipping = {}
  // Half of what was in the tanks and dumps is fired or spoiled before it falls.
  base.oilTons = Math.round(base.oilTons / 2)
  base.suppliesTons = Math.round(base.suppliesTons / 2) + (base.ashore?.suppliesTons ?? 0)
  baseFell(state, base, to)
  delete base.ashore
  delete base.defence
  delete base.landedOn
  delete base.building
  tell(state, { side: to, kind: 'baseCaptured', baseId: base.id, position })
  tell(state, { side: from, kind: 'baseLost', baseId: base.id, position })
}

/** Once an hour: each landing puts its next wave ashore. */
export function hourOfLandings(state: SimState, world: World): void {
  const data = world.data
  for (const taskForce of state.taskForces) {
    const landing = taskForce.landing
    if (!landing) continue
    const base = state.bases.find(candidate => candidate.id === landing.base)
    const record = data.bases[landing.base]
    settleCargo(state, data, taskForce)
    const cargo = taskForce.cargo
    if (!base || !record || !cargo || distanceNmi(taskForce.position, record.position) > OFF_BASE_NMI || (menOf(cargo.troops) === 0 && cargo.suppliesTons <= 0)) {
      delete taskForce.landing
      if (cargo && cargo.oilTons <= 0 && cargo.suppliesTons <= 0 && cargo.troops.length === 0) delete taskForce.cargo
      continue
    }
    let men = MEN_PER_HOUR
    let tons = TONS_PER_HOUR
    for (const flotilla of state.flotillas) {
      const craft = flotilla.taskForceId === taskForce.id ? data.craft[flotilla.craft]?.carries : undefined
      if (!craft) continue
      men += flotilla.count * (craft.troops ?? 0) * RUNS_PER_HOUR
      tons += flotilla.count * (craft.cargoTons ?? 0) * RUNS_PER_HOUR
    }
    // The wave: so many men of the formations aboard, in their shares.
    const aboard = menOf(cargo.troops)
    const share = aboard <= 0 ? 0 : Math.min(1, men / aboard)
    const wave: Troops[] = []
    for (const each of cargo.troops) {
      const going = share >= 1 ? each.men : Math.min(each.men, Math.ceil(each.men * share))
      each.men -= going
      if (going > 0) wave.push({ unitId: each.unitId, men: going })
    }
    cargo.troops = cargo.troops.filter(each => each.men > 0)
    const landed = Math.min(tons, cargo.suppliesTons)
    cargo.suppliesTons -= landed
    if (base.side === taskForce.side) {
      // The base has fallen since: the rest walk ashore.
      addTroops(base.garrison, wave)
      base.suppliesTons = Math.min(Math.max(base.suppliesTons, roomOf(record).suppliesTons), base.suppliesTons + landed)
      continue
    }
    const defenders = menOf(base.garrison)
    if (defenders <= 0) {
      capture(state, world, base, taskForce.side, [...(base.ashore?.side === taskForce.side ? base.ashore.troops : []), ...wave])
      base.suppliesTons += landed
      continue
    }
    if (base.ashore && base.ashore.side !== taskForce.side) continue
    if (!base.ashore) {
      base.ashore = { side: taskForce.side, troops: [], since: state.time, suppliesTons: 0 }
      landingSeen(state, base, 'ashore')
    }
    base.landedOn = state.time
    const already = menOf(base.ashore.troops)
    const lost = menOf(wave) * Math.min(WORST_WAVE_LOSS, (0.03 * defenders) / Math.max(1, already + menOf(wave))) * (0.5 + nextRandom(state.random, state.seed, 'land'))
    addTroops(base.ashore.troops, lose(wave, lost))
    base.ashore.suppliesTons += landed
  }
}

function shipsOffshore(state: SimState, world: World, base: BaseState, side: Side): boolean {
  const record = world.data.bases[base.id]
  if (!record) return false
  const index = shipsById(state)
  return state.taskForces.some(taskForce => taskForce.side === side && distanceNmi(taskForce.position, record.position) <= SUPPORT_NMI && taskForce.shipIds.some(id => !index.get(id)?.sunk && GUNFIRE.has(classOf(world.data, id)?.type as ShipType)))
}

/**
 * What weighed on the fight ashore, told to one side (`doc/help.md`, "Why? lines"): the defenders dug in, either side
 * short of supplies, and either side's warships within reach of the beach.
 */
function factorsOf(state: SimState, world: World, base: BaseState, attacker: Side, attackerFed: boolean, to: Side): string {
  const whose = (side: Side, thing: string): string => (side === to ? `Our ${thing}` : `The enemy's ${thing}`)
  const factors: string[] = []
  if (base.ashore?.attacks && !base.defence?.attacks) factors.push(`${whose(base.side, 'garrison')} was dug in (×${DUG_IN}).`)
  if (base.defence?.attacks && !base.ashore?.attacks) factors.push(`${whose(attacker, 'troops ashore')} were dug in (×${DUG_IN}).`)
  if (!attackerFed) factors.push(`${whose(attacker, 'troops ashore')} were short of supplies (×${UNSUPPLIED}).`)
  if (base.suppliesTons <= 0) factors.push(`${whose(base.side, 'garrison')} was short of supplies (×${UNSUPPLIED}).`)
  for (const side of [attacker, base.side]) {
    if (shipsOffshore(state, world, base, side)) factors.push(`${whose(side, 'warships')} lay within ${SUPPORT_NMI} miles of the beach (×${SHIPS_OFFSHORE}).`)
  }
  return factors.join(' ')
}

/** Once a day: the fight ashore at each base with the enemy on it. */
export function dayOfLand(state: SimState, world: World): void {
  for (const base of state.bases) {
    const ashore = base.ashore
    if (!ashore) continue
    const record = world.data.bases[base.id]
    const position = { ...(record?.position ?? { lat: 0, lon: 0 }) }
    const attackers = menOf(ashore.troops)
    const defenders = menOf(base.garrison)
    if (attackers <= 0) {
      delete base.ashore
      delete base.defence
      continue
    }
    if (defenders <= 0) {
      capture(state, world, base, ashore.side, ashore.troops)
      continue
    }
    const need = attackers * TONS_PER_MAN
    const fed = ashore.suppliesTons >= need
    const short = need > 0 ? 1 - Math.min(1, ashore.suppliesTons / need) : 0
    ashore.suppliesTons = Math.max(0, ashore.suppliesTons - need)
    const roll = (): number => 0.75 + 0.5 * nextRandom(state.random, state.seed, 'land')
    // The side that holds while the other attacks is dug in; where both attack, or neither, no one is the better for it.
    const loss = ashore.attacks || base.defence?.attacks ? DAILY_LOSS : QUIET_LOSS
    const dugIn = (holds: LandForce | undefined, other: LandForce | undefined): number => (!holds?.attacks && other?.attacks ? DUG_IN : 1)
    const attack = strengthOf(world.data, ashore.troops) * dugIn(ashore, base.defence) * (fed ? 1 : UNSUPPLIED) * (shipsOffshore(state, world, base, ashore.side) ? SHIPS_OFFSHORE : 1)
    const defence = strengthOf(world.data, base.garrison) * dugIn(base.defence, ashore) * (base.suppliesTons > 0 ? 1 : UNSUPPLIED) * (shipsOffshore(state, world, base, base.side) ? SHIPS_OFFSHORE : 1)
    base.garrison = lose(base.garrison, attack * loss * roll())
    ashore.troops = lose(ashore.troops, defence * loss * roll())
    if (short > 0) ashore.troops = lose(ashore.troops, menOf(ashore.troops) * STARVING * short)
    if (menOf(base.garrison) <= 0) {
      capture(state, world, base, ashore.side, ashore.troops)
      continue
    }
    if (menOf(ashore.troops) <= 0) {
      const [whyDefender, whyAttacker] = [factorsOf(state, world, base, ashore.side, fed, base.side), factorsOf(state, world, base, ashore.side, fed, ashore.side)]
      delete base.ashore
      delete base.defence
      if (state.time - ashore.since <= SECONDS_PER_DAY) thrownBack(state, world, base, ashore.side, attackers)
      tell(state, { side: base.side, kind: 'landingFought', baseId: base.id, position, detail: `the landing has been thrown back into the sea. ${whyDefender}` })
      tell(state, { side: ashore.side, kind: 'landingFought', baseId: base.id, position, detail: `the landing has failed, and no one is left ashore. ${whyAttacker}` })
    }
  }
}
