import { insideLine, sideOf, timeOfDate } from '../data/check.ts'
import type { Aircraft, AircraftRole, Experience, GameData, ShipType, SpecialAttackPractice } from '../data/schema.ts'
import { type SimTime, formatTime } from '../core/clock.ts'
import { tell } from '../detect/messages.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { available, flightCount } from './squadrons.ts'
import type { Flight, Squadron } from './types.ts'

/**
 * Special attack (`doc/kamikaze-design.md`): whether the side whose navy's practice has it has come to it, by the state
 * of its war, and the account kept of it. Who can is data: a navy with entries in `src/data/specialAttack/`, and only
 * Japan's has. No date decides it.
 */

/** Judgement: the losses are counted over so many days on end, long enough to hold a lost battle and what followed it (the Philippine Sea was 123 days before the first units were formed). */
export const LOOK_BACK_DAYS = 180
/** The user's call (25 December 2026): any such run of days that ended within this long counts. A navy doesn't forget such a loss because it has since had no one left to send. */
export const REMEMBERED_DAYS = 365
/** Judgement: enough sorties to be evidence. */
export const LEAST_SENT = 150
/** Judgement, guided by COMINCH P-009, chapter I: 220 of 300 lost on ordinary sorties. Past a half, a crew's second sortie is likelier than not its last. */
export const LOSS_SHARE = 0.5
/** The user's call (25 December 2026), first put at 0.6: "many of their best pilots had been killed, and skilled replacements could not be trained fast enough" (Wikipedia, "Kamikaze"). */
export const GREEN_SHARE = 0.4
/** Judgement: how long after a refusal the staff may ask again. */
export const ASK_AGAIN_DAYS = 30

const DAY = 86400

/** Special attack: whether the side whose practice has it has come to it, and what it has cost and done. */
export interface SpecialAttack {
  /** When the staff last put it to its commander, for which landing (a base's id), and when it may ask again. */
  proposed?: SimTime
  proposedFor?: string
  askAgain?: SimTime
  /** The bases inside the line where the enemy had landed when it last asked, or was not free to: only another makes it ask again. */
  asked: string[]
  /** Since when units may be formed. Unset: never authorised, or withdrawn. */
  authorised?: SimTime
  /** The first base inside the line the enemy landed on or took, of those it is on today, and when. */
  lineBroken?: { baseId: string; time: SimTime }
  /** When the other side's ships were first struck or closely missed by an aircraft flown at them on purpose. */
  met?: SimTime
  /** Ships such an aircraft has struck in the last few days, and when it last did: those that sink are counted. */
  struck: Record<string, SimTime>
  /** When each field last sent a flight of them, by its key; and the flights sent at small prey, by task force, on a day. */
  flights: Record<string, SimTime>
  prey: Record<number, { day: number; flights: number }>
  /** The landing massed raids are gathered against, since when, when the last one began and until when it goes on. */
  massed?: { baseId: string; since: SimTime; last?: SimTime; until?: SimTime }
  ledger: SpecialLedger
}

/** What came of it: `sorties` left, `expended` went in on ships, `returned` landed again; the rest what they did, and `claimed` what their own side believes. */
export interface SpecialLedger {
  sorties: number
  expended: number
  returned: number
  /** Struck a ship; fell close aboard; shot down by the ships' guns, clear of any. */
  crashed: number
  nearMisses: number
  shotDown: number
  claimed: number
  /** Ships sunk that such an aircraft had struck. */
  sunk: number
}

export function emptyLedger(): SpecialLedger {
  return { sorties: 0, expended: 0, returned: 0, crashed: 0, nearMisses: 0, shotDown: 0, claimed: 0, sunk: 0 }
}

/** The account, begun if there is none. */
export function specialOf(state: SimState): SpecialAttack {
  return (state.special ??= { asked: [], struck: {}, flights: {}, prey: {}, ledger: emptyLedger() })
}

const entries = new WeakMap<GameData, { from: number; practice: SpecialAttackPractice }[]>()

