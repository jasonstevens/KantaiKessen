import type { SimTime } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import type { AttackKind, Flight } from './types.ts'

/**
 * A strike as each side sees it, for the chart to draw as it goes in (`doc/interface.md`, "Strikes drawn"). The side
 * that flew it sees its own aircraft, the fighters that met them and what its crews believe they hit; the side it
 * fell on sees the raid come in, its own fighters' fight and what struck its own ships. Neither sees the other's
 * true losses or hits beyond that.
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
}

/** One section's run as the viewing side sees it. */
export interface SectionView {
  kind: AttackKind
  count: number
  at: SimTime
  /** The bearing from its target it comes in on. */
  from: number
  /** Once it has gone in: where its ship was, and what was seen. */
  position?: Position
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
}

/** A strike's attack on a task force as the viewing side sees it. */
export interface AttackView {
  began: SimTime
  ended?: SimTime
  /** The bearing from the force the strike came in on. */
  approach: number
  /** For the side it fell on: its task force. For the side that flew it: the contact it went for, if it holds one. */
  taskForceId?: number
  contactId?: number
  sections: SectionView[]
}

/** What the side that flew a strike sees of its fight on the way in. */
export function ownMeeting(flight: Flight): MeetingView | undefined {
  const met = flight.met
  return met && { time: met.time, position: { ...met.position }, from: { ...met.from }, engaged: met.engaged, lost: met.raidLost }
}

/** What the side a strike fell on sees of its own fighters' fight with it. */
export function theirMeeting(flight: Flight): MeetingView | undefined {
  const met = flight.met
  return met && { time: met.time, position: { ...met.position }, from: { ...met.from }, engaged: met.engaged, lost: met.patrolLost, downed: met.raidLost }
}

/** A strike's attack as the side that flew it sees it: where its sections went in, what they lost and what they claim. */
export function ownAttack(state: SimState, flight: Flight): AttackView | undefined {
  const attack = flight.attack
  if (!attack) return undefined
  const contact = state.contacts.find(candidate => candidate.side === flight.side && candidate.taskForceId === attack.taskForceId)
  return {
    began: attack.began,
    ...(attack.ended !== undefined && { ended: attack.ended }),
    approach: attack.approach,
    ...(contact && { contactId: contact.id }),
    sections: attack.sections.map(section => ({
      kind: section.kind,
      count: section.count,
      at: section.at,
      from: section.from,
      ...(section.run && { position: { ...section.run.position }, fire: section.run.fire, downed: section.run.downed, hits: section.run.claimed }),
    })),
  }
}

/** A strike's attack as the side it fell on sees it: the runs at its own ships, what each cost the raiders and what struck. */
export function theirAttack(flight: Flight, side: Side): AttackView | undefined {
  const attack = flight.attack
  if (!attack || flight.side === side) return undefined
  return {
    began: attack.began,
    ...(attack.ended !== undefined && { ended: attack.ended }),
    approach: attack.approach,
    taskForceId: attack.taskForceId,
    sections: attack.sections.map(section => ({
      kind: section.kind,
      count: section.count,
      at: section.at,
      from: section.from,
      ...(section.run && { position: { ...section.run.position }, shipId: section.run.shipId, fire: section.run.fire, downed: section.run.downed, hits: section.run.bombHits + section.run.torpedoHits, nearMisses: section.run.nearMisses }),
    })),
  }
}

/** How long after a strike's attack has ended the side it fell on still has it on the plot, to see it go. */
export const ATTACK_SHOWN_SECONDS = 600

/** Whether the side a strike fell on sees it now, though no lookout or radar has reported it: over its ships, or just gone from them. */
export function seenAttacking(state: SimState, flight: Flight, side: Side): boolean {
  const attack = flight.attack
  if (!attack || flight.side === side) return false
  return attack.ended === undefined || state.time - attack.ended <= ATTACK_SHOWN_SECONDS
}
