import type { SimTime } from '../core/clock.ts'
import type { BaseState, SimState, World } from '../state.ts'
import { nameInPort } from '../logistics/turning.ts'
import { struckFromAir } from '../unit/admiral.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { type Position, bearingDegrees, distanceNmi } from '../world/geometry.ts'
import { weatherAt } from '../world/weather.ts'
import { type AttackResult, type Target, CAP_COVER_NMI, RELEASE, addRun, bombsOnField, chooseShip, divedAway, harbourTargets, meetRaid, meetRetiring, planSections, reportAttack, reportBaseAttack, runOnField, runOnHarbour, runSection, shipTargets, tellOff } from './attack.ts'
import { chance, flightCount, partsOf, torpedoesRunning } from './squadrons.ts'
import { BOMB_LAG_SECONDS, DIVE_SECONDS, TORPEDO_RUN_IN_SECONDS, sightOn } from './drop.ts'
import { CRASH_LAG_SECONDS } from './crash.ts'
import { openAirAction } from './action.ts'
import { noteCutUp } from './effort.ts'
import { foundBy, watcherOver } from './direction.ts'
import { PUSH_OVER_SECONDS } from './height.ts'
import { strikeMakesFor } from './special.ts'
import type { AttackKind, AttackSection, Flight } from './types.ts'
import type { BaseTarget } from '../land/targets.ts'

/**
 * A strike on ships at sea, or a raid on a base's airfield, its canal's locks or the ships in its harbour, followed as
 * it went in (`doc/simulation/air.md`, "Strikes as they went in" and "Raids on bases as they went in"): the target's
 * fighter patrol meets it on the way in, then it goes in section by section over the next minutes, each section at
 * its own moment and from its own bearing, until the last is through and it turns for home. The arithmetic of each
 * part is `attack.ts`'s; this file gives it its timeline and its places.
 */

export { ATTACK_NMI, RELEASE } from './attack.ts'

/** Torpedo bombers come in on either bow this far off the force's heading, alternately, so she can't turn away from both. */
const TORPEDO_BOW_DEGREES = 40
/** Dive bomber sections come down from bearings spread this far either side of the way the strike came in. */
const DIVE_SPREAD_DEGREES = 20

/**
 * The hits a section's crews believe they made beyond those they did, for each aircraft that went in: claims ran well
 * ahead of hits. Each section claims hits of its own kind (judgement; until 12 December 2026 a strike claimed 0.06
 * false bomb hits and 0.03 false torpedo hits for each aircraft whatever it carried, which these add up to).
 */
const FALSE_CLAIMS = 0.09

/**
 * On its way in on a force it has found: once the raid has been seen coming and is within the patrol's reach, the
 * patrol meets it. A raid not seen in time is met only as it begins its attack, by the share of the patrol that
 * happens to be placed for it.
 */
export function approach(state: SimState, world: World, flight: Flight, over: Position, taskForce?: TaskForce): void {
  if (flight.met || !flight.armed || flight.detected === undefined) return
  if (distanceNmi(flight.position, over) > CAP_COVER_NMI) return
  if (taskForce) openAirAction(state, world, taskForce)
  flight.met = meetRaid(state, world, flight, over)
  noteCutUp(state, flight, over)
}

/** The strike has reached the force: the patrol meets it now if it hasn't yet, and its sections are told off for their runs. */
export function beginAttack(state: SimState, world: World, flight: Flight, taskForce: TaskForce): void {
  if (divedAway(state, world, flight, taskForce)) {
    flight.armed = false
    turnHomeAfter(flight)
    return
  }
  openAirAction(state, world, taskForce)
  const before = flightCount(flight) + (flight.met?.raidLost ?? 0)
  flight.met ??= meetRaid(state, world, flight, taskForce.position)
  noteCutUp(state, flight, taskForce.position)
  const began = state.time
  const from = bearingDegrees(taskForce.position, flight.position)
  const way = Number.isFinite(from) ? from : 0
  const targets = shipTargets(state, world, taskForce)
  const sections = targets.length === 0 ? [] : planSections(state, world, flight, false, (kind, nth) => ({ at: releaseTime(began, kind, nth), from: comesInFrom(kind, nth, way, taskForce.heading) }))
  tellOff(state, world, flight, sections, targets, taskForce.id)
  flight.attack = { taskForceId: taskForce.id, began, approach: way, before, sections }
  strikeMakesFor(state, world, flight, taskForce.id)
  flight.phase = 'attacking'
  stepAttack(state, world, flight)
}