/** The side that can come to special attack, if the data has one. */
export function specialSide(data: GameData): Side | undefined {
  const first = Object.values(data.specialAttack)[0]
  return first && sideOf(first.navy)
}

/** How it is flown on a day: the latest entry on or before it, else the earliest. */
export function specialPractice(data: GameData, time: SimTime): SpecialAttackPractice | undefined {
  let list = entries.get(data)
  if (!list) {
    list = Object.values(data.specialAttack).map(practice => ({ from: timeOfDate(practice.from), practice })).sort((a, b) => b.from - a.from)
    entries.set(data, list)
  }
  return (list.find(entry => entry.from <= time) ?? list.at(-1))?.practice
}

/** Whether a side may send special attackers now. */
export function mayFlySpecial(state: SimState, world: World, side: Side): boolean {
  return state.special?.authorised !== undefined && specialSide(world.data) === side
}

/** Whether a type can be flown into ships: one with a bomb of its own, a fighter one can be hung on, or one that carries a piloted bomb. */
export const canBeSpecial = (aircraft: Aircraft): boolean => aircraft.bombs !== undefined || aircraft.specialBombKg !== undefined || aircraft.carries !== undefined

/** A special aircraft is sent as far as this share of its range, for it needs petrol one way: a fifth is kept for finding the target (judgement). */
const ONE_WAY_SHARE = 0.8
/** How far such an aircraft can be sent. One that carries a piloted bomb comes home, and goes as far as any. */
export const specialReach = (aircraft: Aircraft): number => (aircraft.carries === undefined ? Math.max(aircraft.radiusNmi, ONE_WAY_SHARE * aircraft.rangeNmi) : aircraft.radiusNmi)

const COUNTED: ReadonlySet<AircraftRole> = new Set<AircraftRole>(['diveBomber', 'fighter', 'levelBomber', 'torpedoBomber'])

/** Whether a squadron's aircraft are ones the staff sends so: its new crews', in a type that can be, and those that carry a piloted bomb. */
export const isAttacker = (squadron: Pick<Squadron, 'experience'>, aircraft: Aircraft): boolean => aircraft.carries !== undefined || (squadron.experience === 'green' && COUNTED.has(aircraft.role) && canBeSpecial(aircraft))

/**
 * The chance a crew turns on what it comes to first and not what it was sent for: another force it passes (`flights.ts`), or the nearest
 * ship of the one it comes to (`attack.ts`). Judgement: 86 in 100 off Okinawa and 61 in the Philippines went for destroyers and smaller,
 * "partly due to opportunity" (Antiaircraft Action Summary, World War II, chapter V).
 */
export const TURNS_ASIDE: Record<Experience, number> = { green: 0.5, trained: 0.25, veteran: 0.1 }

/** The three things it hangs on, with their figures (`doc/kamikaze-design.md`, 4.1). */
export interface SpecialCase {
  /** Aircraft sent against carrier forces, and those lost, over the 180 days that make the case: the last such days in which it was as bad as this asks, else those to today. */
  sent: number
  lost: number
  /** The day those days ended, if it was not today. */
  until?: number
  /** The share of its aircraft in squadrons of new crews. */
  green: number
  /** The bases inside the line the enemy is ashore at or holds, the longest there first. */
  landings: string[]
  failing: boolean
  newCrews: boolean
  broken: boolean
}

/** The days a side's strikes on carrier forces are kept for: the longest ago a run that still counts can have begun. */
const KEPT_DAYS = REMEMBERED_DAYS + LOOK_BACK_DAYS

const costly = (sent: number, lost: number): boolean => sent >= LEAST_SENT && lost / sent >= LOSS_SHARE

