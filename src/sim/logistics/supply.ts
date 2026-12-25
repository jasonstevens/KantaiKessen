import { modelOf } from '../combat/damage.ts'
import { WAR_OPENS, sideOf, timeOfDate } from '../data/check.ts'
import { liftOf } from '../data/lift.ts'
import { type BaseNow, beingBuilt, grewSince, recordNow, recordsSoFar, repairsAs } from '../data/ports.ts'
import type { Aircraft, Base, GameData, Navy } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import { dayOfFields, fieldsTons, openFields } from '../land/fields.ts'
import { dayOfGuns } from '../land/guns.ts'
import { foughtFor } from '../land/targets.ts'
import type { BaseState, ShipState, SimState, Troops, World } from '../state.ts'
import type { Cargo, Lift, Side, TaskForce } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { PORT_FUELLING_TONS_PER_HOUR, classOf, shipsById } from './fuel.ts'
import { crewTons, lyingTonsPerHour, manTons, menTons, ratesAt } from './needs.ts'
import { takeInHand, workOwed } from './passage.ts'
import { dayOfRecalls } from './recall.ts'
import { TONS_PER_MAN } from '../land/march.ts'
import { isUnnamed } from '../data/ships.ts'

/**
 * What a base has and uses: oil, supplies (ammunition, stores and food as one), the merchant ships lying there, and
 * what ships in port take from it. The rates are judgements, set out in `doc/simulation/logistics.md`.
 */

export const SECONDS_PER_DAY = 86_400

/** The oil and supplies a base opens the war with where none is on record, by the size of its port. One per line, in name order. */
const DEPOT_TONS: Record<Base['port'], number> = {
  anchorage: 2000,
  fleetBase: 100_000,
  harbour: 20_000,
}
const DUMP_TONS: Record<Base['port'], number> = {
  anchorage: 1500,
  fleetBase: 50_000,
  harbour: 10_000,
}

/** A base's tanks and dumps hold this many times what they opened the war with. */
const ROOM = 1.5
/** A garrison with nothing coming in loses this share of its men a day to hunger and sickness. */
export const STARVING = 0.003
/** Filling a ship's magazines and store rooms takes this share of her standard displacement in supplies. */
const REARM_SHARE = 0.01

/** A base as a war opens at a time: its tanks and dumps as recorded, or by the size of its port. */
export function newBase(data: GameData, id: string, side: Side, time = timeOfDate(WAR_OPENS)): BaseState {
  const written = data.bases[id]
  const record = written && recordNow(written, { side }, time)
  const port = record?.port ?? 'anchorage'
  const base: BaseState = { id, side, oilTons: record?.oil?.depotTons ?? DEPOT_TONS[port], suppliesTons: record?.suppliesDepotTons ?? DUMP_TONS[port], shipping: {}, garrison: [] }
  const fields = record && openFields(record, base, time)
  if (fields && fields.length > 0) base.fields = fields
  // Who has lost it already, by the record: the guns they had there went with it (`land/guns.ts`).
  record?.owners.forEach((owner, index) => {
    const before = record.owners[index - 1]
    if (before && before.side !== owner.side && timeOfDate(owner.from) <= time) base.lostAt = { ...base.lostAt, [before.side]: timeOfDate(owner.from) }
  })
  return base
}

/** How much oil and how many tons of supplies a base can hold. */
export function roomOf(record: Base | undefined): { oilTons: number; suppliesTons: number } {
  const port = record?.port ?? 'anchorage'
  return {
    oilTons: Math.max(record?.oil?.depotTons ?? 0, DEPOT_TONS[port], (record?.oil?.perDay ?? 0) * 60) * ROOM,
    suppliesTons: Math.max(record?.home ? (record.suppliesDepotTons ?? 0) : 0, DUMP_TONS[port], (record?.suppliesPerDay ?? 0) * 60) * ROOM,
  }
}

/** And how much one can hold as it stands today. */
export function stockRoom(state: SimState, data: GameData, base: BaseState): ReturnType<typeof roomOf> {
  const record = data.bases[base.id]
  return roomOf(record && recordNow(record, base, state.time))
}

/** What the country behind a home port uses of its stock in a day, in tons. */
export const homeUse = (record: Base | undefined, kind: 'oil' | 'supplies'): number => (kind === 'oil' ? record?.home?.oilPerDay : record?.home?.suppliesPerDay) ?? 0