/** Whether what a raid was sent at is still the enemy's: the base, or for his troops any men of his on it. */
const isEnemys = (base: BaseState, side: Side, what: BaseTarget): boolean => base.side !== side || (what === 'troops' && base.ashore !== undefined)

/**
 * A raid has reached the base it was sent against: the base's patrol meets it now if it hasn't yet, and its sections
 * are told off for their runs: on the ships lying there, or on the field or the locks, its fighters strafing the field
 * if none came up to fight them.
 */
export function beginBaseAttack(state: SimState, world: World, flight: Flight, baseId: string, what: BaseTarget): void {
  const base = state.bases.find(candidate => candidate.id === baseId)
  const record = world.data.bases[baseId]
  if (!base || !record || !isEnemys(base, flight.side, what)) {
    flight.armed = false
    turnHomeAfter(flight)
    return
  }
  const before = flightCount(flight) + (flight.met?.raidLost ?? 0)
  const met = (flight.met ??= meetRaid(state, world, flight, record.position))
  noteCutUp(state, flight, record.position)
  const began = state.time
  const from = bearingDegrees(record.position, flight.position)
  const way = Number.isFinite(from) ? from : 0
  const at = (kind: AttackKind, nth: number): { at: SimTime; from: number } => ({ at: releaseTime(began, kind, nth), from: comesInFrom(kind, nth, way, 0) })
  let sections: AttackSection[]
  if (what === 'ships') {
    sections = planSections(state, world, flight, true, at)
    // Merchantmen in port are only counts: some of them are ships for it to go for.
    if (base.side !== flight.side) nameInPort(state, world, base, Math.ceil(sections.length / SECTIONS_A_SHIP))
    const targets = harbourTargets(state, world, flight, baseId)
    if (targets.length === 0) sections = []
    // Those to be flown into ships pick theirs now, for the guns to share themselves among.
    for (const section of sections) if (section.kind === 'crash') section.aim = chooseShip(state, world, flight, section, targets).ship.id
  } else {
    sections = planSections(state, world, flight, true, at).filter(section => bombsOnField(state, world, flight, section.part))
    if (what === 'airfield' && met.engaged === 0) sections.push(...strafing(state, world, flight, at))
  }
  flight.position = { ...record.position }
  flight.attack = { baseId, what, began, approach: way, before, sections }
  flight.phase = 'attacking'
  stepAttack(state, world, flight)
}

/** How many sections of three a raid on merchantmen in port has for each it goes for (judgement: a division of six to a ship). */
const SECTIONS_A_SHIP = 2

/** A raid's fighters with nothing to fight over a field go down and strafe it, in sections of three. */
function strafing(state: SimState, world: World, flight: Flight, at: (kind: AttackKind, nth: number) => { at: SimTime; from: number }): AttackSection[] {
  const sections: AttackSection[] = []
  for (const part of partsOf(state, world, flight)) {
    if (part.aircraft.role !== 'fighter') continue
    let nth = 0
    for (let left = part.count; left > 0; left -= 3) sections.push({ part: part.index, count: Math.min(3, left), kind: 'strafe', ...at('strafe', nth++) })
  }
  return sections
}

/** When a section of a kind strikes: the first of its kind after the time it takes to get placed, the rest after it. */
export function releaseTime(began: SimTime, kind: AttackKind, nth: number): SimTime {
  return began + RELEASE[kind].first + nth * RELEASE[kind].apart
}

/** The bearing from the target a section comes in on. */
export function comesInFrom(kind: AttackKind, nth: number, approachBearing: number, heading: number): number {
  if (kind === 'torpedo') return (heading + (nth % 2 === 0 ? TORPEDO_BOW_DEGREES : -TORPEDO_BOW_DEGREES) + 360) % 360
  if (kind === 'dive' || kind === 'strafe') return (approachBearing + ((nth % 3) - 1) * DIVE_SPREAD_DEGREES + 360) % 360
  return approachBearing
}

