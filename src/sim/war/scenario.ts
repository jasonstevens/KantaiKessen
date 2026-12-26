import { landingSeen, newEstimate, openEstimates } from '../ai/estimate.ts'
import { openingMission, suppliesFor } from '../ai/theatre.ts'
import { PATROL_RADIUS_NMI, markSubmarines, openSubmerged } from '../combat/submarine.ts'
import { ownerAt, scenarioStart, sideOf, timeOfDate } from '../data/check.ts'
import { liftOf } from '../data/lift.ts'
import type { GameData, Navy } from '../data/schema.ts'
import { unnamedId } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import { classOf, maxSpeedKnots } from '../logistics/fuel.ts'
import { openMarch } from '../land/march.ts'
import { openCanalArrivals } from '../logistics/canal.ts'
import { openRebuilds, syncRebuilds } from '../logistics/rebuild.ts'
import { openRefits } from '../logistics/refit.ts'
import { arrivalBase, menOf, newBase, openStocks } from '../logistics/supply.ts'
import { openAdmirals } from '../unit/admiral.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { STATE_FORMAT, type ShipState, type SimState, type Troops, type World } from '../state.ts'
import { bearingDegrees } from '../world/geometry.ts'
import { findRoute } from '../world/pathfinding.ts'

/**
 * A new war opened from a scenario: every base with its holder on the day, every force at sea where it was and
 * bound where it was bound, every other ship at its base, laid up or still to arrive.
 */