/** What comes out of the ground behind a port in a day, for its side's home ports, in tons. */
export const outputOf = (record: Base | undefined, kind: 'oil' | 'supplies'): number => (kind === 'oil' ? record?.oil?.perDay : record?.suppliesFromTheGround && record.suppliesPerDay) || 0

/** The sides with a home port on the chart: ore and coal are of use to no other. */
export const tradingSides = (state: SimState, data: GameData): ReadonlySet<Side> => new Set(state.bases.flatMap(base => (data.bases[base.id]?.home ? [base.side] : [])))

/** Oil fields taken from the enemy are a year coming back to all they gave, their wells fired and their plant wrecked as they fell. */
const FIELDS_MENDED_SECONDS = 365 * SECONDS_PER_DAY

/** The share of its oil a field gives: all of it to who had it first, and otherwise by how long since it last changed hands. */
export function fieldsWork(state: SimState, record: Base, base: BaseState): number {
  const since = base.taken ?? timeOfDate(record.owners.findLast((owner, index) => index > 0 && owner.side !== record.owners[index - 1]?.side && timeOfDate(owner.from) <= state.startTime)?.from ?? '1900-01-01')
  return Math.min(1, Math.max(0, state.time - since) / FIELDS_MENDED_SECONDS)
}

/** What a task force's ships afloat can carry between them. */
export function capacityOf(state: SimState, data: GameData, taskForce: Pick<TaskForce, 'shipIds'>): Cargo['capacity'] {
  const ships = shipsById(state)
  return liftOf(taskForce.shipIds.flatMap(id => {
    const shipClass = classOf(data, id)
    return shipClass && !ships.get(id)?.sunk ? [shipClass] : []
  }))
}

export function menOf(troops: readonly Troops[]): number {
  return troops.reduce((sum, each) => sum + each.men, 0)
}

/** What troops are worth in a fight: their men, each formation's by its quality. */
export function strengthOf(data: GameData, troops: readonly Troops[]): number {
  let strength = 0
  for (const each of troops) strength += each.men * (data.groundUnits[each.unitId]?.quality ?? 1)
  return strength
}

/**
 * How many men of a force's are in some of its ships, by what those can carry: men go first in the ships built to carry
 * them, spread over all of them, and in its warships only when those are full.
 */
function menIn(men: number, whole: Lift, part: Lift): number {
  const [warships, theirs] = [whole.warshipTroops, part.warshipTroops]
  // With no warships to take them, more men than there is room for crowd into the ships there are.
  const inHolds = warships > 0 ? Math.min(men, whole.troops - warships) : men
  const share = (some: number, all: number): number => (all <= 0 ? 0 : Math.min(1, some / all))
  return inHolds * share(part.troops - theirs, whole.troops - warships) + (men - inHolds) * share(theirs, warships)
}

/**
 * Brings a task force's cargo down to what its ships afloat still carry: a ship sunk took her share with her, and the
 * men who were in her. `now` is what they can carry, where some of them have just been put in another force.
 */
export function settleCargo(state: SimState, data: GameData, taskForce: Pick<TaskForce, 'cargo' | 'shipIds'>, now = capacityOf(state, data, taskForce)): void {
  const cargo = taskForce.cargo
  if (!cargo) return
  const share = (left: number, was: number): number => (was <= 0 ? 0 : Math.min(1, left / was))
  cargo.oilTons *= share(now.oilTons, cargo.capacity.oilTons)
  cargo.suppliesTons *= share(now.suppliesTons, cargo.capacity.suppliesTons)
  const aboard = menOf(cargo.troops)
  const men = share(menIn(aboard, cargo.capacity, now), aboard)
  for (const each of cargo.troops) each.men = Math.floor(each.men * men)
  cargo.troops = cargo.troops.filter(each => each.men > 0)
  cargo.capacity = now
}

/** One task force's cargo goes into another's as they join. Settle both first, or what sank with a ship is counted afresh. */
export function joinCargo(from: Pick<TaskForce, 'cargo'>, into: Pick<TaskForce, 'cargo'>): void {
  const cargo = from.cargo
  if (!cargo) return
  const there = (into.cargo ??= { oilTons: 0, suppliesTons: 0, troops: [], capacity: { oilTons: 0, suppliesTons: 0, troops: 0, warshipTroops: 0 } })
  there.oilTons += cargo.oilTons
  there.suppliesTons += cargo.suppliesTons
  addTroops(there.troops, cargo.troops)
  there.capacity.oilTons += cargo.capacity.oilTons
  there.capacity.suppliesTons += cargo.capacity.suppliesTons
  there.capacity.troops += cargo.capacity.troops
  there.capacity.warshipTroops += cargo.capacity.warshipTroops
  delete from.cargo
}

