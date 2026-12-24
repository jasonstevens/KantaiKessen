import { mayFlySpecial } from '../air/special.ts'
import { applyTorpedoHit, torpedoAlong } from '../combat/damage.ts'
import { reliability, tntKg } from '../combat/torpedo.ts'
import { nextRandom } from '../core/random.ts'
import { tell } from '../detect/messages.ts'
import { putAshore } from '../land/invasion.ts'
import { pressed } from '../land/targets.ts'
import type { FlotillaState, ShipState, SimState, Troops, World } from '../state.ts'
import { type TaskForce, moveTaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, distanceNmi } from '../world/geometry.ts'
import { findRoute } from '../world/pathfinding.ts'
import { lightAt } from '../world/sky.ts'
import { classOf, shipsById } from './fuel.ts'
import { menOf, stockRoom } from './supply.ts'

/**
 * Small craft (`doc/simulation/logistics.md`): a flotilla is so many craft of a kind in one place, at a base, in
 * company with a task force, or on passage between two of its side's bases. It fights and is lost as a count.
 */

/** Torpedo boats go out after what comes this near their base by night, and find it this often in an hour. */
const BOATS_REACH_NMI = 25
const BOATS_FIND = 0.3
/** No more than this many boats get in at once; each hits this often, and is lost this often to each ship that can fire on her. */
const BOATS_IN_ATTACK = 6
const BOAT_HITS = 0.05
const BOAT_LOST_PER_SHIP = 0.012
/** An explosive boat's charge goes off against the side and partly above the water: it does what this share of it would as a torpedo's (judgement). */
const CONTACT_CHARGE_SHARE = 0.5

/** Where a flotilla is. */
export function flotillaPosition(state: SimState, world: World, flotilla: FlotillaState): Position | undefined {
  if (flotilla.sea) return flotilla.sea.position
  if (flotilla.taskForceId !== undefined) return state.taskForces.find(taskForce => taskForce.id === flotilla.taskForceId)?.position
  return flotilla.base === undefined ? undefined : world.data.bases[flotilla.base]?.position
}

/** Takes so many men off a garrison, from its largest formations first. */
function embark(garrison: Troops[], men: number): Troops[] {
  const going: Troops[] = []
  let left = men
  for (const each of [...garrison].sort((a, b) => b.men - a.men)) {
    const taken = Math.min(each.men, left)
    if (taken <= 0) continue
    each.men -= taken
    left -= taken
    going.push({ unitId: each.unitId, men: taken })
  }
  return going
}

/**
 * Sends a flotilla from the base it lies at to another of its side's, with supplies and men if it can carry them; or
 * with men to land on an enemy's, if it has the endurance to come back. Returns why not, if it can't go.
 */
export function moveFlotilla(state: SimState, world: World, flotilla: FlotillaState, baseId: string, suppliesTons = 0, men = 0): string | undefined {
  const craft = world.data.craft[flotilla.craft]
  const from = flotilla.base === undefined ? undefined : state.bases.find(base => base.id === flotilla.base)
  const fromRecord = from && world.data.bases[from.id]
  const toRecord = world.data.bases[baseId]
  if (!craft || !from || !fromRecord) return 'That flotilla is not lying at a base.'
  const to = state.bases.find(base => base.id === baseId)
  const room = (craft.carries?.troops ?? 0) * flotilla.count
  const aboard = Math.floor(Math.max(0, Math.min(Number.isFinite(men) ? men : 0, room, menOf(from.garrison))))
  if (!toRecord || !to) return 'No such base.'
  const landing = to.side !== flotilla.side
  if (landing && aboard === 0) return 'That is not one of your bases: craft go there only with men to land.'
  if (landing && to.ashore && to.ashore.side !== flotilla.side) return 'That is not one of your bases.'
  if (aboard > 0 && pressed(world.data, from)) return 'Troops can\'t be taken off while the enemy is ashore.'
  if (baseId === from.id) return 'The flotilla is there already.'
  const route = findRoute(world.mask, fromRecord.position, toRecord.position)
  if (!route) return 'There is no way there by sea.'
  let nmi = 0
  let last = fromRecord.position
  for (const point of route) {
    nmi += distanceNmi(last, point)
    last = point
  }
  if (nmi * (landing ? 2 : 1) > craft.enduranceNmi) return `That is ${Math.round(nmi).toLocaleString('en-GB')} nautical miles${landing ? ' and as far back' : ''}, and these craft make ${craft.enduranceNmi.toLocaleString('en-GB')}.`
  const load = Math.max(0, Math.min(Number.isFinite(suppliesTons) ? suppliesTons : 0, (craft.carries?.cargoTons ?? 0) * flotilla.count, from.suppliesTons))
  from.suppliesTons -= load
  delete flotilla.base
  if (from.defence?.began !== undefined) from.defence.began *= 1 - aboard / Math.max(1, menOf(from.garrison))
  flotilla.sea = { position: { ...fromRecord.position }, heading: route[0] ? bearingDegrees(fromRecord.position, route[0]) : 0, speedKnots: craft.speedKnots, route, to: baseId, suppliesTons: load, ...(aboard > 0 && { troops: embark(from.garrison, aboard), from: from.id }) }
  from.garrison = from.garrison.filter(each => each.men > 0)
  return undefined
}

