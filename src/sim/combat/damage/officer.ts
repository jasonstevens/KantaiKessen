import type { ShipClass } from '../../data/schema.ts'
import { tell } from '../../detect/messages.ts'
import type { Decision, DecisionKind, ShipDamage, ShipState } from '../../state.ts'
import { type Position, distanceNmi } from '../../world/geometry.ts'
import type { DamageControl } from '../crews.ts'
import type { Compartment, ShipModel } from '../shipModel.ts'
import { BUCKETS, waterIn } from './fire.ts'
import { type Condition, type Context, TONS_PER_M3, fraction, gutted, modelOf, note, report, shipPosition, stability } from './state.ts'
import { immersionAt, needsShoring } from './water.ts'

/** The damage control officer: where the repair parties go, and what he puts to the captain (`doc/simulation/damage.md`). */

/** A ship that has lost this share of her crew can no longer be fought or saved. */
const CREW_LOST_SHARE = 0.6
/** All but a salvage party are taken off her listing this far with no power (Yorktown at 23 degrees, Hornet at 14.5 to 18), or with so much of the water that sinks her aboard (Houston). */
const PARTY_ONLY_LIST = 15
const PARTY_ONLY_WATER = 0.85
/** Or with this share of her spaces burning and nothing but buckets to fight it (Princeton at 32 to 42 minutes). */
const PARTY_ONLY_BURNING = 0.25
/** Weapons are going off in her hangar if one has within this long. */
const EXPLODING_SECONDS = 600
/** Another ship this near can take her men. */
const TAKES_MEN_NMI = 2
/** She is given up with this share of the water that sinks her aboard and more coming in. */
const GOING_WATER = 0.95
/** Fires beyond fighting are fought this long before a ship with a magazine heating is given up: Franklin's were for ten hours, Akagi's for some. */
const FIRE_HOPELESS_SECONDS = 10800
/** A magazine this far on the way to going up is a danger to the ship. */
const MAGAZINE_HOT = 0.3
/** Her state is noted this often, and compared with ten minutes before. */
const READING_SECONDS = 300
const READINGS = 3

/** Whether a ship of her side is near enough to take men off her. */
function consortNear({ state }: Context, ship: ShipState): boolean {
  const at = shipPosition(state, ship)
  return at !== undefined && state.ships.some(other => {
    if (other === ship || other.side !== ship.side || other.sunk || other.damage?.abandoned !== undefined || other.taskForceId === undefined) return false
    const where = shipPosition(state, other)
    return where !== undefined && distanceNmi(at, where) <= TAKES_MEN_NMI
  })
}

/** Why most of her men should be taken off, if they should. */
function forSalvageParty(damage: ShipDamage, model: ShipModel, now: Condition, burning: boolean, exploding: boolean): string | undefined {
  if (Math.abs(damage.list) >= PARTY_ONLY_LIST && now.power === 0) return `She lists ${Math.abs(damage.list).toFixed(0)}° and has no power`
  if (damage.floodTons > model.reserveTons * PARTY_ONLY_WATER) return 'She has little buoyancy left'
  if (burning) return 'Her fires are spreading and there is no water to fight them'
  return exploding ? 'Bombs and torpedoes are going off in the burning hangar' : undefined
}

/** Why she should be given up, if she should: only when she is going. */
function forAbandoning(shipClass: ShipClass, model: ShipModel, damage: ShipDamage, time: number, buckets: boolean, powerless: boolean): string | undefined {
  const before = damage.readings[0]
  const grown = (now: number, then: number | undefined, by: number): boolean => then !== undefined && Math.abs(now) - Math.abs(then) >= by
  const amidships = model.compartments.find(c => c.level === 'deck' && c.section === Math.floor(model.sections / 2)) as Compartment
  if (immersionAt(model, damage, amidships).edgeM >= model.freeboardM && grown(damage.list, before?.list, 1)) return 'Her deck edge is under and she is still going over'
  if (damage.floodTons > model.reserveTons * GOING_WATER && grown(damage.floodTons, before?.tons, 1)) return 'She is going; nothing more can be done'
  // Many a ship with an end gone or full settles a long way, slower and slower, and then stops.
  const settling = before === undefined ? 0 : Math.abs(damage.trimM) - Math.abs(before.trimM)
  if (settling > 0 && Math.abs(damage.trimM) / 2 > model.freeboardM && (Math.abs(damage.trimM) + settling / 2) / 2 > model.freeboardM + 1) return damage.trimM > 0 ? 'She is going down by the bow' : 'She is going down by the stern'
  if (damage.salvageParty === undefined && damage.crewLost > shipClass.crew * CREW_LOST_SHARE) return 'Too few men are left to fight her or save her'
  // A magazine that is being flooded, or that she has been asked to flood, is no reason to leave her.
  const flooding = damage.decisions.some(decision => decision.kind === 'floodMagazine')
  if (!flooding && damage.hopelessSince !== undefined && time - damage.hopelessSince >= FIRE_HOPELESS_SECONDS && model.compartments.some(c => c.kind === 'magazine' && !damage.deliberate.includes(c.index) && (damage.heat[c.index] as number) > MAGAZINE_HOT)) return 'Her fires can\'t be put out and are heating a magazine'
  // Burnt out, without power and with nothing but buckets: so Akagi, Kaga, Hiryu and Soryu were left. Franklin, no less burnt, had water and was not.
  if (buckets && powerless && damage.hopelessSince !== undefined && time - damage.hopelessSince >= FIRE_HOPELESS_SECONDS && gutted(model, damage)) return 'She is burnt out and has neither power nor water'
  return undefined
}