/**
 * Ships detached from a task force take the share of its cargo they carry. Call once they are out of it. What went down
 * with a ship since the cargo was last settled is written off first, for the force as it was.
 */
export function splitCargo(state: SimState, data: GameData, from: Pick<TaskForce, 'cargo' | 'shipIds'>, detached: Pick<TaskForce, 'cargo' | 'shipIds'>): void {
  settleCargo(state, data, from, capacityOf(state, data, { shipIds: [...from.shipIds, ...detached.shipIds] }))
  const cargo = from.cargo
  if (!cargo) return
  const theirs = capacityOf(state, data, detached)
  const share = (part: number, whole: number): number => (whole <= 0 ? 0 : Math.min(1, part / whole))
  const men = menOf(cargo.troops)
  const troops = share(menIn(men, cargo.capacity, theirs), men)
  const taken = {
    oilTons: cargo.oilTons * share(theirs.oilTons, cargo.capacity.oilTons),
    suppliesTons: cargo.suppliesTons * share(theirs.suppliesTons, cargo.capacity.suppliesTons),
    troops: cargo.troops.map(each => ({ unitId: each.unitId, men: Math.floor(each.men * troops) })).filter(each => each.men > 0),
    capacity: theirs,
  }
  cargo.oilTons -= taken.oilTons
  cargo.suppliesTons -= taken.suppliesTons
  for (const each of cargo.troops) each.men -= taken.troops.find(other => other.unitId === each.unitId)?.men ?? 0
  cargo.troops = cargo.troops.filter(each => each.men > 0)
  cargo.capacity = capacityOf(state, data, from)
  if (taken.oilTons > 0 || taken.suppliesTons > 0 || taken.troops.length > 0) detached.cargo = taken
}

/** Adds troops to a garrison, a formation's men together. */
export function addTroops(to: Troops[], troops: readonly Troops[]): void {
  for (const each of troops) {
    const there = to.find(candidate => candidate.unitId === each.unitId)
    if (there) there.men += each.men
    else to.push({ ...each })
  }
}

/** A task force's cargo goes ashore at a base of its side's. Oil and stores there is no room for lie in its ships in the port, and are counted with the base's. */
export function unload(state: SimState, world: World, taskForce: TaskForce, base: BaseState): void {
  settleCargo(state, world.data, taskForce)
  const cargo = taskForce.cargo
  if (!cargo) return
  base.oilTons += cargo.oilTons
  base.suppliesTons += cargo.suppliesTons
  addTroops(base.garrison, cargo.troops)
  delete taskForce.cargo
}

/** Where a navy's ships, craft and troops come out to when the base they were bound for is the enemy's. One per line, in name order. */
const REAR: Record<Navy, string[]> = {
  australia: ['sydney', 'melbourne', 'fremantle'],
  britain: ['colombo', 'bombay', 'karachi'],
  germany: ['penang', 'singapore', 'kure'],
  japan: ['kure', 'yokosuka', 'sasebo'],
  netherlands: ['surabaya', 'fremantle', 'colombo'],
  newZealand: ['auckland', 'wellington', 'sydney'],
  unitedStates: ['pearl-harbor', 'san-francisco', 'san-diego'],
}

/** The base something of a navy's arrives at: the one named if its side holds it, or the first of its rear bases that it does. */
export function arrivalBase(state: SimState, navy: Navy, baseId: string): BaseState | undefined {
  const side = sideOf(navy)
  const held = (id: string): BaseState | undefined => state.bases.find(base => base.id === id && base.side === side)
  return held(baseId) ?? REAR[navy].map(held).find(base => base !== undefined)
}

