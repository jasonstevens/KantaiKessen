import { available, cannotOperate, committed, fromWater, homeInfo, staffRuns } from '../air/squadrons.ts'
import type { Squadron } from '../air/types.ts'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { portNow } from '../data/ports.ts'
import type { Aircraft } from '../data/schema.ts'
import { hasStrip, roomLeft, roomNow } from '../land/fields.ts'
import { foughtFor } from '../land/targets.ts'
import { menOf } from '../logistics/supply.ts'
import type { BaseState, SimState, World } from '../state.ts'
import { SIDES, type Side } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { fieldsInUse, portSeen } from './estimate.ts'
import { allowed, notePlan, planFor } from './plans.ts'
import { DAY_DANGER_NMI, coveredByFighters } from './risk.ts'
import { nameOf } from './theatre.ts'

/**
 * Squadrons moved between a side's own airfields (`doc/ai.md`, "Squadrons forward"): from fields the war has left
 * behind to those near the enemy, first to those near a base being fought for. It gives `OrderTransfer`, as the
 * player does, and a squadron goes only as far in a day as its aircraft can ferry.
 */

/** A field this near an enemy harbour, or an airfield of his believed in use, is at the front. */
const AIR_FRONT_NMI = 600
/** Fighters are sent no further than this from a landing they are to cover. */
const COVER_REACH_NMI = 500
/** The aircraft wanted at a field of each weight, or as many as it has room for now. */
const FIELD_WANTS = [0, 40, 80] as const
/** At least this share of them fighters. */
const FIGHTER_SHARE = 0.5
/** A harbour of no weight keeps this many fighters. */
const REAR_KEEPS = 12
const AIR_MOVES_A_DAY = 3
/** They are ordered at this hour, Greenwich time: before dawn from Rangoon to the Solomons, with every squadron down. By day most have aircraft up, and only a whole squadron moves. */
const AIR_MOVES_HOUR = 18
/** Ferried aircraft go this many times their radius, as `planFlight` has it. */
const FERRY_RADII = 1.8
/** A day's stop on the way is taken for this many miles more. */
const HOP_NMI = 300

/** A patrol squadron of flying boats goes to a station by so many at the most, and no fewer than its detachments were: twelve, and the six at Johnston Island. */
const PATROL_PARTY = 12
const PATROL_FEWEST = 6
/** Flying boats this near do a forward base's searching for it (judgement: half of how far they search, `air/search.ts`). */
const PATROLLED_NMI = 350

/** Whether the staff moves a side's air units: the other side's always, the player's where they have left it to them. */
export function staffMovesAir(state: SimState, side: Side): boolean {
  return state.human !== side || state.staff.airMoves
}

interface Field {
  base: BaseState
  at: Position
  weight: 0 | 1 | 2
  /** It is wanted for fighters to cover a landing held for the want of them, this far off, and for nothing nearer. */
  covers?: number
  /** Whether aircraft can be sent there: a strip in use, with supplies and men to hold it. */
  open: boolean
  /** The enemy ashore there is believed the stronger. */
  losing: boolean
  harbour: boolean
}

/** Once a day, before the day's flying: the moves of each side whose staff moves its squadrons. */
export function hourOfSquadrons(state: SimState, world: World): void {
  // Times are before 1970, and so below nought.
  if (((state.time % SECONDS_PER_DAY) + SECONDS_PER_DAY) % SECONDS_PER_DAY !== AIR_MOVES_HOUR * 3600) return
  for (const side of SIDES) if (staffMovesAir(state, side)) dayOfSquadrons(state, world, side)
}