/** The latest 180 days, of those that ended within the year, in which half of enough were lost; if none, the 180 to today. */
function lossesOf(state: SimState, side: Side): Pick<SpecialCase, 'lost' | 'sent' | 'until'> {
  const today = Math.floor(state.time / DAY)
  const days = state.strikeDays.filter(each => each.side === side && each.day <= today).toSorted((a, b) => a.day - b.day)
  let first = days.length
  let last = days.length
  let sent = 0
  let lost = 0
  let now: { sent: number; lost: number } | undefined
  // Back a day at a time: those of the day after leave it, and those of its first day come in.
  for (let until = today; until > today - REMEMBERED_DAYS; until--) {
    for (; last > 0 && days[last - 1]!.day > until; last--) {
      sent -= days[last - 1]!.sent
      lost -= days[last - 1]!.lost
    }
    for (; first > 0 && days[first - 1]!.day > until - LOOK_BACK_DAYS; first--) {
      sent += days[first - 1]!.sent
      lost += days[first - 1]!.lost
    }
    now ??= { sent, lost }
    if (costly(sent, lost)) return { sent, lost, ...(until !== today && { until }) }
  }
  return now ?? { sent: 0, lost: 0 }
}

/** The bases inside its line the enemy is ashore at or has taken, the longest there first. */
export function landingsInside(state: SimState, world: World, side: Side, practice: SpecialAttackPractice): string[] {
  return state.bases.flatMap(base => {
    const record = world.data.bases[base.id]
    if (!record || !insideLine(practice.line, record.position)) return []
    if (base.side === side ? base.ashore === undefined || base.ashore.side === side : base.taken === undefined) return []
    return [{ id: base.id, since: base.side === side ? state.time : base.taken ?? state.time }]
  }).sort((a, b) => a.since - b.since || a.id.localeCompare(b.id)).map(each => each.id)
}

/** How things stand for a side today, on its own records. */
export function specialCase(state: SimState, world: World, side: Side, practice: SpecialAttackPractice): SpecialCase {
  const losses = lossesOf(state, side)
  let aircraft = 0
  let green = 0
  for (const squadron of state.squadrons) {
    const role = world.data.aircraft[squadron.aircraft]?.role
    if (squadron.side !== side || !role || !COUNTED.has(role)) continue
    aircraft += squadron.strength
    if (squadron.experience === 'green') green += squadron.strength
  }
  const landings = landingsInside(state, world, side, practice)
  const share = aircraft > 0 ? green / aircraft : 0
  return { ...losses, green: share, landings, failing: costly(losses.sent, losses.lost), newCrews: share >= GREEN_SHARE, broken: landings.length > 0 }
}

/** The case for it in words: each of the three with its figure. */
export function caseInWords(world: World, found: SpecialCase, landing: string): string {
  const when = found.until === undefined ? `in the last ${LOOK_BACK_DAYS} days` : `in the ${LOOK_BACK_DAYS} days to ${formatTime(found.until * DAY).split(',')[0]}`
  return `Of ${found.sent} aircraft sent against carrier forces ${when}, ${found.lost} did not return; ${Math.round(found.green * 100)} in 100 of our aircraft are in squadrons of new crews; the enemy is ashore at ${world.data.bases[landing]?.name ?? landing}.`
}

/** Once a day: whether the side that can has come to it, and its staff's proposal. */
export function dayOfSpecialAttack(state: SimState, world: World): void {
  const day = Math.floor(state.time / DAY)
  state.strikeDays = state.strikeDays.filter(each => each.day > day - KEPT_DAYS)
  const side = specialSide(world.data)
  const practice = specialPractice(world.data, state.time)
  if (!side || !practice) return
  const found = specialCase(state, world, side, practice)
  if (!found.broken && !state.special) return
  const special = specialOf(state)
  countSunk(state, special)
  const first = found.landings[0]
  if (first === undefined) delete special.lineBroken
  else if (!special.lineBroken || !found.landings.includes(special.lineBroken.baseId)) special.lineBroken = { baseId: first, time: state.time }
  if (special.authorised !== undefined) {
    gather(state, world, side, special, found.landings)
    return
  }
  if (special.askAgain !== undefined && state.time < special.askAgain) {
    special.asked = [...new Set([...special.asked, ...found.landings])].sort()
    return
  }
  // It has been put and not answered: it is not put again.
  if (special.proposed !== undefined && special.askAgain === undefined) return
  const landing = special.proposed === undefined ? special.lineBroken?.baseId : found.landings.find(id => !special.asked.includes(id))
  if (landing === undefined || !found.failing || !found.newCrews || !found.broken) return
  special.proposed = state.time
  special.proposedFor = landing
  special.asked = [...new Set([...special.asked, ...found.landings])].sort()
  delete special.askAgain
  const words = caseInWords(world, found, landing)
  if (state.human === side) {
    tell(state, { side, kind: 'specialAttackProposed', baseId: landing, position: { ...world.data.bases[landing]!.position }, detail: `The staff proposes kamikaze attacks: aircraft flown into the enemy's ships, their crews not to return. ${words}` })
    return
  }
  special.authorised = state.time
  tell(state, { side, kind: 'staffOrder', baseId: landing, position: { ...world.data.bases[landing]!.position }, detail: `Kamikaze units are to be formed. ${words}`, staff: true })
}