function raise(context: Context, ship: ShipState, damage: ShipDamage, kind: DecisionKind, compartments: number[], reason: string, seconds: number): void {
  const { state } = context
  if (damage.decisions.some(decision => decision.kind === kind) || damage.declined.some(declined => declined.kind === kind && declined.until > state.time)) return
  const decision: Decision = { id: state.nextId++, kind, compartments, reason, raised: state.time, deadline: state.time + seconds }
  damage.decisions.push(decision)
  // Only the ship the player is conning asks; every other ship's captain decides for himself.
  if (ship.conned) tell(state, { side: ship.side, kind: 'decisionNeeded', shipId: ship.id, detail: reason, ...(shipPosition(state, ship) && { position: { ...(shipPosition(state, ship) as Position) } }) })
}

/** One per line, in name order. */
export const DECISION_LABELS: Record<DecisionKind, string> = {
  abandonShip: 'Abandon ship',
  counterFlood: 'Counter-flood',
  floodMagazine: 'Flood the magazine',
  jettisonTorpedoes: 'Jettison torpedoes',
  salvageParty: 'Take off all but a salvage party',
}

/** Carries out a decision, or records that the captain turned it down. */
export function decide(context: Context, ship: ShipState, decisionId: number, accept: boolean): boolean {
  const { state, world } = context
  const found = modelOf(world.data, ship.id)
  const damage = ship.damage
  const decision = damage?.decisions.find(candidate => candidate.id === decisionId)
  if (!found || !damage || !decision) return false
  damage.decisions = damage.decisions.filter(candidate => candidate !== decision)
  if (!accept) {
    damage.declined.push({ kind: decision.kind, until: state.time + 600 })
    note(state, damage, `${DECISION_LABELS[decision.kind]}: not done.`)
    return true
  }
  switch (decision.kind) {
    case 'abandonShip':
      damage.abandoned = state.time
      damage.parties = []
      report(state, ship, 'Abandoned')
      break
    case 'counterFlood':
    case 'floodMagazine':
      for (const index of decision.compartments) if (!damage.deliberate.includes(index)) damage.deliberate.push(index)
      break
    case 'jettisonTorpedoes':
      damage.jettisoned = true
      ship.tubes = ship.tubes?.map(() => 0)
      ship.reloads = ship.reloads?.map(() => 0)
      break
    case 'salvageParty':
      damage.salvageParty = state.time
      report(state, ship, 'Salvage party left aboard')
      damage.parties = damage.parties.slice(0, Math.max(2, Math.ceil(damage.parties.length / 2)))
      break
  }
  note(state, damage, `${DECISION_LABELS[decision.kind]}: ordered.`)
  return true
}

