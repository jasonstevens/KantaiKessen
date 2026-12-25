import { menTons } from '../logistics/needs.ts'
import { sinkShip } from '../combat/damage.ts'
import { PATROL_RADIUS_NMI, staffRunsSubmarines } from '../combat/submarine.ts'
import { baseFell, believedGarrison, landingSeen, thrownBack } from '../ai/estimate.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import { portNow } from '../data/ports.ts'
import type { Craft, CraftKind, ShipType } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import { newTaskForce, sailTo } from '../logistics/convoy.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import { leavesAsSheIs, steams } from '../logistics/passage.ts'
import { OFF_BASE_NMI, STARVING, addTroops, menOf, stockRoom, settleCargo, strengthOf } from '../logistics/supply.ts'
import type { BaseState, FlotillaState, SimState, Troops, World } from '../state.ts'
import { type Side, type TaskForce, goingBack } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { effectOf, working } from '../combat/bombard.ts'
import { reachYards } from '../combat/gunnery.ts'
import { yardsOff } from '../combat/shore.ts'
import { RUNS_PER_HOUR } from '../logistics/unloading.ts'
import { inBattle } from '../logistics/convoy.ts'
import { lightAt } from '../world/sky.ts'
import { hasStrip } from './fields.ts'
import { foughtFor, lose, shellTroops, supportAgainst } from './targets.ts'
import { fallBack } from './march.ts'
import { cameOverLand, shipCalled } from './roads.ts'
import { givesUpBeaten, leaveBehind, wouldGiveUp } from './surrender.ts'
import { PACE, PREPARED, SHELTERED, coversBeaches, hasCountry, hasWorks } from './ground.ts'

/**
 * Landings and the fight ashore (`doc/simulation/land.md`). Troops go ashore from a task force over hours; the
 * fight is settled a day at a time from each side's men, supply and ships offshore; the base goes to the winner.
 */

/** Men and tons a task force's own boats put ashore in an hour, before any landing craft in company. */
const MEN_PER_HOUR = 600
const TONS_PER_HOUR = 150
/** The share of a wave lost on the way in, for each defender to a man of theirs there or coming; and the most of it, for men in craft. */
const BEACH_FIRE = 0.03
const WORST_WAVE_LOSS = 0.15
/**
 * Over a reef, men not in tracked vehicles wade in from its edge: so many times the losses, and this at the most.
 * Fitted to Betio's first day, 5,000 ashore for 1,500 casualties with the first three waves of them in tractors.
 */
const WADING = 4
const WADING_MOST = 0.5
/** What comes ashore over a reef of a boat's cargo, passed to tracked vehicles at its edge. */
const REEF_CARGO = 0.25
/**
 * A run to a defended beach costs this many times the share of its men in the craft themselves; and one over a reef so
 * many, by gunfire, by holes in the coral and by breaking down, up to so much of them in an hour. The second is fitted
 * to Betio, where 35 of 125 tractors still ran by the first night.
 */
const CRAFT_LOSS = 2
const REEF_CRAFT_LOSS = 10
const CRAFT_LOSS_MOST = 0.5
/** Each side loses this share of the other's strength a day. */
const DAILY_LOSS = 0.05
/** A garrison with country behind it loses the base when it is worth less than this share of the men attacking it, and falls back with so many days' supplies. */
export const FALLS = 0.5
const FELL_BACK_DAYS = 14
/** Where neither side attacks, patrols and shelling cost each this share of the other's strength. */
const QUIET_LOSS = 0.002
/** What being dug in and being out of supplies do to a side's strength; and how near a base ships lie to help. */
const DUG_IN = 1.5
const UNSUPPLIED = 0.5
const SUPPORT_NMI = 15
const GUNFIRE: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'destroyer', 'heavyCruiser', 'lightCruiser'])

/** The tons of stores a base can still take: any that are over stay in the ships. */
const spaceFor = (state: SimState, world: World, base: BaseState): number => Math.max(0, stockRoom(state, world.data, base).suppliesTons - base.suppliesTons)

