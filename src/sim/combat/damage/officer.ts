import type { ShipClass } from '../../data/schema.ts'
import { tell } from '../../detect/messages.ts'
import type { Decision, DecisionKind, ShipDamage, ShipState } from '../../state.ts'
import type { Position } from '../../world/geometry.ts'
import type { Compartment, ShipModel } from '../shipModel.ts'
import { type Condition, type Context, TONS_PER_M3, fraction, modelOf, note, shipPosition, stability } from './state.ts'
import { needsShoring } from './water.ts'

/** The damage control officer: where the repair parties go, and what he puts to the captain (`doc/simulation/damage.md`). */

/** A ship that has lost this share of her crew can no longer be fought or saved. */
const CREW_LOST_SHARE = 0.6
/**
 * A carrier whose hangar is alight from end to end is fought for this long before she is given up: with water on the
 * fire main, and with none. Akagi, hit at 10:26 with her main pump gone, was cleared of all but her captain and
 * fire-fighters at 13:50, and of them that night; Soryu was given up in twenty minutes.
 */
const HANGAR_FOUGHT_SECONDS = 4 * 3600
const HANGAR_LOST_SECONDS = 3600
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
  }
  note(state, damage, `${DECISION_LABELS[decision.kind]}: ordered.`)
  return true
}

/** The damage control officer: where the parties go, and what he puts to the captain. */
export function officer(context: Context, ship: ShipState, shipClass: ShipClass, model: ShipModel, damage: ShipDamage, state_: Condition): void {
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
    // Wing tanks are flooded by valves and pumps that need power; an engine room or fireroom can always be let into the sea, as Atago's and Shinano's were.
    const open = model.compartments.filter(c => c.level === 'hold' && (c.side === high ? state_.power > 0 : c.side === (high === 'port' ? 'centrePort' : 'centreStarboard')) && !damage.deliberate.includes(c.index) && fraction(model, damage, c.index) < 0.5).sort((a, b) => b.floodableM3 - a.floodableM3)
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
    if ((damage.fire[c.index] as number) > 0.3 || (damage.heat[c.index] as number) > 0.3) raise(context, ship, damage, 'floodMagazine', [c.index], `Fire at the magazine in section ${c.section + 1}; flooding it silences its guns and saves the ship`, 90)
  }
  const tubes = (ship.tubes ?? shipClass.torpedoes.map(group => (group.placing === 'submerged' ? 0 : group.mounts * group.tubes))).reduce((sum, count) => sum + count, 0)
  if (!damage.jettisoned && tubes > 0) {
    const mounts = model.systems.filter(system => system.kind === 'torpedoMount')
    if (mounts.some(mount => (damage.fire[mount.compartment] as number) > 0.3)) raise(context, ship, damage, 'jettisonTorpedoes', [], 'Fire at the torpedo tubes; over the side with them before they cook off', 120)
  }
  const burning = damage.fire.filter(fire => fire > 0.6).length / damage.fire.length
  const sinking = damage.floodTons > model.reserveTons * 0.85 || Math.abs(damage.list) > 25
  const crewGone = !damage.salvage && damage.crewLost > shipClass.crew * CREW_LOST_SHARE
  // A carrier's hangar alight from end to end is fought for as long as there is hope of it, and then she is given up.
  const hangars = model.compartments.filter(c => c.kind === 'hangar')
  if (hangars.length > 0 && hangars.every(c => (damage.fire[c.index] as number) > 0.6)) damage.ablazeSince ??= state.time
  else delete damage.ablazeSince
  const hangarAblaze = damage.ablazeSince !== undefined && state.time - damage.ablazeSince >= (state_.fireMain || damage.alongside ? HANGAR_FOUGHT_SECONDS : HANGAR_LOST_SECONDS)
  if (sinking || crewGone || hangarAblaze || (burning > 0.5 && state_.power === 0)) raise(context, ship, damage, 'abandonShip', [], sinking ? 'She is going; nothing more can be done' : crewGone ? 'Too few men are left to fight her or save her' : hangarAblaze ? 'The hangar is ablaze from end to end and can\'t be fought' : 'Fires are out of control and there is no power to fight them', 300)

  // A ship no one is conning decides as her officer recommends; a conned one's decision waits for its deadline.
  for (const decision of [...damage.decisions]) {
    // Getting torpedoes over the side takes the time it takes.
    if ((!ship.conned && decision.kind !== 'jettisonTorpedoes') || decision.deadline <= state.time) decide(context, ship, decision.id, true)
  }
}