/** How much a side's airfield matters today: 2 by a base being fought for, 1 at the front, 0 behind it. */
function fieldsOf(state: SimState, world: World, side: Side): Field[] {
  const hostile = new Set(fieldsInUse(state, side).map(({ base }) => base.id))
  const front: Position[] = []
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (record && base.side !== side && (portSeen(state, world, side, base) !== 'anchorage' || hostile.has(base.id))) front.push(record.position)
  }
  const fought = state.contests.flatMap(contest => {
    const at = world.data.bases[contest.base]?.position
    return contest.side === side && at ? [at] : []
  })
  const held = state.plans.flatMap(plan => {
    const at = world.data.bases[plan.base]?.position
    return plan.side === side && plan.kind === 'landing' && plan.standing === 'held' && plan.weighing?.wantsAir && at ? [at] : []
  })
  const fields = state.bases.flatMap((base): Field[] => {
    const record = world.data.bases[base.id]
    if (!record || base.side !== side || !hasStrip(base)) return []
    const at = record.position
    const losing = foughtFor(base) && (state.estimates[side].ashore[base.id]?.men ?? 0) > menOf(base.garrison)
    const weight = fought.some(each => distanceNmi(each, at) <= DAY_DANGER_NMI) ? 2 : front.some(each => distanceNmi(each, at) <= AIR_FRONT_NMI) ? 1 : 0
    return [{ base, at, weight, losing, open: !losing && (base.airfieldDamage ?? 0) < 0.5 && base.suppliesTons > 0 && base.garrison.length > 0, harbour: portNow(world.data, base, state.time) !== 'anchorage' }]
  })
  // The nearest open field to each landing held for want of cover from the air, if the longest-ranged fighters reach it from there.
  for (const at of held) {
    const [near] = fields.filter(field => field.open).map(field => ({ field, nmi: distanceNmi(field.at, at) })).sort((a, b) => a.nmi - b.nmi)
    if (!near || near.nmi > COVER_REACH_NMI || near.field.weight === 2) continue
    near.field.weight = 2
    if (near.nmi > DAY_DANGER_NMI) near.field.covers = near.nmi
  }
  return fields
}

/** For aircraft of one reach: from each field, the next field on the way to one place, and how far it is in all. */
function waysTo(fields: readonly Field[], to: Field, reachNmi: number): Map<string, { next: Field; nmi: number }> {
  const ways = new Map<string, { next: Field; nmi: number }>()
  const cost = new Map<string, number>([[to.base.id, 0]])
  const done = new Set<string>()
  for (;;) {
    let here: Field | undefined
    for (const field of fields) if (!done.has(field.base.id) && cost.has(field.base.id) && (!here || (cost.get(field.base.id) as number) < (cost.get(here.base.id) as number))) here = field
    if (!here) return ways
    done.add(here.base.id)
    // One can be flown out of a field that can't be flown in to, but no way leads through it.
    if (!here.open) continue
    for (const field of fields) {
      if (done.has(field.base.id)) continue
      const leg = distanceNmi(field.at, here.at)
      const nmi = (cost.get(here.base.id) as number) + leg + HOP_NMI
      if (leg > reachNmi || nmi >= (cost.get(field.base.id) ?? Infinity)) continue
      cost.set(field.base.id, nmi)
      ways.set(field.base.id, { next: here, nmi })
    }
  }
}

interface Unit {
  squadron: Squadron
  aircraft: Aircraft
  field: Field
}

/** A side's squadrons ashore that fly from land, but for those at bases whose aircraft the player has taken. */
function unitsOf(state: SimState, world: World, side: Side, fields: readonly Field[]): Unit[] {
  return state.squadrons.flatMap(squadron => {
    if (squadron.side !== side || squadron.strength <= 0 || !('baseId' in squadron.home) || !staffRuns(state, squadron.home, side)) return []
    const { baseId } = squadron.home
    const field = fields.find(each => each.base.id === baseId)
    const aircraft = world.data.aircraft[squadron.aircraft]
    return field && aircraft && !fromWater(aircraft) ? [{ squadron, aircraft, field }] : []
  })
}

/** Orders a squadron to a field in one flight: whole, or as much of a large one as the field has room for. */
function fly(state: SimState, world: World, side: Side, unit: Unit, to: Field): boolean {
  const { squadron, aircraft } = unit
  const info = homeInfo(state, world, { baseId: to.base.id })
  if (!info || cannotOperate(state, world, info, aircraft, true)) return false
  const count = Math.min(squadron.strength, roomLeft(state, world, to.base))
  if (count <= 0) return false
  return applyCommand(state, world, side, { type: 'OrderTransfer', squadrons: [{ squadronId: squadron.id, count }], home: { baseId: to.base.id } }, 'staff').ok
}

