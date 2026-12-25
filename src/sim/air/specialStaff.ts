import type { Contact } from '../detect/contacts.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { sunAltitude } from '../world/sky.ts'
import { strikeAim } from './aim.ts'
import { deckOf, hasCarriers, rolesOf, strikePace } from './flights.ts'
import { planStrike } from './planStrike.ts'
import { type SpecialAttack, isAttacker, landingsInside, specialPractice, specialReach } from './special.ts'
import { type HomeInfo, type Ready, homeKey, roll } from './squadrons.ts'
import type { FlightPart, FlightTarget, Home } from './types.ts'

/**
 * How a staff sends special attackers once it has been authorised (`doc/ai.md`, "Kamikaze attacks"): from its squadrons of new crews,
 * a few at a time with the best fighters there as escort, at what is reported; or gathered for a massed raid on the ships off a landing.
 */

/** The fewest that go together: the captured order's two, with two escorts (COMINCH P-009, chapter III). */
const SPECIAL_LEAST = 2
/** One flight follows another from a field after this long: groups came 5 to 30 minutes apart (P-009, chapter III). */
const FLIGHTS_APART_SECONDS = 900
/** Flights a day at a force with no carrier and no transport known in it, and at each ship of any other without a carrier (judgement). */
const SMALL_PREY_FLIGHTS = 2
/** While a raid is being gathered, single flights go only at carriers this near their field (judgement). */
const CARRIERS_NEAR_NMI = 150
/** The ships off a landing lie within this of it: the anchorage and its pickets (judgement). */
const OFF_LANDING_NMI = 60
/**
 * Ships within this of a landing inside the line are for it: "transports next to carriers" were what crews were ordered at, and those on record went at
 * the ships of the Leyte, Mindoro, Lingayen, Iwo Jima and Okinawa landings, off them and on their way, or at carriers; none was sent across the theatre after
 * a merchantman. As far as troopships come in a day (`effort.ts`).
 */
const FOR_LANDING_NMI = 200
/** A massed raid is on a report no older than any strike's. */
const REPORT_SECONDS = 3 * 3600

/** Forces reported within this of one another are as fresh as each other (judgement). */
const SAME_REPORT_SECONDS = 3600

/** The best crews first, then the newest type. */
const CREWS = { green: 0, trained: 1, veteran: 2 } as const

interface Sent {
  attackers: Ready
  count: number
  escorts: FlightPart[]
}

/** The next flight a field could send so far: of its new crews, the oldest type that reaches first, and the escorts that go with it. */
function nextFlight(ready: readonly Ready[], nmi: number, most: number, escortsEach: number): Sent | undefined {
  const attackers = ready.filter(each => each.count >= SPECIAL_LEAST && isAttacker(each.squadron, each.aircraft) && specialReach(each.aircraft) >= nmi)
    .toSorted((a, b) => a.aircraft.from.localeCompare(b.aircraft.from) || a.squadron.id - b.squadron.id)[0]
  if (!attackers) return undefined
  const count = Math.min(most, attackers.count)
  let left = Math.max(1, Math.round(count * escortsEach))
  const escorts: FlightPart[] = []
  const fighters = ready.filter(each => each !== attackers && each.aircraft.role === 'fighter' && each.aircraft.radiusNmi >= nmi)
    .toSorted((a, b) => CREWS[b.squadron.experience] - CREWS[a.squadron.experience] || b.aircraft.from.localeCompare(a.aircraft.from) || a.squadron.id - b.squadron.id)
  for (const each of fighters) {
    const taken = Math.min(left, each.count)
    if (taken > 0) escorts.push({ squadronId: each.squadron.id, count: taken })
    left -= taken
  }
  return { attackers, count, escorts }
}

/** Sends one, if it would be there by day. Takes its aircraft off the field's ready ones. `lying`: at ships that stay about a landing, where they were reported and not where their course would have taken them since. */
function send(state: SimState, world: World, side: Side, info: HomeInfo, ready: readonly Ready[], sent: Sent, at: Contact | { baseId: string; position: Position }, lying = false): boolean {
  const parts: FlightPart[] = [{ squadronId: sent.attackers.squadron.id, count: sent.count, special: true }, ...sent.escorts]
  const mission = 'baseId' in at ? 'baseAttack' : 'strike'
  const pace = strikePace(deckOf(info), rolesOf(state, world, parts), mission)
  const position = 'baseId' in at || lying ? { ...at.position } : strikeAim(at, state.time, info.position, pace.knots, pace.deckSeconds)
  if (sunAltitude(state.time + pace.deckSeconds + (distanceNmi(info.position, position) / pace.knots) * 3600, position) <= 0) return false
  const target: FlightTarget = 'baseId' in at ? { baseId: at.baseId, what: 'ships', position: { ...position } } : { taskForceId: at.taskForceId, position, ...(hasCarriers(at.estimate) && { carriers: true }), ...(lying && { staying: true as const }) }
  if (typeof planStrike(state, world, side, { mission, parts, target, staff: true }) === 'string') return false
  for (const part of parts) for (const each of ready) if (each.squadron.id === part.squadronId) each.count -= part.count
  return true
}

