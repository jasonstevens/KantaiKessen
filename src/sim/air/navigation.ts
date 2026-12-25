import type { Contact } from '../detect/contacts.ts'
import type { SimState } from '../state.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { strikeAim, trackOf } from './aim.ts'
import { roll } from './squadrons.ts'
import type { Flight } from './types.ts'

/**
 * How a strike finds its target (`doc/simulation/air.md`, "Finding the target"): the track a contact has made good,
 * what a leader is told as he leaves and may hear on the way, and his hunt round an empty sea.
 */

/** Reports further apart than this are not one run: a new one begins (judgement). */
export const TRACK_GAP_SECONDS = 3 * 3600
/**
 * A track made good is laid between fixes at least this far apart, so that the error of the two doesn't swamp the
 * run between them (judgement: a plotting officer's rule of thumb).
 */
export const TRACK_BASE_SECONDS = 2700
/**
 * The chance a strike on its way out hears each new report of its target from an aircraft that holds it. That some
 * heard and some did not is recorded (Coral Sea, Eastern Solomons, Santa Cruz); the figure is judgement, and has
 * three reports in four heard within half an hour.
 */
export const HEARD_SHARE = 0.25
/** The legs of a strike's hunt, in nautical miles: an expanding square, each leg to the right of the last (judgement, about two sights apart). */
export const HUNT_LEGS_NMI = [30, 30, 60, 60, 90, 90, 120, 120] as const
/**
 * How far a leader flies on past the place, on the line he came out on, before he turns: about a quarter of an hour. At
 * Santa Cruz Hornet's first group flew on past the vanguard and found Shokaku fifteen minutes further along, and the other three
 * "scouted... to the north and west" beyond it for ten minutes or fifty miles (Combat Narrative). At Midway one leader
 * turned north and found them, and one south and did not; the figure is judgement.
 */
export const FLY_ON_NMI = 40
/** A strike sent for carriers that found none goes back for a lesser force it passed within this far of it (judgement). */
export const FALLBACK_NMI = 40

/** A new report of a contact, before it replaces the last: the run of reports it belongs to, and the track made good over it. */
export function plotTrack(contact: Contact, reported: Position, time: number): void {
  if (time - contact.lastSeen > TRACK_GAP_SECONDS) {
    contact.fix = { position: { ...reported }, time }
    delete contact.madeGood
    return
  }
  contact.fix ??= { position: { ...contact.position }, time: contact.lastSeen }
  const seconds = time - contact.fix.time
  if (seconds < TRACK_BASE_SECONDS) return
  const nmi = distanceNmi(contact.fix.position, reported)
  contact.madeGood = { heading: nmi > 0 ? bearingDegrees(contact.fix.position, reported) : 0, speedKnots: (nmi * 3600) / seconds }
}

/** The strike's aim worked out again, from where it is, on the contact as it stands. */
export function reckonAgain(state: SimState, flight: Flight, contact: Contact): void {
  if (!flight.target) return
  flight.target.position = flight.target.staying ? { ...contact.position } : strikeAim(contact, state.time, flight.position, flight.knots, 0)
  flight.heard = contact.lastSeen
}

/** A leader about to set out is given the latest report of the force he is sent against. */
export function briefLeader(state: SimState, flight: Flight): void {
  const contact = flight.mission === 'strike' ? state.contacts.find(candidate => candidate.side === flight.side && candidate.taskForceId === flight.target?.taskForceId) : undefined
  if (contact) reckonAgain(state, flight, contact)
}

/**
 * A new report of a contact goes out to the strikes on their way to it, if an aircraft of theirs holds it in sight:
 * the ships keep radio silence. Some hear it and some don't.
 */
export function passReport(state: SimState, contact: Contact): void {
  let held: boolean | undefined
  for (const flight of state.flights) {
    if (flight.side !== contact.side || flight.mission !== 'strike' || flight.phase !== 'outbound' || !flight.armed || flight.target?.taskForceId !== contact.taskForceId) continue
    held ??= state.flights.some(other => other.side === contact.side && other.shadowing?.taskForceId === contact.taskForceId)
    if (!held) return
    if (roll(state) < HEARD_SHARE) reckonAgain(state, flight, contact)
  }
}

/** The corners of a hunt from a place where nothing was: on along the way he came, then an expanding square, its first leg along the target's course as it was last reckoned. */
export function huntLegs(state: SimState, flight: Flight, at: Position): Position[] {
  const contact = state.contacts.find(candidate => candidate.side === flight.side && candidate.taskForceId === flight.target?.taskForceId)
  const along = (contact && trackOf(contact)?.heading) ?? flight.heading
  let from = destination(at, flight.heading, FLY_ON_NMI)
  const corners: Position[] = [from]
  HUNT_LEGS_NMI.forEach((nmi, index) => {
    from = destination(from, (along + 90 * index) % 360, nmi)
    corners.push(from)
  })
  return corners
}

/** How far a place lies off the way from one place to another. */
export function offWayNmi(from: Position, to: Position, place: Position): number {
  const way = distanceNmi(from, to)
  const out = distanceNmi(from, place)
  if (way <= 0) return out
  const off = ((bearingDegrees(from, place) - bearingDegrees(from, to)) * Math.PI) / 180
  const along = out * Math.cos(off)
  if (along <= 0) return out
  return along >= way ? distanceNmi(to, place) : Math.abs(out * Math.sin(off))
}