/** A raid all of it high, that no one had seen, is seen as its first bombers tip over: too late to be met. */
function seenTippingOver(state: SimState, world: World, flight: Flight): void {
  if (flight.detected !== undefined || !flight.attack) return
  const first = Math.min(...flight.attack.sections.map(section => section.at))
  if (state.time < first - PUSH_OVER_SECONDS) return
  const over = watcherOver(state, world, flight.side === 'allies' ? 'japan' : 'allies', flight.position)
  if (over) foundBy(state, over, flight, false)
}

/** Over the force or the base: each section whose moment has come goes in, and once the last is through the strike turns for home. */
export function stepAttack(state: SimState, world: World, flight: Flight): void {
  const attack = flight.attack
  if (!attack || attack.ended !== undefined) return
  seenTippingOver(state, world, flight)
  if (attack.baseId !== undefined) {
    stepBaseAttack(state, world, flight, attack.baseId, attack.what ?? 'airfield')
    return
  }
  const taskForce = state.taskForces.find(candidate => candidate.id === attack.taskForceId)
  if (taskForce) flight.position = { ...taskForce.position }
  if (taskForce && attack.sections.some(section => !section.run && section.at - leadOf(section) <= state.time)) {
    // Her speed and guns as they are now: a ship slowed or silenced by the sections before is easier for the next.
    const targets = shipTargets(state, world, taskForce)
    const weather = weatherAt(state.seed, state.time, taskForce.position)
    for (const section of attack.sections) if (!section.run && section.at - leadOf(section) <= state.time) goIn(state, world, flight, section, targets)
    for (const section of attack.sections.filter(each => !each.run && each.at <= state.time).toSorted((a, b) => a.at - b.at)) {
      const run = runSection(state, world, flight, section, targets, isHarried(flight, section), false, weather)
      if (!run) continue
      if (section.kind !== 'crash') run.claimed = run.bombHits + run.torpedoHits + chance(state, run.dropped * FALSE_CLAIMS)
      section.run = run
    }
  }
  // Done when every section has gone in, or there is nothing left to go in against.
  const waiting = attack.sections.some(section => !section.run && section.at > state.time)
  if (taskForce && waiting && shipTargets(state, world, taskForce).some(target => !target.ship.sunk)) return
  if (flight.phase === 'attacking') {
    if (taskForce) meetRetiring(state, world, flight, taskForce.position)
    flight.armed = false
    turnHomeAfter(flight)
  }
  // It is on its way home; what its torpedoes did is known when they have run.
  if (torpedoesRunning(state, flight) && state.time - Math.max(...attack.sections.map(section => section.at)) < TORPEDO_WATCH_SECONDS) return
  finishAttack(state, world, flight, taskForce)
}

/** A strike's report waits this long at most for its last torpedoes. */
const TORPEDO_WATCH_SECONDS = 180

/** How long before it strikes a section is seen to be going in on a ship. */
function leadOf(section: AttackSection): number {
  if (section.kind === 'crash') return section.runIn ?? PUSH_OVER_SECONDS
  return section.kind === 'torpedo' ? TORPEDO_RUN_IN_SECONDS : section.kind === 'dive' ? DIVE_SECONDS : 0
}