/** The damage control officer: where the parties go, and what he puts to the captain. */
export function officer(context: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, state_: Condition, control: DamageControl): void {
  const { state } = context
  if (damage.abandoned !== undefined) return
  // Fires first, the fiercest and those by a magazine before the rest; then the boundaries of the flooding.
  const magazines = new Set(model.compartments.filter(c => c.kind === 'magazine').map(c => c.index))
  const nearMagazine = (c: Compartment): boolean => magazines.has(c.index) || c.neighbours.some(n => magazines.has(n))
  const fires = model.compartments.filter(c => (damage.fire[c.index] as number) > 0.02).sort((a, b) => Number(nearMagazine(b)) - Number(nearMagazine(a)) || (damage.fire[b.index] as number) - (damage.fire[a.index] as number))
  const floods = model.compartments.filter(c => needsShoring(model, damage, c)).sort((a, b) => (damage.flood[b.index] as number) - (damage.flood[a.index] as number))
  const work: { compartment: number; task: 'fire' | 'flood' }[] = [...fires.map(c => ({ compartment: c.index, task: 'fire' as const })), ...floods.map(c => ({ compartment: c.index, task: 'flood' as const }))]
  damage.parties.forEach((party, index) => {
    // Two parties to the worst job before any go to the next, and those left over to the fires.
    const job = work[Math.floor(index / 2)] ?? work[index % Math.max(1, fires.length || work.length)]
    if (job) Object.assign(party, job)
    else party.task = 'idle'
  })

  // Judged by the list she will have once the spaces already ordered flooded are full, so she isn't flooded twice for one list.
  const filled = (extra: readonly Compartment[]): ShipDamage => ({ ...damage, flood: damage.flood.map((water, index) => (damage.deliberate.includes(index) || extra.some(c => c.index === index) ? (model.compartments[index] as Compartment).floodableM3 : water)) })
  const settled = stability(model, filled([])).list
  if (Math.abs(damage.list) >= 8 && Math.abs(settled) >= 8) {
    const low = settled > 0 ? 'starboard' : 'port'
    const high = low === 'starboard' ? 'port' : 'starboard'
    // Wing tanks are flooded by valves and pumps that need power, or in some navies by sea valves on reach rods that don't (W8); an engine room or fireroom can always be let into the sea, as Atago's and Shinano's were.
    const open = model.compartments.filter(c => c.level === 'hold' && (c.side === high ? state_.power > 0 || control.seaValveCounterFlooding : c.side === (high === 'port' ? 'centrePort' : 'centreStarboard')) && !damage.deliberate.includes(c.index) && fraction(model, damage, c.index) < 0.5).sort((a, b) => b.floodableM3 - a.floodableM3)
    // The largest spaces that bring her back without rolling her the other way.
    const spaces: Compartment[] = []
    for (const c of open) {
      if (spaces.length === 2) break
      if (Math.sign(stability(model, filled([...spaces, c])).list) !== -Math.sign(settled)) spaces.push(c)
    }
    const room = model.reserveTons - damage.floodTons
    const cost = spaces.reduce((sum, c) => sum + c.floodableM3 * TONS_PER_M3, 0)
    if (spaces.length > 0 && cost < room * 0.6) raise(context, ship, damage, 'counterFlood', spaces.map(c => c.index), `List ${Math.abs(damage.list).toFixed(0)}° to ${low}; flooding ${spaces.length} ${high} ${spaces.length === 1 ? 'space' : 'spaces'} takes on about ${Math.round(cost)} tons and brings her back`, 180)
  }
  for (const c of model.compartments) {
    if (c.kind !== 'magazine' || damage.deliberate.includes(c.index)) continue
    // A fire next door takes hours to heat it through, and flooding every magazine she has would sink her.
    if ((damage.fire[c.index] as number) > 0.3 || (damage.heat[c.index] as number) > MAGAZINE_HOT) raise(context, ship, damage, 'floodMagazine', [c.index], `Fire at the magazine in section ${c.section + 1}; flooding it silences its guns and saves the ship`, 90)
  }
  const tubes = (ship.tubes ?? shipClass.torpedoes.map(group => (group.placing === 'submerged' ? 0 : group.mounts * group.tubes))).reduce((sum, count) => sum + count, 0)
  if (!damage.jettisoned && tubes > 0) {
    const mounts = model.systems.filter(system => system.kind === 'torpedoMount')
    if (mounts.some(mount => (damage.fire[mount.compartment] as number) > 0.3)) raise(context, ship, damage, 'jettisonTorpedoes', [], 'Fire at the torpedo tubes; over the side with them before they cook off', 120)
  }
  // Most of her men are taken off a ship that may be lost, and she is given up only when she is going.
  const burning = damage.fire.filter(fire => fire > 0.6).length >= damage.fire.length * PARTY_ONLY_BURNING
  const buckets = [0, 1, 2].every(third => waterIn(model, shipClass, damage, control, state_, third).rate <= BUCKETS)
  const hangars = model.compartments.filter(c => c.kind === 'hangar')
  const exploding = damage.ordnanceAt !== undefined && state.time - damage.ordnanceAt < EXPLODING_SECONDS
  if (hangars.length > 0 && hangars.every(c => (damage.fire[c.index] as number) > 0.6)) damage.ablazeSince ??= state.time
  else delete damage.ablazeSince
  if ((burning && buckets) || exploding) damage.hopelessSince ??= state.time
  else if (damage.fire.every(fire => fire < 0.3)) delete damage.hopelessSince
  const going = forAbandoning(shipClass, model, damage, state.time, buckets, state_.power === 0)
  const last = damage.readings.at(-1)
  if (!last || state.time - last.time >= READING_SECONDS) damage.readings = [...damage.readings, { time: state.time, list: damage.list, trimM: damage.trimM, tons: damage.floodTons }].slice(-READINGS)
  if (going) raise(context, ship, damage, 'abandonShip', [], going, 300)
  else if (damage.salvageParty === undefined) {
    const reason = forSalvageParty(damage, model, state_, burning && buckets, exploding)
    if (reason && consortNear(context, ship)) raise(context, ship, damage, 'salvageParty', [], reason, 300)
  }

  // A ship no one is conning decides as her officer recommends; a conned one's decision waits for its deadline.
  for (const decision of [...damage.decisions]) {
    // Getting torpedoes over the side takes the time it takes.
    if ((!ship.conned && decision.kind !== 'jettisonTorpedoes') || decision.deadline <= state.time) decide(context, ship, decision.id, true)
  }
}