export function createWar(world: World, scenarioId: string, seed: number, whatIfs: readonly string[] = []): SimState {
  const { data } = world
  const scenario = data.scenarios[scenarioId]
  if (!scenario) throw new Error(`There is no scenario "${scenarioId}".`)
  const start = scenarioStart(scenario)
  const state: SimState = {
    format: STATE_FORMAT,
    seed,
    scenario: scenarioId,
    startTime: start,
    time: start,
    nextId: 1,
    random: {},
    taskForces: [],
    ships: [],
    bases: [],
    marches: [],
    roads: {},
    prisoners: { allies: 0, japan: 0 },
    admirals: [],
    fleets: [],
    contacts: [],
    estimates: { allies: newEstimate(), japan: newEstimate() },
    contests: [],
    looks: [],
    plans: [],
    messages: [],
    diary: [],
    engagements: [],
    brokenOff: {},
    salvos: [],
    torpedoes: [],
    submarineActions: [],
    spreads: [],
    patrolLog: { allies: {}, japan: {} },
    effects: [],
    starShells: [],
    smoke: [],
    flotillas: [],
    staff: { airMoves: false, convoys: true, looks: false, operations: false, submarines: true, troopMoves: false },
    airPool: { allies: 0, japan: 0 },
    lastRaid: { allies: start, japan: start },
    strikeDays: [],
    squadrons: [],
    flights: [],
    airActions: [],
    airOrders: [],
    airDays: {},
    log: [],
  }
  const chosen = new Set(whatIfs.filter(id => data.whatIfs[id] !== undefined))
  if (chosen.size > 0) state.whatIfs = [...chosen].sort()
  // The data's records are as written until this war's own rebuilds are known.
  syncRebuilds(state, world)
  for (const [id, base] of Object.entries(data.bases)) {
    const owner = ownerAt(base, start)
    if (owner) state.bases.push(newBase(data, id, owner.side, start))
  }
  const ship = (id: string, where: Omit<ShipState, 'id' | 'side' | 'fuelTons'>): void => {
    const record = data.ships[id]
    const shipClass = record && data.classes[record.class]
    // Tanks full, unless the scenario's force gives her fuel below (`fuel`).
    if (record && shipClass) state.ships.push({ id, side: sideOf(record.navy), fuelTons: shipClass.fuel.tons, ...where })
  }
  for (const force of scenario.forces) {
    const destination = typeof force.boundFor === 'string' ? data.bases[force.boundFor]?.position : force.boundFor
    const route = (destination && findRoute(world.mask, force.position, destination)) ?? []
    const taskForceId = state.nextId++
    const taskForce: TaskForce = {
      id: taskForceId,
      side: force.side,
      name: force.name,
      position: { ...force.position },
      heading: route[0] ? bearingDegrees(force.position, route[0]) : 0,
      speedKnots: force.speedKnots,
      shipIds: [...force.ships],
      outOfFuel: false,
      route,
      opening: true,
    }
    state.taskForces.push(taskForce)
    for (const id of force.ships) ship(id, { taskForceId })
    // Tanks as history had them, where the scenario says, and the oil its oilers carried for the others.
    for (const [id, fuel] of Object.entries(force.fuel ?? {})) {
      const each = state.ships.find(candidate => candidate.id === id)
      const capacity = classOf(data, id)?.fuel.tons
      if (!each || capacity === undefined) continue
      each.fuelTons = capacity * fuel.share
      if (fuel.extraTons !== undefined) each.extraOilTons = fuel.extraTons
    }
    for (const [classId, count] of Object.entries(force.merchants ?? {})) {
      const shipClass = data.classes[classId]
      if (!shipClass) continue
      for (let each = 0; each < count; each++) {
        const id = unnamedId(classId, state.nextId++)
        state.ships.push({ id, side: force.side, fuelTons: shipClass.fuel.tons, taskForceId })
        taskForce.shipIds.push(id)
      }
    }
    if (force.oilTons !== undefined || force.troops !== undefined || force.suppliesTons !== undefined) {
      // Worked out from the classes, not the war's index of its ships, which is made once they are all placed (`shipsById`).
      const capacity = liftOf(taskForce.shipIds.flatMap(id => classOf(data, id) ?? []))
      const troops = troopsOf(data, force.troops)
      const suppliesTons = force.suppliesTons ?? (troops.length > 0 ? suppliesFor(data, troops) : 0)
      taskForce.cargo = { oilTons: Math.min(force.oilTons ?? 0, capacity.oilTons), suppliesTons: Math.min(suppliesTons, capacity.suppliesTons), troops, capacity }
    }
    // No faster than its slowest ship, whatever the record's speed for the formation.
    taskForce.speedKnots = Math.min(taskForce.speedKnots, maxSpeedKnots(data, taskForce) ?? taskForce.speedKnots)
  }
  const berthIn = (given: { berth: string; slot?: number | undefined } | undefined): Pick<ShipState, 'berth'> => (given ? { berth: { name: given.berth, ...(given.slot !== undefined && { slot: given.slot }) } } : {})
  for (const port of scenario.ports) for (const id of port.ships) ship(id, { base: port.base, ...berthIn(port.berths?.[id]) })
  for (const laidUp of scenario.laidUp) {
    ship(laidUp.ship, {
      base: laidUp.base,
      laidUp: { until: timeOfDate(laidUp.until), why: laidUp.why },
      ...berthIn(laidUp.berth),
      ...(laidUp.settled && { settled: { how: laidUp.settled.how, until: timeOfDate(laidUp.settled.until) } }),
    })
  }
  const sooner = soonerArrivals(data, chosen)
  for (const elsewhere of scenario.elsewhere) {
    // A ship a chosen what-if brings sooner comes on its day, not the one the opening has for her.
    const arrives = sooner.get(elsewhere.ship) ?? elsewhere.arrives
    if (sooner.has(elsewhere.ship) && arrives && timeOfDate(arrives.date) <= start) {
      const record = data.ships[elsewhere.ship]
      const at = record && arrivalBase(state, record.navy, arrives.base)
      if (at) ship(elsewhere.ship, { base: at.id })
      continue
    }
    ship(elsewhere.ship, {
      elsewhere: {
        where: elsewhere.where,
        ...(arrives && { arrives: { time: timeOfDate(arrives.date), base: arrives.base } }),
      },
    })
  }
  // Every ship still to commission or come out, with the day and the base she joins at.
  const placed = new Set(state.ships.map(each => each.id))
  for (const [id, record] of Object.entries(data.ships)) {
    if (placed.has(id)) continue
    if (record.whatIf !== undefined && !chosen.has(record.whatIf)) continue
    const joins = sooner.get(id) ?? record.joins ?? { date: record.commissioned, base: (REAR_BASE[record.navy]) }
    if (timeOfDate(joins.date) <= start) {
      // A ship of a what-if, or one it brings sooner, due before the war opens is in port when it does.
      const at = (record.whatIf !== undefined || sooner.has(id)) && arrivalBase(state, record.navy, joins.base)
      if (at) ship(id, { base: at.id })
      continue
    }
    ship(id, { elsewhere: { where: 'not yet in the theatre', arrives: { time: timeOfDate(joins.date), base: joins.base } } })
  }
  openCanalArrivals(state, world)
  openRebuilds(state, world, scenario.laidUp)
  openRefits(state, world)
  for (const each of state.ships) if (state.rebuilt?.[each.id] !== undefined && !each.taskForceId) each.fuelTons = classOf(data, each.id)?.fuel.tons ?? each.fuelTons
  openStocks(state, data, scenarioId)
  markSubmarines(state, data)
  openPatrols(state, world, scenario.forces)
  // A boat that has been at war for months has patrols behind her.
  for (const each of state.ships) {
    const record = data.ships[each.id]
    if (!record || classOf(data, each.id)?.type !== 'submarine') continue
    const patrols = Math.floor((start - Math.max(WAR_OPENED, timeOfDate(record.commissioned))) / PATROL_CYCLE_SECONDS)
    // One long in commission when it came had worked up in peace.
    const workedUp = timeOfDate(record.commissioned) + WORKS_UP_SECONDS <= WAR_OPENED ? 1 : 0
    if (patrols + workedUp > 0) each.patrols = patrols + workedUp
  }
  for (const group of scenario.airGroups) {
    const home = group.ship !== undefined ? { shipId: group.ship } : { baseId: group.base as string }
    const side = group.ship !== undefined ? state.ships.find(candidate => candidate.id === group.ship)?.side : state.bases.find(base => base.id === group.base)?.side
    if (!side) continue
    for (const squadron of group.squadrons) state.squadrons.push({ id: state.nextId++, side, name: squadron.name, aircraft: squadron.aircraft, home: { ...home }, strength: squadron.count, experience: squadron.experience, servicing: [] })
  }
  // A what-if's carrier in port at the opening has an air group made up for her, as one arriving later does.
  for (const each of state.ships) if ((data.ships[each.id]?.whatIf !== undefined || sooner.has(each.id)) && each.base !== undefined) addAirGroup(state, data, each)
  addFloatplanes(state, data)
  for (const squadron of state.squadrons) squadron.establishment = squadron.strength
  openAdmirals(state, world)
  openEstimates(state, world)
  openOrders(state, world, scenario.forces)
  for (const { road, from, doneNmi, troops } of scenario.marches) openMarch(state, world, road, from, doneNmi, troopsOf(data, troops))
  return state
}

