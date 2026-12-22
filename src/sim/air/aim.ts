import type { Contact } from '../detect/contacts.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'

/** What a contact's run on needs: where it was last reported, when, and its course and speed if they were made out. */
export type Reported = Pick<Contact, 'position' | 'lastSeen' | 'heading' | 'speedKnots' | 'madeGood'>

/** How a strike goes out: at the cruise of its slowest aircraft, once its deck or field has got it off and formed up. */
export interface StrikePace {
  knots: number
  deckSeconds: number
}

/** Times the aim is worked out again as it moves the distance to fly, which settles it. */
const AIM_PASSES = 3

/**
 * How old a report the player may send a strike on, unless the force is still held: the user's call, 12 December
 * 2026, taken from the mockup's "six hours unless the user has a better figure".
 */
export const STRIKE_ORDER_REPORT_SECONDS = 6 * 3600

/** The course and speed a contact is run on at: what it has made good over its reports, or what it was last seen steering. */
export function trackOf(contact: Reported): { heading: number; speedKnots: number } | undefined {
  if (contact.madeGood) return contact.madeGood
  return contact.heading === undefined || !contact.speedKnots ? undefined : { heading: contact.heading, speedKnots: contact.speedKnots }
}

/** Where a contact will be after a time, run on from where it was last reported. */
export function runOn(contact: Reported, time: number, seconds: number): Position {
  const track = trackOf(contact)
  if (!track) return { ...contact.position }
  return destination(contact.position, track.heading, (track.speedKnots * (time - contact.lastSeen + seconds)) / 3600)
}

/** Where a strike from a place is sent at a contact: where it should be when the strike gets there. */
export function strikeAim(contact: Reported, time: number, from: Position, knots: number, deckSeconds: number): Position {
  let at = contact.position
  for (let pass = 0; pass < AIM_PASSES; pass++) at = runOn(contact, time, (distanceNmi(from, at) / knots) * 3600 + deckSeconds)
  return at
}

/** Whether a contact's report is too old for the player to send a strike on. */
export function tooOldToStrike(contact: Reported & Pick<Contact, 'held'>, time: number): boolean {
  return !contact.held && time - contact.lastSeen > STRIKE_ORDER_REPORT_SECONDS
}