/** What a war opens with besides its ships: merchant shipping, flotillas and garrisons. */
export function openStocks(state: SimState, data: GameData, scenarioId: string): void {
  const base = (id: string, side: Side): BaseState | undefined => state.bases.find(candidate => candidate.id === id && candidate.side === side)
  for (const merchant of Object.values(data.merchants)) {
    if (merchant.scenario !== scenarioId) continue
    const at = base(merchant.base, sideOf(merchant.navy))
    if (at) at.shipping[merchant.class] = (at.shipping[merchant.class] ?? 0) + merchant.count
  }
  for (const flotilla of Object.values(data.flotillas)) {
    if (flotilla.scenario !== scenarioId || !base(flotilla.base, sideOf(flotilla.navy))) continue
    state.flotillas.push({ id: state.nextId++, side: sideOf(flotilla.navy), name: flotilla.name, craft: flotilla.craft, count: flotilla.count, base: flotilla.base })
  }
  const away = new Map<string, number>()
  for (const { troops, ashore } of data.scenarios[scenarioId]?.forces ?? []) for (const each of [...(troops ?? []), ...(ashore?.troops ?? [])]) away.set(each.unit, (away.get(each.unit) ?? 0) + (each.men ?? data.groundUnits[each.unit]?.men ?? 0))
  for (const { troops } of data.scenarios[scenarioId]?.marches ?? []) for (const each of troops) away.set(each.unit, (away.get(each.unit) ?? 0) + (each.men ?? data.groundUnits[each.unit]?.men ?? 0))
  for (const [unitId, unit] of Object.entries(data.groundUnits)) {
    // Where it was on the day; a formation whose station the enemy holds by then has been lost.
    const station = unit.stations.findLast(each => timeOfDate(each.from) <= state.startTime)
    const at = station && base(station.base, sideOf(unit.navy))
    // Less the men a force at sea has aboard, or has put ashore, and those on the road.
    const men = unit.men - (away.get(unitId) ?? 0)
    if (at && men > 0) at.garrison.push({ unitId, men })
  }
  // The earliest first, so one made from a formation itself made from others finds it as it was.
  const cameOn = (troops: Troops): string => data.groundUnits[troops.unitId]?.stations[0]?.from ?? ''
  const formed = state.bases.flatMap(each => each.garrison).filter(each => data.groundUnits[each.unitId]?.formedFrom)
  for (const troops of formed.sort((a, b) => cameOn(a).localeCompare(cameOn(b)))) troops.men = gather(state, data, troops.unitId).men
  for (const base of state.bases) base.garrison = base.garrison.filter(troops => troops.men > 0)
}

/**
 * The men a formation comes with, once those of the formations it was made from are counted. Men still in garrison
 * where the war first had them join it, and leave that garrison; men who have gone elsewhere, are at sea or have the
 * enemy ashore stay where they are, and it is that much smaller.
 */
function gather(state: SimState, data: GameData, unitId: string): { men: number; joined: string[] } {
  const unit = data.groundUnits[unitId]
  if (!unit) return { men: 0, joined: [] }
  const side = sideOf(unit.navy)
  const joined = new Set<string>()
  let men = unit.men
  let need = unit.men
  for (const earlier of unit.formedFrom ?? []) {
    const stations = data.groundUnits[earlier]?.stations ?? []
    const first = stations.findLast(each => timeOfDate(each.from) <= state.startTime) ?? stations[0]
    const count = (troops: Troops[], joins: boolean): void => {
      for (const each of troops) {
        if (each.unitId !== earlier) continue
        const share = Math.min(each.men, need)
        need -= share
        if (!joins) men -= share
        else if (share > 0) {
          each.men -= share
          joined.add(data.groundUnits[earlier]?.name ?? earlier)
        }
      }
    }
    for (const base of state.bases) {
      if (base.side === side) {
        count(base.garrison, base.id === first?.base && !foughtFor(base))
        base.garrison = base.garrison.filter(each => each.men > 0)
      } else if (base.ashore) count(base.ashore.troops, false)
    }
    for (const force of state.taskForces) if (force.side === side && force.cargo) count(force.cargo.troops, false)
    for (const march of state.marches) if (march.side === side) count(march.troops, false)
  }
  return { men, joined: [...joined] }
}

/** What an aircraft burns in a sortie from a field, in tons, by the crew it flies with: a single-seater, a dive bomber, a twin-engined bomber, a four-engined one. A judgement. */
function fuelTons({ crew }: Aircraft): number {
  return crew <= 1 ? 0.5 : crew <= 3 ? 1 : crew <= 7 ? 3 : 7
}