/** What a move has left behind: a squadron's name at its old field with no aircraft, and none to come. */
function clearEmpty(state: SimState, side: Side): void {
  const empty = new Set(state.squadrons.filter(each => each.side === side && 'baseId' in each.home && each.strength === 0 && each.establishment === 0 && committed(state, each) === 0
    && state.squadrons.some(other => other !== each && other.side === side && other.name === each.name && other.aircraft === each.aircraft)))
  if (empty.size > 0) state.squadrons = state.squadrons.filter(each => !empty.has(each))
}

/**
 * Flying boats follow the war forward: one party a day, from the nearest base with some to spare, to a base near the enemy where
 * they can work and that none search from, in one flight. They need no strip, only a seaplane base or a tender, and take no room at a field.
 */
function moveUpPatrols(state: SimState, world: World, side: Side): void {
  const enemy: Position[] = []
  const hostile = fieldsInUse(state, side).flatMap(field => {
    const at = world.data.bases[field.base.id]?.position
    return at ? [{ at, aircraft: field.aircraft }] : []
  })
  for (const base of state.bases) {
    const at = base.side === side ? undefined : world.data.bases[base.id]?.position
    if (at && portSeen(state, world, side, base) !== 'anchorage') enemy.push(at)
  }
  enemy.push(...hostile.map(each => each.at))
  const stations = state.bases.flatMap((base): Field[] => {
    const record = world.data.bases[base.id]
    if (!record || base.side !== side) return []
    const near = enemy.filter(each => distanceNmi(each, record.position) <= AIR_FRONT_NMI).length
    // Under his aircraft with none of its own side's fighters over them, they would be shot up at their moorings.
    const over = hostile.reduce((sum, each) => sum + (distanceNmi(each.at, record.position) <= DAY_DANGER_NMI ? each.aircraft : 0), 0)
    const open = !foughtFor(base) && base.suppliesTons > 0 && base.garrison.length > 0 && (over === 0 || coveredByFighters(state, world, side, record.position, DAY_DANGER_NMI, over))
    return [{ base, at: record.position, weight: near > 0 ? 1 : 0, losing: false, open, harbour: portNow(world.data, base, state.time) !== 'anchorage' }]
  })
  const boats = state.squadrons.flatMap(squadron => {
    const aircraft = world.data.aircraft[squadron.aircraft]
    const { home } = squadron
    if (squadron.side !== side || aircraft?.role !== 'flyingBoat' || squadron.strength <= 0 || !('baseId' in home)) return []
    const field = stations.find(each => each.base.id === home.baseId)
    return field ? [{ squadron, aircraft, field }] : []
  })
  const bound = state.flights.flatMap(flight => {
    const to = flight.side === side && flight.transferTo && 'baseId' in flight.transferTo ? world.data.bases[flight.transferTo.baseId]?.position : undefined
    return to && flight.parts.some(part => world.data.aircraft[state.squadrons.find(each => each.id === part.squadronId)?.aircraft ?? '']?.role === 'flyingBoat') ? [to] : []
  })
  const watched = (at: Position): boolean => boats.some(each => distanceNmi(each.field.at, at) <= PATROLLED_NMI) || bound.some(each => distanceNmi(each, at) <= PATROLLED_NMI)
  const wanting = stations.filter(station => station.weight > 0 && station.open && !watched(station.at))
  const moves = wanting.flatMap(station => boats.flatMap(({ squadron, aircraft, field }) => {
    const info = homeInfo(state, world, { baseId: station.base.id })
    // A station near the enemy keeps its squadron, and a harbour behind the front a few; from anywhere else they all go.
    const count = Math.min(PATROL_PARTY, squadron.strength - (field.weight > 0 ? PATROL_PARTY : field.harbour ? PATROL_FEWEST : 0), available(state, squadron))
    const nmi = distanceNmi(field.at, station.at)
    if (!info || count < PATROL_FEWEST || nmi > aircraft.radiusNmi * FERRY_RADII || !staffRuns(state, { baseId: field.base.id }, side) || cannotOperate(state, world, info, aircraft, true)) return []
    return [{ station, squadron, count, nmi }]
  })).sort((a, b) => a.nmi - b.nmi || a.station.base.id.localeCompare(b.station.base.id) || a.squadron.id - b.squadron.id)
  for (const { station, squadron, count } of moves) {
    if (!allowed(state, side, 'airMove', station.base.id, true)) return
    if (!applyCommand(state, world, side, { type: 'OrderTransfer', squadrons: [{ squadronId: squadron.id, count }], home: { baseId: station.base.id } }, 'staff').ok) continue
    const noted = notePlan(state, world, { side, kind: 'airMove', base: station.base.id, standing: 'ordered', why: `Moving ${count} flying boats of ${squadron.name} up to ${nameOf(world, station.base.id)}, near the enemy, where none search from.` })
    noted.squadrons = [...new Set([...(noted.squadrons ?? []), squadron.name])]
    return
  }
}

