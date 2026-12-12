import type { Contact } from '../detect/contacts.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'

/** What a contact's run on needs: where it was last reported, when, and its course and speed if they were made out. */
export type Reported = Pick<Contact, 'position' | 'lastSeen' | 'heading' | 'speedKnots'>

/** The speed a strike is reckoned to fly out at, and the time it takes to arm, launch and form up, for its aim. */
const AIM_KNOTS = 150
const AIM_LAUNCH_SECONDS = 2400

/**
 * How old a report the player may send a strike on, unless the force is still held: the user's call, 12 December
 * 2026, taken from the mockup's "six hours unless the user has a better figure".
 */
export const STRIKE_ORDER_REPORT_SECONDS = 6 * 3600

/** Where a contact will be after a time, run on from where it was last reported. */
export function runOn(contact: Reported, time: number, seconds: number): Position {
  if (contact.heading === undefined || !contact.speedKnots) return { ...contact.position }
  return destination(contact.position, contact.heading, (contact.speedKnots * (time - contact.lastSeen + seconds)) / 3600)
}

/** Where a strike from a place is sent at a contact: where it should be when the strike gets there. */
export function strikeAim(contact: Reported, time: number, from: Position): Position {
  return runOn(contact, time, (distanceNmi(from, contact.position) / AIM_KNOTS) * 3600 + AIM_LAUNCH_SECONDS)
}

/** Whether a contact's report is too old for the player to send a strike on. */
export function tooOldToStrike(contact: Reported & Pick<Contact, 'held'>, time: number): boolean {
  return !contact.held && time - contact.lastSeen > STRIKE_ORDER_REPORT_SECONDS
}