/** What one aircraft's sortie takes from its field's stores, with its bombs or torpedo if it goes out armed. */
export function sortieTons(data: GameData, aircraft: Aircraft, armed: boolean): number {
  const bombs = (aircraft.bombs?.kg ?? 0) * (aircraft.bombs?.count ?? 0)
  const torpedo = aircraft.torpedo === undefined ? 0 : (data.torpedoes[aircraft.torpedo]?.warheadKg ?? 0) * TORPEDO_TO_WARHEAD
  return fuelTons(aircraft) + (armed ? Math.max(bombs, torpedo) / 1000 : 0)
}
/** An airborne torpedo weighed about this many times its warhead. */
const TORPEDO_TO_WARHEAD = 4

/** The forces take supplies from a base. What they take at a home port is part of what its country uses, made there of the goods it is brought. */
export function drawSupplies(data: GameData, base: BaseState, tons: number): void {
  const taken = Math.min(base.suppliesTons, tons)
  base.suppliesTons -= taken
  // Its own men live on what is made there before the stores brought to be sent on.
  if (base.stores !== undefined) base.stores = Math.min(base.stores, base.suppliesTons)
  if (taken > 0 && homeUse(data.bases[base.id], 'supplies') > 0) base.drawn = (base.drawn ?? 0) + taken
}

/** Aircraft take off from a field: their fuel and weapons come out of its stores, down to nothing. */
export function drawSortie(data: GameData, base: BaseState, tons: number): void {
  drawSupplies(data, base, tons)
  base.flownTons = (base.flownTons ?? 0) + tons
}

/** Dumps are heaps in the open: a base keeps this many days of what it uses in a day, where that is more than its port's usual room. */
export const DAYS_KEPT = 60
/** The staff reckons on at least this much a day for an aircraft, in tons, as one grounded for want of stores draws none. */
const FLYING_TONS = 0.5

/** With less than this many days of all it uses, a base goes on short stores: food for its men, and ammunition if they are in battle, and nothing built. */
export const SHORT_DAYS = 30

/** What the men a base feeds use in a day, in tons: its garrison, and those fed from it by road (`land/march.ts`). */
function fedTons(state: SimState, data: GameData, base: BaseState): number {
  let tons = menTons(data, base.garrison, foughtFor(base) ? 'battle' : 'garrison')
  for (const march of state.marches) if (march.from === base.id && march.side === base.side) tons += menOf(march.troops) * TONS_PER_MAN
  for (const { ashore } of state.bases) if (ashore?.byRoad === base.id && ashore.side === base.side) tons += menTons(data, ashore.troops, 'battle')
  return tons
}

/** What an aircraft's men on the ground use in a day at a base, in tons. */
const groundTons = (state: SimState, data: GameData, base: BaseState): number => {
  const rates = ratesAt(data, data.bases[base.id], base, state.time)
  return rates.groundMen * manTons(rates, 'garrison')
}

const planesAt = (state: SimState, base: BaseState): number => state.squadrons.reduce((sum, squadron) => sum + ('baseId' in squadron.home && squadron.home.baseId === base.id ? squadron.strength : 0), 0)

/** What goes into building a base up into a bigger port in a day, in tons, while the work is on. */
function buildTons(state: SimState, data: GameData, base: BaseState): number {
  const record = data.bases[base.id]
  return record?.ports && beingBuilt(record, base, state.time) ? ratesAt(data, record, base, state.time).buildTonsPerDay : 0
}

/** What the staff keeps in a base for its men, its aircraft, the ships that use it and what is being built, in tons: sixty days of what they use, and all that the fields it can work on will take. */
export function keptFor(state: SimState, data: GameData, base: BaseState): number {
  const planes = planesAt(state, base)
  const record = data.bases[base.id]
  return DAYS_KEPT * (fedTons(state, data, base) + planes * groundTons(state, data, base) + Math.max((base.flownTons ?? 0) / 7, planes * FLYING_TONS) + (base.fleet?.suppliesTons ?? 0) / 7 + buildTons(state, data, base)) + (record ? fieldsTons(data, record, base, state.time) : 0)
}

/** The oil the staff keeps in a base for the ships that use it, in tons: sixty days of what they draw. */
export const fleetOil = (base: BaseState): number => (DAYS_KEPT * (base.fleet?.oilTons ?? 0)) / 7

/** The supplies a base has room for: as a forward harbour, for those it keeps for others too, which at a port full of ore and coal lie beside them. */
export const suppliesRoom = (state: SimState, data: GameData, record: Base | undefined, base: BaseState): number => {
  const forOthers = base.based?.tons ?? 0
  const own = keptFor(state, data, base)
  return record?.suppliesFromTheGround ? Math.max(roomOf(record).suppliesTons, own * ROOM) + forOthers * ROOM : Math.max(roomOf(record).suppliesTons, (own + forOthers) * ROOM)
}

