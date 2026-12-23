import { portNow } from '../data/ports.ts'
import type { ShipType } from '../data/schema.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { foughtFor } from '../land/targets.ts'
import { formTaskForce } from '../logistics/convoy.ts'
import { classOf, rangeNmi } from '../logistics/fuel.ts'
import { type PassageOffer, mendsIn, orderPassage, passageOffered, patchedKnots, steams, towerAmong } from '../logistics/passage.ts'
import { safestWay } from '../logistics/routing.ts'
import { dock, strengthOf } from '../logistics/supply.ts'
import type { BaseState, ShipState, SimState, World } from '../state.ts'
import { type Side, SIDES } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { nightAt, underHisAir } from './contest.ts'
import { fieldsInUse, vacated } from './estimate.ts'
import { threatByRoad } from './overland.ts'
import { bolder, coveredByFighters, riskOrderFor, typesOfShips } from './risk.ts'
import { SCREENED, basesNear, fitShips, nameOf, order, sail, sparing, staffRunsOperations, take, weighPassage } from './theatre.ts'

/**
 * Damaged ships sent on (`doc/ai.md`, "Damaged ships sent on"): each side's staff has a ship patched for passage
 * (`logistics/passage.ts`) where the port she lies at can't mend her soon, is under his aircraft or is likely to fall, and
 * sends her to one that can, with an escort where one can be had. What can steam leaves a port before it falls. The same
 * rule for both sides, on what the staff believes. Figures without a source are judgement.
 */

/** How often it is looked at. */
export const SEND_ON_EVERY_SECONDS = 3 * 3600
/** From a port under no threat she goes only if she is back with the fleet so much sooner: Shokaku from Truk, New Orleans from Tulagi. */
const SAVES_DAYS = 14
const SAVES_SHARE = 1 / 3
/** And from one under his aircraft, not for a stay a few days shorter. */
const SPARES_DAYS = 5
/** A patched ship's day's run, for reckoning the passage, and how much further it is by sea than straight. */
const PASSAGE_KNOTS = 14
const BY_SEA = 1.25
/** No tow is sent further than this from port: Portland came from Tulagi to Sydney in one. */
const TOW_FURTHEST_NMI = 1800
/** The daylight in a day in port, near enough in the tropics. */
const DAYLIGHT_HOURS = 12
/** So many ports are looked at, the best first, for one there is a way to that can be risked. */
const LOOKED_AT = 3
/** One for whom no way has been found in this long goes back to the yard. */
const WAITS_SECONDS = 5 * SECONDS_PER_DAY
/** Escorts for a ship: two for a large one, as Portland had. */
const ESCORTS = 1
const ESCORTS_LARGE = 2
/** The port keeps at least this many of its own destroyers and escorts, unless it is falling. */
const KEEPS_ESCORTS = 2

/**
 * A port this near one he has taken in the war may be the next he comes to. At Singapore the yard stopped Mauritius's refit on 10 December 1941,
 * two days after he landed in Malaya, and she left the next day (naval-history.net, "HMS Mauritius"). That a port taken near by is
 * the sign, and the distance, are judgement.
 */
const NEXT_NMI = 200

/** How a staff sees a port of its own: likely to fall, perhaps the next he comes to, under his aircraft with no fighters to speak of, or none of these. */
export type Threat = 'air' | 'falling' | 'next' | 'none'

export function threatTo(state: SimState, world: World, side: Side, base: BaseState): Threat {
  const at = world.data.bases[base.id]?.position
  if (!at) return 'none'
  // His men ashore or with a road to it are worth the garrison or more, by what is believed of them.
  const ashore = foughtFor(base) ? state.estimates[side].ashore[base.id] : undefined
  const his = Math.max(ashore ? ashore.men * ashore.quality : 0, threatByRoad(state, world, side, base))
  if (his > 0 && his >= strengthOf(world.data, base.garrison)) return 'falling'
  if (state.bases.some(other => other.side !== side && other.taken !== undefined && distanceNmi(world.data.bases[other.id]?.position ?? { lat: at.lat + 90, lon: at.lon }, at) <= NEXT_NMI)) return 'next'
  if (!underHisAir(state, world, side, at)) return 'none'
  const aircraft = fieldsInUse(state, side).reduce((sum, field) => sum + (distanceNmi(world.data.bases[field.base.id]?.position ?? at, at) <= (field.strikers?.reachNmi ?? 0) ? field.aircraft : 0), 0)
  return coveredByFighters(state, world, side, at, undefined, aircraft) ? 'none' : 'air'
}

interface Port {
  base: BaseState
  at: Position
  /** Days from now till she is mended there, or till she is there for one that wants no mending. */
  days: number
  /** Under his aircraft or next to him too: gone to only from a port that is falling or may be next, where there is no better. */
  underAir: boolean
}