/** Whether a force lying off a base has anything it can put ashore there: men, or stores there is room for. */
export function canLand(state: SimState, world: World, taskForce: TaskForce, base: BaseState): boolean {
  const { cargo } = taskForce
  if (!cargo) return false
  return menOf(cargo.troops) > 0 || (cargo.suppliesTons > 0 && (base.side !== taskForce.side || spaceFor(state, world, base) >= 1))
}

/** Why a force can't put its troops and stores ashore at a base now, if it can't. */
export function whyNotLand(state: SimState, world: World, taskForce: TaskForce, baseId: string): string | undefined {
  const record = world.data.bases[baseId]
  const base = state.bases.find(candidate => candidate.id === baseId)
  if (!record || !base) return 'No such base.'
  const own = base.side === taskForce.side
  if (own && !foughtFor(base) && portNow(world.data, base, state.time) !== 'anchorage') return 'That base is yours: enter port to put troops ashore there.'
  const { cargo } = taskForce
  const stores = (own || base.ashore?.side === taskForce.side) && (cargo?.suppliesTons ?? 0) > 0
  if (!cargo || (menOf(cargo.troops) === 0 && !stores)) return 'The task force carries no troops.'
  if (own && !canLand(state, world, taskForce, base)) return 'There is no room ashore for the stores it carries.'
  return distanceNmi(taskForce.position, record.position) > OFF_BASE_NMI ? `The task force must be within ${OFF_BASE_NMI} nautical miles of the base to land.` : undefined
}

/** Orders a task force's troops and stores ashore at the base it lies off: an enemy's, or one of its own being fought for or with no port to enter. Returns why not, if it can't. */
export function orderLanding(state: SimState, world: World, taskForce: TaskForce, baseId: string): string | undefined {
  const record = world.data.bases[baseId]
  const base = state.bases.find(candidate => candidate.id === baseId)
  settleCargo(state, world.data, taskForce)
  const why = whyNotLand(state, world, taskForce, baseId)
  if (why !== undefined || !record || !base || !taskForce.cargo) return why ?? 'No such base.'
  const own = base.side === taskForce.side
  if (taskForce.landing?.base === baseId) return undefined
  if (own && !foughtFor(base)) {
    // On a quiet beach of its own it is the port's work and no assault (`logistics/unloading.ts`).
    if (taskForce.unloading?.base !== baseId) taskForce.unloading = { base: baseId }
    taskForce.route = []
    return undefined
  }
  delete taskForce.unloading
  taskForce.landing = { base: baseId }
  delete taskForce.takingOff
  taskForce.route = []
  const men = menOf(taskForce.cargo.troops)
  tell(state, { side: taskForce.side, kind: 'landingBegun', baseId, taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...record.position }, detail: `${men > 0 ? `${men.toLocaleString('en-GB')} men` : 'Stores'} are going ashore from ${taskForce.name}.` })
  if (!own && men > 0) tell(state, { side: base.side, kind: 'landingBegun', alertKind: 'enemyLanding', baseId, position: { ...record.position }, detail: 'the enemy is landing.' })
  return undefined
}

/**
 * A base changes hands: the winner's men are its garrison, and what the loser had there is lost or gets away. Any of
 * the old garrison given as survivors have fallen back inland, and are the enemy's men ashore from then on.
 */
