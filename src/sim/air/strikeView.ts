import type { SimTime } from '../core/clock.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { SIGHT_AIRCRAFT_NMI, allWatchers } from './direction.ts'
import { LOW_FT, levelsOf, seesLevel, stationOf } from './height.ts'
import { flightCount } from './squadrons.ts'
import type { AttackKind, AttackSection, Flight, MetLevel, SectionRun } from './types.ts'
import type { BaseTarget } from '../land/targets.ts'

/**
 * A strike, or a raid on a base, as each side sees it, for the chart to draw as it goes in (`doc/interface.md`,
 * "Strikes drawn"). The side that flew it sees its own aircraft, the fighters that met them and what its crews believe
 * they hit; the side it fell on sees the raid come in, its own fighters' fight and what struck its own ships and base.
 * Neither sees the other's true losses or hits beyond that.
 */

/** Where the fighters met the strike on its way in. */
export interface MeetingView {
  time: SimTime
  position: Position
  /** Where the patrol came out from. */
  from: Position
  /** Fighters of the patrol that got into the raid. */
  engaged: number
  /** The viewing side's own aircraft lost in the fight. */
  lost: number
  /** For the side whose fighters met it: the raiders they brought down. */
  downed?: number
  /** What was met at each height: for the side whose fighters met it, only the heights they saw or fought at. */
  levels: MetLevelView[]
}

export type MetLevelView = Pick<MetLevel, 'altitudeFt' | 'engaged' | 'kind' | 'when'>

/** One height of a raid, as the side it is coming at has seen it. */
export interface RaidLevel {
  altitudeFt: number
  aircraft: number
  kind: 'high' | 'low'
  /** What is there, by how it attacks. */
  attack: AttackKind
}

/** What became of an aircraft flown into a ship. One per line, in name order: went into the sea clear of her unstopped, fell close aboard, was shot down, or struck her. */
export type CrashFate =
  | 'clear'
  | 'close'
  | 'down'
  | 'struck'

/** One section's run as the viewing side sees it. */
export interface SectionView {
  /** Which of the strike's sections it is: the same from view to view. */
  id: number
  kind: AttackKind
  count: number
  at: SimTime
  /** The bearing from its target it comes in on. */
  from: number
  /** From when it settles on a ship under way until it lets go: since when, and where she is now. */
  began?: SimTime
  aim?: Position
  /** Once it has gone in: where its ship was, or the base it bombed, and what was seen. */
  position?: Position
  /** Where a torpedo section dropped, and where the last of its torpedoes to hit struck: they are in the battle's view while they run. */
  dropped?: Position
  struck?: Position
  /** For the defending side: which of its ships it went for. */
  shipId?: string
  /** The anti-aircraft fire it flew through, as the model weighs it: how thick to draw the bursts. */
  fire?: number
  /** Shot down by that fire. */
  downed?: number
  /** Hits: those its crews claimed, for the side that flew it; those its ships took, for the side it fell on. */
  hits?: number
  /** Bombs that fell close alongside the viewing side's own ships. */
  nearMisses?: number
  /** An aircraft flown to crash into her, once it has gone in: what became of it, as the viewing side saw it, and how far off her guns stopped it, in yards. */
  fate?: CrashFate
  stoppedYards?: number
  /**
   * On an airfield: the aircraft wrecked on the ground, as its crews claimed them for the side that flew it, and as
   * the field counted them for the side it fell on.
   */
  wrecked?: number
}

/** A strike's attack on a task force, or a raid's on a base, as the viewing side sees it. */
export interface AttackView {
  began: SimTime
  ended?: SimTime
  /** The bearing from the force or the base the strike came in on. */
  approach: number
  /** For the side it fell on: its task force. For the side that flew it: the contact it went for, if it holds one. */
  taskForceId?: number
  contactId?: number
  /** A raid on a base: the base, where it lies, and whether the raid went for its airfield, its locks or the ships there. */
  base?: { id: string; position: Position; what: BaseTarget }
  sections: SectionView[]
}