/** A boat makes a patrol in about so long, with the refit after it. Judgement: some 350 American patrols a year by 35 to 50 boats at sea. */
const PATROL_CYCLE_SECONDS = 85 * 86_400
/** A crew that has had her so long in peace is trained when the war comes. Judgement. */
const WORKS_UP_SECONDS = 180 * 86_400
const WAR_OPENED = timeOfDate('1941-12-08')

const troopsOf = (data: GameData, given: readonly { unit: string; men?: number | undefined }[] | undefined): Troops[] => (given ?? []).map(each => ({ unitId: each.unit, men: each.men ?? data.groundUnits[each.unit]?.men ?? 0 }))

/** What the forces at sea when the war opens had been ordered to do, and the men they had already put ashore. */
function openOrders(state: SimState, world: World, forces: GameData['scenarios'][string]['forces']): void {
  for (const [index, force] of forces.entries()) {
    const taskForce = state.taskForces[index]
    if (!taskForce) continue
    const mission = force.mission && openingMission(state, world, taskForce, force.mission)
    if (mission) taskForce.mission = mission
    const base = force.ashore && state.bases.find(each => each.id === force.ashore?.base && each.side !== force.side)
    const position = base && world.data.bases[base.id]?.position
    if (!base || !position) continue
    const troops = troopsOf(world.data, force.ashore?.troops)
    base.ashore = { side: force.side, troops, since: state.time, suppliesTons: suppliesFor(world.data, troops) }
    base.landedOn = state.time
    landingSeen(state, base, 'ashore')
    tell(state, { side: force.side, kind: 'landingBegun', baseId: base.id, taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...position }, detail: `${menOf(troops).toLocaleString('en-GB')} men have gone ashore from ${taskForce.name}.` })
    tell(state, { side: base.side, kind: 'landingBegun', alertKind: 'enemyLanding', baseId: base.id, position: { ...position }, detail: 'the enemy has landed.' })
  }
}