/** The ports a ship could be sent to, the one that would have her fit soonest first. */
function portsFor(state: SimState, world: World, side: Side, ship: ShipState, from: BaseState, offer: PassageOffer, threat: (base: BaseState) => Threat): Port[] {
  const here = world.data.bases[from.id]?.position
  const shipClass = classOf(world.data, ship.id)
  if (!here || !shipClass) return []
  // She fills her tanks where she lies, if there is oil.
  const fuel = from.oilTons > shipClass.fuel.tons ? shipClass.fuel.tons : ship.fuelTons
  const knots = offer.knots > 0 ? Math.min(PASSAGE_KNOTS, offer.knots) : 6
  const reach = offer.knots > 0 ? rangeNmi(shipClass, fuel, Math.min(12, knots)) / 1.2 : TOW_FURTHEST_NMI
  const wait = Math.max(0, offer.ready - state.time) / SECONDS_PER_DAY
  const mustGo = threat(from) === 'falling' || threat(from) === 'next'
  const ports: Port[] = []
  for (const { base, nmi } of basesNear(state, world, side, here)) {
    const record = world.data.bases[base.id]
    const way = nmi * BY_SEA
    if (base === from || !record || portNow(world.data, base, state.time) === 'anchorage' || way > reach || vacated(state, side, base.id)) continue
    const his = threat(base)
    if (his === 'falling' || (his !== 'none' && !mustGo)) continue
    ports.push({ base, at: record.position, days: wait + way / knots / 24 + mendsIn(state, world, ship, base.id), underAir: his !== 'none' })
  }
  return ports.sort((a, b) => Number(a.underAir) - Number(b.underAir) || a.days - b.days || a.base.id.localeCompare(b.base.id))
}

/**
 * The first of the best few ports there is a way to that the staff would risk; from one that is falling or may be next, any it can get to. A ship
 * in a port under his aircraft is in their reach every day she lies there (`stays`): hours of it on the way out are held against going only
 * where they are more. What of his ships could meet her is weighed as for any passage.
 */
function wayTo(state: SimState, world: World, side: Side, from: BaseState, ships: readonly ShipState[], ports: readonly Port[], threat: Threat, knots: number, stays = 0): Port | undefined {
  const here = world.data.bases[from.id]?.position
  if (!here) return undefined
  const risk = riskOrderFor(state, side, 'striking')
  return ports.slice(0, LOOKED_AT).find(({ at }) => {
    if (safestWay(state, world, side, here, at) === undefined) return false
    if (threat === 'falling' || threat === 'next') return true
    const weighed = weighPassage(state, world, side, here, at, typesOfShips(world, ships), knots, threat === 'air' ? bolder(risk) : risk)
    return weighed.go || (threat === 'air' && !weighed.wantsShips && weighed.daylightHours < stays * DAYLIGHT_HOURS)
  })
}

const ESCORT_TYPES: ReadonlySet<ShipType> = new Set(['destroyer', 'escort'])

const byName = (world: World, ship: ShipState): string => world.data.ships[ship.id]?.name ?? ship.id

/** Puts ships to sea for another port of the side's, with what goes with them. */
function sendTo(state: SimState, world: World, side: Side, from: BaseState, to: Port, ships: ShipState[], name: string, why: string): void {
  const force = formTaskForce(state, world, side, from.id, ships, name)
  if (typeof force === 'string') return
  order(state, world, force, { kind: 'retire', base: to.base.id }, why)
  sail(state, world, force, to.at, to.base.id, 16)
}

/** Whether ships leave a port now: from under his aircraft, or from one he is upon, they go as the light does. */
function goesNow(state: SimState, at: Position, threat: Threat): boolean {
  if (threat === 'none' || lightAt(state.time, at).daylight < 0.5) return true
  return nightAt(state.time, at).dusk - state.time < 3600
}

/** Sails the ships at a port that are patched and waiting. */
function sendPatched(state: SimState, world: World, side: Side, from: BaseState, threatOf: (base: BaseState) => Threat): void {
  const at = world.data.bases[from.id]?.position
  const waiting = state.ships.filter(ship => ship.base === from.id && ship.side === side && ship.damage?.patched !== undefined && !ship.laidUp && !ship.sunk && !ship.elsewhere)
  const threat = threatOf(from)
  if (!at || waiting.length === 0 || !goesNow(state, at, threat)) return
  const now = { ready: state.time, knots: 0 }
  for (const ship of waiting) {
    // Gone already with one before her.
    if (ship.base !== from.id) continue
    const fit = sparing(fitShips(state, world.data, from.id, side))
    const steaming = steams(world, ship)
    const own = steaming ? Math.max(5, Math.min(PASSAGE_KNOTS, patchedKnots(state, world, { shipIds: [ship.id] }))) : 0
    const tower = steaming ? undefined : towerAmong(world, fit.map(each => each.ship), ship)
    const large = SCREENED.has(classOf(world.data, ship.id)?.type as ShipType)
    const small = fit.filter(each => ESCORT_TYPES.has(each.type) && each.ship !== tower?.ship)
    const escorts = take(small, ESCORT_TYPES, Math.max(0, Math.min(large ? ESCORTS_LARGE : ESCORTS, threat === 'falling' ? Infinity : small.length - KEEPS_ESCORTS)))
    const going = [ship, ...(tower ? [tower.ship] : []), ...escorts]
    const to = steaming || tower ? wayTo(state, world, side, from, going, portsFor(state, world, side, ship, from, { ...now, knots: own }, threatOf), threat, steaming ? own : (tower?.knots ?? 5), mendsIn(state, world, ship, from.id)) : undefined
    if (!to) {
      if (threat === 'none' && state.time - (ship.damage?.patched ?? state.time) > WAITS_SECONDS) {
        dock(state, world, ship, from.id)
        ship.staysInYard = true
      }
      continue
    }
    const days = mendsIn(state, world, ship, to.base.id)
    sendTo(state, world, side, from, to, going, byName(world, ship), `The staff has sent ${byName(world, ship)}, patched for passage${tower ? ' and in tow' : ''}, from ${nameOf(world, from.id)} to ${nameOf(world, to.base.id)}${days > 0 ? `, where she can be mended in ${days} ${days === 1 ? 'day' : 'days'}` : ''}.`)
  }
}