/** What a base uses in a day with stores enough: its men, those who keep its aircraft, a day of the week's flying and of what ships drew in it, and what is being built. */
export function dailyUse(state: SimState, data: GameData, base: BaseState): number {
  return fedTons(state, data, base) + planesAt(state, base) * groundTons(state, data, base) + ((base.flownTons ?? 0) + (base.fleet?.suppliesTons ?? 0)) / 7 + buildTons(state, data, base)
}

/** How many days a base's stores will last its men, who go on short stores when they run low. */
export function daysLeftAt(state: SimState, data: GameData, base: BaseState): number {
  const all = dailyUse(state, data, base)
  if (base.suppliesTons <= 0 || all <= 0) return base.suppliesTons <= 0 ? 0 : Infinity
  const low = Math.min(base.suppliesTons, all * SHORT_DAYS)
  const food = menTons(data, base.garrison, foughtFor(base) ? 'shortInBattle' : 'short')
  return (base.suppliesTons - low) / all + (food > 0 ? low / food : Infinity)
}

/** Ships in port draw oil or stores from a base, counted over about a week. */
function drawnByFleet(base: BaseState, kind: 'oilTons' | 'suppliesTons', tons: number): void {
  if (tons <= 0) return
  const fleet = (base.fleet ??= { oilTons: 0, suppliesTons: 0 })
  fleet[kind] += tons
}

/** Whether a date fell in the day just ended, in a war that opened before it. */
function fellToday(state: SimState, date: string | undefined): boolean {
  if (date === undefined) return false
  const time = timeOfDate(date)
  return time > state.startTime && time > state.time - SECONDS_PER_DAY && time <= state.time
}

/** The day's arrivals: merchant ships built or sent out, flotillas, and formations coming into the theatre. */
function arrivals(state: SimState, data: GameData): void {
  for (const merchant of Object.values(data.merchants)) {
    if (!fellToday(state, merchant.from)) continue
    const at = arrivalBase(state, merchant.navy, merchant.base)
    if (at) at.shipping[merchant.class] = (at.shipping[merchant.class] ?? 0) + merchant.count
  }
  for (const flotilla of Object.values(data.flotillas)) {
    if (!fellToday(state, flotilla.from)) continue
    const at = arrivalBase(state, flotilla.navy, flotilla.base)
    if (!at) continue
    const there = state.flotillas.find(each => each.base === at.id && each.craft === flotilla.craft && each.side === at.side)
    if (there) there.count += flotilla.count
    else state.flotillas.push({ id: state.nextId++, side: at.side, name: flotilla.name, craft: flotilla.craft, count: flotilla.count, base: at.id })
  }
  for (const [unitId, unit] of Object.entries(data.groundUnits)) {
    const first = unit.stations[0]
    if (!first || !fellToday(state, first.from)) continue
    const at = arrivalBase(state, unit.navy, first.base)
    if (!at) continue
    const { men, joined } = gather(state, data, unitId)
    // All its men are in the war already, under the older name and where the player sent them.
    if (men === 0) continue
    at.garrison.push({ unitId, men })
    const position = data.bases[at.id]?.position
    tell(state, { side: at.side, kind: 'reinforcementArrived', baseId: at.id, detail: joined.length > 0 ? `${unit.name}, with men of ${joined.join(' and ')},` : unit.name, ...(position && { position: { ...position } }) })
  }
}

const PORT_WORDS: Readonly<Record<Base['port'], string>> = { anchorage: 'an anchorage', fleetBase: 'a fleet base', harbour: 'a harbour' }

/** What a base has grown into, in words. Its new tanks are empty until convoys fill them. */
function grownInto(record: BaseNow): string {
  const room = roomOf(record)
  const tons = (count: number): string => (Math.round(count / 1000) * 1000).toLocaleString('en-GB')
  return `is now ${PORT_WORDS[record.port]}, with room for ${tons(room.oilTons)} tons of oil and ${tons(room.suppliesTons)} of supplies for convoys to bring`
}