/** The landings inside the line, where they are. */
function landingPlaces(state: SimState, world: World, side: Side): Position[] {
  const practice = specialPractice(world.data, state.time)
  return practice ? landingsInside(state, world, side, practice).flatMap(id => world.data.bases[id]?.position ?? []) : []
}

/** Whether new crews at a place are kept for such attacks: those whose aircraft reach a landing inside the line. Elsewhere they fly as any others do, but for a carrier in reach. */
export function keptAt(state: SimState, world: World, side: Side, from: Position): (aircraft: Ready['aircraft']) => boolean {
  const nearest = Math.min(Infinity, ...landingPlaces(state, world, side).map(at => distanceNmi(from, at)))
  return aircraft => specialReach(aircraft) >= nearest
}

/** Whether a force is known to have what they were kept for: a carrier or transports. */
function worthMany(contact: Contact): boolean {
  return hasCarriers(contact.estimate) || (contact.estimate.types?.transport ?? 0) > 0
}

/**
 * One field's special flights for now. `score`: what a report is worth to a strike from there, nothing for one too old or too vague, or with as many
 * already on their way to it as it needs (`effort.ts`).
 * They go at carriers, wherever one is in reach, and at the ships of a landing inside the line. What they take is gone from `ready`, and so are the
 * other new crews that reach such a landing: they are kept for this.
 */
export function flySpecial(state: SimState, world: World, home: Home, info: HomeInfo, ready: Ready[], contacts: readonly Contact[], score: (contact: Contact) => number): void {
  const practice = specialPractice(world.data, state.time)
  const special = state.special
  if (!practice || !special) return
  const { attackers, escortsPerAttacker } = practice.flight
  const key = homeKey(home)
  const day = Math.floor(state.time / 86400)
  const reach = Math.max(0, ...ready.filter(each => each.count >= SPECIAL_LEAST && isAttacker(each.squadron, each.aircraft)).map(each => specialReach(each.aircraft)))
  if (reach > 0) {
    const landing = massingFor(world, special, info.position, reach)
    const raid = landing !== undefined && special.massed?.until !== undefined && state.time < special.massed.until
    if (raid) massed(state, world, info, ready, contacts, special, landing, attackers, escortsPerAttacker)
    else if (state.time - (special.flights[key] ?? -Infinity) >= FLIGHTS_APART_SECONDS) {
      const places = landingPlaces(state, world, info.side)
      const open = contacts.filter(contact => distanceNmi(contact.position, info.position) <= reach
        && (hasCarriers(contact.estimate) || places.some(at => distanceNmi(contact.position, at) <= FOR_LANDING_NMI))
        && (landing === undefined || (hasCarriers(contact.estimate) && distanceNmi(contact.position, info.position) <= CARRIERS_NEAR_NMI))
        && (hasCarriers(contact.estimate) || smallPrey(special, contact, day) < SMALL_PREY_FLIGHTS * (worthMany(contact) ? Math.max(1, contact.estimate.count) : 1)))
      let best: { contact: Contact; score: number } | undefined
      for (const contact of open) {
        const each = score(contact)
        if (each > (best?.score ?? 0)) best = { contact, score: each }
      }
      const sent = best && nextFlight(ready, distanceNmi(info.position, best.contact.position), attackers, escortsPerAttacker)
      if (best && sent && send(state, world, info.side, info, ready, sent, best.contact)) {
        special.flights[key] = state.time
        sentAt(special, best.contact, day)
      }
    }
  }
  const kept = keptAt(state, world, info.side, info.position)
  for (const each of ready) if (isAttacker(each.squadron, each.aircraft) && kept(each.aircraft)) each.count = 0
}