/** The base a raid's attack fell on, as both sides know it. */
function baseOf(world: World, flight: Flight): AttackView['base'] {
  const attack = flight.attack
  const record = attack?.baseId === undefined ? undefined : world.data.bases[attack.baseId]
  return attack?.baseId !== undefined && record ? { id: attack.baseId, position: { ...record.position }, what: attack.what ?? 'airfield' } : undefined
}

/** What the side that flew a strike sees of its fight on the way in. */
export function ownMeeting(flight: Flight): MeetingView | undefined {
  const met = flight.met
  return met && { time: met.time, position: { ...met.position }, from: { ...met.from }, engaged: met.engaged, lost: met.raidLost, levels: met.levels.filter(level => level.engaged > 0).map(levelView) }
}

/** What the side a strike fell on sees of its own fighters' fight with it. */
export function theirMeeting(flight: Flight): MeetingView | undefined {
  const met = flight.met
  return met && { time: met.time, position: { ...met.position }, from: { ...met.from }, engaged: met.engaged, lost: met.patrolLost, downed: met.raidLost, levels: met.levels.filter(level => level.seen || level.engaged > 0).map(levelView) }
}

const levelView = ({ altitudeFt, engaged, kind, when }: MetLevel): MetLevelView => ({ altitudeFt, engaged, kind, when })

/** A section's run at a ship under way, from when it settles on her: where she is, and once it has let go, where its torpedoes went in and struck. */
function runView(state: SimState, section: AttackSection): Pick<SectionView, 'aim' | 'began' | 'dropped' | 'struck'> {
  const { commit, run } = section
  const at = commit && !run ? state.ships.find(ship => ship.id === commit.shipId)?.battle?.position : undefined
  return { ...(commit && { began: commit.time }), ...(at && { aim: { ...at } }), ...(run?.from && { dropped: { ...run.from } }), ...(run?.struck && { struck: { ...run.struck } }) }
}

/**
 * The heights of a raid the side it is coming at has seen: those its patrol met, or can see from its own; those low
 * enough for the lookouts of a force or a base near; and those its bombers have begun to tip over from. What radar
 * alone holds has no height (`direction.ts`, `heightKnown`).
 */
export function levelsSeen(state: SimState, world: World, flight: Flight, side: Side, share = 1): RaidLevel[] {
  if (flight.phase === 'returning' || (flight.mission !== 'strike' && flight.mission !== 'baseAttack')) return []
  const near = allWatchers(state, world).some(watcher => watcher.side === side && distanceNmi(watcher.position, flight.position) <= SIGHT_AIRCRAFT_NMI)
  return levelsOf(state, world, flight).flatMap(({ altitudeFt, kind, bombers, escorts }): RaidLevel[] => {
    const met = flight.met?.levels.some(level => level.kind === kind && (level.seen || level.engaged > 0))
    const lookouts = near && (altitudeFt <= LOW_FT || flight.attack?.baseId !== undefined)
    const patrol = () => state.flights.some(each => each.side === side && each.mission === 'cap' && each.phase === 'onStation' && distanceNmi(each.position, flight.position) <= SIGHT_AIRCRAFT_NMI && seesLevel(stationOf(state, world, each), altitudeFt))
    const tipping = flight.attack?.sections.some(section => section.kind === kind && (section.commit !== undefined || section.run !== undefined))
    if (!met && !lookouts && !tipping && !patrol()) return []
    return [{ altitudeFt, aircraft: Math.max(1, Math.round((bombers + escorts) * share)), kind: altitudeFt <= LOW_FT ? 'low' : 'high', attack: kind }]
  })
}

/** The number told of a raid is as near as can be made out: this much of the true one, always the same for the same raid. */
export const countShare = (flight: Flight): number => 0.8 + 0.4 * ((flight.id % 7) / 6)

/** How many a raid is taken for. */
export const countSeen = (flight: Flight): number => Math.max(1, Math.round(flightCount(flight) * countShare(flight)))