/**
 * Submarines at sea when the war opens are the staff's, as if it had sailed them (`dayOfPatrols`): on patrol where they
 * are, or where they were bound, until the day they left by the record or their time is up; or on their way back to the base they were bound for.
 */
function openPatrols(state: SimState, world: World, forces: GameData['scenarios'][string]['forces']): void {
  for (const [index, force] of forces.entries()) {
    const boats = state.taskForces[index]
    const home = typeof force.boundFor === 'string' ? force.boundFor : force.patrolFrom
    if (boats?.submerged === undefined || home === undefined) continue
    const centre = typeof force.boundFor === 'object' ? force.boundFor : boats.position
    boats.staff = true
    boats.patrol = { centre: { ...centre }, radiusNmi: PATROL_RADIUS_NMI, targets: boats.side === 'japan' ? 'warships' : 'merchants', home, ...(typeof force.boundFor === 'string' && { back: true }), ...(force.patrolUntil !== undefined && { leaves: timeOfDate(force.patrolUntil) }), ...(force.patrolThen && { then: { centre: { ...force.patrolThen.position }, ...(force.patrolThen.until !== undefined && { leaves: timeOfDate(force.patrolThen.until) }) } }) }
    openSubmerged(state, world.data, boats)
    if (boats.patrol.back) continue
    // The record's speed is that of a boat keeping her station: she goes home at the speed the staff sails one.
    const cruising = Math.min(...boats.shipIds.map(id => (classOf(world.data, id)?.fuel.atKnots ?? 10) + 2))
    boats.speedKnots = Math.min(cruising, maxSpeedKnots(world.data, boats) ?? cruising)
  }
}

/** The ships the chosen what-ifs bring into the theatre sooner than they came, with the day and base each now arrives. */
function soonerArrivals(data: GameData, chosen: ReadonlySet<string>): Map<string, { date: string; base: string }> {
  const sooner = new Map<string, { date: string; base: string }>()
  for (const id of chosen) for (const line of data.whatIfs[id]?.sooner ?? []) sooner.set(line.ship, line.joins)
  return sooner
}

/** Where a ship with no joining base on record comes out to. One per line, in name order. */
const REAR_BASE: Record<Navy, string> = {
  australia: 'sydney',
  britain: 'colombo',
  germany: 'penang',
  japan: 'kure',
  netherlands: 'fremantle',
  newZealand: 'auckland',
  unitedStates: 'pearl-harbor',
}

/** Each cruiser and battleship flies the floatplanes her class carried. */
export function addFloatplanes(state: SimState, data: GameData): void {
  for (const each of state.ships) addFloatplanesTo(state, data, each)
}

export function addFloatplanesTo(state: SimState, data: GameData, each: ShipState): void {
  const record = data.ships[each.id]
  const shipClass = record && data.classes[record.class]
  if (!record || !shipClass?.aircraft.floatplane) return
  state.squadrons.push({ id: state.nextId++, side: each.side, name: `${record.name} floatplanes`, aircraft: shipClass.aircraft.floatplane, home: { shipId: each.id }, strength: shipClass.aircraft.carried, experience: 'trained', servicing: [] })
}