/** The smallest of the ten massed raids off Okinawa had 54 and 67 special aircraft; they went 4 to 13 days apart (Wikipedia, "Operation Kikusui"). */
export const MASS_LEAST = 60
export const MASS_WAIT_DAYS = 10
/** Judgement. It begins as the day's orders do, at nine in the morning in Japan: about two hours after sunrise. */
export const MASS_HOURS = 6

/** Whether raids are gathered against a landing: the one with most new crews based in reach, one way; and whether today one goes. */
function gather(state: SimState, world: World, side: Side, special: SpecialAttack, landings: readonly string[]): void {
  const day = Math.floor(state.time / DAY)
  for (const [id, sent] of Object.entries(special.prey)) if (sent.day < day) delete special.prey[Number(id)]
  const count = (baseId: string, of: (squadron: Squadron) => number): number => state.squadrons.reduce((sum, squadron) => {
    const aircraft = world.data.aircraft[squadron.aircraft]
    const from = 'baseId' in squadron.home ? world.data.bases[squadron.home.baseId]?.position : undefined
    const to = world.data.bases[baseId]?.position
    return squadron.side === side && aircraft && from && to && isAttacker(squadron, aircraft) && distanceNmi(from, to) <= specialReach(aircraft) ? sum + of(squadron) : sum
  }, 0)
  const based = (baseId: string): number => count(baseId, squadron => squadron.establishment ?? squadron.strength)
  const kept = special.massed && landings.includes(special.massed.baseId) && based(special.massed.baseId) >= MASS_LEAST
  if (!kept) {
    delete special.massed
    const best = landings.map(id => ({ id, aircraft: based(id) })).toSorted((a, b) => b.aircraft - a.aircraft)[0]
    if (!best || best.aircraft < MASS_LEAST) return
    special.massed = { baseId: best.id, since: state.time }
  }
  const massed = special.massed as NonNullable<SpecialAttack['massed']>
  const ready = count(massed.baseId, squadron => available(state, squadron))
  if (ready < MASS_LEAST && (ready <= 0 || state.time - (massed.last ?? massed.since) < MASS_WAIT_DAYS * DAY)) return
  massed.last = state.time
  massed.until = state.time + MASS_HOURS * 3600
}

/** A commander's answer to the proposal, or a change of mind since. Returns why not, if it can't be given. */
export function setSpecialAttack(state: SimState, world: World, side: Side, authorised: boolean): string | undefined {
  const special = state.special
  if (specialSide(world.data) !== side || special?.proposed === undefined) return 'Kamikaze attacks have not been proposed.'
  if (authorised) {
    special.authorised ??= state.time
    delete special.askAgain
    return undefined
  }
  delete special.authorised
  delete special.massed
  special.askAgain = state.time + ASK_AGAIN_DAYS * DAY
  return undefined
}

/** A ship that sinks this long after such an aircraft struck her at most is counted as sunk by it (judgement: most that sank did within hours, and some were scuttled a day or two on). */
const SUNK_WITHIN_DAYS = 3