/** A section goes in on a ship under way: it picks her and settles its line, and a dive section's sights come off her in its last seconds. */
function goIn(state: SimState, world: World, flight: Flight, section: AttackSection, targets: Target[]): void {
  if (section.kind !== 'torpedo' && section.kind !== 'dive' && section.kind !== 'crash') return
  const live = targets.filter(target => !target.ship.sunk && target.ship.battle)
  if (live.length === 0) return
  let ship = live.find(target => target.ship.id === section.commit?.shipId)?.ship
  if (!ship) {
    // The ship it was going in on has gone: it comes round again on another.
    if (section.commit) section.at = state.time + leadOf(section)
    ship = chooseShip(state, world, flight, section, live, isHarried(flight, section)).ship
    const nth = flight.attack?.sections.filter(other => other.part === section.part).indexOf(section) ?? 0
    const heading = ship.battle?.heading ?? 0
    section.commit = { time: state.time, shipId: ship.id, from: section.kind === 'torpedo' ? comesInFrom('torpedo', nth, section.from, heading) : section.from, ...(section.kind === 'dive' && { line: heading }) }
  }
  if (section.kind === 'dive' && ship.battle && state.time >= section.at - BOMB_LAG_SECONDS) section.commit = { ...(section.commit as NonNullable<AttackSection['commit']>), mark: section.commit?.mark ?? sightOn(state, ship.battle) }
  if (section.kind === 'crash' && ship.battle && state.time >= section.at - CRASH_LAG_SECONDS) section.commit = { ...(section.commit as NonNullable<AttackSection['commit']>), mark: section.commit?.mark ?? sightOn(state, ship.battle, CRASH_LAG_SECONDS) }
}

/** Over a base: each section whose moment has come goes in, at what is there then; once the last is through, home. */
function stepBaseAttack(state: SimState, world: World, flight: Flight, baseId: string, what: BaseTarget): void {
  const attack = flight.attack
  const base = state.bases.find(candidate => candidate.id === baseId)
  const record = world.data.bases[baseId]
  if (!attack) return
  const held = base !== undefined && record !== undefined && isEnemys(base, flight.side, what)
  if (held) flight.position = { ...record.position }
  const due = attack.sections.filter(section => !section.run && section.at <= state.time).sort((a, b) => a.at - b.at)
  if (held && due.length > 0) {
    if (what === 'ships') {
      // The ships as they are now, and the cloud over the harbour.
      const targets = harbourTargets(state, world, flight, baseId)
      const weather = weatherAt(state.seed, state.time, record.position)
      for (const section of due) {
        const run = runOnHarbour(state, world, flight, section, targets, isHarried(flight, section), weather)
        if (run) section.run = run
      }
    } else {
      // A field bombed before this raid's first bombs fell has its aircraft dispersed and in pens.
      attack.dispersed ??= base.bombed !== undefined
      for (const section of due) {
        const run = runOnField(state, world, flight, section, baseId, what, isHarried(flight, section), attack.dispersed)
        if (run) section.run = run
      }
    }
  }
  const waiting = attack.sections.some(section => !section.run && section.at > state.time)
  if (held && waiting && (what !== 'ships' || harbourTargets(state, world, flight, baseId).length > 0)) return
  attack.ended = state.time
  if (held) meetRetiring(state, world, flight, record.position)
  if (held) reportBaseAttack(state, world, flight, baseId, what, attack.sections, attack.before, flight.met)
  else flight.report = 'The base it went for had changed hands.'
  flight.armed = false
  turnHomeAfter(flight)
}

/** Whether fighters got among a section's bombers before they dropped. */
function isHarried(flight: Flight, section: AttackSection): boolean {
  return flight.met?.levels.some(level => level.kind === section.kind && level.harried && level.when !== 'retiring') ?? false
}

/** The last section is through: the reports go out and the strike turns for home. */
function finishAttack(state: SimState, world: World, flight: Flight, taskForce: TaskForce | undefined): void {
  const attack = flight.attack
  if (!attack) return
  attack.ended = state.time
  const result: AttackResult = { bombHits: 0, torpedoHits: 0, flakLost: 0, attacked: 0, hit: new Map() }
  for (const { run } of attack.sections) if (run) addRun(result, run)
  if (taskForce) struckFromAir(state, world, taskForce, new Set(attack.sections.flatMap(({ run }) => (run?.shipId !== undefined && run.bombHits + run.torpedoHits + run.nearMisses + (run.crashed ?? 0) > 0 ? [run.shipId] : []))))
  if (taskForce) reportAttack(state, world, flight, taskForce, result, attack.before, flight.met)
  else flight.report = 'The ships it went for were gone.'
}

function turnHomeAfter(flight: Flight): void {
  flight.phase = 'returning'
  flight.waypoints = []
  delete flight.shadowing
}