/** Has ships in the yard's hands at a port patched where they are better sent on. */
function orderPatches(state: SimState, world: World, side: Side, from: BaseState, threatOf: (base: BaseState) => Threat): void {
  const threat = threatOf(from)
  for (const ship of state.ships) {
    if (ship.base !== from.id || ship.side !== side || !ship.laidUp || ship.passage || ship.sunk || ship.elsewhere || (ship.staysInYard && threat === 'none')) continue
    // Refits and work begun before the war are left to run their time, but where the port is threatened.
    if (!ship.repair && threat === 'none') continue
    const left = (ship.laidUp.until - state.time) / SECONDS_PER_DAY
    if (threat === 'none' && left < SAVES_DAYS) continue
    const offer = passageOffered(state, world, ship)
    if ('refused' in offer || ((threat === 'air' || threat === 'next') && left - (offer.ready - state.time) / SECONDS_PER_DAY < SPARES_DAYS)) continue
    // One that can't steam goes only if there is a ship here to tow her.
    const tower = offer.knots > 0 ? undefined : towerAmong(world, fitShips(state, world.data, from.id, side).map(each => each.ship), ship)
    if (offer.knots <= 0 && !tower) continue
    const ports = portsFor(state, world, side, ship, from, offer, threatOf).filter(port => threat !== 'none' || left - port.days >= Math.max(SAVES_DAYS, left * SAVES_SHARE))
    if (wayTo(state, world, side, from, [ship], ports, threat, offer.knots > 0 ? Math.min(PASSAGE_KNOTS, offer.knots) : (tower?.knots ?? 5), left)) orderPassage(state, world, ship, true)
  }
}

/** Gets what can steam out of a port that is likely to fall, before it does. Submarines have their own staff. */
function leaveFalling(state: SimState, world: World, side: Side, from: BaseState, threatOf: (base: BaseState) => Threat): void {
  const at = world.data.bases[from.id]?.position
  if (!at || !goesNow(state, at, 'falling')) return
  const going = fitShips(state, world.data, from.id, side, from.id).filter(each => each.type !== 'submarine').map(each => each.ship)
  const first = going[0]
  if (!first) return
  const knots = Math.min(PASSAGE_KNOTS, ...going.map(ship => classOf(world.data, ship.id)?.machinery.maxSpeedKnots ?? PASSAGE_KNOTS))
  const shortest = going.reduce((least, ship) => (reachOf(world, ship) < reachOf(world, least) ? ship : least), first)
  const to = wayTo(state, world, side, from, going, portsFor(state, world, side, shortest, from, { ready: state.time, knots }, threatOf), 'falling', knots)
  if (to) sendTo(state, world, side, from, to, going, `Ships from ${nameOf(world, from.id)}`, `The staff has ordered the ships at ${nameOf(world, from.id)} away to ${nameOf(world, to.base.id)}, before it falls.`)
}

const reachOf = (world: World, ship: ShipState): number => {
  const shipClass = classOf(world.data, ship.id)
  return shipClass ? rangeNmi(shipClass, ship.fuelTons, 12) : 0
}

/** Every few hours: each side whose operations the staff runs sees to its damaged ships, and to its ports that are likely to fall. */
export function hourOfSendingOn(state: SimState, world: World): void {
  if (state.time % SEND_ON_EVERY_SECONDS !== 0) return
  for (const side of SIDES) {
    if (!staffRunsOperations(state, side)) continue
    const known = new Map<string, Threat>()
    const threatOf = (base: BaseState): Threat => {
      let threat = known.get(base.id)
      if (threat === undefined) known.set(base.id, (threat = threatTo(state, world, side, base)))
      return threat
    }
    const at = new Set(state.ships.filter(ship => ship.side === side && ship.base !== undefined && !ship.sunk && !ship.elsewhere).map(ship => ship.base))
    for (const base of state.bases) {
      if (base.side !== side || !at.has(base.id)) continue
      sendPatched(state, world, side, base, threatOf)
      orderPatches(state, world, side, base, threatOf)
      if (threatOf(base) === 'falling') leaveFalling(state, world, side, base, threatOf)
    }
  }
}