/** A strike's attack as the side that flew it sees it: where its sections went in, what they lost and what they claim. */
export function ownAttack(state: SimState, world: World, flight: Flight): AttackView | undefined {
  const attack = flight.attack
  if (!attack) return undefined
  const contact = attack.taskForceId === undefined ? undefined : state.contacts.find(candidate => candidate.side === flight.side && candidate.taskForceId === attack.taskForceId)
  const base = baseOf(world, flight)
  const field = attack.what === 'airfield'
  return {
    began: attack.began,
    ...(attack.ended !== undefined && { ended: attack.ended }),
    approach: attack.approach,
    ...(contact && { contactId: contact.id }),
    ...(base && { base }),
    sections: attack.sections.map((section, id) => ({
      id,
      kind: section.kind,
      count: section.count,
      at: section.at,
      from: section.commit?.from ?? section.from,
      ...runView(state, section),
      ...(section.run && { position: { ...section.run.position }, fire: section.run.fire, downed: section.kind === 'crash' && section.run.claimed > 0 ? 0 : section.run.downed, ...(field ? { wrecked: section.run.claimed } : { hits: section.run.claimed }), ...(section.kind === 'crash' && { fate: section.run.claimed > 0 ? 'struck' as const : section.run.downed > 0 ? 'down' as const : 'clear' as const }) }),
    })),
  }
}

/**
 * A strike's attack as the side it fell on sees it: the runs at its own ships and base, what each cost the raiders and
 * what struck. A section going in on ships at sea is shown only from when they see it: turning in on them, or its height seen.
 */
export function theirAttack(state: SimState, world: World, flight: Flight, side: Side): AttackView | undefined {
  const attack = flight.attack
  if (!attack || flight.side === side) return undefined
  const base = baseOf(world, flight)
  const seen = new Set(levelsSeen(state, world, flight, side).map(level => level.attack))
  return {
    began: attack.began,
    ...(attack.ended !== undefined && { ended: attack.ended }),
    approach: attack.approach,
    ...(attack.taskForceId !== undefined && { taskForceId: attack.taskForceId }),
    ...(base && { base }),
    sections: attack.sections.flatMap((section, id) => {
      const { commit, run } = section
      if (!base && !run && !commit && !seen.has(section.kind)) return []
      return [{
        id,
        kind: section.kind,
        count: section.count,
        at: section.at,
        from: commit?.from ?? section.from,
        ...runView(state, section),
        ...(commit && !run && { shipId: commit.shipId }),
        ...(run && { position: { ...run.position }, ...(run.shipId !== undefined && { shipId: run.shipId }), fire: run.fire, downed: run.downed, ...(run.wrecked !== undefined ? { wrecked: run.wrecked } : { hits: run.bombHits + run.torpedoHits + (run.crashed ?? 0), nearMisses: run.nearMisses }), ...(section.kind === 'crash' && { fate: fateOf(run), ...(run.stoppedYards !== undefined && { stoppedYards: run.stoppedYards }) }) }),
      }]
    }),
  }
}

const fateOf = (run: SectionRun): CrashFate => ((run.crashed ?? 0) > 0 ? 'struck' : run.nearMisses > 0 ? 'close' : run.downed > 0 ? 'down' : 'clear')

/** How long after a strike's attack has ended the side it fell on still has it on the plot, to see it go. */
export const ATTACK_SHOWN_SECONDS = 600

/** Whether the side a strike fell on sees it now, however long since it was reported: over its ships or base, or just gone from them. One no one has seen, high over ships at sea, it doesn't until that tips over (`strike.ts`). */
export function seenAttacking(state: SimState, flight: Flight, side: Side): boolean {
  const attack = flight.attack
  if (!attack || flight.side === side || (flight.detected === undefined && attack.baseId === undefined)) return false
  return attack.ended === undefined || state.time - attack.ended <= ATTACK_SHOWN_SECONDS
}