/** Once a day: the squadrons at a field being lost are flown out, and the nearest behind the front are sent up to it. */
export function dayOfSquadrons(state: SimState, world: World, side: Side): void {
  clearEmpty(state, side)
  moveUpPatrols(state, world, side)
  const fields = fieldsOf(state, world, side)
  const units = unitsOf(state, world, side, fields)
  const whole = (unit: Unit): boolean => available(state, unit.squadron) === unit.squadron.strength
  for (const unit of units) {
    if (!unit.field.losing || !whole(unit)) continue
    const reach = unit.aircraft.radiusNmi * FERRY_RADII
    const [refuge] = fields.filter(field => field.open && distanceNmi(field.at, unit.field.at) <= reach).sort((a, b) => distanceNmi(a.at, unit.field.at) - distanceNmi(b.at, unit.field.at))
    if (refuge) fly(state, world, side, unit, refuge)
  }

  const spoken = new Set<number>()
  /** The fighters chosen to leave each field and not yet away. */
  const leaving = new Map<string, number>()
  const isFighter = (unit: Unit): boolean => unit.aircraft.role === 'fighter'
  /** Aircraft at a field or in the air on their way to it. */
  const there = (field: Field, fighters: boolean): number => {
    let count = 0
    for (const squadron of state.squadrons) {
      if (squadron.side === side && 'baseId' in squadron.home && squadron.home.baseId === field.base.id && (!fighters || world.data.aircraft[squadron.aircraft]?.role === 'fighter')) count += squadron.strength
    }
    for (const flight of state.flights) {
      if (flight.side !== side || !flight.transferTo) continue
      const [to, from] = [flight.transferTo, flight.home]
      for (const part of flight.parts) {
        const squadron = state.squadrons.find(each => each.id === part.squadronId)
        if (fighters && world.data.aircraft[squadron?.aircraft ?? '']?.role !== 'fighter') continue
        if ('baseId' in to && to.baseId === field.base.id) count += part.count
        if ('baseId' in from && from.baseId === field.base.id) count -= part.count
      }
    }
    return count
  }
  // Those on their way to one field by way of others: none of them is kept at a stop, or sent elsewhere.
  const bound = new Map<string, string>()
  for (const plan of state.plans) if (plan.side === side && plan.kind === 'airMove' && plan.standing === 'ordered') for (const name of plan.squadrons ?? []) bound.set(name, plan.base)

  let moves = 0
  const wanting = fields
    .filter(field => field.weight > 0 && field.open)
    .map(field => {
      const wanted = Math.min(FIELD_WANTS[field.weight], roomNow(world, field.base))
      return { field, wanted, short: wanted - there(field, false), fighters: wanted * FIGHTER_SHARE - there(field, true) }
    })
    .sort((a, b) => b.field.weight - a.field.weight || b.short - a.short)
  for (const want of wanting) {
    const { field, wanted } = want
    const { weight } = field
    let short = field.covers !== undefined ? want.fighters : Math.max(want.short, want.fighters)
    let fighters = want.fighters
    const ways = new Map<number, Map<string, { next: Field; nmi: number }>>()
    const candidates = short <= 0 ? [] : units
      .flatMap(unit => {
        if (unit.field.losing || spoken.has(unit.squadron.id) || committed(state, unit.squadron) > 0) return []
        const own = bound.get(unit.squadron.name)
        if (own !== undefined ? own !== field.base.id : unit.field.weight >= weight) return []
        if (field.covers !== undefined && (!isFighter(unit) || unit.aircraft.radiusNmi < field.covers)) return []
        const reach = unit.aircraft.radiusNmi * FERRY_RADII
        let way = ways.get(reach)
        if (!way) ways.set(reach, (way = waysTo(fields, field, reach)))
        const by = way.get(unit.field.base.id)
        return by ? [{ unit, ...by, own: own !== undefined }] : []
      })
      .sort((a, b) => Number(b.own) - Number(a.own) || a.nmi - b.nmi || a.unit.squadron.id - b.unit.squadron.id)
    // Fighters first where it is short of them, then the nearest of any kind; those nearest are spoken for though they can't start today.
    const chosen: typeof candidates = []
    const take = (each: (typeof candidates)[number]): void => {
      const { unit } = each
      if (isFighter(unit) && !each.own && unit.field.harbour && unit.field.weight === 0 && there(unit.field, true) - (leaving.get(unit.field.base.id) ?? 0) - unit.squadron.strength < REAR_KEEPS) return
      if (isFighter(unit)) leaving.set(unit.field.base.id, (leaving.get(unit.field.base.id) ?? 0) + unit.squadron.strength)
      chosen.push(each)
      spoken.add(unit.squadron.id)
      short -= unit.squadron.strength
      if (isFighter(unit)) fighters -= unit.squadron.strength
    }
    for (const each of candidates) if (fighters > 0 && isFighter(each.unit)) take(each)
    for (const each of candidates) if (short > Math.max(0, fighters) && !spoken.has(each.unit.squadron.id)) take(each)

    const plan = planFor(state, side, 'airMove', field.base.id)
    if (plan) plan.squadrons = [...new Set([...chosen.filter(each => each.own).map(each => each.unit.squadron.name), ...state.flights.flatMap(flight => (flight.side === side && flight.transferTo ? flight.parts.map(part => state.squadrons.find(each => each.id === part.squadronId)?.name ?? '') : [])).filter(name => bound.get(name) === field.base.id)])]
    if (chosen.length === 0) continue
    const names = [...new Set(chosen.map(({ unit }) => unit.squadron.name))]
    const why = `${nameOf(world, field.base.id)} ${field.covers !== undefined ? 'is where fighters could cover a landing held for the want of them' : weight === 2 ? 'is by a base being fought for' : 'is near the enemy'}, and has ${wanted - want.short} aircraft, ${wanted * FIGHTER_SHARE - want.fighters} of them fighters. ${wanted} are wanted there, half of them fighters.`
    if (!allowed(state, side, 'airMove', field.base.id, true)) {
      notePlan(state, world, { side, kind: 'airMove', base: field.base.id, standing: 'held', why: `Held on your order: moving ${names.join(', ')} up to ${nameOf(world, field.base.id)}. ${why}` })
      continue
    }
    const sent: string[] = []
    for (const { unit, next } of chosen) {
      if (moves >= AIR_MOVES_A_DAY) break
      if (!whole(unit) || !fly(state, world, side, unit, next)) continue
      // `there` counts it as gone now.
      if (isFighter(unit)) leaving.set(unit.field.base.id, (leaving.get(unit.field.base.id) ?? 0) - unit.squadron.strength)
      moves++
      sent.push(unit.squadron.name)
    }
    if (sent.length === 0) continue
    const noted = notePlan(state, world, { side, kind: 'airMove', base: field.base.id, standing: 'ordered', why: `Moving ${sent.join(', ')} up to ${nameOf(world, field.base.id)}. ${why}` })
    noted.squadrons = [...new Set([...(noted.squadrons ?? []), ...sent])]
  }
  // A field that wants no more, or can take none, has nobody on the way to it.
  for (const plan of state.plans) {
    if (plan.side !== side || plan.kind !== 'airMove' || wanting.some(({ field }) => field.base.id === plan.base)) continue
    delete plan.squadrons
  }
}