/**
 * A carrier that comes out during the war brings an air group. Which squadrons each had is not in the data, so one
 * is made for her: the newest carrier types her navy has in service by then, fighters for two fifths of what she
 * carries and the rest bombers, her pilots trained but new to the war.
 */
export function addAirGroup(state: SimState, data: GameData, ship: ShipState): void {
  const record = data.ships[ship.id]
  const shipClass = record && data.classes[record.class]
  if (!record || !shipClass?.aircraft.flightDeck || state.squadrons.some(squadron => 'shipId' in squadron.home && squadron.home.shipId === ship.id)) return
  const newest = (role: string): string | undefined => {
    let best: [string, string] | undefined
    for (const [id, aircraft] of Object.entries(data.aircraft)) {
      const flies = aircraft.navy === record.navy || (sideOf(aircraft.navy) === ship.side && aircraft.navy === 'unitedStates' && record.navy !== 'japan')
      if (aircraft.role !== role || !aircraft.carrier || aircraft.floats || !flies || timeOfDate(aircraft.from) > state.time) continue
      if (!best || aircraft.from > best[1] || (aircraft.from === best[1] && aircraft.navy === record.navy)) best = [id, aircraft.from]
    }
    return best?.[0]
  }
  if (record.airGroup) {
    for (const squadron of record.airGroup) state.squadrons.push({ id: state.nextId++, side: ship.side, name: squadron.name, aircraft: squadron.aircraft, home: { shipId: ship.id }, strength: squadron.count, experience: squadron.experience, servicing: [] })
    return
  }
  const carried = shipClass.aircraft.carried
  const small = shipClass.type === 'escortCarrier'
  const shares: [string, string, number][] = small
    ? [['fighter', 'fighters', 0.55], ['torpedoBomber', 'torpedo bombers', 0.45]]
    : [['fighter', 'fighters', 0.4], ['diveBomber', 'bombers', 0.3], ['torpedoBomber', 'torpedo bombers', 0.3]]
  for (const [role, label, share] of shares) {
    const aircraft = newest(role)
    const count = Math.round(carried * share)
    if (aircraft && count > 0) state.squadrons.push({ id: state.nextId++, side: ship.side, name: `${record.name} ${label}`, aircraft, home: { shipId: ship.id }, strength: count, experience: 'trained', servicing: [] })
  }
}

/**
 * What the calendar does to ships: one laid up is fit for sea on its day, and one due from outside the theatre
 * arrives at its base on its day, if its side still holds the base. (Where a ship goes when its base has fallen
 * comes with reinforcements, `doc/simulation/logistics.md`.)
 */
export function updateShips(state: SimState, data: GameData): void {
  for (const ship of state.ships) {
    if (ship.laidUp && ship.laidUp.until <= state.time) {
      delete ship.laidUp
      // One come out of a rebuild or a refit is told of as that (`logistics/rebuild.ts`, `logistics/refit.ts`).
      if (ship.rebuilding || ship.refitting) continue
      const position = ship.base === undefined ? undefined : data.bases[ship.base]?.position
      tell(state, { side: ship.side, kind: 'shipFit', shipId: ship.id, ...(ship.base !== undefined && { baseId: ship.base }), ...(position && { position: { ...position } }) })
    }
    const arrives = ship.elsewhere?.arrives
    // One coming through the Panama Canal or round Cape Horn comes onto the chart there (`logistics/canal.ts`).
    const record = arrives && !arrives.through && arrives.time <= state.time ? data.ships[ship.id] : undefined
    const at = record && arrives ? arrivalBase(state, record.navy, arrives.base) : undefined
    if (arrives && at) {
      arrives.base = at.id
      ship.base = arrives.base
      ship.fuelTons = classOf(data, ship.id)?.fuel.tons ?? ship.fuelTons
      delete ship.elsewhere
      addAirGroup(state, data, ship)
      const position = data.bases[arrives.base]?.position
      tell(state, { side: ship.side, kind: 'shipArrived', shipId: ship.id, baseId: arrives.base, ...(position && { position: { ...position } }) })
    }
  }
}