const smallPrey = (special: SpecialAttack, contact: Contact, day: number): number => {
  const sent = special.prey[contact.taskForceId]
  return sent?.day === day ? sent.flights : 0
}

function sentAt(special: SpecialAttack, contact: Contact, day: number): void {
  special.prey[contact.taskForceId] = { day, flights: smallPrey(special, contact, day) + 1 }
}

/** The landing a field so far off is keeping its new crews for, if any. */
function massingFor(world: World, special: SpecialAttack, from: Position, reach: number): { baseId: string; position: Position } | undefined {
  const baseId = special.massed?.baseId
  const record = baseId === undefined ? undefined : world.data.bases[baseId]
  return baseId !== undefined && record && distanceNmi(from, record.position) <= reach ? { baseId, position: record.position } : undefined
}

/** A field's part in a massed raid: all it has ready, in flights spread over the hours left of it, with every fighter it can send. */
function massed(state: SimState, world: World, info: HomeInfo, ready: Ready[], contacts: readonly Contact[], special: SpecialAttack, landing: { baseId: string; position: Position }, most: number, escortsEach: number): void {
  const off = contacts.filter(contact => state.time - contact.lastSeen <= REPORT_SECONDS && distanceNmi(contact.position, landing.position) <= OFF_LANDING_NMI && (contact.estimate.count > 1 || contact.estimate.types !== undefined))
  // The ships off the landing are the target, whichever they are: of the forces lately reported there, each flight has one by lot, by how many ships it has.
  // One that has had its flights for the day is left: a raid is not all sent at the one ship lately seen there.
  const day = Math.floor(state.time / 86400)
  const wants = (contact: Contact): boolean => smallPrey(special, contact, day) < SMALL_PREY_FLIGHTS * Math.max(1, contact.estimate.count)
  const newest = Math.max(...off.filter(wants).map(contact => contact.lastSeen))
  let fresh = off.filter(contact => wants(contact) && newest - contact.lastSeen <= SAME_REPORT_SECONDS)
  const pick = (): Contact | undefined => {
    fresh = fresh.filter(wants)
    let lot = roll(state) * fresh.reduce((sum, contact) => sum + contact.estimate.count, 0)
    return fresh.find(contact => (lot -= contact.estimate.count) < 0) ?? fresh[0]
  }
  const base = state.bases.find(each => each.id === landing.baseId)
  // With none seen off it now, those that lie there, if any were seen about it since the day before.
  const known = contacts.some(contact => state.time - contact.lastSeen <= 86400 && distanceNmi(contact.position, landing.position) <= OFF_LANDING_NMI)
  const harbour = base && base.side !== info.side && known ? landing : undefined
  if (fresh.length === 0 && !harbour) return
  // As far as the furthest of them.
  const nmi = Math.max(...(fresh.length > 0 ? fresh : [landing]).map(each => distanceNmi(info.position, each.position)))
  const able = (): Ready[] => ready.filter(each => each.count >= SPECIAL_LEAST && isAttacker(each.squadron, each.aircraft) && specialReach(each.aircraft) >= nmi)
  const flights = able().reduce((sum, each) => sum + Math.ceil(each.count / most), 0)
  if (flights === 0) return
  const left = Math.max(STAFF_SECONDS, (special.massed?.until ?? state.time) - state.time)
  // Fewer flights than the staff looks: they go that far apart.
  const key = homeKey({ baseId: info.kind === 'base' ? info.base.id : '' })
  if (state.time - (special.flights[key] ?? -Infinity) < left / flights - STAFF_SECONDS / 2) return
  const now = Math.min(flights, Math.ceil((flights * STAFF_SECONDS) / left))
  for (let nth = 0; nth < now; nth++) {
    // Every fighter that isn't one of the attackers goes, shared among the flights to come.
    const attackers = able().reduce((sum, each) => sum + each.count, 0)
    const fighters = ready.reduce((sum, each) => (each.aircraft.role === 'fighter' && !isAttacker(each.squadron, each.aircraft) && each.aircraft.radiusNmi >= nmi ? sum + each.count : sum), 0)
    const sent = nextFlight(ready, nmi, most, Math.max(escortsEach, attackers > 0 ? fighters / attackers : 0))
    const at = pick() ?? harbour
    if (!sent || !at || !send(state, world, info.side, info, ready, sent, at, true)) return
    special.flights[key] = state.time
    if ('taskForceId' in at) sentAt(special, at, day)
  }
}

/** The staff looks to its flights this often (`step.ts`). */
const STAFF_SECONDS = 600