export function capture(state: SimState, world: World, base: BaseState, to: Side, troops: Troops[], survivors: Troops[] = []): void {
  const record = world.data.bases[base.id]
  const from = base.side
  const position = { ...(record?.position ?? { lat: 0, lon: 0 }) }
  const name = (record?.name ?? base.id).replace(/ \(.*/, '')
  // Ships in port: those that can sail get away, and those that can't are scuttled.
  const away = []
  for (const ship of state.ships) {
    if (ship.base !== base.id || ship.side !== from || ship.sunk || ship.elsewhere) continue
    if (ship.fuelTons <= 0 || (ship.laidUp && !leavesAsSheIs(state, world, ship)) || (ship.damage && !steams(world, ship))) sinkShip({ state, world }, ship, `Scuttled at ${name}`)
    else away.push(ship)
  }
  if (away.length > 0) {
    const fled = newTaskForce(state, world, from, `Ships from ${name}`, position, 0, away)
    // Theirs is no order of the player's: the staff may take them, where it runs the fleet (`ai/theatre.ts`, `hourOfStaffFuel`).
    if (from === state.human) fled.opening = true
    let nearest: { id: string; nmi: number; at: typeof position } | undefined
    for (const other of state.bases) {
      const there = world.data.bases[other.id]
      if (other.side !== from || other === base || !there || portNow(world.data, other, state.time) === 'anchorage') continue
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
  // The loser's guns are gone with the place; the winner has those the record gives his side there (`guns.ts`).
  delete base.batteries
  delete base.firedOn
  delete base.fire
  base.lostAt = { ...base.lostAt, [from]: state.time }
  base.garrison = troops.filter(each => each.men > 0)
  const carried = Math.min(base.suppliesTons, menTons(world.data, survivors, 'battle') * FELL_BACK_DAYS)
  base.suppliesTons -= carried
  const pressed = base.ashore?.ordered
  base.shipping = {}
  delete base.turning
  delete base.visiting
  delete base.based
  delete base.rear
  delete base.shunned
  delete base.stores
  // Half of what was in the tanks and dumps is fired or spoiled before it falls.
  base.oilTons = Math.round(base.oilTons / 2)
  // And a garrison that has a field in use blows it up before it goes; one with nobody at it falls as it is.
  if (hasStrip(base) && (menOf(survivors) > 0 || base.ashore?.side === to)) base.airfieldDamage = 1
  base.suppliesTons = Math.round(base.suppliesTons / 2) + (base.ashore?.suppliesTons ?? 0)
  const faced = state.estimates[to].garrisons[base.id]
  baseFell(state, base, to)
  delete base.ashore
  delete base.defence
  if (menOf(survivors) > 0) {
    base.ashore = { side: from, troops: survivors, since: state.time, heldSince: state.time, suppliesTons: carried, fellBack: true }
    // The winner goes on after them, and knows them for what it was facing.
    base.defence = { attacks: true, began: menOf(base.garrison), ...(pressed !== undefined && { ordered: pressed }) }
    if (faced) state.estimates[to].ashore[base.id] = faced
  }
  delete base.landedOn
  delete base.leftEmpty
  delete base.refuge
  delete base.noSupplies
  delete base.waterFrom
  delete base.waterCut
  tell(state, { side: to, kind: 'baseCaptured', baseId: base.id, position })
  const left = menOf(survivors).toLocaleString('en-GB')
  tell(state, { side: from, kind: 'baseLost', baseId: base.id, position, ...(survivors.length > 0 && { detail: `${left} men have fallen back inland and hold out there.` }) })
}

/** Craft that go in over the beach are lost there; a landing ship that puts them in the water isn't. */
const RUNS_IN: ReadonlySet<CraftKind> = new Set(['barge', 'landingCraft'])

/** Why the rest of a force's stores stay in its ships. */
export const noRoom = (taskForce: TaskForce): string => `there is no room ashore for more stores, and ${Math.round(taskForce.cargo?.suppliesTons ?? 0).toLocaleString('en-GB')} tons stay aboard.`

/** A landing order is at an end, or stores stay aboard off a port: its side is always told, and why. */
export function landingOver(state: SimState, world: World, taskForce: TaskForce, baseId: string, detail: string): void {
  delete taskForce.landing
  const record = world.data.bases[baseId]
  tell(state, { side: taskForce.side, kind: 'landingOver', baseId, taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...(record?.position ?? taskForce.position) }, detail })
}

/** Once an hour: each landing puts its next wave ashore. One put off its beach by a raid or a fight waits until it is back. */
export function hourOfLandings(state: SimState, world: World): void {
  const data = world.data
  // What a base's one beach can still take in this hour from ships' boats, shared by the forces landing there.
  const beach = new Map<string, number>()
  for (const taskForce of state.taskForces) {
    const landing = taskForce.landing
    if (!landing) continue
    const base = state.bases.find(candidate => candidate.id === landing.base)
    const record = data.bases[landing.base]
    settleCargo(state, data, taskForce)
    const cargo = taskForce.cargo
    if (!base || !record) {
      delete taskForce.landing
      continue
    }
    if (!cargo || !canLand(state, world, taskForce, base)) {
      landingOver(state, world, taskForce, base.id, cargo && cargo.suppliesTons > 0 ? noRoom(taskForce) : 'it has no men or stores left aboard to land.')
      if (cargo && cargo.oilTons <= 0 && cargo.suppliesTons <= 0 && cargo.troops.length === 0) delete taskForce.cargo
      continue
    }
    if (distanceNmi(taskForce.position, record.position) > OFF_BASE_NMI) {
      if (goingBack(taskForce) || (taskForce.battle && taskForce.layAt)) continue
      const men = menOf(cargo.troops)
      landingOver(state, world, taskForce, base.id, `it is no longer off the beach, and ${men > 0 ? `${men.toLocaleString('en-GB')} men are` : 'its stores are'} still aboard.`)
      continue
    }
    if (base.side !== taskForce.side && !coversBeaches(record, base.side, state.time)) taskForce.offBeach = state.time
    const defended = base.side !== taskForce.side && menOf(base.garrison) > 0
    const reef = record.reef === true && defended
    let men = MEN_PER_HOUR
    // Those who ride over a reef.
    let riding = 0
    const boats = beach.get(base.id) ?? TONS_PER_HOUR
    let tons = boats * (reef ? REEF_CARGO : 1)
    const craft = state.flotillas.filter(flotilla => flotilla.taskForceId === taskForce.id && data.craft[flotilla.craft]?.carries)
    for (const flotilla of craft) {
      const kind = data.craft[flotilla.craft] as Craft
      const carried = flotilla.count * (kind.carries?.troops ?? 0) * RUNS_PER_HOUR
      men += carried
      if (kind.amphibious) riding += carried
      tons += flotilla.count * (kind.carries?.cargoTons ?? 0) * RUNS_PER_HOUR * (reef && !kind.amphibious ? REEF_CARGO : 1)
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
    const landed = Math.min(tons, cargo.suppliesTons, base.side === taskForce.side ? spaceFor(state, world, base) : Infinity)
    cargo.suppliesTons -= landed
    beach.set(base.id, Math.max(0, boats - landed))
    if (menOf(wave) > 0 || landed > 0) shipCalled(state, base, taskForce.side)
    putAshore(state, world, base, taskForce.side, wave, landed, { reef, riding, craft })
  }
}

/** A wave of men and stores reaches a base from the sea: joins its side's men there, or goes in against what holds it. */
export function putAshore(state: SimState, world: World, base: BaseState, side: Side, wave: Troops[], landed: number, { reef = false, riding = 0, craft = [] as readonly FlotillaState[] } = {}): void {
  const data = world.data
  if (base.side === side) {
    // The base has fallen since: the rest walk ashore.
    addTroops(base.garrison, wave)
    base.suppliesTons += landed
    return
  }
  if (menOf(base.garrison) <= 0) {
    capture(state, world, base, side, [...(base.ashore?.side === side ? base.ashore.troops : []), ...wave])
    base.suppliesTons += landed
    return
  }
  const defenders = strengthOf(data, base.garrison)
  if (base.ashore && base.ashore.side !== side) return
  if (!base.ashore) {
    base.ashore = { side, troops: [], since: state.time, suppliesTons: 0 }
    landingSeen(state, base, 'ashore')
  }
  base.landedOn = state.time
  const already = menOf(base.ashore.troops)
  const coming = menOf(wave)
  const fire = (BEACH_FIRE * defenders) / Math.max(1, already + coming) / supportAgainst(base, base.side)
  const luck = 0.5 + nextRandom(state.random, state.seed, 'land')
  const ride = reef ? Math.min(coming, riding) : coming
  const inCraft = Math.min(WORST_WAVE_LOSS, fire) * luck
  const lost = ride * inCraft + (coming - ride) * Math.min(WADING_MOST, fire * WADING) * luck
  for (const flotilla of craft) {
    if (!RUNS_IN.has((data.craft[flotilla.craft] as Craft).kind)) continue
    const gone = flotilla.count * Math.min(CRAFT_LOSS_MOST, RUNS_PER_HOUR * (reef ? REEF_CRAFT_LOSS : CRAFT_LOSS) * inCraft)
    flotilla.count = Math.max(0, flotilla.count - Math.floor(gone) - (nextRandom(state.random, state.seed, 'land') < gone % 1 ? 1 : 0))
  }
  addTroops(base.ashore.troops, lose(wave, lost))
  base.ashore.suppliesTons += landed
}

/** A ship lying off gives this share of the rounds she has left to the fight ashore in a day, an hour's share each hour of daylight. */
const SUPPORT_SHARE = 0.05
const SUPPORT_HOURS = 12

/**
 * Once an hour of daylight: warships lying off a base where their side's men are fighting fire on the enemy's, out of
 * their magazines, without being told to. Their fire is spotted from the shore, so it is aimed at any range they reach.
 */
export function hourOfSupport(state: SimState, world: World): void {
  const { data } = world
  const index = shipsById(state)
  for (const base of state.bases) {
    const at = data.bases[base.id]?.position
    if (!base.ashore || !at) continue
    const near = state.taskForces.filter(taskForce => !taskForce.bombarding && !taskForce.submerged && distanceNmi(taskForce.position, at) <= SUPPORT_NMI && !inBattle(state, taskForce.id))
    if (near.length === 0 || lightAt(state.time, at).daylight < 0.5) continue
    for (const taskForce of near) {
      const yards = yardsOff(world, base.id, taskForce.position)
      const enemy: Side = taskForce.side === 'allies' ? 'japan' : 'allies'
      for (const id of taskForce.shipIds) {
        const ship = index.get(id)
        const able = ship && GUNFIRE.has(classOf(data, id)?.type as ShipType) ? working(world, ship) : undefined
        if (!ship || !able) continue
        const rounds = [...able.rounds]
        let effect = 0
        for (const turret of able.turrets) {
          const mount = able.shipClass.main[turret]
          const table = mount && data.rangeTables[mount.gun]
          if (!mount || !table || reachYards(table, mount.maxElevationDegrees) < yards) continue
          const share = ((rounds[turret] as number) * SUPPORT_SHARE) / SUPPORT_HOURS
          const fired = Math.min(rounds[turret] as number, Math.floor(share) + (nextRandom(state.random, state.seed, 'shore') < share % 1 ? 1 : 0))
          rounds[turret]! -= fired
          effect += fired * mount.barrels * effectOf(data, mount.gun)
        }
        if (effect <= 0) continue
        ship.rounds = rounds
        shellTroops(base, enemy, effect, 1)
      }
    }
  }
}

/** What a side's men are worth on a day's fighting there, and what weighed on it. */
interface Fight {
  side: Side
  /** Men by quality and supply, before anything the ground gives them. */
  men: number
  dugIn: number
  /** The share of their losses that reaches them. */
  open: number
  fed: boolean
  /** What fire from ships and aircraft on the men it faces is worth to it. */
  support: number
}

/** One side's men in the day's fight at a base: dug in, and in any works prepared there, while they hold and the other attacks. */
function fightOf(state: SimState, world: World, base: BaseState, side: Side, troops: Troops[], fed: boolean): Fight {
  const own = side === base.side
  const holds = own ? base.defence : base.ashore
  const other = own ? base.ashore : base.defence
  const record = world.data.bases[base.id]
  const dug = !holds?.attacks && other?.attacks === true
  // A landing has no works to hold: a garrison has, and still has when it falls back on them.
  const works = dug && (own || base.ashore?.fellBack === true) && hasWorks(record, side, state.time)
  // An army that came by road has the country to go round in, and so has a garrison round it: ground alone is no cover then.
  const turned = cameOverLand(world.data, base)
  return {
    side,
    men: strengthOf(world.data, troops) * (fed ? 1 : UNSUPPLIED),
    dugIn: works ? PREPARED : dug && !turned ? DUG_IN : 1,
    open: works && hasCountry(record) ? SHELTERED : 1,
    fed,
    support: supportAgainst(base, side === 'allies' ? 'japan' : 'allies'),
  }
}

const worth = (fight: Fight): number => fight.men * fight.dugIn * fight.support

/**
 * What weighed on the fight ashore, told to one side (`doc/help.md`, "Why? lines"): men dug in, either side short of
 * supplies, and fire from either side's ships and aircraft.
 */
function factorsOf(base: BaseState, fights: readonly Fight[], to: Side): string {
  const whose = (fight: Fight, thing?: string): string => `${fight.side === to ? 'Our' : "The enemy's"} ${thing ?? (fight.side === base.side ? 'garrison' : 'troops ashore')}`
  const are = (fight: Fight): string => (fight.side === base.side ? 'was' : 'were')
  return [
    ...fights.filter(fight => fight.dugIn === DUG_IN).map(fight => `${whose(fight)} ${are(fight)} dug in (×${DUG_IN}).`),
    ...fights.filter(fight => fight.dugIn === PREPARED).map(fight => `${whose(fight)} held prepared works (×${PREPARED}).`),
    ...fights.filter(fight => !fight.fed).map(fight => `${whose(fight)} ${are(fight)} short of supplies (×${UNSUPPLIED}).`),
    ...fights.filter(fight => fight.support >= 1.01).map(fight => `${whose(fight, 'ships and aircraft')} fired on the men they faced (×${fight.support.toFixed(2)}).`),
  ].join(' ')
}

/** A fight ashore in which nobody attacks is told of once in this many days. */
const QUIET_DAYS = 7

/** The word each side has of a day's fight ashore that goes on: its own men, losses and stores as they are, and the enemy's men as its staff believes them. */
function tellFight(state: SimState, world: World, base: BaseState, fights: Record<Side, Fight>, lost: Record<Side, number>, position: Position): void {
  const { ashore, defence } = base
  if (!ashore || !foughtFor(base)) return
  const attacks: Record<Side, boolean> = { allies: false, japan: false, [ashore.side]: ashore.attacks === true, [base.side]: defence?.attacks === true }
  if (!attacks.allies && !attacks.japan && Math.floor((state.time - ashore.since) / SECONDS_PER_DAY) % QUIET_DAYS !== 0) return
  const figure = (count: number): string => Math.round(count).toLocaleString('en-GB')
  for (const side of ['allies', 'japan'] as const) {
    const enemy = side === 'allies' ? 'japan' : 'allies'
    const holds = base.side === side
    const men = menOf(holds ? base.garrison : ashore.troops)
    const stores = holds ? base.suppliesTons : ashore.suppliesTons
    const days = Math.floor(stores / Math.max(0.001, menTons(world.data, holds ? base.garrison : ashore.troops, 'battle')))
    const believed = holds ? state.estimates[side].ashore[base.id] : believedGarrison(state, world, side, base.id)
    const how = attacks[side] ? (attacks[enemy] ? 'Both sides attacked' : 'Our men attacked') : attacks[enemy] ? 'The enemy attacked' : 'Neither side is attacking'
    const factors = factorsOf(base, [fights[side], fights[enemy]], side)
    tell(state, { side, kind: 'fightAshore', baseId: base.id, position, detail: `${how}. We lost ${figure(lost[side])} men in the day and have ${figure(men)}, with ${days < 1 ? 'no stores left' : `stores for ${figure(days)} ${days === 1 ? 'day' : 'days'}`}.${believed && believed.men > 0 ? ` The enemy is put at ${figure(believed.men)}.` : ''}${factors === '' ? '' : ` ${factors}`}` })
  }
}

/** Once a day: the fight ashore at each base with the enemy on it. */
export function dayOfLand(state: SimState, world: World): void {
  for (const base of state.bases) {
    const ashore = base.ashore
    if (!ashore) {
      delete base.fire
      continue
    }
    const record = world.data.bases[base.id]
    const position = { ...(record?.position ?? { lat: 0, lon: 0 }) }
    const attackers = menOf(ashore.troops)
    if (attackers <= 0) {
      delete base.ashore
      delete base.defence
      continue
    }
    if (menOf(base.garrison) <= 0) {
      capture(state, world, base, ashore.side, ashore.troops)
      continue
    }
    const need = menTons(world.data, ashore.troops, 'battle')
    const fed = ashore.suppliesTons >= need
    const short = need > 0 ? 1 - Math.min(1, ashore.suppliesTons / need) : 0
    ashore.suppliesTons = Math.max(0, ashore.suppliesTons - need)
    const roll = (): number => 0.75 + 0.5 * nextRandom(state.random, state.seed, 'land')
    const landed = fightOf(state, world, base, ashore.side, ashore.troops, fed)
    const garrison = fightOf(state, world, base, base.side, base.garrison, base.suppliesTons > 0 && (base.waterCut === undefined || wouldGiveUp(state, world, base.garrison, base.side)))
    delete base.fire
    // The side that holds while the other attacks is dug in; where both attack, or neither, no one is the better for it.
    const loss = ashore.attacks || base.defence?.attacks ? DAILY_LOSS * PACE[record?.ground.kind ?? 'open'] : QUIET_LOSS
    // What is left of either this morning, if the day is its last.
    const [garrisonWas, ashoreWas] = [base.garrison.map(each => ({ ...each })), ashore.troops.map(each => ({ ...each }))]
    base.garrison = lose(base.garrison, worth(landed) * loss * garrison.open * roll())
    ashore.troops = lose(ashore.troops, worth(garrison) * loss * landed.open * roll())
    if (short > 0) ashore.troops = lose(ashore.troops, menOf(ashore.troops) * STARVING * short)
    if (menOf(base.garrison) <= 0) {
      leaveBehind(state, world, garrisonWas, base.side, menOf(garrisonWas))
      capture(state, world, base, ashore.side, ashore.troops)
      continue
    }
    if (menOf(ashore.troops) <= 0) {
      leaveBehind(state, world, ashoreWas, ashore.side, menOf(ashoreWas))
      const [whyDefender, whyAttacker] = [factorsOf(base, [garrison, landed], base.side), factorsOf(base, [landed, garrison], ashore.side)]
      delete base.ashore
      delete base.defence
      if (!ashore.fellBack && state.time - ashore.since <= SECONDS_PER_DAY) thrownBack(state, world, base, ashore.side, attackers)
      tell(state, { side: base.side, kind: 'landingFought', baseId: base.id, position, detail: `${ashore.fellBack ? 'the last of the men who fell back from the base are gone.' : 'the landing has been thrown back into the sea.'} ${whyDefender}` })
      tell(state, { side: ashore.side, kind: 'landingFought', baseId: base.id, position, detail: `${ashore.fellBack ? 'the last of the garrison that fell back inland is gone.' : 'the landing has failed, and no one is left ashore.'} ${whyAttacker}` })
      continue
    }
    // Beaten by men still attacking it, a garrison falls back by a road that is open; or gives up, if its army does and it
    // is cut off; or, with country behind it, leaves the base and fights on from there.
    const beaten = strengthOf(world.data, base.garrison) * (garrison.fed ? 1 : UNSUPPLIED) < FALLS * strengthOf(world.data, ashore.troops) * (fed ? 1 : UNSUPPLIED)
    if (ashore.attacks && beaten) {
      if (fallBack(state, world, base) || givesUpBeaten(state, world, base)) continue
      if (hasCountry(record)) {
        capture(state, world, base, ashore.side, ashore.troops, base.garrison)
        continue
      }
    }
    const byTheirs = attackers - menOf(ashore.troops)
    const byOurs = menOf(garrisonWas) - menOf(base.garrison)
    const ashoreIsAllied = ashore.side === 'allies'
    tellFight(state, world, base, ashoreIsAllied ? { allies: landed, japan: garrison } : { allies: garrison, japan: landed }, ashoreIsAllied ? { allies: byTheirs, japan: byOurs } : { allies: byOurs, japan: byTheirs }, position)
  }
}