/** What happens to every base once a day: what comes in, what is used, what is built. */
export function dayOfSupply(state: SimState, world: World): void {
  const { data } = world
  const aircraft = new Map<string, number>()
  for (const squadron of state.squadrons) if ('baseId' in squadron.home) aircraft.set(squadron.home.baseId, (aircraft.get(squadron.home.baseId) ?? 0) + squadron.strength)
  const trading = tradingSides(state, data)
  const crews = new Map<string, number>()
  for (const ship of state.ships) {
    if (ship.base === undefined || ship.sunk || ship.elsewhere || isUnnamed(ship.id)) continue
    const shipClass = classOf(data, ship.id)
    if (shipClass) crews.set(ship.base, (crews.get(ship.base) ?? 0) + crewTons(data, shipClass))
  }
  for (const base of state.bases) {
    const written = data.bases[base.id]
    if (!written) continue
    const grew = grewSince(written, base, state.time - SECONDS_PER_DAY, state.time)
    if (grew) tell(state, { side: base.side, kind: 'baseGrown', baseId: base.id, detail: grownInto(recordNow(written, base, state.time)), position: { ...written.position } })
    const record = recordNow(written, base, state.time)
    const room = roomOf(record)
    // The country's own needs come first (`trade.ts`): what is left is the forces'.
    base.oilTons = Math.max(0, base.oilTons - homeUse(record, 'oil'))
    // What the forces have drawn is counted in its use, and not on top of it.
    const use = homeUse(record, 'supplies')
    const drawn = base.drawn ?? 0
    base.suppliesTons = Math.max(0, base.suppliesTons - Math.max(0, use - drawn))
    if (drawn > use) base.drawn = drawn - use
    else delete base.drawn
    // A field's oil and a hinterland's supplies belong to whoever holds them; what came from outside the theatre came for its first owner.
    const local = record.owners.every(owner => owner.side === (record.owners[0] as Base['owners'][number]).side) || base.side === (record.owners[0] as Base['owners'][number]).side || OIL_FIELDS.has(base.id)
    if (local) base.oilTons = Math.min(Math.max(room.oilTons, base.oilTons), base.oilTons + (record.oil?.perDay ?? 0) * (OIL_FIELDS.has(base.id) ? fieldsWork(state, record, base) : 1))
    if (record.suppliesFromTheGround ? trading.has(base.side) : local) base.suppliesTons = Math.min(Math.max(room.suppliesTons, base.suppliesTons), base.suppliesTons + (record.suppliesPerDay ?? 0))
    const planes = aircraft.get(base.id) ?? 0
    const men = menOf(base.garrison)
    const fighting = foughtFor(base)
    const crew = crews.get(base.id) ?? 0
    const all = menTons(data, base.garrison, fighting ? 'battle' : 'garrison') + planes * groundTons(state, data, base) + crew + buildTons(state, data, base)
    // Running low, it feeds its men and no more; ships live on what they have aboard, and nothing is built.
    const kept = SHORT_DAYS * all
    const short = base.suppliesTons < kept
    const need = short ? menTons(data, base.garrison, fighting ? 'shortInBattle' : 'short') : all
    if (need > base.suppliesTons && men > 0) {
      const hungry = 1 - base.suppliesTons / need
      for (const each of base.garrison) each.men = Math.floor(each.men * (1 - STARVING * hungry))
      base.garrison = base.garrison.filter(each => each.men > 0)
      if (Math.floor(state.time / SECONDS_PER_DAY) % 10 === 0) tell(state, { side: base.side, kind: 'storesLow', baseId: base.id, position: { ...record.position } })
    }
    drawSupplies(data, base, need)
    // A week's flying, each day of it counting less as it goes by.
    if (base.flownTons !== undefined) base.flownTons *= 6 / 7
    if ((base.flownTons ?? 0) < 0.1) delete base.flownTons
    if (base.fleet) {
      base.fleet.oilTons *= 6 / 7
      base.fleet.suppliesTons *= 6 / 7
      if (base.fleet.oilTons + base.fleet.suppliesTons < 0.1) delete base.fleet
    }
    if (!short) drawnByFleet(base, 'suppliesTons', crew)
    dayOfFields(state, data, record, base, kept)
    dayOfGuns(world, base, state.time)
  }
  arrivals(state, data)
  dayOfRecalls(state, world)
}

/** Bases whose oil comes out of the ground there, and so goes to whoever holds them. */
const OIL_FIELDS = new Set(['balikpapan', 'belawan', 'miri', 'palembang', 'rangoon', 'surabaya', 'tarakan'])