function countSunk(state: SimState, special: SpecialAttack): void {
  for (const [id, time] of Object.entries(special.struck)) {
    const sunk = state.ships.find(ship => ship.id === id)?.sunk
    if (sunk && sunk.time - time <= SUNK_WITHIN_DAYS * DAY) special.ledger.sunk++
    if (sunk || state.time - time > SUNK_WITHIN_DAYS * DAY) delete special.struck[id]
  }
}

/** Whether a flight is one sent against ships, at sea or in harbour. */
function againstShips(flight: Flight): boolean {
  return flight.mission === 'strike' || (flight.mission === 'baseAttack' && flight.target?.what === 'ships')
}

function specialCount(flight: Flight): number {
  return flight.parts.reduce((sum, part) => sum + (part.special ? part.count : 0), 0)
}

const CARRIERS: ReadonlySet<ShipType> = new Set<ShipType>(['escortCarrier', 'fleetCarrier', 'lightCarrier'])

/** Whether a force truly has a carrier of any kind. */
function carrierForce(state: SimState, world: World, taskForceId: number | undefined): boolean {
  const force = taskForceId === undefined ? undefined : state.taskForces.find(each => each.id === taskForceId)
  return force?.shipIds.some(id => {
    const type = classOf(world.data, id)?.type
    return type !== undefined && CARRIERS.has(type)
  }) ?? false
}

/** A strike on ships has left: what it is and whether it was sent at a carrier force, for the account when it ends. */
export function strikeSent(state: SimState, world: World, flight: Flight): void {
  if (!againstShips(flight)) return
  flight.sent = { count: flightCount(flight), special: specialCount(flight), ...(carrierForce(state, world, flight.target?.taskForceId) && { carriers: true as const }) }
  if (flight.sent.special > 0) specialOf(state).ledger.sorties += flight.sent.special
}

/** A strike in the air makes for a force it has seen, or attacks it: it counts by the last such, whatever it was sent at. */
export function strikeMakesFor(state: SimState, world: World, flight: Flight, taskForceId: number): void {
  if (!flight.sent) return
  if (carrierForce(state, world, taskForceId)) flight.sent.carriers = true
  else delete flight.sent.carriers
}

/** A strike on ships is over: `landed` if what is left of it is down again. */
export function strikeEnded(state: SimState, flight: Flight, landed: boolean): void {
  const sent = flight.sent
  if (!sent) return
  if (sent.carriers) {
    const day = Math.floor(state.time / DAY)
    let entry = state.strikeDays.findLast(each => each.day === day && each.side === flight.side)
    if (!entry) {
      entry = { day, side: flight.side, sent: 0, lost: 0 }
      state.strikeDays.push(entry)
    }
    entry.sent += sent.count
    entry.lost += Math.max(0, sent.count - (landed ? flightCount(flight) : 0))
  }
  if (landed && sent.special > 0) specialOf(state).ledger.returned += Math.max(0, specialCount(flight) - (sent.released ?? 0))
  delete flight.sent
}

/** Where a side stands on it, for its own eyes. */
export interface SpecialAttackView {
  standing: 'authorised' | 'notProposed' | 'proposed' | 'refused'
  /** Since when, and the landing it was put for, once it has been. */
  since?: SimTime
  landing?: string
  /** The staff's case as it stands today, once it has been put. */
  words?: string
}

/** The part of a side's view about it: nothing at all for a side that can't come to it. */
export function specialView(state: SimState, world: World, side: Side): { specialAttack?: SpecialAttackView } {
  if (specialSide(world.data) !== side) return {}
  const special = state.special
  const practice = specialPractice(world.data, state.time)
  if (!practice || special?.proposed === undefined || special.proposedFor === undefined) return { specialAttack: { standing: 'notProposed' } }
  const standing = special.authorised !== undefined ? 'authorised' : special.askAgain !== undefined ? 'refused' : 'proposed'
  const since = special.authorised ?? (special.askAgain === undefined ? special.proposed : special.askAgain - ASK_AGAIN_DAYS * DAY)
  return { specialAttack: { standing, since, landing: special.proposedFor, words: caseInWords(world, specialCase(state, world, side, practice), special.proposedFor) } }
}