/** Every theatre tick: flotillas on passage move, and those that have arrived tie up and unload. */
export function moveFlotillas(state: SimState, world: World, seconds: number): void {
  for (const flotilla of state.flotillas) {
    const sea = flotilla.sea
    if (!sea) continue
    moveTaskForce(sea, seconds)
    if (sea.route.length > 0) continue
    const there = state.bases.find(candidate => candidate.id === sea.to)
    if (there && sea.troops && sea.troops.length > 0) {
      // Men go in as one wave; barges cross no reef, and their men wade.
      const reef = there.side !== flotilla.side && world.data.bases[there.id]?.reef === true
      if (there.side !== flotilla.side) tell(state, { side: flotilla.side, kind: 'landingBegun', baseId: there.id, position: { ...sea.position }, detail: `${menOf(sea.troops).toLocaleString('en-GB')} men are going ashore from ${flotilla.name}.` })
      if (there.side !== flotilla.side) tell(state, { side: there.side, kind: 'landingBegun', alertKind: 'enemyLanding', baseId: there.id, position: { ...sea.position }, detail: 'the enemy is landing from small craft.' })
      const wasOurs = there.side === flotilla.side
      putAshore(state, world, there, flotilla.side, sea.troops, wasOurs ? 0 : sea.suppliesTons, { reef, craft: [flotilla] })
      delete sea.troops
      if (!wasOurs) sea.suppliesTons = 0
      if (there.side !== flotilla.side && flotilla.count > 0) {
        const home = sea.from === undefined ? undefined : world.data.bases[sea.from]
        const route = home && findRoute(world.mask, sea.position, home.position)
        if (route && sea.from !== undefined) {
          sea.to = sea.from
          sea.route = route
          continue
        }
      }
    }
    const base = there && there.side === flotilla.side ? there : undefined
    delete flotilla.sea
    if (!base) {
      // Its port fell while it was on its way: it is lost with it.
      flotilla.count = 0
      continue
    }
    flotilla.base = base.id
    base.suppliesTons = Math.min(Math.max(base.suppliesTons, stockRoom(state, world.data, base).suppliesTons), base.suppliesTons + sea.suppliesTons)
  }
}