/** A ship's magazines, tubes and ready lockers are full: what she had left, and which side's tubes were empty, is forgotten. */
export function fillMagazines(ship: ShipState): void {
  delete ship.rounds
  delete ship.secondaryRounds
  delete ship.starShells
  delete ship.tubes
  delete ship.reloads
  delete ship.reloadAt
  delete ship.firedSides
  delete ship.loadsAt
  delete ship.depthCharges
}

/** What ships in port take from their base in an hour: oil for their tanks, and shells and stores once they have fired. */
export function hourOfPort(state: SimState, data: GameData): void {
  const bases = new Map(state.bases.map(base => [base.id, base]))
  for (const ship of state.ships) {
    if (ship.base === undefined || ship.sunk || ship.elsewhere) continue
    const base = bases.get(ship.base)
    const shipClass = classOf(data, ship.id)
    if (!base || !shipClass || base.side !== ship.side) continue
    const fuel = Math.min(PORT_FUELLING_TONS_PER_HOUR, shipClass.fuel.tons - ship.fuelTons, base.oilTons)
    if (fuel > 0) {
      ship.fuelTons += fuel
      base.oilTons -= fuel
      drawnByFleet(base, 'oilTons', fuel)
    }
    // What she burns lying there comes from the port while it has any; with none she lets her fires out.
    if (!ship.laidUp && !isUnnamed(ship.id)) {
      const burnt = Math.min(base.oilTons, lyingTonsPerHour(data, shipClass))
      base.oilTons -= burnt
      drawnByFleet(base, 'oilTons', burnt)
    }
    if (ship.rounds !== undefined || ship.secondaryRounds !== undefined || ship.starShells !== undefined || ship.tubes !== undefined || ship.reloads !== undefined || ship.depthCharges !== undefined) {
      const cost = shipClass.displacement.standardTons * REARM_SHARE
      if (base.suppliesTons >= cost) {
        drawSupplies(data, base, cost)
        drawnByFleet(base, 'suppliesTons', cost)
        fillMagazines(ship)
      }
    }
  }
}

/** How many times a yard's days a repair takes, by the kind of port. One per line, in name order. */
const PACE: Readonly<Record<Base['port'], number>> = {
  anchorage: 4,
  fleetBase: 1,
  harbour: 2,
}

/** How long a ship's damage takes to make good at a base, in days; 0 for none worth a yard. */
export function repairDays(state: SimState, world: World, ship: ShipState, baseId: string): number {
  const damage = ship.damage
  const base = state.bases.find(each => each.id === baseId)
  const written = world.data.bases[baseId]
  const found = modelOf(world.data, ship.id)
  if (!damage || !written || !found) return 0
  const { shipClass, model } = found
  const work = workOwed(model, damage)
  if (work < 1) return 0
  // A fleet base's yard does the work at its pace; a harbour takes twice as long, and an anchorage has only a ship's own men.
  // It is no slower for having grown: where no docks are on record it isn't known what was too big for the place.
  const grown = base ? recordsSoFar(written, base, state.time) : [written]
  let pace = Math.min(...grown.map(each => PACE[repairsAs(each)] * (each.dockTons !== undefined && shipClass.displacement.standardTons > each.dockTons ? 1.5 : 1)))
  const repairShip = state.ships.some(other => other.base === baseId && other.side === ship.side && !other.sunk && !other.laidUp && classOf(world.data, other.id)?.type === 'repairShip')
  if (repairShip) pace = Math.max(1, pace * 0.6)
  return Math.min(365, Math.ceil(work * pace))
}

/** A ship come into port with damage is taken in hand: laid up until it is made good, unless she is patched and sent on (`passage.ts`). */
export function dock(state: SimState, world: World, ship: ShipState, baseId: string): void {
  const days = repairDays(state, world, ship, baseId)
  takeInHand(state, ship, days)
  delete ship.damage
  if (days > 0) ship.laidUp = { until: state.time + days * SECONDS_PER_DAY, why: 'Under repair' }
}

/** How far a ship could be from a base and still be counted as lying off it. */
export const OFF_BASE_NMI = 10

/** The enemy base a task force lies off, if it does. */
export function baseOff(state: SimState, world: World, taskForce: TaskForce, side: 'own' | 'enemy'): BaseState | undefined {
  return state.bases.find(base => (base.side === taskForce.side) === (side === 'own') && distanceNmi(taskForce.position, world.data.bases[base.id]?.position ?? { lat: 90, lon: 0 }) <= OFF_BASE_NMI)
}