/** Once an hour: flotillas left without their task force make their nearest base, emptied ones are struck off, and torpedo boats attack by night. */
export function hourOfFlotillas(state: SimState, world: World): void {
  const data = world.data
  for (const flotilla of state.flotillas) {
    if (flotilla.taskForceId === undefined) continue
    const taskForce = state.taskForces.find(candidate => candidate.id === flotilla.taskForceId)
    if (taskForce) continue
    delete flotilla.taskForceId
    // Its ships are gone. The craft make for the nearest of their side's bases, if one is in reach.
    let latest: ShipState['sunk']
    for (const ship of state.ships) if (ship.side === flotilla.side && ship.sunk && (!latest || ship.sunk.time >= latest.time)) latest = ship.sunk
    const last = latest?.position
    let nearest: { id: string; nmi: number } | undefined
    for (const base of state.bases) {
      const record = data.bases[base.id]
      if (base.side !== flotilla.side || !record || !last) continue
      const nmi = distanceNmi(last, record.position)
      if (!nearest || nmi < nearest.nmi) nearest = { id: base.id, nmi }
    }
    if (nearest && nearest.nmi <= (data.craft[flotilla.craft]?.enduranceNmi ?? 0)) flotilla.base = nearest.id
    else flotilla.count = 0
  }
  if (state.flotillas.some(flotilla => flotilla.count <= 0)) state.flotillas = state.flotillas.filter(flotilla => flotilla.count > 0)

  const index = shipsById(state)
  const roll = (): number => nextRandom(state.random, state.seed, 'flotilla')
  for (const flotilla of state.flotillas) {
    const craft = data.craft[flotilla.craft]
    const torpedo = craft?.torpedoes && data.torpedoes[craft.torpedoes.torpedo]
    const record = flotilla.base === undefined ? undefined : data.bases[flotilla.base]
    const charge = craft?.kind === 'explosiveMotorBoat' ? craft.chargeKg : undefined
    if (!craft || !record || flotilla.count <= 0) continue
    // Explosive boats go only where special attack is authorised, and none of them comes back.
    if (charge !== undefined ? !mayFlySpecial(state, world, flotilla.side) : !craft.torpedoes || !torpedo) continue
    if (lightAt(state.time, record.position).daylight >= 0.5) continue
    const target = state.taskForces.find(taskForce => taskForce.side !== flotilla.side && taskForce.submerged === undefined && Math.abs(taskForce.position.lat - record.position.lat) < 1 && distanceNmi(taskForce.position, record.position) <= BOATS_REACH_NMI)
    if (!target || roll() > BOATS_FIND) continue
    const boats = Math.min(flotilla.count, BOATS_IN_ATTACK)
    const ships = target.shipIds.map(id => index.get(id)).filter(ship => ship !== undefined && !ship.sunk)
    if (ships.length === 0) continue
    const guns = ships.filter(ship => ship !== undefined && classOf(data, ship.id)?.type !== 'submarine').length
    if (charge !== undefined) {
      explosiveBoats(state, world, flotilla, target, ships.filter(ship => ship !== undefined), { boats, charge, stopped: Math.min(0.5, guns * BOAT_LOST_PER_SHIP), off: record.name }, roll)
      continue
    }
    if (!craft.torpedoes || !torpedo) continue
    const works = reliability(torpedo, state.time)
    let hits = 0
    for (let boat = 0; boat < boats; boat++) {
      for (let tube = 0; tube < Math.min(2, craft.torpedoes.tubes); tube++) {
        if (roll() > BOAT_HITS || roll() > works) continue
        const ship = ships[Math.floor(roll() * ships.length)]
        if (!ship) continue
        hits++
        applyTorpedoHit({ state, world }, ship, { along: torpedoAlong(roll()), from: roll() < 0.5 ? 'port' : 'starboard', warheadKg: tntKg(torpedo) })
      }
    }
    let lost = 0
    for (let boat = 0; boat < boats; boat++) if (roll() < Math.min(0.5, guns * BOAT_LOST_PER_SHIP)) lost++
    flotilla.count -= lost
    const claimed = hits === 0 ? 'no hits' : hits === 1 ? 'one hit' : `${hits} hits`
    const losses = lost === 0 ? 'none lost' : lost === 1 ? 'one boat lost' : `${lost} boats lost`
    tell(state, { side: flotilla.side, kind: 'flotillaAttacked', baseId: record === undefined ? undefined : flotilla.base, position: { ...target.position }, detail: `${flotilla.name} attacked off ${record.name}: ${claimed}, ${losses}.` })
    tell(state, { side: target.side, kind: 'flotillaAttacked', taskForceId: target.id, taskForceName: target.name, position: { ...target.position }, detail: `${target.name} was attacked by torpedo boats off ${record.name}${hits > 0 ? `, and hit ${hits === 1 ? 'once' : `${hits} times`}` : ', and not hit'}.` })
  }
  if (state.flotillas.some(flotilla => flotilla.count <= 0)) state.flotillas = state.flotillas.filter(flotilla => flotilla.count > 0)
}

/** Explosive boats go in on ships off their base: some are stopped by the ships' fire, and the rest hit or miss. All are gone. */
function explosiveBoats(state: SimState, world: World, flotilla: FlotillaState, target: TaskForce, ships: readonly ShipState[], { boats, charge, stopped, off }: { boats: number; charge: number; stopped: number; off: string }, roll: () => number): void {
  let hits = 0
  for (let boat = 0; boat < boats; boat++) {
    if (roll() < stopped || roll() > BOAT_HITS) continue
    const ship = ships[Math.floor(roll() * ships.length)]
    if (!ship) continue
    hits++
    applyTorpedoHit({ state, world }, ship, { along: torpedoAlong(roll()), from: roll() < 0.5 ? 'port' : 'starboard', warheadKg: charge * CONTACT_CHARGE_SHARE })
  }
  flotilla.count -= boats
  const sent = `${boats} explosive boat${boats === 1 ? '' : 's'}`
  tell(state, { side: flotilla.side, kind: 'flotillaAttacked', baseId: flotilla.base, position: { ...target.position }, detail: `${flotilla.name} sent ${sent} at ships off ${off}: ${hits === 0 ? 'no hits seen' : hits === 1 ? 'one hit seen' : `${hits} hits seen`}. None came back.` })
  tell(state, { side: target.side, kind: 'flotillaAttacked', taskForceId: target.id, taskForceName: target.name, position: { ...target.position }, detail: `${target.name} was attacked by explosive boats off ${off}${hits > 0 ? `, and hit ${hits === 1 ? 'once' : `${hits} times`}` : ', and not hit'}.` })
}
